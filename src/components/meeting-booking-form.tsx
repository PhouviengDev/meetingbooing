"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { format, addHours, differenceInMinutes, isBefore, startOfMinute } from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  MapPin,
  Loader2,
  List,
} from "lucide-react";
import { collection, addDoc, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Room, Employee } from '@/lib/types';

import { conflictFreeSchedule } from "@/ai/flows/conflict-free-schedule";
import { TimePicker } from './time-picker';

const formSchema = z.object({
  title: z.string().min(1, { message: "A title is required." }),
  startTime: z.date({ required_error: "A start time is required." }).refine((date) => {
    return !isBefore(date, startOfMinute(new Date()));
  }, {
    message: "You cannot book a meeting in the past. Please select a future time.",
  }),
  endTime: z.date({ required_error: "An end time is required." }),
  description: z.string().optional(),
  room: z.string().min(1, { message: "A room is required." }),
  presenter: z.string().min(1, { message: "A presenter is required." }),
  coordinator: z.string().min(1, { message: "A coordinator is required." }),
  attendees: z.array(z.string()).min(1, { message: "At least one attendee is required." }),
});

interface MeetingBookingFormProps {
  selectedDateTime: Date | null;
  onCancel: () => void;
}

export default function MeetingBookingForm({ selectedDateTime, onCancel }: MeetingBookingFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      attendees: [],
      startTime: selectedDateTime || new Date(),
      endTime: selectedDateTime ? addHours(selectedDateTime, 1) : addHours(new Date(), 1),
      presenter: "",
      coordinator: "",
      room: ""
    },
  });

  useEffect(() => {
    const roomsUnsub = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomsData);
    });

    const employeesUnsub = onSnapshot(collection(db, 'employees'), (snapshot) => {
      const employeesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
      setEmployees(employeesData);
    });

    return () => {
      roomsUnsub();
      employeesUnsub();
    }
  }, []);

  const [startTime, endTime] = form.watch(['startTime', 'endTime']);

  const duration = startTime && endTime ? differenceInMinutes(endTime, startTime) : 0;

  useEffect(() => {
    if (selectedDateTime) {
      form.reset({
        ...form.getValues(),
        startTime: selectedDateTime,
        endTime: addHours(selectedDateTime, 1),
      });
    }
  }, [selectedDateTime, form]);

  async function checkRoomAvailability(roomId: string, startTime: Date, endTime: Date) {
    try {
      const meetingsRef = collection(db, 'meetings');
      const q = query(
        meetingsRef,
        where('room.id', '==', roomId),
        where('startTime', '<', endTime),
        where('endTime', '>', startTime)
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.empty;
    } catch (error) {
      console.error("Error checking room availability:", error);
      return false;
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    const roomDetails = rooms.find(r => r.id === values.room) || { id: 'custom', name: values.room };

    const meetingData = {
      ...values,
      room: roomDetails,
      attendees: values.attendees.map(email => {
          const employee = employees.find(e => e.email === email);
          return {
              name: employee?.name || email,
              email: email,
              avatarUrl: employee?.avatarUrl || ''
          };
      }),
      startTime: values.startTime,
      endTime: values.endTime,
      createdAt: new Date()
    };
    
    const presenterEmployee = employees.find(e => e.email === values.presenter);
    const coordinatorEmployee = employees.find(e => e.email === values.coordinator);
    
    // Add presenter and coordinator to attendees list if not already present
    const allAttendeeEmails = new Set(values.attendees);
    if (presenterEmployee) allAttendeeEmails.add(presenterEmployee.email);
    if (coordinatorEmployee) allAttendeeEmails.add(coordinatorEmployee.email);

    try {
      // First check room availability
      const isRoomAvailable = await checkRoomAvailability(values.room, values.startTime, values.endTime);
      
      if (!isRoomAvailable) {
        toast({
          variant: "destructive",
          title: "Room Not Available",
          description: "The selected room is already booked for this time slot.",
        });
        return;
      }

      const result = await conflictFreeSchedule({
        meetingSize: allAttendeeEmails.size,
        meetingType: values.title,
        preferredSlotStart: values.startTime.toISOString(),
        preferredSlotEnd: values.endTime.toISOString(),
        attendees: Array.from(allAttendeeEmails),
        requiredAmenities: [],
        roomId: values.room,
      });

      if (result.conflictDetails) {
        toast({
          variant: "destructive",
          title: "Booking Conflict",
          description: result.conflictDetails,
        });
      } else {
        await addDoc(collection(db, "meetings"), meetingData);
        
        toast({
          title: "Meeting Booked!",
          description: `Room ${roomDetails.name} booked from ${format(values.startTime, 'p')} to ${format(values.endTime, 'p')}.`,
        });
        form.reset();
        onCancel();
      }
    } catch (error: any) {
      console.error("Error booking meeting: ", error);
      
      if (error.code === 'failed-precondition') {
        toast({
          variant: "destructive",
          title: "Index Required",
          description: (
            <div>
              <p>Firestore needs an index for this query.</p>
              <a 
                href={error.message.includes('https://') ? 
                  error.message.match(/https:\/\/[^\s]+/)[0] : 
                  'https://console.firebase.google.com/project/_/firestore/indexes'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 underline"
              >
                Click here to create the required index
              </a>
            </div>
          ),
        });
      } else {
        toast({
          variant: "destructive",
          title: "Booking Failed",
          description: error.message || "An unexpected error occurred while saving the meeting.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* ... (rest of your form JSX remains exactly the same) ... */}
      </form>
    </Form>
  );
}