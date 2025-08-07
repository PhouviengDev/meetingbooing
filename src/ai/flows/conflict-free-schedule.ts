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

const ConflictFreeScheduleInputSchema = z.object({
  meetingSize: z.number().describe('The number of attendees for the meeting.'),
  meetingType: z.string().describe('The type of meeting (e.g., presentation, team meeting, etc.).'),
  preferredSlotStart: z.string().describe('The preferred start time for the meeting (ISO format).'),
  preferredSlotEnd: z.string().describe('The preferred end time for the meeting (ISO format).'),
  attendees: z.array(z.string()).describe('A list of attendee emails.'),
  requiredAmenities: z.array(z.string()).describe('A list of required amenities (e.g., projector, whiteboard).'),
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
    description: 'Checks the availability of a room for a given time slot and meeting size, and amenities.',
    inputSchema: z.object({
      roomName: z.string().describe('The name of the room to check.'),
      startTime: z.string().describe('The start time to check (ISO format).'),
      endTime: z.string().describe('The end time to check (ISO format).'),
      meetingSize: z.number().describe('The number of attendees.'),
      requiredAmenities: z.array(z.string()).describe('A list of required amenities (e.g., projector, whiteboard).'),
    }),
    outputSchema: z.object({
      isAvailable: z.boolean().describe('Whether the room is available for the given time slot and meeting size.'),
      conflictDetails: z.string().optional().describe('Details about any conflicts found, if any.'),
    }),
  },
  async input => {
    // TODO: Implement the room availability check logic here using Firebase data.
    // Access Firestore with the 'db' object.
    return {
      isAvailable: true,
      conflictDetails: undefined,
    };
  }
);

const findBestFitRoom = ai.defineTool(
  {
    name: 'findBestFitRoom',
    description: 'Finds the best-fit room for a meeting based on size, type, availability, and required amenities.',
    inputSchema: z.object({
      meetingSize: z.number().describe('The number of attendees for the meeting.'),
      meetingType: z.string().describe('The type of meeting (e.g., presentation, team meeting, etc.).'),
      preferredSlotStart: z.string().describe('The preferred start time for the meeting (ISO format).'),
      preferredSlotEnd: z.string().describe('The preferred end time for the meeting (ISO format).'),
      requiredAmenities: z.array(z.string()).describe('A list of required amenities (e.g., projector, whiteboard).'),
    }),
    outputSchema: z.object({
      roomName: z.string().describe('The name of the best-fit room.'),
      startTime: z.string().describe('The confirmed start time for the meeting (ISO format).'),
      endTime: z.string().describe('The confirmed end time for the meeting (ISO format).'),
    }),
  },
  async input => {
    // TODO: Implement the logic to find the best-fit room using Firebase data and the checkRoomAvailability tool.
    // Access Firestore with the 'db' object.
    return {
      roomName: 'Conference Room A',
      startTime: input.preferredSlotStart,
      endTime: input.preferredSlotEnd,
    };
  }
);

const scheduleMeetingPrompt = ai.definePrompt({
  name: 'scheduleMeetingPrompt',
  tools: [checkRoomAvailability, findBestFitRoom],
  input: { schema: ConflictFreeScheduleInputSchema },
  output: { schema: ConflictFreeScheduleOutputSchema },
  prompt: `You are a meeting scheduling assistant.  The user has requested to schedule a meeting.

  Meeting Size: {{{meetingSize}}}
  Meeting Type: {{{meetingType}}}
  Preferred Start Time: {{{preferredSlotStart}}}
  Preferred End Time: {{{preferredSlotEnd}}}
  Attendees: {{#each attendees}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
  Required Amenities: {{#each requiredAmenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

  First, use the findBestFitRoom tool to identify a suitable room and time for the meeting. Then, use the checkRoomAvailability to confirm there are no conflicts.
  If there are any conflicts or the room is unavailable, explain the conflict details.  Otherwise, confirm the meeting details.
  Make sure the returned start time and end time are in ISO format.
  Make sure to return the name of the recommended room.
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
