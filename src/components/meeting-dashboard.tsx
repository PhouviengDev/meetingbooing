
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
  gradient,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
}) {
  return (
    <Card className="p-4 flex items-center text-white shadow-soft" style={{ background: gradient }}>
      <div className="flex-1">
        <p className="text-sm font-medium text-white/90">{title}</p>
        <p className="text-3xl font-bold">{value}</p>
      </div>
      <div
        className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/20"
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
          gradient="linear-gradient(to right, #6D28D9, #A78BFA)"
        />
        <StatCard
          title="This Week"
          value={1}
          icon={<CalendarClock className="text-white" />}
          gradient="linear-gradient(to right, #DB2777, #F9A8D4)"
        />
        <StatCard
          title="Active Rooms"
          value={5}
          icon={<Users className="text-white" />}
          gradient="linear-gradient(to right, #059669, #6EE7B7)"
        />
        <StatCard
          title="In Progress"
          value={1}
          icon={<AlarmClock className="text-white" />}
          gradient="linear-gradient(to right, #D97706, #FBBF24)"
        />
      </div>

      <div className="lg:col-span-2">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Today's Meetings</CardTitle>
          </CardHeader>
          <CardContent>
            <MeetingList />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 lg:col-span-1">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Upcoming</CardTitle>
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
