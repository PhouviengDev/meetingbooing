
'use server';

/**
 * @fileOverview A flow for scheduling meetings without conflicts.
 *
 * - conflictFreeSchedule - A function that handles the meeting scheduling process, checking for conflicts and recommending best-fit slots.
 * - ConflictFreeScheduleInput - The input type for the conflictFreeSchedule function.
 * - ConflictFreeScheduleOutput - The return type for the conflictFreeSchedule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { db } from '@/lib/firebase'; // Import the initialized Firestore instance
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';


const ConflictFreeScheduleInputSchema = z.object({
  meetingSize: z.number().describe('The number of attendees for the meeting.'),
  meetingType: z.string().describe('The type of meeting (e.g., presentation, team meeting, etc.).'),
  preferredSlotStart: z.string().describe('The preferred start time for the meeting (ISO format).'),
  preferredSlotEnd: z.string().describe('The preferred end time for the meeting (ISO format).'),
  attendees: z.array(z.string()).describe('A list of attendee emails.'),
  requiredAmenities: z.array(z.string()).describe('A list of required amenities (e.g., projector, whiteboard).'),
  roomId: z.string().describe('The ID of the room to book.'),
});
export type ConflictFreeScheduleInput = z.infer<typeof ConflictFreeScheduleInputSchema>;

const ConflictFreeScheduleOutputSchema = z.object({
  recommendedRoom: z.string().optional().describe('The name of the recommended room for the meeting.'),
  startTime: z.string().optional().describe('The confirmed start time for the meeting (ISO format).'),
  endTime: z.string().optional().describe('The confirmed end time for the meeting (ISO format).'),
  conflictDetails: z.string().optional().describe('Details about any conflicts found, if any.'),
});
export type ConflictFreeScheduleOutput = z.infer<typeof ConflictFreeScheduleOutputSchema>;


const checkRoomAvailability = ai.defineTool(
  {
    name: 'checkRoomAvailability',
    description: 'Checks the availability of a room for a given time slot. It also checks for attendee conflicts.',
    inputSchema: z.object({
      roomId: z.string().describe('The ID of the room to check.'),
      startTime: z.string().describe('The start time to check (ISO format).'),
      endTime: z.string().describe('The end time to check (ISO format).'),
      attendees: z.array(z.string()).describe('A list of attendee emails.'),
    }),
    outputSchema: z.object({
      isAvailable: z.boolean().describe('Whether the room is available and attendees are free.'),
      conflictDetails: z.string().optional().describe('Details about any conflicts found, if any.'),
    }),
  },
  async input => {
    const { roomId, startTime, endTime, attendees } = input;
    const newMeetingStart = new Date(startTime);
    const newMeetingEnd = new Date(endTime);
    
    const meetingsRef = collection(db, 'meetings');
    // Query for meetings in the same room that could potentially overlap.
    const q = query(meetingsRef, where('room.id', '==', roomId));
    const querySnapshot = await getDocs(q);

    for (const doc of querySnapshot.docs) {
        const existingMeeting = doc.data();
        const existingMeetingStart = existingMeeting.startTime.toDate();
        const existingMeetingEnd = existingMeeting.endTime.toDate();

        // Standard overlap check: (StartA < EndB) and (EndA > StartB)
        if (newMeetingStart < existingMeetingEnd && newMeetingEnd > existingMeetingStart) {
            const conflictingStartTime = existingMeetingStart.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            const conflictingEndTime = existingMeetingEnd.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            return {
                isAvailable: false,
                conflictDetails: `Time and Location Overlapping. The selected room is already booked from ${conflictingStartTime} to ${conflictingEndTime}.`,
            };
        }
    }
    
    if (attendees.length > 0) {
        // Since we cannot query by attendee list directly with a range on time,
        // we fetch all meetings and filter client-side.
        // This could be optimized with more specific queries if attendee schedules are in a separate collection.
        const attendeeConflictQuery = query(meetingsRef);
        const attendeeConflictSnapshot = await getDocs(attendeeConflictQuery);
        
        const conflictingAttendees = new Set<string>();

        for (const doc of attendeeConflictSnapshot.docs) {
            const meeting = doc.data();
            const meetingAttendees = meeting.attendees.map((a: {email: string}) => a.email);

            // Check if there is any attendee overlap
            const hasSharedAttendees = attendees.some(a => meetingAttendees.includes(a));

            if(hasSharedAttendees) {
                const existingMeetingStart = meeting.startTime.toDate();
                const existingMeetingEnd = meeting.endTime.toDate();

                if (newMeetingStart < existingMeetingEnd && newMeetingEnd > existingMeetingStart) {
                     meeting.attendees.forEach((attendee: {email: string, name: string}) => {
                        if (attendees.includes(attendee.email)) {
                            conflictingAttendees.add(attendee.name || attendee.email);
                        }
                    });
                }
            }
        }
        
        if (conflictingAttendees.size > 0) {
             const names = Array.from(conflictingAttendees).join(', ');
             return {
                isAvailable: true, 
                conflictDetails: `Note: The following attendees have a conflicting meeting at the same time in a different room: ${names}.`,
            };
        }
    }

    return {
      isAvailable: true,
      conflictDetails: undefined,
    };
  }
);


const scheduleMeetingPrompt = ai.definePrompt({
  name: 'scheduleMeetingPrompt',
  tools: [checkRoomAvailability],
  input: { schema: ConflictFreeScheduleInputSchema },
  output: { schema: ConflictFreeScheduleOutputSchema },
  prompt: `You are a meeting scheduling assistant. The user wants to schedule a meeting.

  Meeting Size: {{{meetingSize}}}
  Meeting Type: {{{meetingType}}}
  Preferred Start Time: {{{preferredSlotStart}}}
  Preferred End Time: {{{preferredSlotEnd}}}
  Attendees: {{#each attendees}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
  Required Amenities: {{#each requiredAmenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
  Room ID: {{{roomId}}}

  Use the checkRoomAvailability tool to confirm there are no conflicts for the given room, time, and attendees.
  
  If the tool returns isAvailable as false, then there is a hard conflict. You must not book the meeting. Return an object with only the conflictDetails field populated with the reason for the conflict.
  
  If the tool returns isAvailable as true, the booking can proceed. 
  Confirm the meeting details by returning the recommendedRoom, startTime, and endTime.
  The recommendedRoom should be the name of the room associated with the provided roomId.
  The startTime and endTime should be the same as the preferredSlotStart and preferredSlotEnd in ISO format.
  If there are any conflictDetails from the tool (like a soft warning about attendees), include them in the response as well.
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
      throw new Error("The model failed to return a response. Please try again.");
    }
    return output;
  }
);

export async function conflictFreeSchedule(input: ConflictFreeScheduleInput): Promise<ConflictFreeScheduleOutput> {
  return conflictFreeScheduleFlow(input);
}
