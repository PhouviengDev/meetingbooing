
"use client";

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import MeetingList from './meeting-list';
import {
  AlarmClock,
  CalendarCheck2,
  CalendarClock,
  Users,
  User,
  List,
  CalendarX,
} from 'lucide-react';
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, isWithinInterval, format, addDays, addHours, subDays } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import type { Meeting } from '@/lib/types';
import type { User as FirebaseUser } from 'firebase/auth';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

type StatFilterType = 'today' | 'this_week' | 'upcoming' | 'in_progress' | 'all';

function StatCard({
  title,
  value,
  icon,
  gradient,
  onClick,
  isActive,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
  onClick: () => void;
  isActive: boolean;
}) {
  return (
     <Button 
        onClick={onClick}
        variant="ghost" 
        className={cn(
            "h-full w-full p-0 text-left",
            isActive && "ring-2 ring-primary ring-offset-2 rounded-lg"
        )}
     >
        <Card className="p-2 flex items-center shadow-soft bg-card w-full h-[80%]">
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            <p className="text-base font-bold">{value}</p>
          </div>
          <div
            className="flex h-6 w-6 items-center justify-center rounded-md text-white [&_svg]:w-4 [&_svg]:h-4"
            style={{ background: gradient }}
          >
            {icon}
          </div>
        </Card>
    </Button>
  );
}

const meetingTypes = [
    { value: 'all', label: 'ທຸກປະເພດ' },
    { value: "Chairman Committee", label: "ຄະນະປະທານ" },
    { value: "Vice Chairman Committee", label: "ຄະນະຮອງປະທານ" },
    { value: "Director Committee", label: "ຄະນະຜູ້ອຳນວຍການ" },
    { value: "Department and Section Committee", label: "ຄະນະຝ່າຍ ແລະ ຂະແໜງ" },
];

const timeOfDayOptions = [
    { value: 'all', label: 'ໝົດມື້' },
    { value: 'morning', label: 'ຕອນເຊົ້າ' },
    { value: 'evening', label: 'ຕອນບ່າຍ' },
]

interface MeetingDashboardProps {
  onEditMeeting: (meeting: Meeting) => void;
  userRole: string;
  user: FirebaseUser | null;
}

