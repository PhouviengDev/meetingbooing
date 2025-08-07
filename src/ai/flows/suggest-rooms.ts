'use server';

/**
 * @fileOverview Implements an AI flow to suggest rooms based on meeting criteria.
 *
 * - suggestRooms - A function that suggests suitable rooms for a meeting.
 * - SuggestRoomsInput - The input type for the suggestRooms function.
 * - SuggestRoomsOutput - The return type for the suggestRooms function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { db } from '@/lib/firebase'; // Import the initialized Firestore instance

const SuggestRoomsInputSchema = z.object({
  meetingSize: z
    .number()
    .describe('The expected number of attendees for the meeting.'),
  meetingType: z
    .string()
    .describe(
      'The type of meeting (e.g., presentation, workshop, team meeting).' + 
      'Consider things like presentation, workshop, team meeting.  This will be used to determine what sort of equipment is needed.'
    ),
  startTime: z.string().describe('The start time of the meeting (e.g., 2024-01-01T14:00:00Z).'),
  durationMinutes: z.number().describe('The duration of the meeting in minutes.'),
  requiredAmenities: z.array(z.string()).optional().describe('A list of required amenities for the meeting, such as projector, whiteboard, etc.'),
});
export type SuggestRoomsInput = z.infer<typeof SuggestRoomsInputSchema>;

const SuggestRoomsOutputSchema = z.object({
  suggestedRooms: z.array(
    z.object({
      roomName: z.string().describe('The name of the suggested room.'),
      roomCapacity: z.number().describe('The capacity of the suggested room.'),
      isAvailable: z.boolean().describe('Whether the room is available during the meeting time.'),
      amenities: z.array(z.string()).describe('A list of amenities available in the room.'),
      suitabilityScore: z.number().describe('A score indicating how well the room fits the meeting requirements (0-100).'),
      reason: z.string().describe('A short reason why this room was suggested'),
    })
  ).describe('A list of suggested rooms, ranked by suitability.'),
});
export type SuggestRoomsOutput = z.infer<typeof SuggestRoomsOutputSchema>;

export async function suggestRooms(input: SuggestRoomsInput): Promise<SuggestRoomsOutput> {
  return suggestRoomsFlow(input);
}

const checkRoomAvailability = ai.defineTool({
  name: 'checkRoomAvailability',
  description: 'Checks if a room is available for a given time slot and returns its details.',
  inputSchema: z.object({
    roomName: z.string().describe('The name of the room to check.'),
    startTime: z.string().describe('The start time of the meeting (e.g., 2024-01-01T14:00:00Z).'),
    durationMinutes: z.number().describe('The duration of the meeting in minutes.'),
  }),
  outputSchema: z.object({
    isAvailable: z.boolean().describe('Whether the room is available during the specified time.'),
    roomCapacity: z.number().describe('The capacity of the room.'),
    amenities: z.array(z.string()).describe('A list of amenities available in the room.'),
  }),
}, async (input) => {
  // TODO: Implement the logic to check room availability against a database or external service.
  // Access Firestore with the 'db' object.
  console.log("TODO: implement checkRoomAvailability.  input=", input);
  return {
    isAvailable: true, // Assume the room is available for now.
    roomCapacity: 20, // Placeholder capacity.
    amenities: ['projector', 'whiteboard'], // Placeholder amenities.
  };
});


const prompt = ai.definePrompt({
  name: 'suggestRoomsPrompt',
  input: {schema: SuggestRoomsInputSchema},
  output: {schema: SuggestRoomsOutputSchema},
  tools: [checkRoomAvailability],
  prompt: `You are a meeting room suggestion expert. Given the meeting details, you will suggest the best rooms available.

Meeting Size: {{{meetingSize}}}
Meeting Type: {{{meetingType}}}
Start Time: {{{startTime}}}
Duration: {{{durationMinutes}}} minutes
Required Amenities: {{#if requiredAmenities}}{{#each requiredAmenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}None{{/if}}

Consider the following rooms and their availability:

{{#each suggestedRooms}}
Room Name: {{{this.roomName}}}
Capacity: {{{this.roomCapacity}}}
Is Available: {{{this.isAvailable}}}
Amenities: {{#each this.amenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
Suitability Score: {{{this.suitabilityScore}}}
Reason: {{{this.reason}}}
{{/each}}


Suggest a list of rooms that best fit the meeting requirements, using the checkRoomAvailability tool to determine room availability and details.  Make sure to include a reason for each suggestion.
`,
});

const suggestRoomsFlow = ai.defineFlow(
  {
    name: 'suggestRoomsFlow',
    inputSchema: SuggestRoomsInputSchema,
    outputSchema: SuggestRoomsOutputSchema,
  },
  async input => {

    // Dummy room data for demonstration purposes.
    const dummyRooms = [
      { roomName: 'Andromeda', roomCapacity: 10, amenities: ['whiteboard', 'projector'] },
      { roomName: 'Orion', roomCapacity: 20, amenities: ['whiteboard', 'projector', 'video conferencing'] },
      { roomName: 'Cassiopeia', roomCapacity: 5, amenities: ['whiteboard'] },
    ];

    const suggestedRooms = [];

    for (const room of dummyRooms) {
      const availability = await checkRoomAvailability({
        roomName: room.roomName,
        startTime: input.startTime,
        durationMinutes: input.durationMinutes,
      });

      let suitabilityScore = 0;
      let reason = '';

      if (availability.isAvailable) {
        suitabilityScore += 50; // Base score for availability
        reason += 'Room is available. ';

        if (room.roomCapacity >= input.meetingSize) {
          suitabilityScore += 30; // Additional score for sufficient capacity
          reason += 'Room capacity is sufficient. ';
        } else {
          suitabilityScore -= 15; // Reduce score if capacity is insufficient
          reason += 'Room capacity is insufficient. ';
        }

        if (input.requiredAmenities) {
          const hasAllAmenities = input.requiredAmenities.every(amenity => room.amenities.includes(amenity));
          if (hasAllAmenities) {
            suitabilityScore += 20; // Additional score for matching amenities
            reason += 'Room has all required amenities. ';
          } else {
            suitabilityScore -= 10; // Reduce score if missing amenities
            reason += 'Room is missing some required amenities. ';
          }
        }
      } else {
        suitabilityScore = 0; // No score if not available
        reason = 'Room is not available.';
      }

      suggestedRooms.push({
        roomName: room.roomName,
        roomCapacity: availability.roomCapacity,
        isAvailable: availability.isAvailable,
        amenities: availability.amenities,
        suitabilityScore: Math.max(0, Math.min(suitabilityScore, 100)), // Ensure score is within 0-100
        reason: reason,
      });
    }

    // Sort rooms by suitability score in descending order
    suggestedRooms.sort((a, b) => b.suitabilityScore - a.suitabilityScore);


    const {output} = await prompt({
      ...input,
      suggestedRooms,
    });

    return output!;
  }
);
