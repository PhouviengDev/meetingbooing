
"use client";

import React, { useState, useEffect } from 'react';
import { format, addDays, setHours, setMinutes, isSameDay, getMinutes, getHours, startOfDay, addMinutes, differenceInMinutes } from 'date-fns';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon, Users, Mic, User, MapPin, FileText } from 'lucide-react';
import { Badge } from './ui/badge';
import type { Meeting, Room } from '@/lib/types';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from './ui/skeleton';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

interface CalendarViewProps {
  onSlotClick?: (date: Date, roomId?: string) => void;
}

export default function CalendarView({ onSlotClick }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isRoomsLoading, setIsRoomsLoading] = useState(true);
  const [isMeetingsLoading, setIsMeetingsLoading] = useState(true);
  
  const [unsubscribeRooms, setUnsubscribeRooms] = useState<(() => void) | null>(null);
  const [unsubscribeMeetings, setUnsubscribeMeetings] = useState<(() => void) | null>(null);


  useEffect(() => {
    
    if (unsubscribeRooms) {
      unsubscribeRooms();
    }
    if (unsubscribeMeetings) {
        unsubscribeMeetings();
    }

    const roomsQuery = query(collection(db, 'rooms'));
    const newUnsubscribeRooms = onSnapshot(roomsQuery, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      
      const sortedRooms = roomsData.sort((a, b) => {
        const floorA = parseInt(a.location?.match(/Floor (\d+)/)?.[1] || '0');
        const floorB = parseInt(b.location?.match(/Floor (\d+)/)?.[1] || '0');
        
        if(floorA !== floorB) {
            return floorA - floorB;
        }
        
        // If floors are the same, sort by room name
        return a.name.localeCompare(b.name);
      });

      setRooms(sortedRooms);
      setIsRoomsLoading(false);
    });
    setUnsubscribeRooms(() => newUnsubscribeRooms);


    setIsMeetingsLoading(true); // Start loading meetings when date changes
    const dayStart = startOfDay(currentDate);
    const dayEnd = addDays(dayStart, 1);

    const meetingsQuery = query(
      collection(db, 'meetings'),
      where('startTime', '>=', dayStart),
      where('startTime', '<', dayEnd),
      orderBy('startTime')
    );

    const newUnsubscribeMeetings = onSnapshot(meetingsQuery, (snapshot) => {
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
      setIsMeetingsLoading(false); // Finish loading meetings
    });
    
    setUnsubscribeMeetings(() => newUnsubscribeMeetings);


    return () => {
      if (newUnsubscribeRooms) newUnsubscribeRooms();
      if (newUnsubscribeMeetings) newUnsubscribeMeetings();
    }
  }, [currentDate]);

  const timeSlots = Array.from({ length: (19 - 8) * 2 + 1 }, (_, i) => {
    const hour = 8 + Math.floor(i / 2);
    const minute = (i % 2) * 30;
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  });

  const getMeetingForSlot = (room: Room, time: string) => {
    const slotHour = parseInt(time.split(':')[0]);
    const slotMinute = parseInt(time.split(':')[1] || '0');
    
    const slotStartDateTime = setMinutes(setHours(currentDate, slotHour), slotMinute);
    const slotEndDateTime = addMinutes(slotStartDateTime, 30);

    return meetings.find(meeting => {
      if (meeting.room.id !== room.id) return false;

      const meetingStartTime = new Date(meeting.startTime);
      const meetingEndTime = new Date(meeting.endTime);
      
      const hasOverlap = meetingStartTime < slotEndDateTime && meetingEndTime > slotStartDateTime;

      return isSameDay(meetingStartTime, currentDate) && hasOverlap;
    });
  };
  
  const getMeetingDisplayInfo = (room: Room, time: string) => {
      const meeting = getMeetingForSlot(room, time);
      if (!meeting) return { isStart: false, meeting: null };
      
      const meetingStartTime = new Date(meeting.startTime);
      const slotHour = parseInt(time.split(':')[0]);
      const slotMinutes = parseInt(time.split(':')[1] || '0');
      
      const meetingStartHour = getHours(meetingStartTime);
      const meetingStartMinutes = getMinutes(meetingStartTime);

      const isStart = meetingStartHour === slotHour && Math.floor(meetingStartMinutes / 30) === Math.floor(slotMinutes / 30);

      return { isStart, meeting };
  };

  const handleSlotClick = (room: Room, time: string) => {
    const meeting = getMeetingForSlot(room, time);
    if(meeting) return; 

    if (onSlotClick) {
      const hour = parseInt(time.split(':')[0]);
      const minute = parseInt(time.split(':')[1] || '0');
      const selectedDate = setMinutes(setHours(currentDate, hour), minute);
      onSlotClick(selectedDate, room.id);
    }
  }
  
  const calculateMeetingDurationInSlots = (meeting: Meeting) => {
      const startTime = new Date(meeting.startTime);
      const endTime = new Date(meeting.endTime);
      const durationInMinutes = differenceInMinutes(endTime, startTime);
      return Math.max(1, Math.ceil(durationInMinutes / 30));
  }

  const isLoading = isRoomsLoading || isMeetingsLoading;

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full">
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4">
          <div>
            <h1 className="text-2xl font-bold">Room Schedule</h1>
          </div>
          <div className="flex w-full md:w-auto items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, -1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full sm:w-auto justify-start text-left font-normal",
                      !currentDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {currentDate ? format(currentDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={currentDate}
                    onSelect={(date) => date && setCurrentDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>
        <ScrollArea className="flex-1">
          <div className="border-t rounded-lg bg-card">
            {/* Header Row */}
            <div className="grid grid-cols-[8rem_1fr] border-b sticky top-0 bg-card z-10">
              <div className="p-3 font-semibold text-muted-foreground border-r flex items-center justify-center">
                <Clock className="w-4 h-4 mr-2"/> Time
              </div>
              <div className="grid" style={{ gridTemplateColumns: `repeat(${rooms.length || 1}, minmax(4rem, 1fr))` }}>
                {isRoomsLoading ? (
                  Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-12 w-full border-r" />)
                ) : (
                  rooms.map(room => (
                    <div key={room.id} className="p-2 text-sm font-semibold text-center border-r truncate">
                      {room.location || room.name}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Time Slot Rows */}
            {timeSlots.map(time => (
              <div key={time} className="grid grid-cols-[8rem_1fr] border-b items-stretch">
                <div className="p-3 text-sm text-foreground text-center border-r flex items-center justify-center">
                  {format(setMinutes(setHours(new Date(), parseInt(time.split(':')[0])), parseInt(time.split(':')[1] || '0')), 'p')}
                </div>
                <div className="grid" style={{ gridTemplateColumns: `repeat(${rooms.length || 1}, minmax(4rem, 1fr))` }}>
                  {isLoading ? (
                      Array.from({length: rooms.length || 4}).map((_, i) => (
                          <div key={i} className="border-r p-1 h-12"><Skeleton className="h-full w-full" /></div>
                      ))
                  ) : (
                      rooms.map(room => {
                        const { isStart, meeting } = getMeetingDisplayInfo(room, time);
                        const meetingInSlot = getMeetingForSlot(room, time);

                        if (meetingInSlot && !isStart) {
                          return null; 
                        }
                        
                        const durationInSlots = isStart && meetingInSlot ? calculateMeetingDurationInSlots(meetingInSlot) : 1;
                        
                        const isClickable = !meetingInSlot;
                        
                        const cellContent = (
                          <div 
                            key={`${room.id}-${time}`} 
                            className={cn("border-r relative p-1", isClickable && "cursor-pointer hover:bg-accent")}
                            onClick={() => handleSlotClick(room, time)}
                            style={{ gridRowEnd: `span ${durationInSlots}`, gridRowStart: isStart ? '1' : 'auto', height: isStart ? `${durationInSlots * 3}rem` : '3rem' }}
                          >
                            {isStart && meetingInSlot && (
                              <div className="bg-primary/10 border-l-4 border-primary rounded-md p-2 text-xs h-full flex flex-col justify-center">
                                <Badge className="mb-1 text-[10px] px-1 py-0 w-fit">{meetingInSlot.title}</Badge>
                                <p className="text-muted-foreground text-xs truncate">
                                  {meetingInSlot.room.location}
                                </p>
                                <p className="text-muted-foreground text-xs truncate">
                                    {format(new Date(meetingInSlot.startTime), 'p')} - {format(new Date(meetingInSlot.endTime), 'p')}
                                </p>
                              </div>
                            )}
                          </div>
                        );

                        if (meetingInSlot) {
                           const displayedAttendees = meetingInSlot.attendees.slice(0, 3);
                           const remainingAttendees = meetingInSlot.attendees.length > 3 ? meetingInSlot.attendees.length - 3 : 0;
                          return (
                            <Tooltip key={`${room.id}-${time}-tooltip`}>
                              <TooltipTrigger asChild>{cellContent}</TooltipTrigger>
                              <TooltipContent className="p-3 max-w-xs w-full">
                                <h4 className="font-bold text-base mb-2">{meetingInSlot.title}</h4>
                                <div className="space-y-3 text-sm">
                                   <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-muted-foreground" />
                                    <span>{meetingInSlot.room.name} ({meetingInSlot.room.location})</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                    <span>{format(new Date(meetingInSlot.startTime), 'p')} - {format(new Date(meetingInSlot.endTime), 'p')}</span>
                                  </div>
                                   {meetingInSlot.description && (
                                    <div className="flex items-start gap-2">
                                      <FileText className="w-4 h-4 text-muted-foreground mt-0.5" />
                                      <p className="text-muted-foreground break-words text-justify">{meetingInSlot.description}</p>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <Mic className="w-4 h-4 text-muted-foreground" />
                                    <span>Presenter: {meetingInSlot.presenter.name}</span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                      <Users className="w-4 h-4 text-muted-foreground mt-0.5" />
                                      <div className="flex flex-wrap gap-1">
                                          {displayedAttendees.map((attendee, index) => (
                                              <Tooltip key={index}>
                                                  <TooltipTrigger>
                                                    <Avatar className="h-6 w-6 border-2 border-card">
                                                    <AvatarImage src={attendee.avatarUrl} alt={attendee.name}/>
                                                    <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                  </TooltipTrigger>
                                                  <TooltipContent>
                                                    <p>{attendee.name}</p>
                                                  </TooltipContent>
                                              </Tooltip>
                                          ))}
                                          {remainingAttendees > 0 && (
                                              <Avatar className="h-6 w-6 border-2 border-card">
                                              <AvatarFallback>+{remainingAttendees}</AvatarFallback>
                                              </Avatar>
                                          )}
                                      </div>
                                  </div>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          );
                        }

                        return cellContent;
                      })
                  )}
                </div>
              </div>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </TooltipProvider>
  );
}
