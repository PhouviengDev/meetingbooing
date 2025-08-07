
"use client";

import React, { useState, useEffect } from 'react';
import { format, addDays, setHours, setMinutes, isSameDay, startOfHour } from 'date-fns';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, MapPin, Clock } from 'lucide-react';
import { Badge } from './ui/badge';
import type { Meeting, Room } from '@/lib/types';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from './ui/skeleton';

interface CalendarViewProps {
  onSlotClick?: (date: Date) => void;
}

export default function CalendarView({ onSlotClick }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribeRooms = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomsData);
      setIsLoading(false);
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

  const timeSlots = Array.from({ length: 12 }, (_, i) => {
    const hour = 8 + i;
    return [`${hour}:00`, `${hour}:30`];
  }).flat();


  const getMeetingForSlot = (room: Room, time: string) => {
    const slotTime = parseInt(time.split(':')[0]);
    const slotMinutes = parseInt(time.split(':')[1] || '0');

    return meetings.find(meeting => {
      const meetingStartTime = new Date(meeting.startTime);
      const meetingEndTime = new Date(meeting.endTime);
      
      const meetingStartHour = meetingStartTime.getHours();
      const meetingStartMinutes = meetingStartTime.getMinutes();

      const sameDay = isSameDay(meetingStartTime, currentDate);
      const roomMatch = meeting.room.id === room.id;
      
      // Check if the slot is within the meeting's duration
      const slotDateTime = setMinutes(setHours(currentDate, slotTime), slotMinutes);
      const meetingStartsAtSlot = meetingStartHour === slotTime && meetingStartMinutes === slotMinutes;
      const slotIsWithinMeeting = slotDateTime >= meetingStartTime && slotDateTime < meetingEndTime;

      return sameDay && roomMatch && (meetingStartsAtSlot || slotIsWithinMeeting);
    });
  };
  
  const getMeetingDisplayInfo = (room: Room, time: string) => {
      const meeting = getMeetingForSlot(room, time);
      if (!meeting) return { isStart: false, meeting: null };
      
      const meetingStartTime = new Date(meeting.startTime);
      const slotHour = parseInt(time.split(':')[0]);
      const slotMinutes = parseInt(time.split(':')[1] || '0');
      
      const isStart = meetingStartTime.getHours() === slotHour && meetingStartTime.getMinutes() === slotMinutes;
      
      return { isStart, meeting };
  };


  const handleSlotClick = (room: Room, time: string) => {
    if (onSlotClick) {
      const hour = parseInt(time.split(':')[0]);
      const minute = parseInt(time.split(':')[1] || '0');
      const selectedDate = setMinutes(setHours(currentDate, hour), minute);
      onSlotClick(selectedDate);
    }
  }
  
  const calculateMeetingDurationInSlots = (meeting: Meeting) => {
      const startTime = new Date(meeting.startTime);
      const endTime = new Date(meeting.endTime);
      const durationInMinutes = (endTime.getTime() - startTime.getTime()) / (1000 * 60);
      return Math.ceil(durationInMinutes / 30); // 30 minutes per slot
  }


  return (
    <div className="flex flex-col h-full">
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4">
        <div>
          <h1 className="text-2xl font-bold">Room Schedule</h1>
           <p className="text-muted-foreground">
            {format(currentDate, 'eeee, MMMM d, yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 ml-auto md:ml-4">
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, -1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" onClick={() => setCurrentDate(new Date())}>Today</Button>
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      <ScrollArea className="flex-1">
        <div className="grid grid-rows-[auto_1fr] border-t rounded-lg">
          {/* Time row */}
          <div className="grid grid-cols-[10rem_1fr] border-b">
             <div className="p-2 text-xs font-semibold text-muted-foreground border-r flex items-center justify-center h-12">
               <MapPin className="w-4 h-4 mr-1"/> Room
             </div>
             <div className="grid" style={{ gridTemplateColumns: `repeat(${timeSlots.length}, 6rem)` }}>
                {timeSlots.map(time => (
                  <div key={time} className="p-1 text-xs text-muted-foreground text-center border-r h-12 flex items-center justify-center">
                    {format(setMinutes(setHours(new Date(), parseInt(time.split(':')[0])), parseInt(time.split(':')[1] || '0')), 'p')}
                  </div>
                ))}
             </div>
          </div>
          {/* Rooms rows */}
          <div className="grid grid-cols-[10rem_1fr]">
            {isLoading ? (
                Array.from({length: 4}).map((_, i) => (
                    <div key={i} className="contents">
                        <div className="p-2 border-r border-b">
                            <Skeleton className="h-8 w-full" />
                        </div>
                        <div className="grid" style={{ gridTemplateColumns: `repeat(${timeSlots.length}, 6rem)` }}>
                            {timeSlots.map(time => <div key={time} className="border-r border-b"><Skeleton key={time} className="h-12 w-full" /></div>)}
                        </div>
                    </div>
                ))
            ) : (
                rooms.map(room => (
                <div key={room.id} className="contents">
                    <div className="p-2 text-center border-b border-r flex flex-col justify-center">
                      <p className="text-sm font-semibold">{room.name}</p>
                    </div>
                    <div className="grid" style={{ gridTemplateColumns: `repeat(${timeSlots.length}, 6rem)` }}>
                      {timeSlots.map((time) => {
                          const { isStart, meeting } = getMeetingDisplayInfo(room, time);
                          if (!isStart && meeting) {
                              return null; // This slot is part of an ongoing meeting, so we render nothing.
                          }
                          const durationInSlots = meeting ? calculateMeetingDurationInSlots(meeting) : 1;

                          return (
                          <div 
                              key={time} 
                              className="h-12 border-b border-r relative p-1 cursor-pointer hover:bg-accent"
                              onClick={() => handleSlotClick(room, time)}
                              style={{ gridColumn: `span ${durationInSlots}` }}
                          >
                              {meeting && isStart && (
                              <div className="bg-primary/10 border-l-4 border-primary rounded-md p-2 text-[10px] h-full flex flex-col justify-center">
                                  <Badge className="mb-1 text-[9px] px-1 py-0 w-fit">{meeting.title}</Badge>
                                  <p className="text-muted-foreground text-xs truncate">
                                      {format(new Date(meeting.startTime), 'p')} - {format(new Date(meeting.endTime), 'p')}
                                  </p>
                              </div>
                              )}
                          </div>
                          );
                      })}
                    </div>
                </div>
                ))
            )}
          </div>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
