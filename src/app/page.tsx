
"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
  LogIn,
  LogOut,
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import MyCalendarView from '@/components/my-calendar-view';
import { useAuth } from '@/context/auth-context';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';


function AppSidebar({
  currentView,
  setCurrentView,
}: {
  currentView: string;
  setCurrentView: (view: string) => void;
}) {
  const { setOpenMobile } = useSidebar();
  const { user, signInWithGoogle, signOut } = useAuth();
  const isMobile = useIsMobile();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user?.email) {
      const q = query(
        collection(db, 'organizers'),
        where('email', '==', user.email),
        where('status', '==', 'active')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setIsAdmin(!snapshot.empty);
      });
      return () => unsubscribe();
    } else {
      setIsAdmin(false);
    }
  }, [user]);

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
        <Link href="/" className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage
              src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg"
              alt="Logo"
            />
            <AvatarFallback>C</AvatarFallback>
          </Avatar>
          <h1 className="text-xl font-bold text-foreground">CSE Meeting</h1>
        </Link>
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
              tooltip="Meeting Room"
              href="#"
              isActive={currentView === 'rooms'}
              onClick={() => handleMenuClick('rooms')}
            >
              <HomeIcon />
              Meeting Room
            </SidebarMenuButton>
          </SidebarMenuItem>
          {isAdmin && (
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
          )}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4">
        {!isMobile && (
          user ? (
            <div className="flex items-center gap-2">
              <Avatar className="size-8">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user.displayName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-sm">
                <span className="font-semibold">{user.displayName}</span>
                <span className="text-muted-foreground">{isAdmin ? 'Administrator' : 'Meeting Organizer'}</span>
              </div>
              <Button variant="ghost" size="icon" className="ml-auto ml-1" onClick={signOut}>
                <LogOut />
              </Button>
            </div>
          ) : (
            <div className="flex justify-center">
              <Button onClick={signInWithGoogle} className="w-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" alt="Logo" />
                  <AvatarFallback>C</AvatarFallback>
                </Avatar>
                Sign In
              </Button>
            </div>
          )
        )}
         {isMobile && user && (
            <div className="flex items-center gap-2">
              <Avatar className="size-8">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user.displayName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-sm">
                <span className="font-semibold">{user.displayName}</span>
                <span className="text-muted-foreground">{isAdmin ? 'Administrator' : 'Meeting Organizer'}</span>
              </div>
            </div>
        )}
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
      case 'my-calendar':
        return <MyCalendarView onSlotClick={handleSlotClick} />;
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
            <DialogTitle className="text-2xl font-bold">ຈອງຫ້ອງປະຊຸມ</DialogTitle>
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
