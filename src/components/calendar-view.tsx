
"use client";

import React, { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, getDay, isSameDay, setHours, setMinutes } from 'date-fns';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, List, View, MapPin } from 'lucide-react';
import { Badge } from './ui/badge';
import type { Meeting, Room } from '@/lib/types';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface CalendarViewProps {
  onSlotClick?: (date: Date) => void;
}

export default function CalendarView({ onSlotClick }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string>('all');

  useEffect(() => {
    const unsubscribeRooms = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomsData);
    });

    const unsubscribeMeetings = onSnapshot(collection(db, 'meetings'), (snapshot) => {
      const meetingsData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate?.().toISOString() || new Date().toISOString(),
          endTime: data.endTime?.toDate?.().toISOString() || new Date().toISOString(),
        } as Meeting;
      });
      setMeetings(meetingsData);
    });

    return () => {
      unsubscribeRooms();
      unsubscribeMeetings();
    }
  }, []);

  const week = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 1 }), // Monday
    end: endOfWeek(currentDate, { weekStartsOn: 1 }),
  });

  const timeSlots = Array.from({ length: 12 }, (_, i) => `${8 + i}:00`);

  const getMeetingForSlot = (day: Date, time: string) => {
    return meetings.find(meeting => {
      const meetingDate = new Date(meeting.startTime);
      const meetingHour = meetingDate.getHours();
      const slotHour = parseInt(time.split(':')[0]);
      const roomMatch = selectedRoom === 'all' || (meeting.room as Room)?.id === selectedRoom;
      return isSameDay(meetingDate, day) && meetingHour === slotHour && roomMatch;
    });
  };

  const handleSlotClick = (day: Date, time: string) => {
    if (onSlotClick) {
      const hour = parseInt(time.split(':')[0]);
      const minute = parseInt(time.split(':')[1] || '0');
      const selectedDate = setMinutes(setHours(day, hour), minute);
      onSlotClick(selectedDate);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4">
        <div>
          <h1 className="text-2xl font-bold">Calendar</h1>
          <p className="text-muted-foreground">
            {format(week[0], 'MMM d')} - {format(week[6], 'MMM d, yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-full sm:w-auto">
             <Select value={selectedRoom} onValueChange={setSelectedRoom}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <MapPin className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Select a room" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Rooms</SelectItem>
                {rooms.map(room => (
                  <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm">
            <View className="mr-2 h-4 w-4" />
            Week
          </Button>
          <Button variant="ghost" size="sm">
            <List className="mr-2 h-4 w-4" />
            List
          </Button>
          <div className="flex items-center gap-2 ml-auto md:ml-4">
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, -7))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" onClick={() => setCurrentDate(new Date())}>Today</Button>
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, 7))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      <ScrollArea className="flex-1">
        <div className="grid grid-cols-[auto_1fr] border-t rounded-lg">
          {/* Time column */}
          <div className="grid border-r">
            <div className="p-1 text-xs text-muted-foreground border-b flex items-center justify-center h-16"></div>
            {timeSlots.map(time => (
              <div key={time} className="p-1 text-xs text-muted-foreground text-right border-b h-16 flex items-center justify-end pr-2">
                {time}
              </div>
            ))}
          </div>
          {/* Days columns */}
          <div className="grid grid-cols-7">
            {week.map(day => (
              <div key={day.toString()} className="border-r last:border-r-0">
                <div className="p-1 text-center border-b h-16 flex flex-col justify-center">
                  <p className="text-xs font-medium">{format(day, 'E')}</p>
                  <p className="text-lg font-semibold">{format(day, 'd')}</p>
                </div>
                <div className="grid grid-rows-12">
                  {timeSlots.map(time => {
                    const meeting = getMeetingForSlot(day, time);
                    return (
                      <div 
                        key={time} 
                        className="h-16 border-b relative p-1 cursor-pointer hover:bg-accent"
                        onClick={() => handleSlotClick(day, time)}
                      >
                        {meeting && (
                          <div className="bg-background border rounded-md p-1 text-[10px] absolute w-[calc(100%-0.5rem)] z-10">
                            <Badge className="mb-1 text-[9px] px-1 py-0">{meeting.title}</Badge>
                            <p className="text-muted-foreground truncate">{(meeting.room as Room)?.name || 'N/A'}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
