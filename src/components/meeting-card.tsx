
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
    <Card className="transition-all hover:shadow-md">
      <CardHeader className="pb-4">
        <div className="flex justify-between items-start">
          <CardTitle className="text-xl font-semibold">{meeting.title}</CardTitle>
          <Countdown startTime={new Date(meeting.startTime)} />
        </div>
        <div className="flex items-center text-sm text-muted-foreground gap-6 pt-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4" />
            <span>{meetingDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>{meetingTime}</span>
          </div>
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            <span>{meeting.room.name}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        <Collapsible>
          <CollapsibleTrigger className="flex items-center text-sm font-medium text-primary">
            <Users className="h-4 w-4 mr-2" />
            {meeting.attendees.length} Attendees
            <ChevronDown className="h-4 w-4 ml-1" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 pl-2">
            <div className="flex items-center gap-2">
            <TooltipProvider>
                {meeting.attendees.map((attendee) => (
                    <Tooltip key={attendee.name}>
                        <TooltipTrigger asChild>
                            <Avatar>
                                <AvatarImage src={attendee.avatarUrl} alt={attendee.name} />
                                <AvatarFallback>
                                {attendee.name.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{attendee.name}</p>
                        </TooltipContent>
                    </Tooltip>
                ))}
            </TooltipProvider>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        {meeting.isOnlineMeeting && (
          <Button
            variant="default"
            onClick={() => window.open(meeting.joinUrl, '_blank')}
          >
            <Video className="mr-2 h-4 w-4" />
            Join Meeting
          </Button>
        )}
        {canModify && (
          <>
            <Button variant="outline" size="icon">
              <Edit className="h-4 w-4" />
              <span className="sr-only">Edit</span>
            </Button>
            <Button variant="destructive" size="icon">
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Cancel</span>
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
