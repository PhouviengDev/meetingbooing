'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, Timestamp } from 'firebase/firestore';
import { addMinutes } from 'date-fns';

const ConflictFreeScheduleInputSchema = z.object({
  meetingSize: z.number(),
  meetingType: z.string(),
  preferredSlotStart: z.string(),
  preferredSlotEnd: z.string(),
  attendees: z.array(z.string()),
  requiredAmenities: z.array(z.string()),
  roomId: z.string(),
});
export type ConflictFreeScheduleInput = z.infer<typeof ConflictFreeScheduleInputSchema>;

const ConflictFreeScheduleOutputSchema = z.object({
  success: z.boolean(),
  bookingId: z.string().optional(),
  recommendedRoom: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  conflictDetails: z.string().optional(),
});
export type ConflictFreeScheduleOutput = z.infer<typeof ConflictFreeScheduleOutputSchema>;

const checkRoomAvailability = ai.defineTool(
  {
    name: 'checkRoomAvailability',
    description: 'Checks the availability of a room for a given time slot.',
    inputSchema: z.object({
      roomId: z.string(),
      startTime: z.string(),
      endTime: z.string(),
      attendees: z.array(z.string()),
    }),
    outputSchema: z.object({
      isAvailable: z.boolean(),
      conflictDetails: z.string().optional(),
    }),
  },
  async input => {
    const { roomId, startTime, endTime, attendees } = input;
    const newMeetingStart = new Date(startTime);
    const newMeetingEnd = new Date(endTime);
    
    const meetingsRef = collection(db, 'meetings');
    // Query for meetings in the same room that end after our new meeting starts.
    // This is a broader query to avoid a composite index. We will filter in the code.
    const q = query(
      meetingsRef,
      where('room.id', '==', roomId),
      where('endTime', '>', Timestamp.fromDate(newMeetingStart))
    );

    const querySnapshot = await getDocs(q);

    for (const doc of querySnapshot.docs) {
        const existingMeeting = doc.data();
        const existingMeetingStart = existingMeeting.startTime.toDate();
        const existingMeetingEnd = existingMeeting.endTime.toDate();

        // Standard overlap check: (StartA < EndB) and (EndA > StartB)
        if (newMeetingStart < existingMeetingEnd && newMeetingEnd > existingMeetingStart) {
             const conflictingTime = `${existingMeetingStart.toLocaleTimeString()} - ${existingMeetingEnd.toLocaleTimeString()}`;
            return {
              isAvailable: false,
              conflictDetails: `Room is already booked from ${conflictingTime}. Time and Location Overlapping.`,
            };
        }
    }

    // Check attendee availability if needed
    if (attendees.length > 0) {
      // This query also has multiple range filters if we check start and end time.
      // For now, let's just check for any meeting for the attendees around that time.
      // A full-fledged attendee conflict check might need a different data model or more queries.
      const attendeeQuery = query(
        meetingsRef,
        where('attendees', 'array-contains-any', attendees),
        where('endTime', '>', Timestamp.fromDate(newMeetingStart))
      );

      const attendeeSnapshot = await getDocs(attendeeQuery);
       if (!attendeeSnapshot.empty) {
        const busyAttendees = new Set<string>();
        attendeeSnapshot.forEach(doc => {
          const meeting = doc.data();
           const meetingStart = meeting.startTime.toDate();
          const meetingEnd = meeting.endTime.toDate();
          
          if (newMeetingStart < meetingEnd && newMeetingEnd > meetingStart) {
              meeting.attendees.forEach((attendee: any) => {
                if (attendees.includes(attendee.email)) {
                  busyAttendees.add(attendee.email);
                }
              });
          }
        });

        if (busyAttendees.size > 0) {
             return {
                isAvailable: true, // Room is available, but warn about attendees
                conflictDetails: `Warning: These attendees have conflicts: ${Array.from(busyAttendees).join(', ')}`,
            };
        }
      }
    }

    return { isAvailable: true };
  }
);

const createBooking = ai.defineTool(
  {
    name: 'createBooking',
    description: 'Creates a new meeting booking after verifying no conflicts',
    inputSchema: ConflictFreeScheduleInputSchema,
    outputSchema: ConflictFreeScheduleOutputSchema,
  },
  async input => {
    const { roomId, preferredSlotStart, preferredSlotEnd, attendees } = input;
    
    // First check availability
    const availability = await checkRoomAvailability({
      roomId,
      startTime: preferredSlotStart,
      endTime: preferredSlotEnd,
      attendees
    });

    if (!availability.isAvailable) {
      return {
        success: false,
        conflictDetails: availability.conflictDetails || 'Room is not available',
      };
    }

    // Create the booking
    try {
      const docRef = await addDoc(collection(db, 'meetings'), {
        room: {
          id: roomId,
          name: `Room ${roomId}` // Update with actual room name lookup if needed
        },
        startTime: Timestamp.fromDate(new Date(preferredSlotStart)),
        endTime: Timestamp.fromDate(new Date(preferredSlotEnd)),
        attendees,
        meetingType: input.meetingType,
        meetingSize: input.meetingSize,
        requiredAmenities: input.requiredAmenities,
        createdAt: Timestamp.now(),
      });

      return {
        success: true,
        bookingId: docRef.id,
        recommendedRoom: `Room ${roomId}`,
        startTime: preferredSlotStart,
        endTime: preferredSlotEnd,
        // Pass along the attendee conflict warning if it exists
        conflictDetails: availability.conflictDetails || undefined
      };
    } catch (error) {
      console.error('Booking creation failed:', error);
      return {
        success: false,
        conflictDetails: 'Failed to create booking. Please try again.',
      };
    }
  }
);

const scheduleMeetingPrompt = ai.definePrompt({
  name: 'scheduleMeetingPrompt',
  tools: [checkRoomAvailability, createBooking],
  input: { schema: ConflictFreeScheduleInputSchema },
  output: { schema: ConflictFreeScheduleOutputSchema },
  prompt: `You are a meeting scheduling assistant. The user wants to schedule a meeting.

  Meeting Details:
  - Size: {{{meetingSize}}}
  - Type: {{{meetingType}}}
  - Time: {{{preferredSlotStart}}} to {{{preferredSlotEnd}}}
  - Room: {{{roomId}}}
  - Attendees: {{#each attendees}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
  - Amenities: {{#each requiredAmenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

  First use checkRoomAvailability to verify the room is available.
  If the room is available, use createBooking to finalize the reservation.
  If the room is not available, you MUST return the conflict details from checkRoomAvailability in the conflictDetails field and set success to false. Do not try to book the meeting.
  `,
});

const conflictFreeScheduleFlow = ai.defineFlow(
  {
    name: 'conflictFreeScheduleFlow',
    inputSchema: ConflictFreeScheduleInputSchema,
    outputSchema: ConflictFreeScheduleOutputSchema,
  },
  async input => {
    const {output} = await scheduleMeetingPrompt(input);
    if (!output) {
      return {
        success: false,
        conflictDetails: "Failed to process booking request. The AI model did not return a valid response.",
      };
    }
    return output;
  }
);

export async function conflictFreeSchedule(input: ConflictFreeScheduleInput): Promise<ConflictFreeScheduleOutput> {
  return conflictFreeScheduleFlow(input);
}
