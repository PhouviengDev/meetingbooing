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
    }),
    outputSchema: z.object({
      isAvailable: z.boolean(),
      conflictDetails: z.string().optional(),
    }),
  },
  async input => {
    const { roomId, startTime, endTime } = input;
    const newMeetingStart = new Date(startTime);
    const newMeetingEnd = new Date(endTime);
    
    const meetingsRef = collection(db, 'meetings');
    const q = query(
      meetingsRef,
      where('room.id', '==', roomId),
      // We can't do two range filters on different fields in Firestore without a composite index.
      // So we query for potential overlaps and filter in code.
      // This query gets all meetings that start before the new meeting ends.
      where('startTime', '<', Timestamp.fromDate(newMeetingEnd))
    );

    const querySnapshot = await getDocs(q);

    for (const doc of querySnapshot.docs) {
        const existingMeeting = doc.data();
        const existingMeetingStart = existingMeeting.startTime.toDate();
        const existingMeetingEnd = existingMeeting.endTime.toDate();

        // The second part of the overlap check: the existing meeting must end after the new one starts.
        if (existingMeetingEnd > newMeetingStart) {
            const timeZone = 'Asia/Vientiane';
            const formatter = new Intl.DateTimeFormat('en-US', {
              hour: 'numeric',
              minute: 'numeric',
              second: 'numeric',
              hour12: true,
              timeZone: timeZone,
            });
             const conflictingTime = `${formatter.format(existingMeetingStart)} - ${formatter.format(existingMeetingEnd)}`;
            return {
              isAvailable: false,
              conflictDetails: `Room is already booked from ${conflictingTime}.`,
            };
        }
    }

    return { isAvailable: true };
  }
);

const createBooking = ai.defineTool(
  {
    name: 'createBooking',
    description: 'Creates a new meeting booking. This should ONLY be called after successfully verifying no conflicts with checkRoomAvailability.',
    inputSchema: z.object({
        title: z.string(),
        description: z.string().optional(),
        startTime: z.string(),
        endTime: z.string(),
        roomId: z.string(),
        roomName: z.string(),
        roomLocation: z.string(),
        attendees: z.array(z.object({ name: z.string(), email: z.string(), avatarUrl: z.string().optional() })),
        presenter: z.object({ name: z.string(), email: z.string() }),
        coordinator: z.object({ name: z.string(), email: z.string() }),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      bookingId: z.string().optional(),
    }),
  },
  async input => {
    try {
      const docRef = await addDoc(collection(db, 'meetings'), {
        title: input.title,
        description: input.description,
        startTime: Timestamp.fromDate(new Date(input.startTime)),
        endTime: Timestamp.fromDate(new Date(input.endTime)),
        room: {
          id: input.roomId,
          name: input.roomName,
          location: input.roomLocation
        },
        attendees: input.attendees,
        presenter: input.presenter,
        coordinator: input.coordinator,
        createdAt: Timestamp.now(),
      });

      return {
        success: true,
        bookingId: docRef.id,
      };
    } catch (error) {
      console.error('Booking creation failed:', error);
      return {
        success: false,
      };
    }
  }
);

const scheduleMeetingPrompt = ai.definePrompt({
  name: 'scheduleMeetingPrompt',
  tools: [checkRoomAvailability, createBooking],
  input: { schema: z.any() }, // Accept combined input
  output: { schema: ConflictFreeScheduleOutputSchema },
  prompt: `You are a meeting scheduling assistant. Your primary instruction is to prevent double bookings.

  User's Request:
  - Meeting Type: {{{meetingType}}}
  - Time: {{{preferredSlotStart}}} to {{{preferredSlotEnd}}}
  - Room: {{{roomId}}}
  - Attendees: {{#each attendees}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

  **Workflow:**
  1.  **MANDATORY FIRST STEP:** You **MUST** call the \`checkRoomAvailability\` tool using the exact \`roomId\`, \`startTime\`, and \`endTime\` from the user's request.
  2.  **Analyze the Result:**
      -   If \`checkRoomAvailability\` returns \`isAvailable: false\`, the room is booked. You **MUST NOT** proceed. Your task is complete. Return \`success: false\` and provide the exact \`conflictDetails\` from the tool's response.
      -   If \`checkRoomAvailability\` returns \`isAvailable: true\`, the room is free. You may proceed to the next step.
  3.  **Create Booking (only if available):** If, and only if, the room is available, you will call the \`createBooking\` tool to finalize the reservation. Pass all the necessary information from the user's request to this tool.
  4.  **Final Response:** Return the result from the \`createBooking\` tool.

  **CRITICAL RULE:** Never call \`createBooking\` if \`checkRoomAvailability\` indicates a conflict.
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
