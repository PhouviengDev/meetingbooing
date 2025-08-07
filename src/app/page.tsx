
"use client";

import { useState } from 'react';
import Header from '@/components/header';
import MeetingBookingForm from '@/components/meeting-booking-form';
import MeetingDashboard from '@/components/meeting-dashboard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Plus } from 'lucide-react';

export default function Home() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <MeetingDashboard />
      </main>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Meeting</DialogTitle>
            <DialogDescription>
              Fill in the details to book a new meeting.
            </DialogDescription>
          </DialogHeader>
          <div className="px-1 py-4">
            <MeetingBookingForm />
          </div>
        </DialogContent>
      </Dialog>
      
      <Button
        className="fixed bottom-8 right-8 h-16 w-16 rounded-full shadow-lg"
        size="icon"
        onClick={() => setIsDialogOpen(true)}
      >
        <Plus className="h-8 w-8" />
        <span className="sr-only">Create New Meeting</span>
      </Button>
    </div>
  );
}
