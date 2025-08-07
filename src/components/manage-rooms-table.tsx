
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import EditRoomForm from './edit-room-form';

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
  const [rooms, setRooms] = React.useState<Room[]>(mockRooms);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [selectedRoom, setSelectedRoom] = React.useState<Room | null>(null);

  const handleDelete = (roomId: string) => {
    // In a real app, you'd also call a function to delete from Firestore
    setRooms(rooms.filter(room => room.id !== roomId));
    console.log(`Deleted room ${roomId}`);
  };

  const handleEditClick = (room: Room) => {
    setSelectedRoom(room);
    setIsEditDialogOpen(true);
  };

  const handleEditSuccess = (updatedRoom: Room) => {
    // In a real app, you'd also call a function to update in Firestore
    setRooms(rooms.map(room => room.id === updatedRoom.id ? updatedRoom : room));
    setIsEditDialogOpen(false);
    setSelectedRoom(null);
  };

  return (
    <>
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
                      <DropdownMenuItem onClick={() => handleEditClick(room)}>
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
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Room</DialogTitle>
            <DialogDescription>
              Update the details for the room below.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedRoom && (
              <EditRoomForm
                room={selectedRoom}
                onSuccess={handleEditSuccess}
                onCancel={() => setIsEditDialogOpen(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
