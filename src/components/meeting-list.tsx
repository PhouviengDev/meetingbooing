
import React from 'react';
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';

// Using static dates to prevent hydration errors.
// In a real app, this data would be fetched from a server.
const now = new Date(2025, 7, 6, 12, 0, 0); // Using a fixed date: Aug 6, 2025 12:00:00
const mockMeetings: Meeting[] = [
  {
    id: '1',
    title: 'Quarterly Business Review',
    startTime: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    endTime: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
    room: { id: 'C1', name: 'Collaboration Hub' },
    attendees: [
      { name: 'Alice', avatarUrl: 'https://i.pravatar.cc/150?u=alice' },
      { name: 'Bob', avatarUrl: 'https://i.pravatar.cc/150?u=bob' },
      { name: 'Charlie', avatarUrl: 'https://i.pravatar.cc/150?u=charlie' },
    ],
    coordinator: 'Alice',
    isOnlineMeeting: true,
    joinUrl: 'https://meet.google.com/xyz-abc-def',
  }
];

export default function MeetingList() {
  // In a real app, this would come from props or a data fetching hook
  const meetings = mockMeetings;

  return (
    <div className="space-y-1">
      {meetings.length > 0 ? (
        meetings.map((meeting) => (
          <MeetingCard key={meeting.id} meeting={meeting} />
        ))
      ) : (
        <p className="text-center text-muted-foreground py-8">
          No upcoming meetings.
        </p>
      )}
    </div>
  );
}
