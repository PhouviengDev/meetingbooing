
"use client";

import { useState, useEffect } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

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

    const update = () => {
      const value = calculateTimeLeft();
      setTimeLeft(value);
    }

    update();

    const timer = setInterval(update, 1000 * 60); // Update every minute

    return () => clearInterval(timer);
  }, [startTime]);

  if (!timeLeft) {
    return null;
  }

  const isInProgress = timeLeft === 'In progress';

  return (
    <Badge 
      variant={isInProgress ? 'destructive' : 'secondary'}
      className={cn(!isInProgress && 'animate-blink')}
    >
      {timeLeft}
    </Badge>
  );
}
