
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
        return 'ສຳເລັດ';
      }
      if (isPast(start) && !isPast(end)) {
        // Replace English time units with Lao
        const timeString = formatDistanceToNowStrict(end, { addSuffix: false })
          .replace(/minutes|minute/, 'ນາທີ')
          .replace(/hours|hour/, 'ຊົ່ວໂມງ')
          .replace(/seconds|second/, 'ວິນາທີ')
          .replace(/days|day/, 'ມື້');
        return `ເຫຼືອເວລາ ${timeString}`;
      }
      // For upcoming meetings
      const upcomingTimeString = formatDistanceToNowStrict(start, { addSuffix: false })
        .replace(/minutes|minute/, 'ນາທີ')
        .replace(/hours|hour/, 'ຊົ່ວໂມງ')
        .replace(/seconds|second/, 'ວິນາທີ')
        .replace(/days|day/, 'ມື້');
      return `ປະຊຸມໃນ ${upcomingTimeString}`;
    };

    const update = () => {
      setStatus(calculateStatus());
    }

    update(); // Initial call

    const timer = setInterval(update, 1000); 

    return () => clearInterval(timer);
  }, [startTime, endTime]);

  if (!status) {
    return null;
  }

  const isInProgress = status.startsWith('ເຫຼືອເວລາ');
  const isUpcoming = status.startsWith('ປະຊຸມໃນ');
  const isFinished = status === 'ສຳເລັດ';

  if (isFinished) {
    return <Badge className="bg-green-500 text-white">{status}</Badge>
  }

  return (
    <Badge 
      variant={isInProgress ? 'in-progress' : isUpcoming ? 'upcoming' : 'secondary'}
    >
      {status}
    </Badge>
  );
}

