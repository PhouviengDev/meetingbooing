
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { startOfDay } from 'date-fns';

export default function MeetingList() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const todayStart = startOfDay(new Date());

    const q = query(
      collection(db, "meetings"), 
      where("startTime", ">=", todayStart),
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
      setMeetings(meetingsData);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {meetings.length > 0 ? (
        meetings.map((meeting) => (
          <MeetingCard key={meeting.id} meeting={meeting} />
        ))
      ) : (
        <p className="text-center text-muted-foreground py-8">
          No upcoming meetings scheduled.
        </p>
      )}
    </div>
  );
}
