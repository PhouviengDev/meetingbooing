
"use client";

import type { Meeting } from '@/lib/types';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Clock,
  MapPin,
  Users,
  User,
} from 'lucide-react';
import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';

interface MeetingCardProps {
  meeting: Meeting;
}

export default function MeetingCard({ meeting }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = React.useState('');
  const [duration, setDuration] = React.useState('');
  
  React.useEffect(() => {
    const startTime = new Date(meeting.startTime);
    const endTime = new Date(meeting.endTime);
    setMeetingTime(`${format(startTime, 'p')} - ${format(endTime, 'p')}`);
    setDuration(formatDistanceToNow(startTime, { addSuffix: false }));
  }, [meeting.startTime, meeting.endTime]);

  return (
    <Card className="overflow-hidden">
        <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-purple-600 border-purple-200 bg-purple-50">{meeting.type}</Badge>
                    <Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50">upcoming</Badge>
                </div>
                <span className="text-sm text-muted-foreground">{duration}</span>
            </div>

            <div className="space-y-2 mb-6">
                <h3 className="text-xl font-bold">{meeting.title}</h3>
                <p className="text-muted-foreground">{meeting.description}</p>
            </div>

            <div className="space-y-3 text-sm text-foreground">
                <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{meetingTime}</span>
                </div>
                <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{meeting.room.name}</span>
                </div>
                 <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{meeting.attendees.length} attendees</span>
                </div>
                 <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>Presenter: {meeting.presenter}</span>
                </div>
            </div>

            <div className="mt-6 pt-6 border-t flex justify-end gap-2">
                <Button variant="ghost">Edit</Button>
                <Button variant="link" className="text-red-600">Cancel</Button>
            </div>
        </CardContent>
    </Card>

  );
}
