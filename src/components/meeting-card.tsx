
"use client";

import type { Meeting } from '@/lib/types';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Clock,
  MapPin,
  Users,
  User,
  RefreshCw
} from 'lucide-react';
import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface MeetingCardProps {
  meeting: Meeting;
}

export default function MeetingCard({ meeting }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = React.useState('');
  
  React.useEffect(() => {
    const startTime = new Date(meeting.startTime);
    const endTime = new Date(meeting.endTime);
    setMeetingTime(`${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`);
  }, [meeting.startTime, meeting.endTime]);

  return (
    <Card className="overflow-hidden shadow-soft text-white" style={{background: 'linear-gradient(to right, #4f46e5, #7c3aed)'}}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5 text-white/80" />
            Today's Meetings
        </CardTitle>
        <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/10">
            <RefreshCw className="w-5 h-5"/>
        </Button>
      </CardHeader>
        <CardContent className="p-6 pt-0">
            <div className="space-y-2 mb-4">
                <h3 className="text-lg font-semibold text-white">{meeting.title}</h3>
                <p className="text-sm text-white/80">{meeting.description}</p>
            </div>

            <div className="flex items-center justify-between text-sm text-white/80 mb-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>{meetingTime}</span>
                </div>
                <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{meeting.room.name} ({meeting.room.location})</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>{meeting.attendees.length} attendees</span>
                </div>
              </div>
               <Badge variant="outline" className="font-medium bg-white/20 text-white border-white/30">{meeting.type}</Badge>
            </div>
        </CardContent>
    </Card>

  );
}
