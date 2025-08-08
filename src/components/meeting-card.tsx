
"use client";

import type { Meeting } from '@/lib/types';
import { format } from 'date-fns';
import {
  Clock,
  MapPin,
  RefreshCw,
  Users,
  Mic,
  UserCog,
} from 'lucide-react';
import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';


interface MeetingCardProps {
  meeting: Meeting;
  index: number;
}

export default function MeetingCard({ meeting, index }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = React.useState('');
  
  React.useEffect(() => {
    const startTime = new Date(meeting.startTime);
    const endTime = new Date(meeting.endTime);
    setMeetingTime(`${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`);
  }, [meeting.startTime, meeting.endTime]);
  
  const displayedAttendees = meeting.attendees.slice(0, 3);
  const remainingAttendees = meeting.attendees.length > 3 ? meeting.attendees.length - 3 : 0;

  return (
    <Card className="overflow-hidden shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {index}
            </div>
            <span
                className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
            >
                {meeting.title}
            </span>
        </CardTitle>
        <Button variant="ghost" size="icon" className="text-muted-foreground h-6 w-6">
            <RefreshCw className="w-4 h-4"/>
        </Button>
      </CardHeader>
        <CardContent className="p-6 pt-0">
            <div className="space-y-1 mb-4 text-sm text-muted-foreground break-words text-justify">
                {meeting.description && meeting.description.split('\n').filter(line => line.trim() !== '').map((line, i) => {
                    const isNumbered = /^\d+\.\s/.test(line.trim());
                    const showBullet = i > 0 && !isNumbered;
                    return (
                        <div key={i} className="flex items-start">
                            {showBullet && <span className="mr-2 mt-1">•</span>}
                            <span className={isNumbered ? 'ml-0' : ''}>{line}</span>
                        </div>
                    );
                })}
            </div>

            <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>{meetingTime}</span>
                </div>
                <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{meeting.room.name} ({meeting.room.location})</span>
                </div>
                <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4" />
                    <span>{meeting.presenter.name}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <UserCog className="h-4 w-4" />
                    <span>{meeting.coordinator.name}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <div className="flex -space-x-2">
                       <TooltipProvider>
                        {displayedAttendees.map((attendee, index) => (
                           <Tooltip key={index}>
                              <TooltipTrigger asChild>
                                <Avatar className="h-6 w-6 border-2 border-card transition-transform duration-200 hover:scale-[2] hover:z-10">
                                  <AvatarImage src={attendee.avatarUrl} alt={attendee.name}/>
                                  <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{attendee.name}</p>
                              </TooltipContent>
                            </Tooltip>
                        ))}
                      </TooltipProvider>
                      {remainingAttendees > 0 && (
                        <Avatar className="h-6 w-6 border-2 border-card">
                          <AvatarFallback>+{remainingAttendees}</AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                </div>
              </div>
               <Badge variant="outline" className="font-medium">{meeting.type}</Badge>
            </div>
        </CardContent>
    </Card>

  );
}
