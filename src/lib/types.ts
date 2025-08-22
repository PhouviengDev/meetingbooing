
export interface Attendee {
  name: string;
  avatarUrl: string;
  email: string;
}

export interface Amenity {
  name:string;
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
  imageUrl?: string;
}

export interface Person {
    name: string;
    email: string;
    avatarUrl?: string;
}

export interface Meeting {
  id: string;
  title: string;
  description: string;
  startTime: string;
  endTime:string;
  room: {
    id: string;
    name: string;
    location?: string;
  };
  attendees: Person[];
  coordinator: Person[];
  presenter: Person[];
  type: string;
  isOnlineMeeting: boolean;
  joinUrl?: string;
  rank?: number;
  facilities?: string[];
  createdBy: Person;
  status?: 'scheduled' | 'cancelled' | 'completed';
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Organizer {
  id: string;
  name: string;
  mobilePhone: string;
  email: string;
  office?: string;
  status: 'active' | 'inactive';
}

export interface Reporter {
  id:string;
  name: string;
  mobilePhone: string;
  email: string;
  status: 'active' | 'inactive';
}

export interface Admin {
  id: string;
  name: string;
  mobilePhone: string;
  email: string;
  status: 'active' | 'inactive';
}
