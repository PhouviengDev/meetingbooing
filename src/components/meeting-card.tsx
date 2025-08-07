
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
    setDuration(formatDistanceToNow(startTime, { addSuffix: true }));
  }, [meeting.startTime, meeting.endTime]);

  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-card to-secondary/50">
        <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-primary border-primary/50 bg-primary/10">{meeting.type}</Badge>
                    <Badge variant="outline" className="text-amber-400 border-amber-400/30 bg-amber-400/10">Upcoming</Badge>
                </div>
                <span className="text-sm text-muted-foreground">{duration}</span>
            </div>

            <div className="space-y-2 mb-6">
                <h3 className="text-xl font-bold text-primary">{meeting.title}</h3>
                <p className="text-muted-foreground">{meeting.description}</p>
            </div>

            <div className="space-y-3 text-sm text-foreground">
                <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>{meetingTime}</span>
                </div>
                <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>{meeting.room.name}</span>
                </div>
                 <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-primary" />
                    <span>Presenter: {meeting.presenter}</span>
                </div>
                 <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-primary" />
                    <span>{meeting.attendees.length} attendees</span>
                </div>
            </div>

            <div className="mt-6 pt-6 border-t flex justify-end gap-2">
                <Button variant="ghost">Edit</Button>
                <Button variant="link" className="text-red-500 hover:text-red-400">Cancel</Button>
            </div>
        </CardContent>
    </Card>

  );
}
