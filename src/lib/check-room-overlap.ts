import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { startOfDay, endOfDay, format } from 'date-fns';

export interface OverlapResult {
  hasConflict: boolean;
  conflictingMeeting?: {
    id: string;
    title: string;
    startTime: Date;
    endTime: Date;
    roomName: string;
  };
}

/**
 * Checks if a given time range overlaps with any existing meeting in the same room.
 * Queries Firestore directly for the most up-to-date data (avoids stale cache issues).
 *
 * @param roomId - The room to check for conflicts
 * @param startTime - Start time of the new/edited meeting
 * @param endTime - End time of the new/edited meeting
 * @param excludeMeetingId - Optional meeting ID to exclude (for edit scenarios)
 * @returns OverlapResult indicating whether a conflict was found
 */
export async function checkRoomOverlap(
  roomId: string,
  startTime: Date,
  endTime: Date,
  excludeMeetingId?: string
): Promise<OverlapResult> {
  if (!db || !roomId || roomId === 'online') {
    return { hasConflict: false };
  }

  // Query all meetings for this day that are not cancelled
  const dayStart = startOfDay(startTime);
  const dayEnd = endOfDay(startTime);

  const meetingsQuery = query(
    collection(db, 'meetings'),
    where('startTime', '>=', Timestamp.fromDate(dayStart)),
    where('startTime', '<=', Timestamp.fromDate(dayEnd))
  );

  const snapshot = await getDocs(meetingsQuery);

  for (const doc of snapshot.docs) {
    // Skip the current meeting being edited
    if (excludeMeetingId && doc.id === excludeMeetingId) continue;

    const data = doc.data();

    // Skip cancelled meetings
    if (data.status === 'cancelled') continue;

    // Skip if different room
    if (!data.room || data.room.id !== roomId) continue;

    const existingStart = data.startTime?.toDate ? data.startTime.toDate() : new Date(data.startTime);
    const existingEnd = data.endTime?.toDate ? data.endTime.toDate() : new Date(data.endTime);

    // Check for overlap: two intervals overlap if one starts before the other ends
    const overlaps = startTime < existingEnd && endTime > existingStart;

    if (overlaps) {
      return {
        hasConflict: true,
        conflictingMeeting: {
          id: doc.id,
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
