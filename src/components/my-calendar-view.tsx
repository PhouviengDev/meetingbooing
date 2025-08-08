
"use client";

import React, { useState, useEffect, useRef } from 'react';
import {
  eachDayOfInterval,
  endOfWeek,
  format,
  isToday,
  startOfWeek,
  addDays,
  isSameDay,
  setHours,
  setMinutes,
  startOfDay,
  endOfDay,
  getHours,
  getMinutes,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Room, Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';


interface MyCalendarViewProps {
  onSlotClick?: (date: Date) => void;
}

export default function MyCalendarView({ onSlotClick }: MyCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [view, setView] = useState('Day');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All Rooms');
  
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

  const weekDays = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 0 }), // Sunday as start of week
    end: endOfWeek(currentDate, { weekStartsOn: 0 }),
  });

  const handlePrevWeek = () => {
    setCurrentDate(prev => addDays(prev, -7));
  };

  const handleNextWeek = () => {
    setCurrentDate(prev => addDays(prev, 7));
  };

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
  };
  
  const floors = [...new Set(rooms.map(room => room.location?.split(',')[0].trim()).filter(Boolean))].sort();

  const filteredRooms = rooms.filter(room => {
    if (activeFilter === 'All Rooms') return true;
    return room.location?.startsWith(activeFilter);
  });
  
  const hours = Array.from({ length: 18 }, (_, i) => i + 8); // 8 AM to 11 PM

  const calculateTopPosition = () => {
    const hour = getHours(currentTime);
    const minutes = getMinutes(currentTime);
    const totalMinutes = (hour - 8) * 60 + minutes;
    const totalDayMinutes = (23-8) * 60;
    return (totalMinutes / totalDayMinutes) * 100;
  };
  
  const getMeetingForSlot = (hour: number, room: Room) => {
      return meetings.find(meeting => {
          if(!meeting.room || meeting.room.id !== room.id) return false;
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

  return (
    <div className="flex flex-col h-full bg-card text-card-foreground rounded-lg shadow-soft overflow-hidden">
      <header className="p-4 border-b">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                 <h1 className="text-xl font-semibold">{format(selectedDate, 'MMMM yyyy')}</h1>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
                <Button size="sm" variant={view === 'Agenda' ? 'default' : 'ghost'} onClick={() => setView('Agenda')}>Agenda</Button>
                <Button size="sm" variant={view === 'Day' ? 'default' : 'ghost'} onClick={() => setView('Day')}>Day</Button>
            </div>
        </div>
        <div className="flex items-center justify-between mt-4">
          <Button variant="ghost" size="icon" onClick={handlePrevWeek}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
            <div className="flex w-full justify-around">
              {weekDays.map(day => (
                <div key={day.toString()} className="text-center flex-shrink-0">
                  <p className="text-xs text-muted-foreground">{format(day, 'EEE')}</p>
                  <Button
                    variant={isSameDay(day, selectedDate) ? 'default' : 'ghost'}
                    size="icon"
                    className={cn("w-10 h-10 rounded-full", isToday(day) && !isSameDay(day, selectedDate) && "text-primary")}
                    onClick={() => handleDateClick(day)}
                  >
                    {format(day, 'd')}
                  </Button>
                </div>
              ))}
            </div>
          <Button variant="ghost" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
        <div className="mt-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-md font-semibold">Meeting Rooms</h2>
          </div>
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex items-center gap-2">
              <Button size="sm" variant={activeFilter === 'All Rooms' ? 'default' : 'outline'} onClick={() => setActiveFilter('All Rooms')}>All Rooms</Button>
              {floors.map(floor => (
                <Button key={floor} size="sm" variant={activeFilter === floor ? 'default' : 'outline'} onClick={() => setActiveFilter(floor as string)}>
                  <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>{floor}
                </Button>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </header>
      <div className="flex-1 overflow-auto relative" ref={timelineRef}>
        <div className="grid grid-cols-[auto_1fr] h-full">
          <div className="pr-2 text-right">
            {hours.map(hour => (
              <div key={hour} className="h-20 -mt-2.5 relative flex justify-end items-start">
                <span className="text-xs text-muted-foreground pt-1">{format(setHours(new Date(), hour), 'HH:mm')}</span>
              </div>
            ))}
          </div>
          <div className="border-l relative grid" style={{ gridTemplateRows: `repeat(${hours.length}, 5rem)` }}>
            {isLoading ? (
                <div className="p-4"><Skeleton className="h-full w-full" /></div>
            ) : hours.map(hour => {
               const slotDate = setMinutes(setHours(selectedDate, hour), 0);
               const meeting = filteredRooms.length > 0 ? getMeetingForSlot(hour, filteredRooms[0]) : null; // Simplified for one column
               
               if(meeting) {
                 const meetingStart = new Date(meeting.startTime);
                 const meetingEnd = new Date(meeting.endTime);
                 const duration = (meetingEnd.getTime() - meetingStart.getTime()) / (1000 * 60 * 60); // in hours
                 
                 if (getHours(meetingStart) === hour) {
                    return (
                        <div key={hour} className="border-t row-start-auto" style={{ gridRowEnd: `span ${Math.ceil(duration)}`}}>
                           <div className="bg-red-500/80 rounded-lg m-2 p-2 text-white h-full">
                             <h3 className="font-semibold text-sm">{meeting.title}</h3>
                             <p className="text-xs">{meeting.room.name} - {format(meetingStart, "HH:mm")}</p>
                           </div>
                        </div>
                    )
                 } else {
                    return null; // Don't render a slot if a meeting is ongoing
                 }
               }

               return (
                <div key={hour} className="border-t cursor-pointer hover:bg-accent group p-2" onClick={() => onSlotClick?.(slotDate)}>
                    <div className="flex items-center text-sm text-muted-foreground">
                        <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                        {filteredRooms.length > 0 ? `${filteredRooms[0].name} available` : 'No rooms'}
                        <Clock className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100"/>
                    </div>
                </div>
               )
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

    