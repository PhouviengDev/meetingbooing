
"use client";

import type { Meeting, Person } from '@/lib/types';
import { format, isBefore, differenceInMinutes, isWithinInterval, isPast } from 'date-fns';
import {
  Clock,
  MapPin,
  Edit,
  Users,
  Mic,
  UserCog,
  CheckCircle,
  Coffee,
  Laptop,
  HelpCircle,
  Video,
  Trash2,
  FileText,
  Download,
} from 'lucide-react';
import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import Countdown from './countdown';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { generatePdf } from '@/lib/pdf-generator';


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

const facilityIcons: { [key: string]: React.ElementType } = {
    it_support: Laptop,
    coffee_break: Coffee,
    other: HelpCircle,
};

export default function MeetingCard({ meeting, index, onEdit, userRole, user }: MeetingCardProps) {
  const [meetingTime, setMeetingTime] = useState('');
  const [showCountdown, setShowCountdown] = useState(false);
  const { toast } = useToast();
  
  React.useEffect(() => {
    if (meeting.startTime && meeting.endTime) {
      const startTime = new Date(meeting.startTime);
      const endTime = new Date(meeting.endTime);
      setMeetingTime(`${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`);

      const now = new Date();
      if (isPast(endTime)) {
        setShowCountdown(true); // Always show status if meeting is finished
      } else if (isBefore(now, endTime)) {
         // Show countdown if meeting is starting within 15 minutes or is currently in progress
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

  const translatedTitle = meetingTypeTranslations[meeting.title] || meeting.title;
  const romanceTitle = meeting.rank !== undefined && meeting.rank >= 0 && meeting.rank < romanceNumerals.length
    ? romanceNumerals[meeting.rank]
    : null;

  const getNames = (people: Person[] | Person | undefined): string => {
    if (!people) {
      return '';
    }
    if (Array.isArray(people)) {
      const uniquePeople = people.filter((person, index, self) =>
        index === self.findIndex((p) => p.email === person.email)
      );
      return uniquePeople.map(p => p.name).join(', ');
    }
    if (typeof people === 'object' && 'name' in people) {
      return (people as Person).name;
    }
    return '';
  };

  const presenterNames = getNames(meeting.presenter);
  const coordinatorNames = getNames(meeting.coordinator);

  const handleCancelMeeting = async () => {
    try {
        const meetingRef = doc(db, 'meetings', meeting.id);
        await updateDoc(meetingRef, { status: 'cancelled' });
        toast({
            title: 'Meeting Cancelled',
            description: `The meeting "${translatedTitle}" has been cancelled.`,
        });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not cancel the meeting. Please try again.',
        });
    }
  };

  const handleDownloadPdf = async () => {
    try {
      await generatePdf([meeting]);
    } catch (error) {
      console.error("Failed to generate PDF", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate PDF.",
      });
    }
  };

  const canManageMeeting = () => {
    if (!user) return false;
    
    const meetingEndTime = new Date(meeting.endTime);
    if (isPast(meetingEndTime)) {
        return false;
    }
    
    const isCreator = meeting.createdBy?.email === user.email;

    if (userRole === 'admin') return true;
    if (userRole === 'organizer' && isCreator) {
      return true;
    }
    return false;
  }
  
  const showManageButtons = canManageMeeting();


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
        <div className="flex items-center gap-1">
           {meeting.isOnlineMeeting && meeting.joinUrl && (
              <div className="rounded-md bg-gradient-to-r from-blue-400 to-green-400 p-px">
                <Button asChild variant="outline" size="sm" className="h-7 border-none bg-background hover:bg-background/80">
                    <a href={meeting.joinUrl} target="_blank" rel="noopener noreferrer">
                    <Video className="mr-2 h-4 w-4" />
                    Join
                    </a>
                </Button>
              </div>
           )}
           {showManageButtons && (
            <>
              <Button variant="ghost" size="icon" className="text-primary h-6 w-6" onClick={() => onEdit(meeting)}>
                  <Edit className="w-4 h-4"/>
              </Button>
              <Button variant="ghost" size="icon" className="text-primary h-6 w-6" onClick={handleDownloadPdf}>
                  <Download className="w-4 h-4"/>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-destructive h-6 w-6">
                        <Trash2 className="w-4 h-4"/>
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການຍົກເລີກ?</AlertDialogTitle>
                    <AlertDialogDescription>
                        ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້. ນີ້ຈະລຶບການປະຊຸມຢ່າງຖາວອນ ແລະລຶບຂໍ້ມູນຂອງມັນອອກຈາກເຊີບເວີຂອງພວກເຮົາ.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>ປິດ</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancelMeeting} className="bg-destructive hover:bg-destructive/90">
                        ແມ່ນ, ຍົກເລີກການປະຊຸມ
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
            )}
            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 text-white text-xs font-bold">
                {index}
            </div>
        </div>
      </CardHeader>
        <CardContent className="p-4 pt-0">
            {meeting.description && (
                <div className="flex items-start gap-2 mb-2 text-sm text-muted-foreground break-words text-justify">
                    <FileText className="h-4 w-4 flex-shrink-0 mt-1 text-primary" />
                    <div>
                        {meeting.description.split('\n').filter(line => line.trim() !== '').map((line, i) => (
                            <p key={i}>{line}</p>
                        ))}
                    </div>
                </div>
            )}

            <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span>{meetingTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <span>{meeting.room.name} ({meeting.room.location})</span>
                        {meeting.isOnlineMeeting && <Video className="h-4 w-4 text-blue-500" />}
                    </div>
                    <div className="flex items-center gap-2">
                        <Mic className="h-4 w-4 text-primary" />
                        <span>{presenterNames}</span>
                    </div>
                     <div className="flex items-center gap-2">
                        <UserCog className="h-4 w-4 text-primary" />
                        <span>{coordinatorNames}</span>
                    </div>
                     {meeting.facilities && meeting.facilities.length > 0 && (
                        <div className="flex items-center gap-2">
                            {meeting.facilities.map(facility => {
                                const Icon = facilityIcons[facility];
                                return Icon ? <Icon key={facility} className="h-4 w-4 text-primary" /> : null;
                            })}
                        </div>
                    )}
                  </div>
                </div>
                 <div className="flex items-start gap-2 text-sm text-muted-foreground">
                     <Users className="h-4 w-4 flex-shrink-0 mt-1 text-primary" />
                     <Popover>
                        <PopoverTrigger asChild>
                            <div className="flex flex-wrap gap-1 cursor-pointer">
                                <TooltipProvider>
                                    {uniqueAttendees.map((attendee, index) => {
                                       const isCurrentUser = user && attendee.email === user.email;
                                       return (
                                        <Tooltip key={index}>
                                            <TooltipTrigger asChild>
                                                <div className="relative">
                                                    <Avatar className="h-9 w-9 border-2 border-card transition-transform duration-200 ease-in-out hover:scale-125">
                                                        <AvatarImage src={attendee.avatarUrl || undefined} alt={attendee.name}/>
                                                        <AvatarFallback>{attendee.name.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                    {isCurrentUser && (
                                                        <CheckCircle className="absolute -bottom-1 -right-1 h-5 w-5 text-green-500 bg-card rounded-full" />
                                                    )}
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{attendee.name}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                       )
                                    })}
                                </TooltipProvider>
                            </div>
                        </PopoverTrigger>
                        <PopoverContent>
                            <div className="space-y-2">
                                <h4 className="font-semibold">Attendees ({uniqueAttendees.length})</h4>
                                <ul className="space-y-1 text-sm list-decimal list-inside">
                                    {uniqueAttendees.map((attendee) => (
                                        <li key={attendee.email}>{attendee.name}</li>
                                    ))}
                                </ul>
                            </div>
                        </PopoverContent>
                     </Popover>
                </div>
            </div>
        </CardContent>
    </Card>

  );
}

    