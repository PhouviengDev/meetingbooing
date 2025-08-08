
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
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea, ScrollBar } from './ui/scroll-area';

interface MicrosoftCalendarViewProps {
  onSlotClick?: (date: Date, roomId?: string) => void;
}

export default function MicrosoftCalendarView({ onSlotClick }: MicrosoftCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const timelineRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState('Day');

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  const weekDays = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 1 }),
    end: endOfWeek(currentDate, { weekStartsOn: 1 }),
  });

  const handlePrevWeek = () => {
    setCurrentDate(prev => addDays(prev, -7));
  };

  const handleNextWeek = () => {
    setCurrentDate(prev => addDays(prev, 7));
  };

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
    setCurrentDate(day);
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);

  const calculateTopPosition = () => {
    const startOfSelectedDay = startOfDay(selectedDate);
    if (!isSameDay(currentTime, startOfSelectedDay)) return -1;
    const hour = currentTime.getHours();
    const minutes = currentTime.getMinutes();
    return ((hour * 60) + minutes) / (24 * 60) * 100;
  };

  const handleTimeSlotClick = (hour: number) => {
    if (onSlotClick) {
      const newDate = setMinutes(setHours(selectedDate, hour), 0);
      onSlotClick(newDate);
    }
  }

  return (
    <div className="flex flex-col h-full bg-background rounded-lg shadow-soft overflow-hidden">
      <header className="p-4 border-b">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                 <h1 className="text-xl font-semibold">{format(selectedDate, 'MMMM yyyy')}</h1>
                 <Button variant="outline" size="sm" onClick={() => handleDateClick(new Date())}>Today</Button>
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
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex space-x-2 justify-center">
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
             <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <Button variant="ghost" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </header>
      <div className="flex-1 overflow-auto relative" ref={timelineRef}>
        <div className="grid grid-cols-[auto_1fr] h-full">
          <div className="pr-2 text-right">
            {hours.map(hour => (
              <div key={hour} className="h-16 -mt-3.5 relative">
                <span className="text-xs text-muted-foreground">{format(setHours(new Date(), hour), 'ha')}</span>
              </div>
            ))}
          </div>
          <div className="border-l relative">
            {hours.map(hour => (
              <div key={hour} className="h-16 border-t cursor-pointer hover:bg-accent" onClick={() => handleTimeSlotClick(hour)}></div>
            ))}
            {isSameDay(currentTime, selectedDate) && (
              <div className="absolute left-0 w-full" style={{ top: `${calculateTopPosition()}%` }}>
                <div className="flex items-center">
                  <div className="w-2 h-2 rounded-full bg-primary -ml-1 z-10"></div>
                  <div className="w-full h-0.5 bg-primary"></div>
                </div>
                 <Badge variant="default" className="absolute -mt-3 ml-2 text-[10px] py-0 px-1">{format(currentTime, 'HH:mm')}</Badge>
              </div>
            )}
            {/* Example Event */}
            <Card className="absolute w-[calc(100%-1rem)] ml-2 p-2 bg-primary/10 border-l-4 border-primary" style={{ top: 'calc(14 * 4rem)', height: '4rem' }}>
                <h3 className="font-semibold text-sm text-primary">Team Sync</h3>
                <p className="text-xs text-muted-foreground">14:00 - 15:00</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
