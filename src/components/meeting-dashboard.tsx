
import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MeetingList from './meeting-list';
import {
  AlarmClock,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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

function RoomStatusCard() {
  const rooms = [
    { name: 'Collaboration Hub', floor: 8, center: 'Center', status: 'occupied' },
    { name: 'Executive Boardroom', floor: 20, wing: 'West Wing', status: 'available' },
    { name: 'Innovation Lab', floor: 12, wing: 'East Wing', status: 'available' },
    { name: 'Quick Sync', floor: 4, area: 'Pod Area', status: 'available' },
    { name: 'Training Center', floor: 30, wing: 'South Wing', status: 'available' },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="size-5" />
          Room Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {rooms.map((room) => (
          <div key={room.name} className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{room.name}</p>
              <p className="text-sm text-muted-foreground">
                {room.floor && `Floor ${room.floor}`}
                {room.center && `, ${room.center}`}
                {room.wing && `, ${room.wing}`}
                {room.area && `, ${room.area}`}
              </p>
            </div>
            <Badge variant={room.status === 'occupied' ? 'destructive' : 'default'} className={room.status === 'available' ? 'bg-green-500' : ''}>
              {room.status}
            </Badge>
          </div>
        ))}
      </CardContent>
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
        <RoomStatusCard />
      </div>
    </div>
  );
}
