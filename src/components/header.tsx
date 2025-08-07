
"use client";

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { SidebarTrigger, useSidebar } from './ui/sidebar';
import { Button } from './ui/button';
import { Plus } from 'lucide-react';

export default function Header({ onBookMeetingClick, showBookMeetingButton = true }: { onBookMeetingClick: () => void, showBookMeetingButton?: boolean }) {
  const [greeting, setGreeting] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const { isMobile } = useSidebar();

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good Morning');
    } else if (hour < 18) {
      setGreeting('Good Afternoon');
    } else {
      setGreeting('Good Evening');
    }
    setCurrentDate(format(new Date(), 'eeee, MMMM d, yyyy'));
  }, []);

  return (
    <header className="bg-muted p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
           {isMobile && <SidebarTrigger />}
          <div>
            <h1 className="text-2xl font-bold">{greeting}</h1>
            <p className="text-muted-foreground">{currentDate}</p>
          </div>
        </div>
        {showBookMeetingButton && (
          <Button onClick={onBookMeetingClick}>
            <Plus className="mr-2 h-4 w-4" />
            Book Meeting
          </Button>
        )}
      </div>
    </header>
  );
}
