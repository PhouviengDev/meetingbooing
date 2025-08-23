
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
  differenceInMinutes,
  addMinutes,
  isBefore,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, Ban } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Room, Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import type { User as FirebaseUser } from 'firebase/auth';

interface MyCalendarViewProps {
  onSlotClick?: (date: Date, roomId?: string) => void;
  user: FirebaseUser | null;
}

const meetingTypeTranslations: { [key: string]: string } = {
  "Chairman Committee": "ຄະນະປະທານ",
  "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
  "Director Committee": "ຄະນະຜູ້ອຳນວຍການ",
  "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const meetingStatusTranslations: { [key: string]: string } = {
  scheduled: "ຈອງແລ້ວ",
  cancelled: "ຍົກເລີກ",
  completed: "ສຳເລັດ",
};

export default function MyCalendarView({ onSlotClick, user }: MyCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const { toast } = useToast();
  
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) {
        setIsLoading(false);
        return;
    }
    setIsLoading(true);

    const roomsQuery = query(collection(db, 'rooms'));
    const roomsUnsub = onSnapshot(roomsQuery, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room))
        .filter(room => room.location?.toLowerCase() !== 'online location')
        .sort((a,b) => (a.name > b.name) ? 1 : -1);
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
          startTime: data.startTime?.toDate ? data.startTime.toDate().toISOString() : new Date(data.startTime).toISOString(),
          endTime: data.endTime?.toDate ? data.endTime.toDate().toISOString() : new Date(data.endTime).toISOString(),
        } as Meeting;
      });
      setMeetings(meetingsData);
      setIsLoading(false);
    });

    return () => {
        roomsUnsub();
        meetingsUnsub();
    };
  }, [selectedDate, user]);

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
    setCurrentDate(day);
  };
  
  const floors = [...new Set(rooms.map(room => room.location?.split(',')[0].trim()).filter(Boolean))].sort().filter(floor => floor.toLowerCase() !== 'online');

  const filteredRooms = rooms.filter(room => {
    if (activeFilter === 'All') return true;
    return room.location?.startsWith(activeFilter);
  });
  
  const timeSlots = Array.from({ length: (19 - 8) * 2 }, (_, i) => {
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

  const getMeetingForSlot = (room: Room, time: string) => {
    const slotHour = parseInt(time.split(':')[0]);
    const slotMinute = parseInt(time.split(':')[1] || '0');
    
    const slotStartDateTime = setMinutes(setHours(selectedDate, slotHour), slotMinute);
    const slotEndDateTime = addMinutes(slotStartDateTime, 30);

    return meetings.find(meeting => {
      if (meeting.room.id !== room.id) return false;
      const meetingStartTime = new Date(meeting.startTime);
      const meetingEndTime = new Date(meeting.endTime);
      const hasOverlap = meetingStartTime < slotEndDateTime && meetingEndTime > slotStartDateTime;
      return isSameDay(meetingStartTime, selectedDate) && hasOverlap;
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

  const calculateMeetingDurationInSlots = (meeting: Meeting) => {
    const startTime = new Date(meeting.startTime);
    const endTime = new Date(meeting.endTime);
    const durationInMinutes = differenceInMinutes(endTime, startTime);
    return Math.max(1, Math.ceil(durationInMinutes / 30));
  }

  const checkAndHandleSlotClick = (newDate: Date, roomId?: string) => {
     if (isBefore(newDate, new Date())) {
        toast({
            variant: "destructive",
            title: "ເວລາບໍ່ຖືກຕ້ອງ",
            description: "ບໍ່ສາມາດຈອງຫ້ອງປະຊຸມໃນເວລາທີ່ຜ່ານໄປແລ້ວ.",
        });
        return;
    }
    if (onSlotClick) {
        onSlotClick(newDate, roomId);
    }
  }

  const handleTimeSlotClick = (room: Room, time: string) => {
    const existingMeeting = getMeetingForSlot(room, time);
    // Prevent clicking on booked slots (non-cancelled meetings)
    if (existingMeeting && existingMeeting.status !== 'cancelled') {
      return;
    }
    
    const hour = parseInt(time.split(':')[0]);
    const minute = parseInt(time.split(':')[1] || '0');
    const newDate = setMinutes(setHours(selectedDate, hour), minute);
    checkAndHandleSlotClick(newDate, room.id);
  };

  const handleAllSlotClick = (time: string, roomId?: string) => {
    const slotDateTime = setMinutes(setHours(selectedDate, parseInt(time.split(':')[0])), parseInt(time.split(':')[1]));
    const isPast = isBefore(slotDateTime, new Date());
    if (isPast) return;
    
    if(!roomId){
        const availableRooms = rooms.filter(room => {
            const meeting = getMeetingForSlot(room, time);
            return !meeting || meeting.status === 'cancelled';
        });
        
        if (availableRooms.length === 0) {
           toast({
            variant: "destructive",
            title: "No Rooms Available",
            description: "All rooms are booked at this time.",
          });
          return;
        }
    }


    const hour = parseInt(time.split(':')[0]);
    const minute = parseInt(time.split(':')[1] || '0');
    const newDate = setMinutes(setHours(selectedDate, hour), minute);
    checkAndHandleSlotClick(newDate, roomId);
  };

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
  
  const gridTemplateColumns = activeFilter === 'All' ? `minmax(4rem, 1fr)` : `repeat(${filteredRooms.length || 1}, minmax(8rem, 1fr))`;

  return (
    <TooltipProvider>
        <div className="flex flex-col h-full bg-card text-card-foreground rounded-lg shadow-soft overflow-hidden">
        <header className="p-4 border-b flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-sm font-semibold whitespace-nowrap">{format(selectedDate, 'MMMM d, yyyy')}</h1>
            <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePrevDay}>
                <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" className="h-8 px-3" onClick={() => handleDateClick(new Date())}>Today</Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNextDay}>
                <ChevronRight className="w-4 h-4" />
            </Button>
            </div>
        </header>
        <div className="p-4 border-b">
            <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex justify-center">
                <Tabs defaultValue={activeFilter} onValueChange={setActiveFilter} className="w-auto">
                    <TabsList className="p-0 h-auto bg-transparent space-x-1">
                    <TabsTrigger value="All" className="rounded-full data-[state=active]:bg-green-100 data-[state=active]:text-green-700 data-[state=inactive]:bg-gray-100 data-[state=inactive]:text-gray-500 px-3 py-1 sm:px-4">ທຸກຊັ້ນ</TabsTrigger>
                    {floors.map(floor => (
                        <TabsTrigger key={floor} value={floor as string} className="rounded-full data-[state=active]:bg-green-100 data-[state=active]:text-green-700 data-[state=inactive]:bg-gray-100 data-[state=inactive]:text-gray-500 px-3 py-1 sm:px-4">
                        {floor}
                        </TabsTrigger>
                    ))}
                    </TabsList>
                </Tabs>
                </div>
            <ScrollBar orientation="horizontal" />
            </ScrollArea>
        </div>
        <div className="flex-1 overflow-auto relative" ref={timelineRef}>
            <div className="grid grid-cols-[auto_1fr] h-full">
            {/* Time Column */}
            <div className="px-2 text-center border-r">
                {timeSlots.map(time => (
                <div key={time} className="h-16 relative flex justify-center items-center">
                    <span className="text-xs text-muted-foreground">{time}</span>
                </div>
                ))}
            </div>

            <div className="relative">
                {/* Rooms Header */}
                <div className="grid border-b sticky top-0 bg-card z-10" style={{ gridTemplateColumns }}>
                    {activeFilter !== 'All' ? (
                    filteredRooms.map(room => (
                        <div key={room.id} className="p-2 text-sm font-semibold text-center border-r truncate">{room.name}</div>
                    ))
                    ) : (
                    <div className="p-2 text-sm font-semibold text-center truncate">ທຸກຫ້ອງ</div>
                    )}
                </div>

                {/* Main Grid */}
                <div className="grid" style={{ gridTemplateColumns, gridTemplateRows: `repeat(${timeSlots.length}, auto)` }}>
                {isLoading ? (
                    <div className="p-4 col-span-full row-span-full"><Skeleton className="h-full w-full" /></div>
                ) : (
                    timeSlots.flatMap((time, timeIndex) => 
                    activeFilter !== 'All' ?
                    (filteredRooms.map((room, roomIndex) => {
                        const slotDateTime = setMinutes(setHours(selectedDate, parseInt(time.split(':')[0])), parseInt(time.split(':')[1]));
                        const isPast = isBefore(slotDateTime, new Date());
                        const { isStart, meeting } = getMeetingDisplayInfo(room, time);
                        const meetingInSlot = getMeetingForSlot(room, time);

                        if (meetingInSlot && !isStart && meetingInSlot.status !== 'cancelled') return null;
                        
                        const durationInSlots = isStart && meetingInSlot && meetingInSlot.status !== 'cancelled' ? calculateMeetingDurationInSlots(meetingInSlot) : 1;
                        
                        // Check if slot is booked (non-cancelled meeting)
                        const isBooked = meetingInSlot && meetingInSlot.status !== 'cancelled';
                        const isDisabled = isPast || isBooked;

                        const gridRowStart = timeIndex + 1;
                        const gridColumnStart = roomIndex + 1;

                        return (
                        <div 
                            key={`${room.id}-${time}`} 
                            className={cn(
                            "border-r border-t relative p-1 min-h-[4rem]",
                             !isDisabled && "cursor-pointer hover:bg-accent group",
                             isDisabled && "bg-muted/50 cursor-not-allowed",
                             isBooked && "bg-primary/10"
                            )}
                            onClick={() => {
                                if (!isDisabled) {
                                    handleTimeSlotClick(room, time)
                                }
                            }}
                            style={{ 
                                gridRow: `${gridRowStart} / span ${durationInSlots}`,
                                gridColumn: `${gridColumnStart} / span 1`,
                            }}
                        >
                            {isStart && meetingInSlot && meetingInSlot.status !== 'cancelled' ? (
                            <div className="bg-primary/20 border-l-4 border-primary rounded-md p-2 text-xs h-full flex flex-col justify-center">
                                <Badge className="mb-1 text-[10px] px-1 py-0 w-fit">{meetingInSlot.title}</Badge>
                                <p className="text-muted-foreground text-xs truncate">
                                    {format(new Date(meetingInSlot.startTime), 'p')} - {format(new Date(meetingInSlot.endTime), 'p')}
                                </p>
                            </div>
                            ) : !isDisabled ? (
                            <div className="flex items-center text-sm text-muted-foreground h-full justify-center">
                                <Clock className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100"/>
                            </div>
                            ) : isPast ? (
                                <div className="flex items-center text-sm text-muted-foreground/50 h-full justify-center">
                                <Ban className="w-4 h-4 ml-auto"/>
                            </div>
                            ) : isBooked ? (
                                <div className="flex items-center text-sm text-muted-foreground/50 h-full justify-center">
                                <Ban className="w-4 h-4 ml-auto"/>
                            </div>
                            ) : null}
                        </div>
                        )
                    }))
                    :
                    (
                        (() => {
                            const slotDateTime = setMinutes(setHours(selectedDate, parseInt(time.split(':')[0])), parseInt(time.split(':')[1]));
                            const isPast = isBefore(slotDateTime, new Date());
                            const availableRooms = rooms.filter(room => {
                                const meeting = getMeetingForSlot(room, time);
                                return !meeting || meeting.status === 'cancelled';
                            });
                            const isAllBooked = availableRooms.length === 0;
                            const isDisabled = isPast || isAllBooked;

                            const bookedMeetings = meetings.filter(meeting => {
                                const meetingStartTime = new Date(meeting.startTime);
                                const slotHour = parseInt(time.split(':')[0]);
                                const slotMinutes = parseInt(time.split(':')[1] || '0');
                                const meetingStartHour = getHours(meetingStartTime);
                                const meetingStartMinutes = getMinutes(meetingStartTime);
                                const isStart = meetingStartHour === slotHour && Math.floor(meetingStartMinutes / 30) === Math.floor(slotMinutes / 30);
                                return isStart && meeting.status !== 'cancelled';
                            });
                            
                            return (
                            <div 
                                key={time} 
                                className={cn(
                                "border-t group p-2 flex items-center flex-wrap gap-2 min-h-[4rem]", 
                                isPast || isAllBooked
                                    ? 'bg-muted/50 cursor-not-allowed'
                                    : 'bg-green-50'
                                )}
                                >
                                {isAllBooked ? (
                                    <div className="text-red-600 text-sm font-medium">All rooms booked</div>
                                ) : (
                                    <>
                                    {availableRooms.map(room => (
                                        <Badge 
                                            key={room.id} 
                                            variant="outline" 
                                            className="bg-white border-green-300 text-green-800 cursor-pointer hover:bg-green-200"
                                            onClick={() => {
                                                if(!isPast){
                                                    handleAllSlotClick(time, room.id)
                                                }
                                            }}
                                        >
                                            {`${room.name} (${room.location})`}
                                        </Badge>
                                    ))}
                                    {bookedMeetings.map(meeting => (
                                        <Tooltip key={meeting.id}>
                                            <TooltipTrigger>
                                                <Badge variant="destructive" className="bg-red-200 text-red-800 border-red-300">
                                                    {`${meeting.room.name} (${meeting.room.location})`}
                                                </Badge>
                                            </TooltipTrigger>
                                            <TooltipContent className="max-w-xs break-words">
                                                <div className="space-y-1 p-1">
                                                    <p className="font-semibold">{meetingTypeTranslations[meeting.title] || meeting.title}</p>
                                                    {meeting.description && <p className="text-sm text-muted-foreground">ລາຍລະອຽດ: {meeting.description}</p>}
                                                    <p className="text-sm text-muted-foreground">
                                                        ເວລາເລີ່ມ: {format(new Date(meeting.startTime), 'HH:mm')}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                        ເວລາສິ້ນສຸດ: {format(new Date(meeting.endTime), 'HH:mm')}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                    ສະຖານະ: <span className="capitalize">{meetingStatusTranslations[meeting.status || 'scheduled'] || meeting.status}</span>
                                                    </p>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    ))}
                                    </>
                                )}
                                {rooms.length === 0 && !isLoading && (
                                    <div className="flex items-center justify-center text-muted-foreground text-sm">
                                        No rooms found.
                                    </div>
                                )}
                            </div>
                            )
                        })()
                    )
                    )
                )}
                </div>

                {isSameDay(currentTime, selectedDate) && getHours(currentTime) >= 8 && getHours(currentTime) < 19 &&(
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
    </TooltipProvider>
  );
}
