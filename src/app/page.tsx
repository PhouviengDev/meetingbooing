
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
  PanelLeft,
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
import type { Meeting } from '@/lib/types';
import EditMeetingForm from '@/components/edit-meeting-form';
import { cn } from '@/lib/utils';


function AppSidebar({
  currentView,
  setCurrentView,
}: {
  currentView: string;
  setCurrentView: (view: string) => void;
}) {
  const { setOpenMobile, state, toggleSidebar } = useSidebar();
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
        <Link href="/" className="flex items-center gap-4">
            <Avatar className={cn("transition-all duration-300", state === "collapsed" ? "h-8 w-8" : "h-12 w-12")}>
            <AvatarImage
              src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg"
              alt="Logo"
            />
            <AvatarFallback>C</AvatarFallback>
          </Avatar>
          <h1 className={cn("text-xl font-bold text-foreground transition-opacity duration-200", state === "collapsed" ? "opacity-0" : "opacity-100")}>CSE Meeting</h1>
        </Link>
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

      <SidebarFooter className="p-4 flex-col gap-4">
         <Button
            variant="ghost"
            className={cn("w-full justify-start gap-2", state === "collapsed" && "justify-center")}
            onClick={toggleSidebar}
          >
            <PanelLeft className={cn("transition-transform", state === "collapsed" && "rotate-180")} />
            <span className={cn("transition-opacity", state === "collapsed" ? "w-0 opacity-0" : "w-auto opacity-100")}>Collapse</span>
          </Button>

        {!isMobile && (
          user ? (
            <div className="flex items-center gap-2">
              <Avatar className="size-8">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user.displayName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className={cn("flex flex-col text-sm transition-opacity", state === "collapsed" ? "opacity-0" : "opacity-100")}>
                <span className="font-semibold">{user.displayName}</span>
                <span className="text-muted-foreground">{isAdmin ? 'Administrator' : 'Meeting Organizer'}</span>
              </div>
              <Button variant="ghost" size="icon" className="ml-auto" onClick={signOut}>
                <LogOut />
              </Button>
            </div>
          ) : (
            <div className="flex justify-center">
              <Button onClick={signInWithGoogle} variant="ghost" size="icon">
                <LogIn />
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
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [selectedDateTime, setSelectedDateTime] = useState<Date | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const handleBookMeetingClick = () => {
    setSelectedDateTime(new Date()); // Default to now if opened from header
    setSelectedRoomId(null);
    setIsBookDialogOpen(true);
  };
  
  const handleEditMeetingClick = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setIsEditDialogOpen(true);
  };

  const handleSlotClick = (date: Date, roomId?: string) => {
    setSelectedDateTime(date);
    setSelectedRoomId(roomId || null);
    setIsBookDialogOpen(true);
  };

  const closeDialogs = () => {
    setIsBookDialogOpen(false);
    setIsEditDialogOpen(false);
    setSelectedDateTime(null); 
    setSelectedRoomId(null);
    setSelectedMeeting(null);
  }

  const renderView = () => {
    switch(currentView) {
      case 'dashboard':
        return <MeetingDashboard onEditMeeting={handleEditMeetingClick} />;
      case 'my-calendar':
        return <MyCalendarView onSlotClick={handleSlotClick} />;
      case 'rooms':
        return <RoomsView />;
      case 'admin':
        return <AdminView />;
      default:
        return <MeetingDashboard onEditMeeting={handleEditMeetingClick} />;
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar currentView={currentView} setCurrentView={setCurrentView} />
      <SidebarInset className="flex flex-col">
         <Header isMobile={isMobile} />
        <main className="flex-1 overflow-auto p-4 lg:p-6">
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
       <Dialog open={isBookDialogOpen} onOpenChange={setIsBookDialogOpen}>
        <DialogContent className="max-h-[90svh] w-[95vw] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">ຈອງຫ້ອງປະຊຸມ</DialogTitle>
          </DialogHeader>
          <div className="pt-2 pb-4">
            <MeetingBookingForm selectedDateTime={selectedDateTime} selectedRoomId={selectedRoomId} onCancel={closeDialogs} />
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-h-[90svh] w-[95vw] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Edit Meeting</DialogTitle>
          </DialogHeader>
          <div className="pt-2 pb-4">
            {selectedMeeting && (
              <EditMeetingForm meeting={selectedMeeting} onCancel={closeDialogs} onSuccess={closeDialogs} />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
