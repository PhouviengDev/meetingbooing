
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
    
    // To detect overlaps, we need to check for two conditions:
    // 1. Meetings that start *during* the new meeting's time slot.
    const overlapQuery1 = query(
      meetingsRef,
      where('room.id', '==', roomId),
      where('startTime', '>=', startTimestamp),
      where('startTime', '<', endTimestamp)
    );

    // 2. Meetings that end *during* the new meeting's time slot.
    const overlapQuery2 = query(
      meetingsRef,
      where('room.id', '==', roomId),
      where('endTime', '>', startTimestamp),
      where('endTime', '<=', endTimestamp)
    );

    // 3. Meetings that start *before* and end *after* the new meeting's time slot.
    const overlapQuery3 = query(
        meetingsRef,
        where('room.id', '==', roomId),
        where('startTime', '<=', startTimestamp),
        where('endTime', '>=', endTimestamp)
    );


    const [
        conflictSnapshot1,
        conflictSnapshot2,
        conflictSnapshot3,
    ] = await Promise.all([
        getDocs(overlapQuery1),
        getDocs(overlapQuery2),
        getDocs(overlapQuery3),
    ]);

    const allConflicts = [
        ...conflictSnapshot1.docs,
        ...conflictSnapshot2.docs,
        ...conflictSnapshot3.docs
    ];
    
    const uniqueConflicts = new Map();
    allConflicts.forEach(doc => {
        if (!uniqueConflicts.has(doc.id)) {
            uniqueConflicts.set(doc.id, doc.data());
        }
    });

    if (uniqueConflicts.size > 0) {
        const conflictingMeeting = Array.from(uniqueConflicts.values())[0];
        const conflictingStartTime = conflictingMeeting.startTime.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const conflictingEndTime = conflictingMeeting.endTime.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      return {
        isAvailable: false,
        conflictDetails: `The selected room is already booked from ${conflictingStartTime} to ${conflictingEndTime}. Please choose a different time or room.`,
      };
    }
    
    if (attendees.length > 0) {
        // Query for attendee conflicts
        // This checks if any of the desired attendees are already in another meeting at the same time.
        const attendeeConflictQuery = query(
            meetingsRef,
            where('attendees', 'array-contains-any', attendees.map(email => ({email}))),
            where('startTime', '<', endTimestamp),
            where('endTime', '>', startTimestamp)
        );

        const attendeeConflictSnapshot = await getDocs(attendeeConflictQuery);

        if (!attendeeConflictSnapshot.empty) {
            const conflictingAttendees = new Set<string>();
            
            attendeeConflictSnapshot.docs.forEach(doc => {
                const meeting = doc.data();
                meeting.attendees.forEach((attendee: {email: string, name: string}) => {
                    if (attendees.includes(attendee.email)) {
                        conflictingAttendees.add(attendee.name || attendee.email);
                    }
                });
            });

            if (conflictingAttendees.size > 0) {
                 const names = Array.from(conflictingAttendees).join(', ');
                 // Just return a warning about the attendees, but allow booking as the room itself is free.
                 return {
                    isAvailable: true, 
                    conflictDetails: `Note: The following attendees have a conflicting meeting at the same time in a different room: ${names}.`,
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
  
  If the tool returns isAvailable as false, then there is a hard conflict. Explain the conflict details in the conflictDetails field. You must not book the meeting.
  
  If the tool returns isAvailable as true, the booking can proceed. If there are any conflictDetails from the tool (like a soft warning about attendees), include them.
  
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
