
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Plus, Search } from 'lucide-react';
import type { Room } from '@/lib/types';
import RoomCard from './room-card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import AddRoomForm from './add-room-form';

export default function RoomsView() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Mock data for status and meetingsToday until we have real logic for it
        status: Math.random() > 0.5 ? 'occupied' : 'available',
        meetingsToday: Math.floor(Math.random() * 5),
      } as Room));
      setRooms(roomsData);
    });
    return () => unsubscribe();
  }, []);

  const handleAddRoomSuccess = () => {
    setIsDialogOpen(false);
  };

  const filteredRooms = rooms.filter(room =>
    room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    room.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );


  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between pb-6">
        <div>
          <h1 className="text-3xl font-bold">Meeting Rooms</h1>
          <p className="text-muted-foreground">Manage and view room availability</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Room
        </Button>
      </header>
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Search rooms by name or location..." 
            className="pl-10" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-auto">
        {filteredRooms.map(room => (
          <RoomCard key={room.id} room={room} />
        ))}
      </div>

       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Room</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new meeting room.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
             <AddRoomForm
                onSuccess={handleAddRoomSuccess}
                onCancel={() => setIsDialogOpen(false)}
             />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
