
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MeetingCard from './meeting-card';
import type { Meeting } from '@/lib/types';
import { Skeleton } from './ui/skeleton';

// Using static dates to prevent hydration errors.
// In a real app, this data would be fetched from a server.
const now = new Date(2025, 7, 6, 10, 0, 0); // Using a fixed date: Aug 6, 2025 10:00:00
export const mockMeetings: Meeting[] = [
  {
    id: '1',
    title: 'Q4 Strategic Planning Session',
    description: 'Quarterly strategic planning session to review progress and set goals for Q4.',
    startTime: new Date(now.getTime()).toISOString(), // 10:00 AM
    endTime: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(), // 12:00 PM
    room: { id: 'B1', name: 'Boardroom A' },
    attendees: [
      { name: 'Alice', avatarUrl: 'https://i.pravatar.cc/150?u=alice', email: 'alice@example.com' },
      { name: 'Bob', avatarUrl: 'https://i.pravatar.cc/150?u=bob', email: 'bob@example.com' },
      { name: 'Charlie', avatarUrl: 'https://i.pravatar.cc/150?u=charlie', email: 'charlie@example.com' },
      { name: 'David', avatarUrl: 'https://i.pravatar.cc/150?u=david', email: 'david@example.com' },
    ],
    coordinator: {name: 'Alice', email: 'alice@example.com'},
    presenter: {name: 'John Doe', email: 'john@example.com'},
    type: 'Chairman',
    isOnlineMeeting: false,
  }
];


export default function MeetingList() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "meetings"), orderBy("startTime", "desc"));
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
          No upcoming meetings.
        </p>
      )}
    </div>
  );
}
