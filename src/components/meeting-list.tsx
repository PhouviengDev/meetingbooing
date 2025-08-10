
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { startOfDay, endOfDay, addDays } from 'date-fns';

const committeeOrder = [
  "Chairman Committee",
  "Vice Chairman Committee",
  "Director Committee",
  "Department and Section Committee"
];

interface MeetingListProps {
  day: 'today' | 'tomorrow';
}

export default function MeetingList({ day }: MeetingListProps) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const today = new Date();
    const targetDate = day === 'tomorrow' ? addDays(today, 1) : today;
    const startOfTargetDay = startOfDay(targetDate);
    const endOfTargetDay = endOfDay(targetDate);

    const q = query(
      collection(db, "meetings"), 
      where("startTime", ">=", startOfTargetDay),
      where("startTime", "<=", endOfTargetDay),
      orderBy("startTime", "asc")
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const meetingsData: Meeting[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        meetingsData.push({
          id: doc.id,
          ...data,
          // Firestore timestamps need to be converted to strings for the component
          startTime: data.startTime?.toDate?.().toISOString() || new Date().toISOString(),
          endTime: data.endTime?.toDate?.().toISOString() || new Date().toISOString(),
        } as Meeting);
      });

      // Custom sort logic
      const sortedMeetings = meetingsData.sort((a, b) => {
        const aIndex = committeeOrder.indexOf(a.title);
        const bIndex = committeeOrder.indexOf(b.title);
        const aTime = new Date(a.startTime).getTime();
        const bTime = new Date(b.startTime).getTime();

        // If titles are different and both are in the custom order, sort by their index
        if (aIndex !== bIndex) {
            const effectiveAIndex = aIndex === -1 ? Infinity : aIndex;
            const effectiveBIndex = bIndex === -1 ? Infinity : bIndex;
            if (effectiveAIndex < effectiveBIndex) return -1;
            if (effectiveAIndex > effectiveBIndex) return 1;
        }

        // If titles are the same or neither are in the custom order, sort by time
        return aTime - bTime;
      });


      setMeetings(sortedMeetings);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [day]);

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
    return `No meetings scheduled for ${day}.`;
  }

  return (
    <div className="space-y-4 pt-4">
      {meetings.length > 0 ? (
        meetings.map((meeting, index) => (
          <MeetingCard key={meeting.id} meeting={meeting} index={index + 1} />
        ))
      ) : (
        <p className="text-center text-muted-foreground py-8">
          {noMeetingsMessage()}
        </p>
      )}
    </div>
  );
}
