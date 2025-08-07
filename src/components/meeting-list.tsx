import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';

const mockMeetings: Meeting[] = [
  {
    id: '1',
    title: 'Quarterly Business Review',
    startTime: new Date(new Date().getTime() + 2 * 60 * 60 * 1000), // 2 hours from now
    endTime: new Date(new Date().getTime() + 3 * 60 * 60 * 1000), // 3 hours from now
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
    startTime: new Date(new Date().getTime() + 24 * 60 * 60 * 1000), // tomorrow
    endTime: new Date(new Date().getTime() + 25.5 * 60 * 60 * 1000),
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
    startTime: new Date(new Date().getTime() + 2 * 24 * 60 * 60 * 1000), // in 2 days
    endTime: new Date(new Date().getTime() + (2 * 24 + 0.5) * 60 * 60 * 1000),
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
