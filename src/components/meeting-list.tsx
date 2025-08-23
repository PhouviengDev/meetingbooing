
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { startOfDay, endOfDay, addDays, getHours, subDays, startOfWeek, endOfWeek, addHours, isWithinInterval } from 'date-fns';
import type { User as FirebaseUser } from 'firebase/auth';

const committeeOrder = [
  "Chairman Committee",
  "Vice Chairman Committee",
  "Director Committee",
  "Department and Section Committee"
];

interface MeetingListProps {
  day: 'yesterday' | 'today' | 'tomorrow';
  meetingTypeFilter: string;
  timeOfDayFilter: string;
  statFilter: 'all' | 'today' | 'this_week' | 'upcoming' | 'in_progress';
  onEdit: (meeting: Meeting) => void;
  userRole: string;
  user: FirebaseUser | null;
}

export default function MeetingList({ day, meetingTypeFilter, timeOfDayFilter, statFilter, onEdit, userRole, user }: MeetingListProps) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const today = new Date();
    let targetDate;
    if (day === 'tomorrow') {
        targetDate = addDays(today, 1);
    } else if (day === 'yesterday') {
        targetDate = subDays(today, 1);
    } else {
        targetDate = today;
    }

    const startOfTargetDay = startOfDay(targetDate);
    const endOfTargetDay = endOfDay(targetDate);
    
    let q = query(
      collection(db, "meetings"),
      orderBy("startTime", "asc")
    );

    // Initial date range filtering
    if (statFilter !== 'this_week') {
        q = query(q, where("startTime", ">=", startOfTargetDay), where("startTime", "<=", endOfTargetDay));
    } else {
        const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 });
        const endOfThisWeek = endOfWeek(today, { weekStartsOn: 1 });
        q = query(q, where("startTime", ">=", startOfThisWeek), where("startTime", "<=", endOfThisWeek));
    }
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      let meetingsData: Meeting[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status !== 'cancelled') {
            meetingsData.push({
            id: doc.id,
            ...data,
            // Firestore timestamps need to be converted to strings for the component
            startTime: data.startTime?.toDate ? data.startTime.toDate().toISOString() : new Date(data.startTime).toISOString(),
            endTime: data.endTime?.toDate ? data.endTime.toDate().toISOString() : new Date(data.endTime).toISOString(),
            } as Meeting);
        }
      });

      // Apply stat filters first
      if (statFilter !== 'all' && statFilter !== 'this_week') {
        const now = new Date();
        meetingsData = meetingsData.filter(m => {
            const startTime = new Date(m.startTime);
            const endTime = new Date(m.endTime);

            if (statFilter === 'today') {
                return isWithinInterval(startTime, {start: startOfDay(now), end: endOfDay(now)})
            }
            if (statFilter === 'upcoming') {
                return isWithinInterval(startTime, {start: now, end: addHours(now, 1)})
            }
            if (statFilter === 'in_progress') {
                return isWithinInterval(now, {start: startTime, end: endTime})
            }
            return true;
        })
      }

      // Apply other filters
      if (meetingTypeFilter !== 'all') {
        meetingsData = meetingsData.filter(m => m.title === meetingTypeFilter);
      }
      if (timeOfDayFilter !== 'all') {
        meetingsData = meetingsData.filter(m => {
            const startHour = getHours(new Date(m.startTime));
            if (timeOfDayFilter === 'morning') return startHour < 12;
            if (timeOfDayFilter === 'evening') return startHour >= 12;
            return true;
        });
      }

      // Determine the present ranks for dynamic numbering
      const presentMeetingTypes = [...new Set(meetingsData.map(m => m.title))];
      const dynamicCommitteeOrder = committeeOrder.filter(type => presentMeetingTypes.includes(type));


      // Custom sort logic
      const sortedMeetings = meetingsData.sort((a, b) => {
        const aRank = committeeOrder.indexOf(a.title);
        const bRank = committeeOrder.indexOf(b.title);

        if (aRank !== bRank) {
          const finalARank = aRank === -1 ? committeeOrder.length : aRank;
          const finalBRank = bRank === -1 ? committeeOrder.length : bRank;
          return finalARank - finalBRank;
        }

        const aTime = new Date(a.startTime).getTime();
        const bTime = new Date(b.startTime).getTime();
        return aTime - bTime;
      }).map(meeting => ({
          ...meeting,
          rank: dynamicCommitteeOrder.indexOf(meeting.title)
      }));


      setMeetings(sortedMeetings);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [day, meetingTypeFilter, timeOfDayFilter, statFilter]);

  if (isLoading) {
    return (
      <div className="space-y-4 pt-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const noMeetingsMessage = () => {
    if (day === 'today') {
      return 'ມື້ນີ້ ບໍ່ມີວາລະປະຊຸມ';
    }
    if (day === 'tomorrow') {
        return 'ມື້ອື່ນ ບໍ່ມີວາລະປະຊຸມ';
    }
    if (day === 'yesterday') {
        return 'ມື້ວານນີ້ ບໍ່ມີວາລະປະຊຸມ';
    }
    return `No meetings scheduled.`;
  }
  
  let lastMeetingType: string | null = null;
  let typeCounter = 0;

  return (
    <div className="space-y-4 pt-4">
      {meetings.length > 0 ? (
        meetings.map((meeting) => {
            if (meeting.title !== lastMeetingType) {
              lastMeetingType = meeting.title;
              typeCounter = 1;
            } else {
              typeCounter++;
            }
          return <MeetingCard key={meeting.id} meeting={meeting} index={typeCounter} onEdit={onEdit} userRole={userRole} user={user} />
        })
      ) : (
        <p className="text-center text-muted-foreground py-8">
          {noMeetingsMessage()}
        </p>
      )}
    </div>
  );
}
