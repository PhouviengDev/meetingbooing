'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, Timestamp } from 'firebase/firestore';

const ConflictFreeScheduleInputSchema = z.object({
  meetingSize: z.number(),
  meetingType: z.string(),
  preferredSlotStart: z.string(),
  preferredSlotEnd: z.string(),
  attendees: z.array(z.string()),
  requiredAmenities: z.array(z.string()),
  roomId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  roomName: z.string(),
  roomLocation: z.string(),
  presenter: z.object({ name: z.string(), email: z.string() }),
  coordinator: z.object({ name: z.string(), email: z.string() }),
});
export type ConflictFreeScheduleInput = z.infer<typeof ConflictFreeScheduleInputSchema>;

const ConflictFreeScheduleOutputSchema = z.object({
  success: z.boolean(),
  bookingId: z.string().optional(),
  conflictDetails: z.string().optional(),
});
export type ConflictFreeScheduleOutput = z.infer<typeof ConflictFreeScheduleOutputSchema>;

// This flow is no longer used for booking but is kept for potential future use or reference.
// The primary booking and conflict check logic has been moved to the client-side
// in `src/components/meeting-booking-form.tsx` for a more robust and immediate user experience.
const conflictFreeScheduleFlow = ai.defineFlow(
  {
    name: 'conflictFreeScheduleFlow',
    inputSchema: ConflictFreeScheduleInputSchema,
    outputSchema: ConflictFreeScheduleOutputSchema,
  },
  async (input) => {
    // This is a dummy implementation as the logic is now client-side.
    // In a real-world scenario, you might still want a server-side check as a fallback.
    console.warn("conflictFreeScheduleFlow is deprecated. Conflict checking is handled client-side.");
    
    try {
      const newMeetingStart = Timestamp.fromDate(new Date(input.preferredSlotStart));
      const newMeetingEnd = Timestamp.fromDate(new Date(input.preferredSlotEnd));
      
      const meetingsRef = collection(db, 'meetings');
      const q = query(
        meetingsRef,
        where('room.id', '==', input.roomId),
        where('startTime', '<', newMeetingEnd),
        where('endTime', '>', newMeetingStart)
      );

      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        return {
          success: false,
          conflictDetails: 'A conflicting meeting was found by the server-side check.',
        };
      }

      const docRef = await addDoc(collection(db, 'meetings'), {
        title: input.title,
        description: input.description,
        startTime: newMeetingStart,
        endTime: newMeetingEnd,
        room: {
          id: input.roomId,
          name: input.roomName,
          location: input.roomLocation
        },
        attendees: input.attendees.map(email => ({ name: email, email })), // Simplified for this example
        presenter: input.presenter,
        coordinator: input.coordinator,
        createdAt: Timestamp.now(),
      });

      return {
        success: true,
        bookingId: docRef.id,
      };

    } catch (error) {
      console.error("Server-side booking failed:", error);
      return { success: false, conflictDetails: "An error occurred on the server." };
    }
  }
);

export async function conflictFreeSchedule(input: ConflictFreeScheduleInput): Promise<ConflictFreeScheduleOutput> {
  return conflictFreeScheduleFlow(input);
}

    