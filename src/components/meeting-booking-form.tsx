
"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { format, addMinutes, isBefore, startOfMinute } from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  MapPin,
  Loader2,
  List,
  Check,
  ChevronsUpDown,
  PlusCircle,
} from "lucide-react";
import { collection, addDoc, onSnapshot, Timestamp, query } from 'firebase/firestore';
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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Room, Employee, Meeting } from '@/lib/types';

import { TimePicker } from './time-picker';
import { Checkbox } from './ui/checkbox';

const createFormSchema = (meetings: Meeting[]) => z.object({
  title: z.string().min(1, { message: "A title is required." }),
  startTime: z.date({ required_error: "A start time is required." }).refine((date) => {
    return !isBefore(date, startOfMinute(new Date()));
  }, {
    message: "You cannot book a meeting in the past. Please select a future time.",
  }),
  endTime: z.date({ required_error: "An end time is required." }),
  description: z.string().optional(),
  room: z.string().min(1, { message: "A room is required." }),
  presenters: z.array(z.string()).min(1, { message: "At least one presenter is required." }),
  coordinators: z.array(z.string()).min(1, { message: "At least one coordinator is required." }),
  attendees: z.array(z.string()).min(1, { message: "At least one attendee is required." }),
}).refine(data => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
}).superRefine((data, ctx) => {
    const newBookingStart = data.startTime;
    const newBookingEnd = data.endTime;

    for (const existingBooking of meetings) {
        if (existingBooking.room.id !== data.room) continue;

        const existingStart = new Date(existingBooking.startTime);
        const existingEnd = new Date(existingBooking.endTime);
        
        const overlaps = newBookingStart < existingEnd && newBookingEnd > existingStart;
        
        if (overlaps) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `ຫ້ອງປະຊຸມຖືກຈອງແລ້ວໃນເວລານີ້ ${format(existingStart, 'p')} - ${format(existingEnd, 'p')}.`,
                path: ["startTime"],
            });
            break;
        }
    }
});


interface MeetingBookingFormProps {
  selectedDateTime: Date | null;
  selectedRoomId: string | null;
  onCancel: () => void;
}

const durationOptions = [
    { label: '30 ນາທີ', value: 30 },
    { label: '1 ຊົ່ວໂມງ', value: 60 },
    { label: '1 ຊົ່ວໂມງ 30 ນາທີ', value: 90 },
    { label: '2 ຊົ່ວໂມງ', value: 120 },
    { label: '2 ຊົ່ວໂມງ 30 ນາທີ', value: 150 },
    { label: '3 ຊົ່ວໂມງ', value: 180 },
    { label: '3 ຊົ່ວໂມງ 30 ນາທີ', value: 210 },
    { label: '4 ຊົ່ວໂມງ', value: 240 },
];

