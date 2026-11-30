import {
  collection,
  doc,
  query,
  where,
  getDocs,
  getDocsFromServer,
  addDoc,
  updateDoc,
  runTransaction,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { startOfDay, endOfDay, subDays } from 'date-fns';
import type { Meeting } from '@/lib/types';

export interface ConflictingMeeting {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  roomName: string;
}

export interface OverlapResult {
  hasConflict: boolean;
  conflictingMeeting?: ConflictingMeeting;
}

export class RoomOverlapError extends Error {
  public readonly conflictingMeeting: ConflictingMeeting;

  constructor(conflictingMeeting: ConflictingMeeting) {
    super(`Room ${conflictingMeeting.roomName} is already booked.`);
    this.name = 'RoomOverlapError';
    this.conflictingMeeting = conflictingMeeting;
  }
}

export function isPhysicalRoomId(roomId?: string | null): roomId is string {
  return Boolean(roomId && roomId !== 'online');
}

/**
 * Pure client-side helper to find an overlapping meeting in an already-loaded list.
 * Always checks whenever a physical room is selected, even if the meeting is also online (hybrid).
 */
export function findRoomConflictInList(
  meetings: Meeting[],
  roomId: string | undefined | null,
  startTime: Date,
  endTime: Date,
  excludeMeetingId?: string
): ConflictingMeeting | null {
  if (!isPhysicalRoomId(roomId)) return null;
  if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) return null;

  for (const existingBooking of meetings) {
    if (excludeMeetingId && existingBooking.id === excludeMeetingId) continue;
    if (existingBooking.status === 'cancelled') continue;
    if (!existingBooking.room || existingBooking.room.id !== roomId) continue;

    const existingStart = new Date(existingBooking.startTime);
    const existingEnd = new Date(existingBooking.endTime);
    if (isNaN(existingStart.getTime()) || isNaN(existingEnd.getTime())) continue;

    if (startTime < existingEnd && endTime > existingStart) {
      return {
        id: existingBooking.id,
        title: existingBooking.title || 'Untitled Meeting',
        startTime: existingStart,
        endTime: existingEnd,
        roomName: existingBooking.room.name || 'Unknown Room',
      };
    }
  }

  return null;
}

/**
 * Checks if a given time range overlaps with any existing meeting in the same room.
 * Queries Firestore server directly (`getDocsFromServer`) to avoid stale local cache.
 * Applies to ANY meeting occupying a physical room (both in-person and hybrid online+room).
 */
export async function checkRoomOverlap(
  roomId: string,
  startTime: Date,
  endTime: Date,
  excludeMeetingId?: string
): Promise<OverlapResult> {
  if (!db || !isPhysicalRoomId(roomId)) {
    return { hasConflict: false };
  }

  // Query from previous day start to target end day to also catch meetings spanning midnight
  const windowStart = subDays(startOfDay(startTime), 1);
  const windowEnd = endOfDay(endTime);

  const meetingsQuery = query(
    collection(db, 'meetings'),
    where('startTime', '>=', Timestamp.fromDate(windowStart)),
    where('startTime', '<=', Timestamp.fromDate(windowEnd))
  );

  let snapshot;
  try {
    snapshot = await getDocsFromServer(meetingsQuery);
  } catch (err: any) {
    // Only fall back to default getDocs if getDocsFromServer fails for non-offline reasons;
    // rethrow if truly unavailable so we don't blindly allow a conflicting offline booking.
    if (err?.code === 'unavailable') {
      throw err;
    }
    snapshot = await getDocs(meetingsQuery);
  }

  for (const docSnap of snapshot.docs) {
    if (excludeMeetingId && docSnap.id === excludeMeetingId) continue;

    const data = docSnap.data();

    if (data.status === 'cancelled') continue;
    if (!data.room || data.room.id !== roomId) continue;

    const existingStart = data.startTime?.toDate
      ? data.startTime.toDate()
      : new Date(data.startTime);
    const existingEnd = data.endTime?.toDate
      ? data.endTime.toDate()
      : new Date(data.endTime);

    if (isNaN(existingStart.getTime()) || isNaN(existingEnd.getTime())) continue;

    const overlaps = startTime < existingEnd && endTime > existingStart;

    if (overlaps) {
      return {
        hasConflict: true,
        conflictingMeeting: {
          id: docSnap.id,
          title: data.title || 'Untitled Meeting',
          startTime: existingStart,
          endTime: existingEnd,
          roomName: data.room?.name || 'Unknown Room',
        },
      };
    }
  }

  return { hasConflict: false };
}

