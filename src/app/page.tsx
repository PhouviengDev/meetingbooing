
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
  SidebarRail,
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
  userRole,
}: {
  currentView: string;
  setCurrentView: (view: string) => void;
  userRole: string;
}) {
  const { setOpenMobile, state, toggleSidebar } = useSidebar();
  const { user, signInWithGoogle, signOut } = useAuth();
  const isMobile = useIsMobile();
  
  const handleMenuClick = (view: string) => {
    setCurrentView(view);
    setOpenMobile(false);
  };
  
  const roleName = {
      admin: 'Administrator',
      organizer: 'Meeting Organizer',
      reporter: 'Reporter',
      user: 'User',
  }[userRole] || 'User';


  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="border-r"
    >
      <SidebarRail />
      <SidebarHeader className="p-4 flex items-center justify-between">
        <Link href="/" className={cn("flex items-center gap-4", state === "collapsed" && "gap-0")}>
            <Avatar className={cn("transition-all duration-300", state === "collapsed" ? "h-8 w-8" : "h-12 w-12")}>
            <AvatarImage
              src="https://storage.googleapis.com/studioupldr-5c68f.appspot.com/user_image_uploads/01J3WJ6H7A8M9J1K3N7P5E8C9T/cse-blue-swirl-logo_1719888998499.png"
              alt="Logo"
            />
            <AvatarFallback>C</AvatarFallback>
          </Avatar>
          <h1 className={cn("text-xl font-bold text-foreground transition-opacity duration-200", state === "collapsed" ? "w-0 opacity-0" : "opacity-100")}>CSE Meeting</h1>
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
          {(userRole === 'organizer' || userRole === 'reporter' || userRole === 'admin') && (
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
          )}
          {(userRole === 'reporter' || userRole === 'admin') && (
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
          )}
          {userRole === 'admin' && (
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
        {!isMobile && (
          user ? (
            <div className={cn("flex items-center", state === 'expanded' ? "gap-2" : "justify-center")}>
              <Avatar className="size-8">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user.displayName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className={cn("flex flex-col text-sm transition-opacity", state === "collapsed" ? "w-0 opacity-0" : "opacity-100")}>
                <span className="font-semibold">{user.displayName}</span>
                <span className="text-muted-foreground">{roleName}</span>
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
                <span className="text-muted-foreground">{roleName}</span>
              </div>
            </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');
  const [isBookDialogOpen, setIsBookDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [selectedDateTime, setSelectedDateTime] = useState<Date | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState('user');
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!user?.email) {
      setUserRole('user');
      return;
    }

    const collections = ['admins', 'reporters', 'organizers'];
    const roles = ['admin', 'reporter', 'organizer'];
    let roleFound = false;

    const unsubscribes = collections.map((col, index) => {
      const q = query(
        collection(db, col),
        where('email', '==', user.email),
        where('status', '==', 'active')
      );

      return onSnapshot(q, (snapshot) => {
        if (!snapshot.empty && !roleFound) {
          setUserRole(roles[index]);
          roleFound = true;
        } else if (snapshot.empty && !roleFound && index === collections.length - 1) {
            setUserRole('user');
        }
      });
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [user]);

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
        return <MeetingDashboard onEditMeeting={handleEditMeetingClick} userRole={userRole} user={user} />;
      case 'my-calendar':
        return <MyCalendarView onSlotClick={handleSlotClick} user={user} />;
      case 'rooms':
        return <RoomsView user={user} />;
      case 'admin':
        return <AdminView user={user} />;
      default:
        return <MeetingDashboard onEditMeeting={handleEditMeetingClick} userRole={userRole} user={user} />;
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar currentView={currentView} setCurrentView={setCurrentView} userRole={userRole} />
      <SidebarInset className="flex flex-col">
         <Header isMobile={isMobile} />
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          {renderView()}
        </main>
        {(userRole === 'organizer' || userRole === 'reporter' || userRole === 'admin') && (
         <Button
          onClick={handleBookMeetingClick}
          className="fixed bottom-8 right-8 h-12 w-12 rounded-full shadow-lg"
          size="icon"
        >
          <Plus className="h-6 w-6" />
          <span className="sr-only">Create Meeting</span>
        </Button>
        )}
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
            <DialogTitle className="text-2xl font-bold">ແກ້ໄຂຂໍ້ມູນກອງປະຊຸມ</DialogTitle>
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
