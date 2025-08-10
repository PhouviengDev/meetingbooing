
"use client";

import { useState, useEffect } from 'react';
import { formatDistanceToNowStrict, isPast } from 'date-fns';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

interface CountdownProps {
  startTime: Date;
  endTime: Date;
}

export default function Countdown({ startTime, endTime }: CountdownProps) {
  const [status, setStatus] = useState('');

  useEffect(() => {
    const calculateStatus = () => {
      const now = new Date();
      const start = new Date(startTime);
      const end = new Date(endTime);

      if (isPast(end)) {
        return 'Finished';
      }
      if (isPast(start) && !isPast(end)) {
        return `เหลือเวลา ${formatDistanceToNowStrict(end, { addSuffix: false })}`;
      }
      return formatDistanceToNowStrict(start, { addSuffix: true });
    };

    const update = () => {
      setStatus(calculateStatus());
    }

    update(); // Initial call

    const timer = setInterval(update, 1000); 

    return () => clearInterval(timer);
  }, [startTime, endTime]);

  if (!status || status === 'Finished') {
    return null;
  }

  const isInProgress = status.startsWith('เหลือเวลา');

  return (
    <Badge 
      variant={isInProgress ? 'destructive' : 'secondary'}
      className={cn(isInProgress && 'animate-blink')}
    >
      {status}
    </Badge>
  );
}

    