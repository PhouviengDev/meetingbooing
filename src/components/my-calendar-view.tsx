
"use client";

import React, { useState, useEffect, useRef } from 'react';
import {
  format,
  addDays,
  isSameDay,
  setHours,
  setMinutes,
  startOfDay,
  endOfDay,
  getHours,
  getMinutes,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Room, Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';


interface MyCalendarViewProps {
  onSlotClick?: (date: Date) => void;
}

export default function MyCalendarView({ onSlotClick }: MyCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const roomsUnsub = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room)).sort((a,b) => (a.name > b.name) ? 1 : -1);
      setRooms(roomsData);
    });

    const dayStart = startOfDay(selectedDate);
    const dayEnd = endOfDay(selectedDate);

    const meetingsQuery = query(
      collection(db, 'meetings'),
      where('startTime', '>=', dayStart),
      where('startTime', '<', dayEnd),
      orderBy('startTime')
    );
    const meetingsUnsub = onSnapshot(meetingsQuery, (snapshot) => {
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
      setIsLoading(false);
    });

    return () => {
        roomsUnsub();
        meetingsUnsub();
    }
  }, [selectedDate]);

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
    setCurrentDate(day);
  };
  
  const floors = [...new Set(rooms.map(room => room.location?.split(',')[0].trim()).filter(Boolean))].sort();

  const filteredRooms = rooms.filter(room => {
    if (activeFilter === 'All') return true;
    return room.location?.startsWith(activeFilter);
  });
  
  const hours = Array.from({ length: (19 - 8) * 2 + 1 }, (_, i) => {
    const hour = 8 + Math.floor(i / 2);
    const minute = (i % 2) * 30;
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  });

  const calculateTopPosition = () => {
    const hour = getHours(currentTime);
    const minutes = getMinutes(currentTime);
    const totalMinutes = (hour - 8) * 60 + minutes;
    const totalDayMinutes = (19-8) * 60;
    return (totalMinutes / totalDayMinutes) * 100;
  };
  
  const getMeetingForSlot = (hour: number, room?: Room) => {
      if (!room) return null;
      return meetings.find(meeting => {
          if(!meeting.room || !room.id || meeting.room.id !== room.id) return false;
          const startHour = getHours(new Date(meeting.startTime));
          const endHour = getHours(new Date(meeting.endTime));
          return hour >= startHour && hour < endHour;
      });
  }
  
  const handleTimeSlotClick = (hour: number) => {
    if (onSlotClick) {
      const newDate = setMinutes(setHours(selectedDate, hour), 0);
      onSlotClick(newDate);
    }
  }

  const handlePrevDay = () => {
    const newDate = addDays(selectedDate, -1);
    setSelectedDate(newDate);
    setCurrentDate(newDate);
  };

  const handleNextDay = () => {
    const newDate = addDays(selectedDate, 1);
    setSelectedDate(newDate);
    setCurrentDate(newDate);
  };

  return (
    <div className="flex flex-col h-full bg-card text-card-foreground rounded-lg shadow-soft overflow-hidden">
      <header className="p-4 border-b">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                 <h1 className="text-xl font-semibold">{format(selectedDate, 'MMMM d, yyyy')}</h1>
            </div>
             <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={handlePrevDay}>
                    <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" className="w-1/2" onClick={() => handleDateClick(new Date()) }>Today</Button>
                <Button variant="outline" size="icon" onClick={handleNextDay}>
                    <ChevronRight className="w-4 h-4" />
                </Button>
            </div>
        </div>
        
        <div className="mt-4">
           <ScrollArea className="w-full whitespace-nowrap">
            <Tabs defaultValue={activeFilter} onValueChange={setActiveFilter} className="w-full">
                <TabsList className="p-0 h-auto bg-transparent">
                <TabsTrigger value="All">All</TabsTrigger>
                {floors.map(floor => (
                    <TabsTrigger key={floor} value={floor as string}>
                    {floor}
                    </TabsTrigger>
                ))}
                </TabsList>
            </Tabs>
             <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </header>
      <div className="flex-1 overflow-auto relative" ref={timelineRef}>
        <div className="grid grid-cols-[auto_1fr] h-full">
          <div className="px-2 text-center">
            {hours.map(hour => (
              <div key={hour} className="h-20 relative flex justify-center items-center">
                <span className="text-xs text-muted-foreground">{hour}</span>
              </div>
            ))}
          </div>
          <div className="border-l relative grid" style={{ gridTemplateRows: `repeat(${hours.length}, 5rem)` }}>
            {isLoading ? (
                <div className="p-4"><Skeleton className="h-full w-full" /></div>
            ) : hours.map(time => {
               const hour = parseInt(time.split(':')[0]);
               const slotDate = setMinutes(setHours(selectedDate, hour), parseInt(time.split(':')[1] || '0'));
               if (filteredRooms.length === 0) {
                 return (
                    <div key={time} className="border-t p-2 flex items-center justify-center text-muted-foreground text-sm">
                      No rooms for this filter.
                    </div>
                 );
               }
               
               if (activeFilter !== 'All') {
                 const room = filteredRooms[0];
                 const meeting = room ? getMeetingForSlot(hour, room) : null;
                 if(meeting) {
                   const meetingStart = new Date(meeting.startTime);
                   const meetingEnd = new Date(meeting.endTime);
                   const duration = (meetingEnd.getTime() - meetingStart.getTime()) / (1000 * 60 * 60); 
                   
                   if (getHours(meetingStart) === hour && getMinutes(meetingStart) < 30) {
                      return (
                          <div key={time} className="border-t row-start-auto" style={{ gridRowEnd: `span ${Math.ceil(duration * 2)}`}}>
                             <div className="bg-red-500/80 rounded-lg m-2 p-2 text-white h-full">
                               <h3 className="font-semibold text-sm">{meeting.title}</h3>
                               <p className="text-xs">{room?.name} - {format(meetingStart, "HH:mm")}</p>
                             </div>
                          </div>
                      )
                   } else {
                      return null; 
                   }
                 }
                 return (
                  <div key={time} className="border-t cursor-pointer hover:bg-accent group p-2 flex items-center" onClick={() => onSlotClick?.(slotDate)}>
                      <div className="flex items-center text-sm text-muted-foreground">
                          <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                          {room ? `${room.name} available` : 'No room'}
                          <Clock className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100"/>
                      </div>
                  </div>
                 )
               } else { // activeFilter is 'All'
                  const availableRooms = filteredRooms.filter(room => !getMeetingForSlot(hour, room));
                  return (
                     <div key={time} className="border-t cursor-pointer hover:bg-accent group p-2 flex items-center" onClick={() => onSlotClick?.(slotDate)}>
                       <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                         {availableRooms.map(room => (
                           <div key={room.id} className="flex items-center">
                             <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                             <span>{room.name}</span>
                           </div>
                         ))}
                         {availableRooms.length === 0 && (
                            <div className="flex items-center">
                                <span className="w-2 h-2 rounded-full bg-red-500 mr-2"></span>
                                <span>All rooms booked</span>
                            </div>
                         )}
                       </div>
                       <Clock className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100"/>
                    </div>
                  )
               }
            })}
            
            {isSameDay(currentTime, selectedDate) && getHours(currentTime) >= 8 && getHours(currentTime) < 23 &&(
              <div className="absolute left-0 w-full" style={{ top: `${calculateTopPosition()}%` }}>
                <div className="flex items-center">
                  <div className="w-2 h-2 rounded-full bg-red-500 -ml-1 z-10"></div>
                  <div className="w-full h-0.5 bg-red-500"></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
