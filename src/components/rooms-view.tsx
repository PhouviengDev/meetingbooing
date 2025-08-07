
"use client";

import React from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Plus, Search } from 'lucide-react';
import type { Room } from '@/lib/types';
import RoomCard from './room-card';

const mockRooms: Room[] = [
  {
    id: '1',
    name: 'Collaboration Hub',
    capacity: 8,
    location: 'Floor 3, Center',
    status: 'occupied',
    amenities: [
      { name: 'wall display', icon: 'Monitor' },
      { name: 'wireless presentation', icon: 'Presentation' },
      { name: 'wifi', icon: 'Wifi' },
    ],
    meetingsToday: 1,
  },
  {
    id: '2',
    name: 'Executive Boardroom',
    capacity: 20,
    location: 'Floor 10, West Wing',
    status: 'available',
    amenities: [
      { name: 'projector', icon: 'Projector' },
      { name: 'whiteboard', icon: 'Clipboard' },
      { name: 'conference phone', icon: 'Phone' },
      { name: 'wifi', icon: 'Wifi' },
    ],
    meetingsToday: 0,
  },
  {
    id: '3',
    name: 'Innovation Lab',
    capacity: 12,
    location: 'Floor 5, East Wing',
    status: 'available',
    amenities: [
      { name: 'smart board', icon: 'Tv' },
      { name: 'laptop stations', icon: 'Laptop' },
      { name: 'wifi', icon: 'Wifi' },
      { name: 'coffee', icon: 'Coffee' },
    ],
    meetingsToday: 0,
  },
  {
    id: '4',
    name: 'Quick Sync',
    capacity: 4,
    location: 'Floor 7, Pod Area',
    status: 'available',
    amenities: [
      { name: 'wall monitor', icon: 'Monitor' },
      { name: 'wifi', icon: 'Wifi' },
    ],
    meetingsToday: 0,
  },
  {
    id: '5',
    name: 'Training Center',
    capacity: 30,
    location: 'Floor 2, South Wing',
    status: 'available',
    amenities: [
      { name: 'projector', icon: 'Projector' },
      { name: 'sound system', icon: 'Volume2' },
      { name: 'microphones', icon: 'Mic' },
      { name: 'wifi', icon: 'Wifi' },
    ],
    meetingsToday: 0,
  },
];

export default function RoomsView() {
  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between pb-6">
        <div>
          <h1 className="text-3xl font-bold">Meeting Rooms</h1>
          <p className="text-muted-foreground">Manage and view room availability</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Room
        </Button>
      </header>
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input placeholder="Search rooms by name or location..." className="pl-10" />
        </div>
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-auto">
        {mockRooms.map(room => (
          <RoomCard key={room.id} room={room} />
        ))}
      </div>
    </div>
  );
}
