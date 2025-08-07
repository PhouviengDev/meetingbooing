
export interface Attendee {
  name: string;
  avatarUrl: string;
}

export interface Room {
  id: string;
  name: string;
}

export interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  room: Room;
  attendees: Attendee[];
  coordinator: string;
  isOnlineMeeting: boolean;
  joinUrl?: string;
}
