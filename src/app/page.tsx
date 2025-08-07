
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
  Users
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
  SidebarTrigger,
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


function AppSidebar({
  currentView,
  setCurrentView,
}: {
  currentView: string;
  setCurrentView: (view: string) => void;
}) {
  const { setOpenMobile } = useSidebar();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleMenuClick = (view: string) => {
    setCurrentView(view);
    setOpenMobile(false);
  };

  const handleBookingClick = () => {
    setIsDialogOpen(true);
    setOpenMobile(false);
  }

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="border-r bg-card text-card-foreground"
    >
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Bot />
            </AvatarFallback>
          </Avatar>
          <span className="text-lg font-semibold">MeetingFlow</span>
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
              tooltip="Book Meeting"
              href="#"
              onClick={handleBookingClick}
            >
              <Plus />
              Book Meeting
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
              tooltip="Rooms"
              href="#"
              isActive={currentView === 'rooms'}
              onClick={() => handleMenuClick('rooms')}
            >
              <HomeIcon />
              Rooms
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarMenu className="mt-auto">
          <SidebarGroupLabel>Quick Stats</SidebarGroupLabel>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Today's Meetings" href="#">
              <Calendar />
              Today's Meetings
              <span className="ml-auto">0</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Active Rooms" href="#">
              <Book />
              Active Rooms
              <span className="ml-auto">0</span>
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
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Book a Meeting</DialogTitle>
            <DialogDescription>
             Schedule your next meeting with smart conflict detection
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <MeetingBookingForm />
          </div>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}

export default function Home() {
  const [currentView, setCurrentView] = useState('dashboard');

  return (
    <SidebarProvider>
      <AppSidebar currentView={currentView} setCurrentView={setCurrentView} />
      <SidebarInset className="flex flex-col bg-background">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          {currentView === 'dashboard' && <MeetingDashboard />}
          {currentView === 'calendar' && <CalendarView />}
          {currentView === 'rooms' && <RoomsView />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
