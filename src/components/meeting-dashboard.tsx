import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MeetingList from './meeting-list';
import { List, Calendar, LayoutGrid } from 'lucide-react';

export default function MeetingDashboard() {
  return (
    <Card className="w-full h-full shadow-lg border-none bg-card/80 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Dashboard</CardTitle>
        <CardDescription>
          View and manage your upcoming meetings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="list">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="list">
              <List className="mr-2 h-4 w-4" /> List
            </TabsTrigger>
            <TabsTrigger value="calendar" disabled>
              <Calendar className="mr-2 h-4 w-4" /> Calendar
            </TabsTrigger>
            <TabsTrigger value="rooms" disabled>
              <LayoutGrid className="mr-2 h-4 w-4" /> Rooms
            </TabsTrigger>
          </TabsList>
          <TabsContent value="list" className="mt-6">
            <MeetingList />
          </TabsContent>
          <TabsContent value="calendar">
            <div className="text-center py-16 text-muted-foreground">
              Calendar view coming soon.
            </div>
          </TabsContent>
          <TabsContent value="rooms">
            <div className="text-center py-16 text-muted-foreground">
              Room view coming soon.
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