export default function MeetingBookingForm({ selectedDateTime, selectedRoomId, onCancel }: MeetingBookingFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [attendeesSearch, setAttendeesSearch] = useState('');
  const [presentersSearch, setPresentersSearch] = useState('');
  const [coordinatorsSearch, setCoordinatorsSearch] = useState('');
  const [duration, setDuration] = useState<number>(60);
  const { toast } = useToast();

  const formSchema = createFormSchema(meetings);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      attendees: [],
      startTime: selectedDateTime ? startOfMinute(selectedDateTime) : startOfMinute(new Date()),
      endTime: selectedDateTime ? addMinutes(startOfMinute(selectedDateTime), 60) : addMinutes(startOfMinute(new Date()), 60),
      presenters: [],
      coordinators: [],
      room: selectedRoomId || ""
    },
  });

  useEffect(() => {
    const roomsQuery = query(collection(db, 'rooms'));
    const roomsUnsub = onSnapshot(roomsQuery, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomsData);
    });

    const employeesQuery = query(collection(db, 'employees'));
    const employeesUnsub = onSnapshot(employeesQuery, (snapshot) => {
      const employeesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
      setEmployees(employeesData);
    });

    const meetingsQuery = query(collection(db, 'meetings'));
    const meetingsUnsub = onSnapshot(meetingsQuery, (snapshot) => {
      const meetingsData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime.toDate().toISOString(),
          endTime: data.endTime.toDate().toISOString(),
        } as Meeting;
      });
      setMeetings(meetingsData);
    });

    return () => {
      roomsUnsub();
      employeesUnsub();
      meetingsUnsub();
    }
  }, []);

  useEffect(() => {
     if (selectedDateTime) {
      const newStartTime = startOfMinute(selectedDateTime);
      form.reset({
        ...form.getValues(),
        startTime: newStartTime,
        endTime: addMinutes(newStartTime, duration),
        room: selectedRoomId || form.getValues('room')
      });
    }
  }, [selectedDateTime, selectedRoomId, form, duration]);


  const handleDurationChange = (value: string) => {
    const newDuration = parseInt(value, 10);
    setDuration(newDuration);
    const startTime = form.getValues('startTime');
    if (startTime) {
      const newEndTime = addMinutes(startTime, newDuration);
      form.setValue('endTime', newEndTime, { shouldValidate: true });
    }
  };
  
  const mapEmailsToPeople = (emails: string[]) => {
      return emails.map(email => {
          const employee = employees.find(e => e.email === email);
          return { name: employee?.name || email.split('@')[0], email: email, avatarUrl: employee?.avatarUrl || '' };
      })
  }

  const handleCreateAttendee = async (attendeeName: string, fieldName: "attendees" | "presenters" | "coordinators") => {
    const newAttendeeEmail = `${attendeeName.toLowerCase().replace(/\s+/g, '.')}@cs-com.la`;
    const newAttendeeData = { name: attendeeName, email: newAttendeeEmail, avatarUrl: '' };
    try {
        await addDoc(collection(db, "employees"), newAttendeeData);
        const currentValues = form.getValues(fieldName) || [];
        form.setValue(fieldName, [...currentValues, newAttendeeEmail]);
        if (fieldName === 'attendees') setAttendeesSearch("");
        if (fieldName === 'presenters') setPresentersSearch("");
        if (fieldName === 'coordinators') setCoordinatorsSearch("");
        toast({
            title: "Attendee Created",
            description: `${attendeeName} has been added and selected.`,
        });
    } catch (e) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to create attendee.`,
        });
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    
    const roomDetails = rooms.find(r => r.id === values.room);
    if (!roomDetails) {
        toast({ variant: 'destructive', title: 'Error', description: 'Selected room not found.' });
        setIsLoading(false);
        return;
    }
        
    try {
        const meetingData = {
            title: values.title,
            description: values.description,
            startTime: Timestamp.fromDate(values.startTime),
            endTime: Timestamp.fromDate(values.endTime),
            room: {
                id: roomDetails.id,
                name: roomDetails.name,
                location: roomDetails.location
            },
            attendees: mapEmailsToPeople(values.attendees),
            presenter: mapEmailsToPeople(values.presenters),
            coordinator: mapEmailsToPeople(values.coordinators),
            createdAt: Timestamp.now()
        };
        
        await addDoc(collection(db, "meetings"), meetingData);
        
        toast({
          title: "Meeting Booked!",
          description: `Room ${roomDetails.name} booked from ${format(values.startTime, 'p')} to ${format(values.endTime, 'p')}.`,
        });

        form.reset();
        onCancel();

    } catch (error: any) {
      console.error("Error booking meeting: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not book the meeting. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const filteredEmployees = employees.filter(employee => 
    employee.name.toLowerCase().includes(attendeesSearch.toLowerCase()) ||
    employee.email.toLowerCase().includes(attendeesSearch.toLowerCase())
  );
  
  const filteredPresenters = employees.filter(employee => 
    employee.name.toLowerCase().includes(presentersSearch.toLowerCase()) ||
    employee.email.toLowerCase().includes(presentersSearch.toLowerCase())
  );
  
  const filteredCoordinators = employees.filter(employee => 
    employee.name.toLowerCase().includes(coordinatorsSearch.toLowerCase()) ||
    employee.email.toLowerCase().includes(coordinatorsSearch.toLowerCase())
  );
  
  const showCreateAttendeeOption = attendeesSearch && !employees.some(emp => emp.name.toLowerCase() === attendeesSearch.toLowerCase());
  const showCreatePresenterOption = presentersSearch && !employees.some(emp => emp.name.toLowerCase() === presentersSearch.toLowerCase());
  const showCreateCoordinatorOption = coordinatorsSearch && !employees.some(emp => emp.name.toLowerCase() === coordinatorsSearch.toLowerCase());

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ປະເພດກອງປະຊຸມ</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <List className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="ເລືອກປະເພດກອງປະຊຸມ" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Chairman Committee">ຄະນະປະທານ</SelectItem>
                  <SelectItem value="Vice Chairman Committee">ຄະນະຮອງປະທານ</SelectItem>
                  <SelectItem value="Director Committee">ຄະນະຜູ້ອຳນວຍການ</SelectItem>
                  <SelectItem value="Department and Section Committee">ຄະນະຝ່າຍ ແລະ ຂະແໜງ</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="startTime"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>ເວລາເລີ່ມ</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP p")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={(date) => {
                        if(date) {
                            const newDate = new Date(date.setHours(field.value.getHours(), field.value.getMinutes()));
                            field.onChange(newDate);
                             form.setValue('endTime', addMinutes(newDate, duration));
                        }
                      }}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                    <div className="p-4 border-t">
                      <TimePicker date={field.value} setDate={(date) => {
                         field.onChange(date);
                         form.setValue('endTime', addMinutes(date, duration));
                      }} />
                    </div>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
            <FormLabel>ໄລຍະເວລາ</FormLabel>
            <Select onValueChange={handleDurationChange} defaultValue={String(duration)}>
                <FormControl>
                    <SelectTrigger>
                        <Clock className="mr-2 h-4 w-4" />
                        <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                </FormControl>
                <SelectContent>
                    {durationOptions.map(option => (
                        <SelectItem key={option.value} value={String(option.value)}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </div>

        </div>
        <FormField
            control={form.control}
            name="endTime"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>ເວລາສິ້ນສຸດ</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP p")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                       disabled={(date) => date < form.getValues('startTime')}
                      initialFocus
                    />
                     <div className="p-4 border-t">
                      <TimePicker date={field.value} setDate={field.onChange} />
                    </div>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

         <FormField
            control={form.control}
            name="room"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ສະຖານທີ</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <MapPin className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="ເລືອກຫ້ອງປະຊຸມ" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name} ({room.location})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

         <FormField
          control={form.control}
          name="attendees"
          render={({ field }) => (
            <FormItem>
               <FormLabel>ຜູ້ເຂົ້າຮ່ວມ</FormLabel>
                <Popover>
                    <PopoverTrigger asChild>
                         <Button variant="outline" className="w-full justify-start text-muted-foreground">
                            <Users className="mr-2 h-4 w-4" />
                            {field.value?.length > 0 ? `${field.value.length} selected` : 'ເລືອກຜູ້ເຂົ້າຮ່ວມ'}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0">
                         <Command>
                            <CommandInput 
                                placeholder="Search attendees..." 
                                value={attendeesSearch}
                                onValueChange={setAttendeesSearch}
                                className="h-9"
                            />
                            <CommandList>
                               <CommandEmpty>{showCreateAttendeeOption ? 'No results found.' : 'No results found.'}</CommandEmpty>
                               <CommandGroup>
                                 {filteredEmployees.map((employee) => (
                                    <CommandItem
                                        key={employee.id}
                                        value={`${employee.name} ${employee.email}`}
                                        onSelect={() => {
                                            const newAttendees = field.value.includes(employee.email)
                                                ? field.value.filter((email) => email !== employee.email)
                                                : [...field.value, employee.email];
                                            field.onChange(newAttendees);
                                        }}
                                    >
                                        <Checkbox
                                            className="mr-2"
                                            checked={field.value.includes(employee.email)}
                                            onCheckedChange={(checked) => {
                                                const newAttendees = checked
                                                    ? [...field.value, employee.email]
                                                    : field.value.filter((email) => email !== employee.email);
                                                return field.onChange(newAttendees);
                                            }}
                                        />
                                        <span>{employee.name}</span>
                                    </CommandItem>
                                ))}
                                {showCreateAttendeeOption && (
                                    <CommandItem
                                        onSelect={() => handleCreateAttendee(attendeesSearch, "attendees")}
                                        className="text-primary"
                                    >
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Create and select "{attendeesSearch}"
                                    </CommandItem>
                                )}
                               </CommandGroup>
                           </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
                <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <FormField
                control={form.control}
                name="presenters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ຜູ້ນຳສະເໜີ</FormLabel>
                     <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-start text-muted-foreground">
                                <Users className="mr-2 h-4 w-4" />
                                {field.value?.length > 0 ? `${field.value.length} selected` : 'ເລືອກຜູ້ນຳສະເໜີ'}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput 
                                placeholder="Search presenters..." 
                                value={presentersSearch}
                                onValueChange={setPresentersSearch}
                                className="h-9"
                            />
                            <CommandList>
                                <CommandEmpty>{showCreatePresenterOption ? 'No results found.' : 'No results found.'}</CommandEmpty>
                                <CommandGroup>
                                 {filteredPresenters.map((employee) => (
                                    <CommandItem
                                        key={employee.id}
                                        value={`${employee.name} ${employee.email}`}
                                        onSelect={() => {
                                            const newValues = field.value.includes(employee.email)
                                                ? field.value.filter((email) => email !== employee.email)
                                                : [...field.value, employee.email];
                                            field.onChange(newValues);
                                        }}
                                    >
                                        <Checkbox
                                            className="mr-2"
                                            checked={field.value.includes(employee.email)}
                                            onCheckedChange={(checked) => {
                                                const newValues = checked
                                                    ? [...field.value, employee.email]
                                                    : field.value.filter((email) => email !== employee.email);
                                                return field.onChange(newValues);
                                            }}
                                        />
                                        <span>{employee.name}</span>
                                    </CommandItem>
                                ))}
                                {showCreatePresenterOption && (
                                    <CommandItem
                                        onSelect={() => handleCreateAttendee(presentersSearch, "presenters")}
                                        className="text-primary"
                                    >
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Create and select "{presentersSearch}"
                                    </CommandItem>
                                )}
                               </CommandGroup>
                           </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="coordinators"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ຜູ້ປະສານງານ</FormLabel>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-start text-muted-foreground">
                                <Users className="mr-2 h-4 w-4" />
                                {field.value?.length > 0 ? `${field.value.length} selected` : 'ເລືອກຜູ້ປະສານງານ'}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput 
                                placeholder="Search coordinators..." 
                                value={coordinatorsSearch}
                                onValueChange={setCoordinatorsSearch}
                                className="h-9"
                            />
                             <CommandList>
                                <CommandEmpty>{showCreateCoordinatorOption ? 'No results found.' : 'No results found.'}</CommandEmpty>
                                <CommandGroup>
                                 {filteredCoordinators.map((employee) => (
                                    <CommandItem
                                        key={employee.id}
                                        value={`${employee.name} ${employee.email}`}
                                        onSelect={() => {
                                            const newValues = field.value.includes(employee.email)
                                                ? field.value.filter((email) => email !== employee.email)
                                                : [...field.value, employee.email];
                                            field.onChange(newValues);
                                        }}
                                    >
                                        <Checkbox
                                            className="mr-2"
                                            checked={field.value.includes(employee.email)}
                                            onCheckedChange={(checked) => {
                                                const newValues = checked
                                                    ? [...field.value, employee.email]
                                                    : field.value.filter((email) => email !== employee.email);
                                                return field.onChange(newValues);
                                            }}
                                        />
                                        <span>{employee.name}</span>
                                    </CommandItem>
                                ))}
                                {showCreateCoordinatorOption && (
                                    <CommandItem
                                        onSelect={() => handleCreateAttendee(coordinatorsSearch, "coordinators")}
                                        className="text-primary"
                                    >
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Create and select "{coordinatorsSearch}"
                                    </CommandItem>
                                )}
                               </CommandGroup>
                              </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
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
              <FormLabel>ລາຍລະອຽດ</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="ອະທິບາຍເນື້ອໃນຂອງກອງປະຊຸມ"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            ຍົກເລີກ
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            ກົດສ້າງ
          </Button>
        </div>
      </form>
    </Form>
  );
}


    