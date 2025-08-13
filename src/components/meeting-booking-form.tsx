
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
import type { Room, Employee } from '@/lib/types';

import { conflictFreeSchedule } from "@/ai/flows/conflict-free-schedule";
import { TimePicker } from './time-picker';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { suggestAlternativeTimes } from '@/ai/flows/alternative-suggestions';
import { Checkbox } from './ui/checkbox';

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
}).refine(data => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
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
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [alternativeSuggestions, setAlternativeSuggestions] = useState<any[]>([]);
  const [attendeesSearch, setAttendeesSearch] = useState('');
  const [duration, setDuration] = useState<number>(60);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      attendees: [],
      startTime: selectedDateTime ? startOfMinute(selectedDateTime) : startOfMinute(new Date()),
      endTime: selectedDateTime ? addMinutes(startOfMinute(selectedDateTime), 60) : addMinutes(startOfMinute(new Date()), 60),
      presenter: "",
      coordinator: "",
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

    return () => {
      roomsUnsub();
      employeesUnsub();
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
  
  const handleSuggestionClick = (suggestion: any) => {
    const newStartTime = new Date(suggestion.startTime);
    form.setValue('startTime', newStartTime);
    form.setValue('endTime', addMinutes(newStartTime, duration));
    form.setValue('room', suggestion.roomId);
    setConflictError(null);
    setAlternativeSuggestions([]);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setConflictError(null);
    setAlternativeSuggestions([]);

    const roomDetails = rooms.find(r => r.id === values.room);
    if (!roomDetails) {
        toast({ variant: 'destructive', title: 'Error', description: 'Selected room not found.' });
        setIsLoading(false);
        return;
    }
    
    const presenterEmployee = employees.find(e => e.email === values.presenter);
    const coordinatorEmployee = employees.find(e => e.email === values.coordinator);

    const allAttendeeEmails = new Set(values.attendees);
    if (presenterEmployee) allAttendeeEmails.add(presenterEmployee.email);
    if (coordinatorEmployee) allAttendeeEmails.add(coordinatorEmployee.email);


    try {
      const result = await conflictFreeSchedule({
        meetingSize: allAttendeeEmails.size,
        meetingType: values.title,
        preferredSlotStart: values.startTime.toISOString(),
        preferredSlotEnd: values.endTime.toISOString(),
        attendees: Array.from(allAttendeeEmails),
        requiredAmenities: [],
        roomId: values.room,
      });

      const isRoomConflict = result.conflictDetails?.toLowerCase().includes('ຫ້ອງປະຊຸມຖືກຈອງແລ້ວ');

      if (isRoomConflict) {
        setConflictError(result.conflictDetails);

        // Fetch alternative suggestions
        const suggestionsResult = await suggestAlternativeTimes({
          meetingDurationMinutes: duration,
          desiredStartTime: values.startTime.toISOString(),
          attendees: Array.from(allAttendeeEmails),
          roomId: values.room,
        });

        if (suggestionsResult.alternativeTimeSuggestions.length > 0) {
          setAlternativeSuggestions(suggestionsResult.alternativeTimeSuggestions);
        }

      } else {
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
            attendees: values.attendees.map(email => {
                const employee = employees.find(e => e.email === email);
                return { name: employee?.name || email, email: email, avatarUrl: employee?.avatarUrl || '' };
            }),
            presenter: { name: presenterEmployee?.name || values.presenter, email: values.presenter },
            coordinator: { name: coordinatorEmployee?.name || values.coordinator, email: values.coordinator },
            createdAt: Timestamp.now()
        };
        
        await addDoc(collection(db, "meetings"), meetingData);
        
        let toastDescription = `Room ${roomDetails.name} booked from ${format(values.startTime, 'p')} to ${format(values.endTime, 'p')}.`;
        if (result.conflictDetails) {
            toastDescription += ` ${result.conflictDetails}`;
        }
        
        toast({
          title: "Meeting Booked!",
          description: toastDescription,
        });

        form.reset();
        onCancel();
      }
    } catch (error: any) {
      console.error("Error booking meeting: ", error);
      setConflictError(error.message || "An unexpected error occurred while saving the meeting.");
    } finally {
      setIsLoading(false);
    }
  }

  const filteredEmployees = employees.filter(employee => 
    employee.name.toLowerCase().includes(attendeesSearch.toLowerCase()) ||
    employee.email.toLowerCase().includes(attendeesSearch.toLowerCase())
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {conflictError && (
          <Alert variant="destructive">
            <AlertTitle>ການຈອງຊ້ຳກັນ</AlertTitle>
            <AlertDescription>
                {conflictError}
                {alternativeSuggestions.length > 0 && (
                    <div className="mt-4">
                        <h4 className="font-semibold mb-2">Here are some alternative slots:</h4>
                        <div className="flex flex-wrap gap-2">
                            {alternativeSuggestions.map((s, i) => (
                                <Button key={i} variant="outline" size="sm" onClick={() => handleSuggestionClick(s)}>
                                    {format(new Date(s.startTime), "MMM d, p")} ({rooms.find(r => r.id === s.roomId)?.name})
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
            </AlertDescription>
          </Alert>
        )}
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
                               <CommandEmpty>No results found.</CommandEmpty>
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
                name="presenter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ຜູ້ນຳສະເໜີ</FormLabel>
                     <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                            >
                              <Users className="mr-2 h-4 w-4" />
                              {field.value
                                ? employees.find((employee) => employee.email === field.value)?.name
                                : "ເລືອກຜູ້ນຳສະເໜີ"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput placeholder="Search presenter..." />
                            <CommandList>
                                <CommandEmpty>No presenter found.</CommandEmpty>
                                <CommandGroup>
                                  {employees.map((employee) => (
                                    <CommandItem
                                      value={employee.name}
                                      key={employee.email}
                                      onSelect={() => {
                                        form.setValue("presenter", employee.email)
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          employee.email === field.value ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {employee.name}
                                    </CommandItem>
                                  ))}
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
                name="coordinator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ຜູ້ປະສານງານ</FormLabel>
                    <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                            >
                              <Users className="mr-2 h-4 w-4" />
                              {field.value
                                ? employees.find((employee) => employee.email === field.value)?.name
                                : "ເລືອກຜູ້ປະສານງານ"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput placeholder="Search coordinator..." />
                             <CommandList>
                                <CommandEmpty>No coordinator found.</CommandEmpty>
                                <CommandGroup>
                                  {employees.map((employee) => (
                                    <CommandItem
                                      value={employee.name}
                                      key={employee.email}
                                      onSelect={() => {
                                        form.setValue("coordinator", employee.email)
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          employee.email === field.value ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {employee.name}
                                    </CommandItem>
                                  ))}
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
