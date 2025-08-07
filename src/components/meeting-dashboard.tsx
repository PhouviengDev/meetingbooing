
import React from 'react';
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
} from 'lucide-react';

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card className="flex items-center p-4">
      <div className="flex-1">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
      <div
        className="flex h-10 w-10 items-center justify-center rounded-lg"
        style={{ backgroundColor: color }}
      >
        {icon}
      </div>
    </Card>
  );
}

export default function MeetingDashboard() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="col-span-1 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-3">
        <StatCard
          title="Today's Meetings"
          value={1}
          icon={<CalendarCheck2 className="text-white" />}
          color="#8B5CF6"
        />
        <StatCard
          title="This Week"
          value={1}
          icon={<CalendarClock className="text-white" />}
          color="#EC4899"
        />
        <StatCard
          title="Active Rooms"
          value={5}
          icon={<Users className="text-white" />}
          color="#10B981"
        />
        <StatCard
          title="In Progress"
          value={1}
          icon={<AlarmClock className="text-white" />}
          color="#F59E0B"
        />
      </div>

      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Today's Meetings</CardTitle>
          </CardHeader>
          <CardContent>
            <MeetingList />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming</CardTitle>
          </CardHeader>
          <CardContent className="text-center text-muted-foreground">
            <CalendarCheck2 className="mx-auto mb-2 size-8" />
            No upcoming meetings
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
