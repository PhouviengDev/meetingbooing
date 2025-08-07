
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
import { collection, query, where, getDocs, Timestamp, or } from 'firebase/firestore';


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
  recommendedRoom: z.string().describe('The name of the recommended room for the meeting.'),
  startTime: z.string().describe('The confirmed start time for the meeting (ISO format).'),
  endTime: z.string().describe('The confirmed end time for the meeting (ISO format).'),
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
    const startTimestamp = Timestamp.fromDate(new Date(startTime));
    const endTimestamp = Timestamp.fromDate(new Date(endTime));
    
    const meetingsRef = collection(db, 'meetings');
    
    // Query for room conflicts
    const roomConflictQuery = query(
        meetingsRef,
        where('room.id', '==', roomId),
        where('startTime', '<', endTimestamp),
    );
    const roomConflictSnapshot = await getDocs(roomConflictQuery);
    const conflictingMeetings = roomConflictSnapshot.docs.filter(doc => {
        const meeting = doc.data();
        const meetingEndTime = (meeting.endTime as Timestamp).toDate();
        return meetingEndTime > startTimestamp.toDate();
    });

    if (conflictingMeetings.length > 0) {
      return {
        isAvailable: false,
        conflictDetails: 'The selected room is already booked for the chosen time slot.',
      };
    }
    
    if (attendees.length > 0) {
        // Query for attendee conflicts, but only if they are in a different room
        const attendeeConflictQuery = query(
            meetingsRef,
            where('attendees', 'array-contains-any', attendees.map(email => ({email}))),
            where('startTime', '<', endTimestamp)
        );

        const attendeeConflictSnapshot = await getDocs(attendeeConflictQuery);

        const conflictingAttendeeMeetings = attendeeConflictSnapshot.docs
            .map(doc => {
                const data = doc.data();
                // We also need to check if the meeting is in a different room
                // If it's the same room, we've already handled it above
                if (data.room.id !== roomId) {
                    return data;
                }
                return null;
            })
            .filter(meeting => {
                if (!meeting) return false;
                const meetingEndTime = (meeting.endTime as Timestamp).toDate();
                return meetingEndTime > startTimestamp.toDate();
            });


        if (conflictingAttendeeMeetings.length > 0) {
            const conflictingAttendees = new Set<string>();

            conflictingAttendeeMeetings.forEach(meeting => {
                meeting.attendees.forEach((attendee: {email: string, name: string}) => {
                    if (attendees.includes(attendee.email)) {
                        conflictingAttendees.add(attendee.name || attendee.email);
                    }
                });
            });

            if (conflictingAttendees.size > 0) {
                const names = Array.from(conflictingAttendees).join(', ');
                return {
                    isAvailable: false,
                    conflictDetails: `One or more attendees have a conflicting meeting at the selected time: ${names}.`,
                };
            }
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
  
  If there are any conflicts or the room is unavailable, explain the conflict details in the conflictDetails field.
  
  Otherwise, confirm the meeting details by returning the recommendedRoom, startTime, and endTime.
  The recommendedRoom should be the name of the room associated with the provided roomId.
  The startTime and endTime should be the same as the preferredSlotStart and preferredSlotEnd in ISO format.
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
    return output!;
  }
);

export async function conflictFreeSchedule(input: ConflictFreeScheduleInput): Promise<ConflictFreeScheduleOutput> {
  return conflictFreeScheduleFlow(input);
}

export type {ConflictFreeScheduleInput, ConflictFreeScheduleOutput};
