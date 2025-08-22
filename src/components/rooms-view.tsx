
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Input } from './ui/input';
import { List, Search, BarChart2 } from 'lucide-react';
import type { Room } from '@/lib/types';
import RoomCard from './room-card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import EditRoomForm from './edit-room-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import ReportView from './report-view';
import type { User as FirebaseUser } from 'firebase/auth';

interface RoomsViewProps {
  user: FirebaseUser | null;
}

export default function RoomsView({ user }: RoomsViewProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'rooms'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().status || 'available',
        meetingsToday: 0, // This can be calculated later
      } as Room));
      setRooms(roomsData);
    });
    return () => unsubscribe();
  }, [user]);

  const filteredRooms = rooms.filter(room =>
    room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    room.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const handleEditClick = (room: Room) => {
    setSelectedRoom(room);
    setIsEditDialogOpen(true);
  };
  
  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    setSelectedRoom(null);
  };

  if (!user) {
    return (
        <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Please sign in to view rooms.</p>
        </div>
    );
  }


  return (
    <>
      <div className="flex flex-col h-full">
        <header className="flex items-center justify-between pb-6">
          <div>
            <h1 className="text-xl font-bold">Meeting Room</h1>
          </div>
        </header>

        <Tabs defaultValue="rooms" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-transparent p-0">
                <TabsTrigger value="rooms" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                    <List className="mr-2 h-4 w-4" />
                    Rooms
                </TabsTrigger>
                <TabsTrigger value="report" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                    <BarChart2 className="mr-2 h-4 w-4" />
                    Report
                </TabsTrigger>
            </TabsList>
            <TabsContent value="rooms">
                <div className="mt-6 mb-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                        placeholder="ຄົ້ນຫາຫ້ອງດ້ວຍຊື່ ຫຼື ຊັ້ນ ..." 
                        className="pl-10" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-auto">
                    {filteredRooms.map(room => (
                        <RoomCard key={room.id} room={room} onEdit={handleEditClick} />
                    ))}
                </div>
            </TabsContent>
            <TabsContent value="report">
                <ReportView />
            </TabsContent>
        </Tabs>
      </div>
       <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>ແກ້ໄຂຂໍ້ມູນຫ້ອງ</DialogTitle>
            <DialogDescription>
              ອັບເດດລາຍລະອຽດຂອງຫ້ອງຂ້າງລຸ່ມນີ້.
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

    