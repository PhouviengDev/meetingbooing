import { config } from 'dotenv';
config();

import '@/ai/flows/conflict-free-schedule.ts';
import '@/ai/flows/suggest-rooms.ts';
import '@/ai/flows/alternative-suggestions.ts';