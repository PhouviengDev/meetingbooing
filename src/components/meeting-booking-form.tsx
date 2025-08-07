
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
import { collection, addDoc, onSnapshot } from 'firebase/firestore';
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
      endTime: values.endTime
    };
    
    const presenterEmployee = employees.find(e => e.email === values.presenter);
    const coordinatorEmployee = employees.find(e => e.email === values.coordinator);
    
    // Add presenter and coordinator to attendees list if not already present
    const allAttendeeEmails = new Set(values.attendees);
    if (presenterEmployee) allAttendeeEmails.add(presenterEmployee.email);
    if (coordinatorEmployee) allAttendeeEmails.add(coordinatorEmployee.email);


    try {
      const result = await conflictFreeSchedule({
        meetingSize: allAttendeeEmails.size,
        meetingType: values.title, // Use title as meeting type
        preferredSlotStart: values.startTime.toISOString(),
        preferredSlotEnd: values.endTime.toISOString(),
        attendees: Array.from(allAttendeeEmails),
        requiredAmenities: [], // This can be extended later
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
          description: `Room ${result.recommendedRoom} booked from ${format(new Date(result.startTime), 'p')} to ${format(new Date(result.endTime), 'p')}.`,
        });
        form.reset();
        onCancel();
      }
    } catch (error) {
      console.error("Error booking meeting: ", error);
      toast({
        variant: "destructive",
        title: "Booking Failed",
        description: "An unexpected error occurred while saving the meeting.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-6">
              {/* Meeting Details */}
              <div className="space-y-4">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <List className="h-5 w-5" />
                  Meeting Details
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meeting Title *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a title" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Chairman Committee">Chairman Committee</SelectItem>
                            <SelectItem value="Vice Chairman Committee">Vice Chairman Committee</SelectItem>
                            <SelectItem value="Director Committee">Director Committee</SelectItem>
                            <SelectItem value="Department and Section Committee">Department and Section Committee</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Meeting agenda and details"
                            className="resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

               {/* Timing */}
              <div className="space-y-4">
                 <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Clock className="h-5 w-5" />
                  Timing
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <FormField
                      control={form.control}
                      name="startTime"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Start Time *</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? (
                                    format(field.value, "PPP p")
                                  ) : (
                                    <span>Pick a date and time</span>
                                  )}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 flex">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                                initialFocus
                              />
                               <div className="p-3 border-l">
                                  <TimePicker
                                      date={field.value}
                                      setDate={field.onChange}
                                  />
                               </div>
                            </PopoverContent>
                          </Popover>
                           <div className="flex flex-col space-y-2 pt-2">
                              <FormLabel>Duration</FormLabel>
                              <Input
                                  readOnly
                                  value={`${duration > 0 ? duration : 0} min`}
                                  className="text-center bg-muted"
                              />
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="endTime"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Time *</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? (
                                    format(field.value, "PPP p")
                                  ) : (
                                    <span>Pick a date and time</span>
                                  )}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 flex">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                                initialFocus
                              />
                              <div className="p-3 border-l">
                                  <TimePicker
                                      date={field.value}
                                      setDate={field.onChange}
                                  />
                              </div>
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
              </div>


              {/* Room & Location */}
              <div className="space-y-4">
                 <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <MapPin className="h-5 w-5" />
                  Room & Location
                </h3>
                 <FormField
                    control={form.control}
                    name="room"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meeting Room *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a room" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                             {rooms.map(room => (
                              <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
                            ))}
                            <SelectItem value="Microsoft Teams Meeting">Microsoft Teams Meeting</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

              {/* People */}
               <div className="space-y-4">
                 <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Users className="h-5 w-5" />
                  People
                </h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="presenter"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Presenter *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select presenter" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                               {employees.map(employee => (
                                <SelectItem key={employee.id} value={employee.email}>{employee.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="coordinator"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Coordinator *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select coordinator" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                               {employees.map(employee => (
                                <SelectItem key={employee.id} value={employee.email}>{employee.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                 </div>
                 <FormField
                  control={form.control}
                  name="attendees"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Add Attendees *</FormLabel>
                       <Select onValueChange={(value) => field.onChange([...field.value, value])}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select attendees to add" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                             {employees.map(employee => (
                                <SelectItem key={employee.id} value={employee.email}>{employee.name}</SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                         <div className="flex flex-wrap gap-2 pt-2">
                          {field.value.map((attendee) => (
                            <div key={attendee} className="flex items-center gap-2 bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm">
                              {employees.find(e => e.email === attendee)?.name || attendee}
                              <button type="button" onClick={() => field.onChange(field.value.filter(a => a !== attendee))} className="text-muted-foreground hover:text-foreground">
                                &times;
                              </button>
                            </div>
                          ))}
                        </div>
                      <FormMessage />
                    </FormItem>
                  )}
              />
              </div>

            </div>
            
            <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Book Meeting
                </Button>
            </div>
          </form>
        </Form>
  );
}
