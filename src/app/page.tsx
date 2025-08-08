
"use client";

import React, { useState } from 'react';
import {
  Book,
  Bot,
  Calendar,
  ChevronDown,
  LayoutDashboard,
  Plus,
  Settings,
  User,
  HomeIcon,
  Users,
  Shield,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import MeetingBookingForm from '@/components/meeting-booking-form';
import MeetingDashboard from '@/components/meeting-dashboard';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import CalendarView from '@/components/calendar-view';
import RoomsView from '@/components/rooms-view';
import Header from '@/components/header';
import AdminView from '@/components/admin-view';
import { useIsMobile } from '@/hooks/use-mobile';
import MicrosoftCalendarView from '@/components/microsoft-calendar-view';
import MyCalendarView from '@/components/my-calendar-view';


function AppSidebar({
  currentView,
  setCurrentView,
}: {
  currentView: string;
  setCurrentView: (view: string) => void;
}) {
  const { setOpenMobile } = useSidebar();

  const handleMenuClick = (view: string) => {
    setCurrentView(view);
    setOpenMobile(false);
  };

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="border-r"
    >
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Calendar className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold">MeetingFlow</span>
            <span className="text-xs text-muted-foreground">Smart Booking Platform</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-2">
        <SidebarMenu>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Dashboard"
              href="#"
              isActive={currentView === 'dashboard'}
              onClick={() => handleMenuClick('dashboard')}
            >
              <LayoutDashboard />
              Dashboard
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Calendar"
              href="#"
              isActive={currentView === 'calendar'}
              onClick={() => handleMenuClick('calendar')}
            >
              <Calendar />
              Calendar
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="My Calendar"
              href="#"
              isActive={currentView === 'my-calendar'}
              onClick={() => handleMenuClick('my-calendar')}
            >
              <Calendar />
              My Calendar
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Microsoft Calendar"
              href="#"
              isActive={currentView === 'microsoft-calendar'}
              onClick={() => handleMenuClick('microsoft-calendar')}
            >
              <Calendar />
              Microsoft Calendar
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Meeting Room"
              href="#"
              isActive={currentView === 'rooms'}
              onClick={() => handleMenuClick('rooms')}
            >
              <HomeIcon />
              Meeting Room
            </SidebarMenuButton>
          </SidebarMenuItem>
           <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Admin"
              href="#"
              isActive={currentView === 'admin'}
              onClick={() => handleMenuClick('admin')}
            >
              <Shield />
              Admin
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarMenu className="mt-auto">
          <SidebarGroupLabel>Quick Stats</SidebarGroupLabel>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Today's Meetings" href="#">
              <Calendar />
              Today's Meetings
              <span className="ml-auto text-muted-foreground">0</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Active Rooms" href="#">
              <Book />
              Active Rooms
              <span className="ml-auto text-muted-foreground">0</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center gap-2">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-primary-foreground">
              U
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col text-sm">
            <span className="font-semibold">User</span>
            <span className="text-muted-foreground">Meeting Organizer</span>
          </div>
          <Button variant="ghost" size="icon" className="ml-auto">
            <Settings />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export default function Home() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDateTime, setSelectedDateTime] = useState<Date | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const handleBookMeetingClick = () => {
    setSelectedDateTime(new Date()); // Default to now if opened from header
    setSelectedRoomId(null);
    setIsDialogOpen(true);
  };

  const handleSlotClick = (date: Date, roomId?: string) => {
    setSelectedDateTime(date);
    setSelectedRoomId(roomId || null);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setSelectedDateTime(null); // Reset after closing
    setSelectedRoomId(null);
  }

  const renderView = () => {
    switch(currentView) {
      case 'dashboard':
        return <MeetingDashboard />;
      case 'calendar':
        return <CalendarView onSlotClick={handleSlotClick} />;
      case 'my-calendar':
        return <MyCalendarView onSlotClick={handleSlotClick} />;
      case 'microsoft-calendar':
        return <MicrosoftCalendarView onSlotClick={handleSlotClick}/>;
      case 'rooms':
        return <RoomsView />;
      case 'admin':
        return <AdminView />;
      default:
        return <MeetingDashboard />;
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar currentView={currentView} setCurrentView={setCurrentView} />
      <SidebarInset className="flex flex-col">
         <Header isMobile={isMobile} />
        <main className="flex-1 overflow-auto p-6">
          {renderView()}
        </main>
         <Button
          onClick={handleBookMeetingClick}
          className="fixed bottom-8 right-8 h-12 w-12 rounded-full shadow-lg"
          size="icon"
        >
          <Plus className="h-6 w-6" />
          <span className="sr-only">Create Meeting</span>
        </Button>
      </SidebarInset>
       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90svh] w-[95vw] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Book a Meeting</DialogTitle>
            <DialogDescription>
             Schedule your next meeting with smart conflict detection
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <MeetingBookingForm selectedDateTime={selectedDateTime} selectedRoomId={selectedRoomId} onCancel={closeDialog} />
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
