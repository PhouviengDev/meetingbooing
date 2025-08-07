
"use client";

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from './ui/button';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import type { Room } from '@/lib/types';

const mockRooms: Room[] = [
  {
    id: '1',
    name: 'Collaboration Hub',
    capacity: 8,
    location: 'Floor 3, Center',
  },
  {
    id: '2',
    name: 'Executive Boardroom',
    capacity: 20,
    location: 'Floor 10, West Wing',
  },
  {
    id: '3',
    name: 'Innovation Lab',
    capacity: 12,
    location: 'Floor 5, East Wing',
  },
  {
    id: '4',
    name: 'Quick Sync',
    capacity: 4,
    location: 'Floor 7, Pod Area',
  },
  {
    id: '5',
    name: 'Training Center',
    capacity: 30,
    location: 'Floor 2, South Wing',
  },
];

export default function ManageRoomsTable() {
  // In a real app, this data would be fetched from Firestore
  const [rooms, setRooms] = React.useState<Room[]>(mockRooms);

  const handleDelete = (roomId: string) => {
    // In a real app, you'd also call a function to delete from Firestore
    setRooms(rooms.filter(room => room.id !== roomId));
    console.log(`Deleted room ${roomId}`);
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Room Name</TableHead>
            <TableHead>Capacity</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rooms.map((room) => (
            <TableRow key={room.id}>
              <TableCell className="font-medium">{room.name}</TableCell>
              <TableCell>{room.capacity}</TableCell>
              <TableCell>{room.location}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Room Actions</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDelete(room.id)} className="text-destructive">
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
