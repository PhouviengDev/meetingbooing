
"use client";

import type { Meeting, Person } from '@/lib/types';
import { format, isBefore, differenceInMinutes, isWithinInterval } from 'date-fns';
import {
  Clock,
  MapPin,
  Edit,
  Users,
  Mic,
  UserCog,
} from 'lucide-react';
import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import Countdown from './countdown';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import type { User as FirebaseUser } from 'firebase/auth';


interface MeetingCardProps {
  meeting: Meeting;
  index: number;
  onEdit: (meeting: Meeting) => void;
  userRole: string;
  user: FirebaseUser | null;
}

const meetingTypeTranslations: { [key: string]: string } = {
    "Chairman Committee": "ຄະນະປະທານ",
    "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
    "Director Committee": "ຄະນະຜູ້ອຳນວຍການ",
    "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const romanceNumerals = ["I", "II", "III", "IV"];

export default function MeetingCard({ meeting, index, onEdit, userRole, user }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = React.useState('');
  const [showCountdown, setShowCountdown] = React.useState(false);
  
  React.useEffect(() => {
    if (meeting.startTime && meeting.endTime) {
      const startTime = new Date(meeting.startTime);
      const endTime = new Date(meeting.endTime);
      setMeetingTime(`${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`);

      const now = new Date();
       // Show countdown if meeting is starting within 15 minutes or is currently in progress
      if (isBefore(now, endTime)) {
         if (differenceInMinutes(startTime, now) <= 15 || isWithinInterval(now, { start: startTime, end: endTime })) {
            setShowCountdown(true);
         }
      } else {
        setShowCountdown(false);
      }
    }
  }, [meeting.startTime, meeting.endTime]);
  
  const uniqueAttendees = meeting.attendees.filter((attendee, index, self) =>
    index === self.findIndex((a) => (
      a.email === attendee.email
    ))
  );

  const displayedAttendees = uniqueAttendees.slice(0, 3);
  const remainingAttendees = uniqueAttendees.length > 3 ? uniqueAttendees.length - 3 : 0;
  
  const translatedTitle = meetingTypeTranslations[meeting.title] || meeting.title;
  const romanceTitle = meeting.rank !== undefined && meeting.rank >= 0 && meeting.rank < romanceNumerals.length
    ? romanceNumerals[meeting.rank]
    : null;

  const getNames = (people: Person[] | Person) => {
    if (Array.isArray(people)) {
      const uniquePeople = people.filter((person, index, self) =>
        index === self.findIndex((p) => p.email === person.email)
      );
      return uniquePeople.map(p => p.name).join(', ');
    }
    if (people && typeof people === 'object' && people.name) {
      return people.name;
    }
    return '';
  };

  const presenterNames = getNames(meeting.presenter);
  const coordinatorNames = getNames(meeting.coordinator);


  return (
    <Card className="overflow-hidden shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <div
            className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
          >
            {romanceTitle && <b className="mr-1">{romanceTitle}.</b>}
            <span>
                {translatedTitle}
            </span>
          </div>
          {showCountdown && <Countdown startTime={new Date(meeting.startTime)} endTime={new Date(meeting.endTime)} />}
        </CardTitle>
        <div className="flex items-center gap-2">
           {userRole !== 'user' && (
              <Button variant="ghost" size="icon" className="text-muted-foreground h-6 w-6" onClick={() => onEdit(meeting)}>
                  <Edit className="w-4 h-4"/>
              </Button>
            )}
            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 text-white text-xs font-bold">
                {index}
            </div>
        </div>
      </CardHeader>
        <CardContent className="p-6 pt-0">
            <div className="space-y-1 mb-4 text-sm text-muted-foreground break-words text-justify">
                {meeting.description && meeting.description.split('\n').filter(line => line.trim() !== '').map((line, i) => {
                    return (
                        <div key={i} className="flex items-start">
                            <span>{line}</span>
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
                    <span>{presenterNames}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <UserCog className="h-4 w-4" />
                    <span>{coordinatorNames}</span>
                </div>
                 <div className="flex items-center gap-2">
                     <Popover>
                        <PopoverTrigger asChild>
                            <div className="flex items-center gap-2 cursor-pointer">
                                <Users className="h-4 w-4" />
                                <div className="flex -space-x-2">
                                <TooltipProvider>
                                    {displayedAttendees.map((attendee, index) => {
                                       const isCurrentUser = user && attendee.email === user.email;
                                       return (
                                        <Tooltip key={index}>
                                            <TooltipTrigger asChild>
                                                <Avatar className={cn("h-9 w-9 border-2 border-card", isCurrentUser && "animate-blink")}>
                                                <AvatarImage src={attendee.avatarUrl} alt={attendee.name}/>
                                                <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{attendee.name}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                       )
                                    })}
                                </TooltipProvider>
                                {remainingAttendees > 0 && (
                                    <Avatar className="h-9 w-9 border-2 border-card">
                                    <AvatarFallback>+{remainingAttendees}</AvatarFallback>
                                    </Avatar>
                                )}
                                </div>
                            </div>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto">
                            <div className="flex flex-col gap-2">
                                <h4 className="font-medium leading-none">ລາຍຊື່ຜູ້ເຂົ້າຮ່ວມທັງໝົດ ({uniqueAttendees.length})</h4>
                                <ol className="list-decimal list-inside text-sm text-muted-foreground">
                                    {uniqueAttendees.map((attendee, index) => (
                                        <li key={`${attendee.email}-${index}`}>{attendee.name}</li>
                                    ))}
                                </ol>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
              </div>
            </div>
        </CardContent>
    </Card>

  );
}
