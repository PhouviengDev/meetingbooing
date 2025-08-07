
"use client";

import type { Meeting } from '@/lib/types';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from './ui/button';
import Countdown from './countdown';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Building,
  CalendarDays,
  ChevronDown,
  Clock,
  Edit,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import React from 'react';
import { Badge } from './ui/badge';

interface MeetingCardProps {
  meeting: Meeting;
}

export default function MeetingCard({ meeting }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = React.useState('');
  
  React.useEffect(() => {
    setMeetingTime(`${format(new Date(meeting.startTime), 'p')} - ${format(
      new Date(meeting.endTime),
      'p'
    )}`);
  }, [meeting.startTime, meeting.endTime]);

  const meetingDate = format(new Date(meeting.startTime), 'eeee, MMMM do');
  // Simplified check for who can edit/cancel
  const canModify = true; 

  return (
    <div className="flex items-center gap-4 p-4 rounded-lg hover:bg-muted/50">
        <div className="flex-1 space-y-1">
            <p className="font-semibold">{meeting.title}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{meetingTime}</span>
                <span>
                    <Building className="inline-block h-4 w-4 mr-1" />
                    {meeting.room.name}
                </span>
                 <span>
                    <Users className="inline-block h-4 w-4 mr-1" />
                    {meeting.attendees.length} attendees
                </span>
            </div>
        </div>
         <Badge variant="secondary" className="bg-primary/10 text-primary">Chairman</Badge>
    </div>

  );
}
