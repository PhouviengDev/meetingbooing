
"use client";

import React, { useState } from 'react';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, getDay, isSameDay } from 'date-fns';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, List, View } from 'lucide-react';
import { Badge } from './ui/badge';
import type { Meeting } from '@/lib/types';
import { mockMeetings } from './meeting-list'; // Using mock data for now
import { ScrollArea, ScrollBar } from './ui/scroll-area';

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 7, 6));

  const week = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 1 }), // Monday
    end: endOfWeek(currentDate, { weekStartsOn: 1 }),
  });

  const timeSlots = Array.from({ length: 12 }, (_, i) => `${8 + i}:00`);

  const getMeetingForSlot = (day: Date, time: string) => {
    return mockMeetings.find(meeting => {
      const meetingDate = new Date(meeting.startTime);
      const meetingHour = meetingDate.getHours();
      const slotHour = parseInt(time.split(':')[0]);
      return isSameDay(meetingDate, day) && meetingHour === slotHour;
    });
  };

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
      <ScrollArea className="flex-1 -mx-6">
        <div className="grid grid-cols-[auto_1fr] border-t lg:border-t-0 rounded-lg min-w-[700px] px-6">
          {/* Time column */}
          <div className="grid border-r">
            <div className="p-2 text-sm text-muted-foreground border-b flex items-center justify-center h-[77px]"></div>
            {timeSlots.map(time => (
              <div key={time} className="p-2 text-sm text-muted-foreground text-right border-b h-20 flex items-center justify-end pr-4">
                {time}
              </div>
            ))}
          </div>
          {/* Days columns */}
          <div className="grid grid-cols-7">
            {week.map(day => (
              <div key={day.toString()} className="border-r last:border-r-0">
                <div className="p-2 text-center border-b h-[77px]">
                  <p className="text-sm font-medium">{format(day, 'E')}</p>
                  <p className="text-2xl font-semibold">{format(day, 'd')}</p>
                </div>
                <div className="grid grid-rows-12">
                  {timeSlots.map(time => {
                    const meeting = getMeetingForSlot(day, time);
                    return (
                      <div key={time} className="h-20 border-b relative p-1">
                        {meeting && (
                          <div className="bg-background border rounded-lg p-2 text-xs absolute w-[calc(100%-0.5rem)] z-10">
                            <Badge className="mb-1">{meeting.title}</Badge>
                            <p className="text-muted-foreground">{meeting.room.name}</p>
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
