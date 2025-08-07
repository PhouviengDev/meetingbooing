
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';

// Using static dates to prevent hydration errors.
// In a real app, this data would be fetched from a server.
const now = new Date(2025, 7, 6, 12, 0, 0); // Using a fixed date: Aug 6, 2025 12:00:00
const mockMeetings: Meeting[] = [
  {
    id: '1',
    title: 'Quarterly Business Review',
    startTime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
    endTime: new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString(), // 3 hours from now
    room: { id: 'C1', name: 'Andromeda' },
    attendees: [
      { name: 'Alice', avatarUrl: 'https://i.pravatar.cc/150?u=alice' },
      { name: 'Bob', avatarUrl: 'https://i.pravatar.cc/150?u=bob' },
      { name: 'Charlie', avatarUrl: 'https://i.pravatar.cc/150?u=charlie' },
    ],
    coordinator: 'Alice',
    isOnlineMeeting: true,
    joinUrl: 'https://meet.google.com/xyz-abc-def',
  },
  {
    id: '2',
    title: 'Project Phoenix Kick-off',
    startTime: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(), // tomorrow
    endTime: new Date(now.getTime() + 25.5 * 60 * 60 * 1000).toISOString(),
    room: { id: 'C2', name: 'Orion' },
    attendees: [
      { name: 'David', avatarUrl: 'https://i.pravatar.cc/150?u=david' },
      { name: 'Eve', avatarUrl: 'https://i.pravatar.cc/150?u=eve' },
    ],
    coordinator: 'David',
    isOnlineMeeting: false,
  },
  {
    id: '3',
    title: 'Marketing Sync',
    startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(), // in 2 days
    endTime: new Date(now.getTime() + (2 * 24 + 0.5) * 60 * 60 * 1000).toISOString(),
    room: { id: 'C3', name: 'Cassiopeia' },
    attendees: [
      { name: 'Frank', avatarUrl: 'https://i.pravatar.cc/150?u=frank' },
      { name: 'Grace', avatarUrl: 'https://i.pravatar.cc/150?u=grace' },
      { name: 'Heidi', avatarUrl: 'https://i.pravatar.cc/150?u=heidi' },
      { name: 'Ivan', avatarUrl: 'https://i.pravatar.cc/150?u=ivan' },
    ],
    coordinator: 'Frank',
    isOnlineMeeting: true,
    joinUrl: 'https://zoom.us/j/1234567890',
  },
];

export default function MeetingList() {
  // In a real app, this would come from props or a data fetching hook
  const meetings = mockMeetings;

  return (
    <div className="space-y-4">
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
