
"use client";

import type { Meeting } from '@/lib/types';
import { format } from 'date-fns';
import {
  Building,
  Users,
} from 'lucide-react';
import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';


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
                 <span className="flex items-center">
                    <Users className="inline-block h-4 w-4 mr-1" />
                    {meeting.attendees.length} attendees
                </span>
            </div>
        </div>
         <div className="flex items-center -space-x-2">
            <TooltipProvider>
                {meeting.attendees.map((attendee, index) => (
                    <Tooltip key={index}>
                        <TooltipTrigger asChild>
                            <Avatar className="h-8 w-8 border-2 border-background">
                                <AvatarImage src={attendee.avatarUrl} alt={attendee.name} />
                                <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{attendee.name}</p>
                        </TooltipContent>
                    </Tooltip>
                ))}
            </TooltipProvider>
        </div>
    </div>

  );
}
