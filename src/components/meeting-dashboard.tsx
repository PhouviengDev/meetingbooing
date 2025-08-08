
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
  MapPin,
  User,
  RefreshCw,
} from 'lucide-react';
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

function StatCard({
  title,
  value,
  icon,
  gradient,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
}) {
  return (
    <Card className="p-2 flex items-center shadow-soft bg-card">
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
  );
}

export default function MeetingDashboard() {
  const [todaysMeetingsCount, setTodaysMeetingsCount] = useState(0);
  const [thisWeekMeetingsCount, setThisWeekMeetingsCount] = useState(0);
  const [activeRoomsCount, setActiveRoomsCount] = useState(0);
  const [inProgressMeetingsCount, setInProgressMeetingsCount] = useState(0);

  useEffect(() => {
    // Query for all meetings in the current week.
    // This is more efficient than multiple separate listeners.
    const today = new Date();
    const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 }); // Assuming week starts on Monday
    const endOfThisWeek = endOfWeek(today, { weekStartsOn: 1 });

    const meetingsQuery = query(
        collection(db, "meetings"),
        where("startTime", ">=", Timestamp.fromDate(startOfThisWeek)),
        where("startTime", "<=", Timestamp.fromDate(endOfThisWeek))
    );

    const unsubscribe = onSnapshot(meetingsQuery, (querySnapshot) => {
        const now = new Date();
        const startOfToday = startOfDay(today);
        const endOfToday = endOfDay(today);

        let todaysCount = 0;
        const activeRooms = new Set<string>();
        let inProgressCount = 0;

        const allWeekMeetings = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                ...data,
                startTime: data.startTime.toDate(),
                endTime: data.endTime.toDate(),
            };
        });

        allWeekMeetings.forEach(meeting => {
            // Check for today's meetings
            if (isWithinInterval(meeting.startTime, { start: startOfToday, end: endOfToday })) {
                todaysCount++;
            }

            // Check for in-progress meetings and active rooms
            if (meeting.startTime <= now && meeting.endTime >= now) {
                inProgressCount++;
                activeRooms.add(meeting.room.id);
            }
        });

        setTodaysMeetingsCount(todaysCount);
        setThisWeekMeetingsCount(querySnapshot.size); // All documents in the query are for this week
        setInProgressMeetingsCount(inProgressCount);
        setActiveRoomsCount(activeRooms.size);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="col-span-1 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-3">
        <StatCard
          title="Today's Meetings"
          value={todaysMeetingsCount}
          icon={<CalendarCheck2 className="text-white" />}
          gradient="linear-gradient(to right, #4f46e5, #7c3aed)"
        />
        <StatCard
          title="This Week"
          value={thisWeekMeetingsCount}
          icon={<CalendarClock className="text-white" />}
          gradient="linear-gradient(to right, #d946ef, #ec4899)"
        />
        <StatCard
          title="Active Rooms"
          value={activeRoomsCount}
          icon={<MapPin className="text-white" />}
          gradient="linear-gradient(to right, #22c55e, #14b8a6)"
        />
        <StatCard
          title="In Progress"
          value={inProgressMeetingsCount}
          icon={<User className="text-white" />}
          gradient="linear-gradient(to right, #f97316, #f59e0b)"
        />
      </div>

      <div className="lg:col-span-3">
        <h2 className="text-xl font-semibold mb-4 text-center">ລາຍການວາລະກອງປະຊຸມປະຈຳວັນ</h2>
        <MeetingList />
      </div>
    </div>
  );
}