export default function MeetingDashboard({ onEditMeeting, userRole, user }: MeetingDashboardProps) {
  const [todaysMeetingsCount, setTodaysMeetingsCount] = useState(0);
  const [thisWeekMeetingsCount, setThisWeekMeetingsCount] = useState(0);
  const [upcomingMeetingsCount, setUpcomingMeetingsCount] = useState(0);
  const [inProgressMeetingsCount, setInProgressMeetingsCount] = useState(0);
  const [meetingTypeFilter, setMeetingTypeFilter] = useState('all');
  const [timeOfDayFilter, setTimeOfDayFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('today');
  const [statFilter, setStatFilter] = useState<StatFilterType>('all');

  useEffect(() => {
    if (!user) return;

    // We query for all meetings starting from the beginning of this week.
    // This is a balance to avoid fetching the entire collection while still getting enough data.
    const today = new Date();
    const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 });

    const meetingsQuery = query(
      collection(db, "meetings"),
      where("startTime", ">=", Timestamp.fromDate(startOfThisWeek))
    );

    const unsubscribe = onSnapshot(meetingsQuery, (querySnapshot) => {
      const now = new Date();
      const startOfToday = startOfDay(now);
      const endOfToday = endOfDay(now);
      const endOfThisWeek = endOfWeek(now, { weekStartsOn: 1 });
      const oneHourFromNow = addHours(now, 1);

      let weeklyCount = 0;
      let dailyCount = 0;
      let inProgressCount = 0;
      let upcomingCount = 0;

      const allMeetings = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime.toDate(),
          endTime: data.endTime.toDate(),
          status: data.status || 'scheduled',
        };
      }).filter(meeting => meeting.status !== 'cancelled');

      allMeetings.forEach(meeting => {
        const startTime = meeting.startTime;
        const endTime = meeting.endTime;
        
        // This week: startTime is between the start and end of the current week.
        if (isWithinInterval(startTime, { start: startOfThisWeek, end: endOfThisWeek })) {
          weeklyCount++;
        }
        
        // Today: startTime is between the start and end of today.
        if (isWithinInterval(startTime, { start: startOfToday, end: endOfToday })) {
          dailyCount++;
        }
        
        // In Progress: The current time is between the meeting's start and end time.
        if (isWithinInterval(now, { start: startTime, end: endTime })) {
          inProgressCount++;
        }
        
        // Upcoming: startTime is between now and one hour from now.
        if (isWithinInterval(startTime, { start: now, end: oneHourFromNow })) {
          upcomingCount++;
        }
      });

      setThisWeekMeetingsCount(weeklyCount);
      setTodaysMeetingsCount(dailyCount);
      setInProgressMeetingsCount(inProgressCount);
      setUpcomingMeetingsCount(upcomingCount);
    });

    return () => unsubscribe();
  }, [user]);

  const handleStatFilterClick = (filter: StatFilterType) => {
    setStatFilter(currentFilter => {
        const newFilter = currentFilter === filter ? 'all' : filter;
        if (newFilter === 'today' || newFilter === 'in_progress' || newFilter === 'upcoming') {
            setActiveTab('today');
        } else if (newFilter === 'this_week') {
            setActiveTab('today'); 
        }
        return newFilter;
    });
  };

  return (
    <div className="grid grid-cols-1 gap-1 lg:grid-cols-3">
      <div className="col-span-1 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:col-span-3">
        <StatCard
          title="ກອງປະຊຸມມື້ນີ້"
          value={todaysMeetingsCount}
          icon={<CalendarCheck2 className="text-white" />}
          gradient="linear-gradient(to right, #4f46e5, #7c3aed)"
          onClick={() => handleStatFilterClick('today')}
          isActive={statFilter === 'today'}
        />
        <StatCard
          title="ກອງປະຊຸມອາທິດນີ້"
          value={thisWeekMeetingsCount}
          icon={<CalendarClock className="text-white" />}
          gradient="linear-gradient(to right, #d946ef, #ec4899)"
          onClick={() => handleStatFilterClick('this_week')}
          isActive={statFilter === 'this_week'}
        />
        <StatCard
          title="ກອງປະຊຸມໃນອີກ 1 ຊົ່ວໂມງຖັດໄປ"
          value={upcomingMeetingsCount}
          icon={<AlarmClock className="text-white" />}
          gradient="linear-gradient(to right, #22c55e, #14b8a6)"
          onClick={() => handleStatFilterClick('upcoming')}
          isActive={statFilter === 'upcoming'}
        />
        <StatCard
          title="ກຳລັງປະຊຸມ"
          value={inProgressMeetingsCount}
          icon={<User className="text-white" />}
          gradient="linear-gradient(to right, #f97316, #f59e0b)"
          onClick={() => handleStatFilterClick('in_progress')}
          isActive={statFilter === 'in_progress'}
        />
      </div>

      <div className="lg:col-span-3">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-4 gap-4">
            <h2 className="text-base font-semibold text-center sm:text-left flex-shrink-0">
                ລາຍການວາລະກອງປະຊຸມ
            </h2>
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:min-w-[400px]">
                <Select value={meetingTypeFilter} onValueChange={setMeetingTypeFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                        {meetingTypes.map(type => (
                             <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={timeOfDayFilter} onValueChange={setTimeOfDayFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by time" />
                    </SelectTrigger>
                    <SelectContent>
                       {timeOfDayOptions.map(option => (
                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                       ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 rounded-none border-b bg-transparent p-0">
             <TabsTrigger value="yesterday" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-1 sm:px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                <CalendarX className="mr-2 h-4 w-4" />
                {format(subDays(new Date(), 1), 'dd/MM/yyyy')}
            </TabsTrigger>
            <TabsTrigger value="today" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-1 sm:px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                <CalendarCheck2 className="mr-2 h-4 w-4" />
                {format(new Date(), 'dd/MM/yyyy')}
            </TabsTrigger>
            <TabsTrigger value="tomorrow" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-1 sm:px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                <List className="mr-2 h-4 w-4" />
                {format(addDays(new Date(), 1), 'dd/MM/yyyy')}
            </TabsTrigger>
          </TabsList>
           <TabsContent value="yesterday">
            <MeetingList day="yesterday" meetingTypeFilter={meetingTypeFilter} timeOfDayFilter={timeOfDayFilter} statFilter={statFilter} onEdit={onEditMeeting} userRole={userRole} user={user} />
          </TabsContent>
          <TabsContent value="today">
            <MeetingList day="today" meetingTypeFilter={meetingTypeFilter} timeOfDayFilter={timeOfDayFilter} statFilter={statFilter} onEdit={onEditMeeting} userRole={userRole} user={user} />
          </TabsContent>
          <TabsContent value="tomorrow">
            <MeetingList day="tomorrow" meetingTypeFilter={meetingTypeFilter} timeOfDayFilter={timeOfDayFilter} statFilter={statFilter} onEdit={onEditMeeting} userRole={userRole} user={user} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
