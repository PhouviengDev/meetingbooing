

export interface Attendee {
  name: string;
  avatarUrl: string;
}

export interface Amenity {
  name: string;
  icon: string;
}

export interface Room {
  id: string;
  name: string;
  capacity?: number;
  location?: string;
  status?: 'available' | 'occupied';
  amenities?: Amenity[];
  meetingsToday?: number;
}

export interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime:string;
  room: Room;
  attendees: Attendee[];
  coordinator: string;
  isOnlineMeeting: boolean;
  joinUrl?: string;
}
