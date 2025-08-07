
"use client";

import { useState, useEffect } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { Badge } from './ui/badge';

interface CountdownProps {
  startTime: Date;
}

export default function Countdown({ startTime }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const targetTime = new Date(startTime);
    const calculateTimeLeft = () => {
      const now = new Date();
      if (targetTime > now) {
        return formatDistanceToNowStrict(targetTime, { addSuffix: true });
      }
      return 'In progress';
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000 * 60); // Update every minute

    return () => clearInterval(timer);
  }, [startTime]);

  if (!timeLeft) {
    return null;
  }

  return (
    <Badge variant={timeLeft === 'In progress' ? 'destructive' : 'secondary'}>
      {timeLeft}
    </Badge>
  );
}
