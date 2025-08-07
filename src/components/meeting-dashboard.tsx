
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
  MapPin,
  User,
  RefreshCw,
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
    <Card className="p-2 flex items-center shadow-soft bg-card">
      <div className="flex-1">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <p className="text-base font-bold">{value}</p>
      </div>
      <div
        className="flex h-6 w-6 items-center justify-center rounded-md text-white [&_svg]:w-4 [&_svg]:h-4"
        style={{ background: gradient }}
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
          gradient="linear-gradient(to right, #4f46e5, #7c3aed)"
        />
        <StatCard
          title="This Week"
          value={1}
          icon={<CalendarClock className="text-white" />}
          gradient="linear-gradient(to right, #d946ef, #ec4899)"
        />
        <StatCard
          title="Active Rooms"
          value={5}
          icon={<MapPin className="text-white" />}
          gradient="linear-gradient(to right, #22c55e, #14b8a6)"
        />
        <StatCard
          title="In Progress"
          value={1}
          icon={<User className="text-white" />}
          gradient="linear-gradient(to right, #f97316, #f59e0b)"
        />
      </div>

      <div className="lg:col-span-2">
        <MeetingList />
      </div>

      <div className="space-y-6 lg:col-span-1">
        <Card className="shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-muted-foreground" />
                Upcoming
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center text-muted-foreground py-8">
            <CalendarCheck2 className="mx-auto mb-2 size-8" />
            No upcoming meetings
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