export interface SaveMeetingWithOverlapCheckParams {
  mode: 'create' | 'update';
  meetingId?: string;
  roomId: string;
  startTime: Date;
  endTime: Date;
  meetingData: Record<string, any>;
}

/**
 * Atomically verifies room availability and saves a meeting.
 * For physical rooms, uses a Firestore transaction locking `rooms/{roomId}` (`bookingVersion`)
 * so concurrent bookings for the same room serialize on the server and re-check against
 * live server data (`getDocsFromServer`), preventing simultaneous double-booking races.
 */
export async function saveMeetingWithOverlapCheck({
  mode,
  meetingId,
  roomId,
  startTime,
  endTime,
  meetingData,
}: SaveMeetingWithOverlapCheckParams): Promise<string> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  if (mode === 'update' && !meetingId) {
    throw new Error('meetingId is required when updating a meeting.');
  }

  // Online-only meetings do not occupy a physical room
  if (!isPhysicalRoomId(roomId)) {
    if (mode === 'create') {
      const ref = await addDoc(collection(db, 'meetings'), meetingData);
      return ref.id;
    } else {
      await updateDoc(doc(db, 'meetings', meetingId!), meetingData);
      return meetingId!;
    }
  }

  const excludeId = mode === 'update' ? meetingId : undefined;

  try {
    return await runTransaction(db, async (transaction) => {
      const roomRef = doc(db, 'rooms', roomId);
      const roomSnap = await transaction.get(roomRef);

      // Fresh server overlap check inside the serialized room transaction
      const overlapResult = await checkRoomOverlap(roomId, startTime, endTime, excludeId);
      if (overlapResult.hasConflict && overlapResult.conflictingMeeting) {
        throw new RoomOverlapError(overlapResult.conflictingMeeting);
      }

      let savedId: string;
      if (mode === 'create') {
        const newMeetingRef = doc(collection(db, 'meetings'));
        transaction.set(newMeetingRef, meetingData);
        savedId = newMeetingRef.id;
      } else {
        const meetingRef = doc(db, 'meetings', meetingId!);
        transaction.update(meetingRef, meetingData);
        savedId = meetingId!;
      }

      // Bump bookingVersion on the room document so any concurrent transaction
      // targeting this same room is forced by Firestore to retry and re-check overlaps
      if (roomSnap.exists()) {
        const currentVersion =
          typeof roomSnap.data()?.bookingVersion === 'number'
            ? roomSnap.data()!.bookingVersion
            : 0;
        transaction.update(roomRef, { bookingVersion: currentVersion + 1 });
      }

      return savedId;
    });
  } catch (error: any) {
    if (error instanceof RoomOverlapError) {
      throw error;
    }

    // Fallback if Firestore rules disallow updating `rooms/{roomId}` for non-admin users:
    // still enforce fresh server-side overlap verification before writing to `meetings`.
    if (error?.code === 'permission-denied') {
      const overlapResult = await checkRoomOverlap(roomId, startTime, endTime, excludeId);
      if (overlapResult.hasConflict && overlapResult.conflictingMeeting) {
        throw new RoomOverlapError(overlapResult.conflictingMeeting);
      }
      if (mode === 'create') {
        const ref = await addDoc(collection(db, 'meetings'), meetingData);
        return ref.id;
      } else {
        await updateDoc(doc(db, 'meetings', meetingId!), meetingData);
        return meetingId!;
      }
    }

    throw error;
  }
}
