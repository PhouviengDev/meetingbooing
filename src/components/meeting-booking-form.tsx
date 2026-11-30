"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { format, isBefore, startOfMinute, parse, addMinutes as addMinutesDateFns, startOfDay, endOfDay, subDays, getDay } from "date-fns";
import {
  Calendar as CalendarIcon,
  Users,
  MapPin,
  Loader2,
  List,
  PlusCircle,
  XCircle,
  ConciergeBell,
  Link,
  FileText,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { collection, addDoc, onSnapshot, Timestamp, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  findRoomConflictInList,
  isPhysicalRoomId,
  saveMeetingWithOverlapCheck,
  RoomOverlapError,
} from '@/lib/check-room-overlap';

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
  CommandSeparator,
} from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { cn, isIOS } from "@/lib/utils";
import type { Room, Employee, Meeting, Person } from '@/lib/types';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';
import { useAuth } from '@/context/auth-context';
import { suggestAlternativeTimes, type SuggestAlternativeTimesOutput } from '@/ai/flows/alternative-suggestions';
import { Switch } from './ui/switch';

const initialFacilitiesOptions = [
    { id: 'it_support', label: 'IT Support' },
    { id: 'coffee_break', label: 'Coffee Break' },
];

const createFormSchema = (meetings: Meeting[], getSuggestions: (data: any) => Promise<void>) => z.object({
  title: z.string().min(1, { message: "A title is required." }),
  date: z.date({ required_error: "A date is required." }),
  startTime: z.string().min(1, "Start time is required."),
  duration: z.coerce.number().min(1, "Duration is required."),
  endTime: z.string().min(1, "End time is required."),
  description: z.string().optional(),
  room: z.string().optional(),
  isOnlineMeeting: z.boolean().default(false),
  joinUrl: z.string().optional(),
  presenters: z.array(z.string()).min(1, { message: "At least one presenter is required." }),
  coordinators: z.array(z.string()).min(1, { message: "At least one coordinator is required." }),
  attendees: z.array(z.string()).min(1, { message: "At least one attendee is required." }),
  facilities: z.array(z.string()).optional(),
}).refine(data => {
    if (!data.isOnlineMeeting && !data.room) {
      return false;
    }
    return true;
}, {
    message: "A room is required for in-person meetings.",
    path: ["room"],
}).refine(data => {
    const startDateTime = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.startTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const endDateTime = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.endTime}`, 'yyyy-MM-dd HH:mm', new Date());
    return endDateTime > startDateTime;
}, {
    message: "End time must be after start time.",
    path: ["endTime"],
}).refine(data => {
    const startDateTime = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.startTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const now = startOfMinute(new Date());
    return !isBefore(startDateTime, now);
}, {
    message: "ບໍ່ສາມາດເລືອກເວລາທີ່ຜ່ານໄປແລ້ວ.",
    path: ["startTime"],
}).superRefine(async (data, ctx) => {
    // Check overlap whenever a physical room is selected — including hybrid (online + room) meetings
    if (!isPhysicalRoomId(data.room)) return;

    const newBookingStart = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.startTime}`, 'yyyy-MM-dd HH:mm', new Date());
    const newBookingEnd = addMinutesDateFns(newBookingStart, data.duration);

    const conflict = findRoomConflictInList(meetings, data.room, newBookingStart, newBookingEnd);

    if (conflict) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `ຫ້ອງປະຊຸມຖືກຈອງແລ້ວໃນເວລານີ້ ${format(conflict.startTime, 'HH:mm')} - ${format(conflict.endTime, 'HH:mm')}.`,
            path: ["startTime"],
        });
        await getSuggestions(data);
    }
}).refine(data => {
  if (data.isOnlineMeeting && (!data.joinUrl || !z.string().url().safeParse(data.joinUrl).success)) {
    return false;
  }
  return true;
}, {
  message: "A valid meeting link is required for online meetings.",
  path: ["joinUrl"],
});


interface MeetingBookingFormProps {
  selectedDateTime: Date | null;
  selectedRoomId: string | null;
  onCancel: () => void;
}

export default function MeetingBookingForm({ selectedDateTime, selectedRoomId, onCancel }: MeetingBookingFormProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const isSubmittingRef = useRef(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [attendeesSearch, setAttendeesSearch] = useState('');
  const [presentersSearch, setPresentersSearch] = useState('');
  const [coordinatorsSearch, setCoordinatorsSearch] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestAlternativeTimesOutput['alternativeTimeSuggestions']>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [facilitiesOptions, setFacilitiesOptions] = useState(initialFacilitiesOptions);
  const [facilitiesSearch, setFacilitiesSearch] = useState('');
  const { toast } = useToast();

  const getSuggestions = async (data: any) => {
      if (!isPhysicalRoomId(data.room) || !data.duration || !data.attendees) return;
      setIsSuggesting(true);
      setSuggestions([]);
      try {
        const desiredStartTime = parse(`${format(data.date, 'yyyy-MM-dd')} ${data.startTime}`, 'yyyy-MM-dd HH:mm', new Date());
        const result = await suggestAlternativeTimes({
          meetingDurationMinutes: data.duration,
          desiredStartTime: desiredStartTime.toISOString(),
          attendees: data.attendees,
          roomId: data.room,
        });
        setSuggestions(result.alternativeTimeSuggestions);
      } catch (error) {
        console.error("Failed to get suggestions:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not fetch alternative time suggestions."
        })
      } finally {
        setIsSuggesting(false);
      }
    };

  const formSchema = createFormSchema(meetings, getSuggestions);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      attendees: [],
      date: selectedDateTime || new Date(),
      startTime: selectedDateTime ? format(selectedDateTime, 'HH:mm') : '',
      duration: 30,
      endTime: '',
      presenters: [],
      coordinators: [],
      room: selectedRoomId || "",
      isOnlineMeeting: false,
      facilities: [],
      joinUrl: "",
    },
  });

  const startTime = form.watch("startTime");
  const duration = form.watch("duration");
  const date = form.watch("date");
  const roomId = form.watch("room");
  const isOnlineMeeting = form.watch("isOnlineMeeting");

  const selectedSlotRange = useMemo(() => {
    if (!date || !startTime || !duration) return null;
    try {
      const start = parse(`${format(date, 'yyyy-MM-dd')} ${startTime}`, 'yyyy-MM-dd HH:mm', new Date());
      if (isNaN(start.getTime())) return null;
      const end = addMinutesDateFns(start, Number(duration));
      if (isNaN(end.getTime()) || end <= start) return null;
      return { start, end };
    } catch {
      return null;
    }
  }, [date, startTime, duration]);

  const selectedRoomConflict = useMemo(() => {
    if (!selectedSlotRange || !isPhysicalRoomId(roomId)) return null;
    return findRoomConflictInList(meetings, roomId, selectedSlotRange.start, selectedSlotRange.end);
  }, [meetings, roomId, selectedSlotRange]);

  useEffect(() => {
    setSuggestions([]); // Clear suggestions when room changes
  }, [roomId]);

  useEffect(() => {
    if (startTime && duration && date) {
      try {
        const startDateTime = parse(`${format(date, 'yyyy-MM-dd')} ${startTime}`, 'yyyy-MM-dd HH:mm', new Date());
        const endDateTime = addMinutesDateFns(startDateTime, duration);
        form.setValue('endTime', format(endDateTime, 'HH:mm'));
        setSuggestions([]); // Clear suggestions when time changes
      } catch (e) {
        // handle invalid date format during input
      }
    }
  }, [startTime, duration, date, form]);

  useEffect(() => {
    if (!user) return;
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
  }, [user]);
  
  useEffect(() => {
    if (!date || !db) return;

    const windowStart = subDays(startOfDay(date), 1);
    const windowEnd = endOfDay(date);

    const meetingsQuery = query(
      collection(db, 'meetings'),
      where('startTime', '>=', Timestamp.fromDate(windowStart)),
      where('startTime', '<=', Timestamp.fromDate(windowEnd))
    );

    const meetingsUnsub = onSnapshot(meetingsQuery, (snapshot) => {
      const meetingsData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate ? data.startTime.toDate().toISOString() : new Date(data.startTime).toISOString(),
          endTime: data.endTime?.toDate ? data.endTime.toDate().toISOString() : new Date(data.endTime).toISOString(),
        } as Meeting;
      });
      setMeetings(meetingsData);
    });

    return () => meetingsUnsub();
  }, [date])


  useEffect(() => {
     if (selectedDateTime) {
      form.reset({
        ...form.getValues(),
        date: selectedDateTime,
        startTime: format(selectedDateTime, 'HH:mm'),
        room: selectedRoomId || form.getValues('room')
      });
    }
  }, [selectedDateTime, selectedRoomId, form]);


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
        const docRef = await addDoc(collection(db, "employees"), newAttendeeData);
        const newEmployee = { id: docRef.id, ...newAttendeeData };
        setEmployees(prev => [...prev, newEmployee]);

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

  const handleCreateFacility = (facilityName: string) => {
    const newFacility = { id: facilityName.toLowerCase().replace(/\s+/g, '_'), label: facilityName };
    setFacilitiesOptions(prev => [...prev, newFacility]);
    const currentValues = form.getValues("facilities") || [];
    form.setValue("facilities", [...currentValues, newFacility.id]);
    setFacilitiesSearch("");
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (isSubmittingRef.current) return;
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to book a meeting.' });
        return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);

    try {
      let roomDetails: Room | undefined | null = null;

      if (values.room && values.room !== 'online') {
        roomDetails = rooms.find(r => r.id === values.room);
      }
      if (!roomDetails && values.isOnlineMeeting) {
        roomDetails = { id: 'online', name: 'Online Meeting', location: 'Online' };
      }

      if (!roomDetails) {
          toast({ variant: 'destructive', title: 'Error', description: 'Selected room not found.' });
          return;
      }

      const startDateTime = parse(`${format(values.date, 'yyyy-MM-dd')} ${values.startTime}`, 'yyyy-MM-dd HH:mm', new Date());
      const endDateTime = addMinutesDateFns(startDateTime, values.duration);

      const meetingData = {
          title: values.title,
          description: values.description,
          startTime: Timestamp.fromDate(startDateTime),
          endTime: Timestamp.fromDate(endDateTime),
          room: {
              id: roomDetails.id,
              name: roomDetails.name,
              location: roomDetails.location
          },
          attendees: mapEmailsToPeople(values.attendees),
          presenter: mapEmailsToPeople(values.presenters),
          coordinator: mapEmailsToPeople(values.coordinators),
          facilities: values.facilities,
          isOnlineMeeting: values.isOnlineMeeting,
          joinUrl: values.joinUrl || '',
          createdAt: Timestamp.now(),
          createdBy: {
              name: user.displayName || 'Unknown',
              email: user.email || 'Unknown',
          },
          status: 'scheduled',
      };

      // Atomically verify physical room availability on the server (including hybrid online+room meetings) and save
      await saveMeetingWithOverlapCheck({
        mode: 'create',
        roomId: roomDetails.id,
        startTime: startDateTime,
        endTime: endDateTime,
        meetingData,
      });

      toast({
        title: "Meeting Booked!",
        description: isPhysicalRoomId(roomDetails.id)
          ? `Room ${roomDetails.name} booked from ${format(startDateTime, 'p')} to ${format(endDateTime, 'p')}.`
          : `Online meeting booked from ${format(startDateTime, 'p')} to ${format(endDateTime, 'p')}.`
      });

      form.reset();
      onCancel();
    } catch (error: any) {
      if (error instanceof RoomOverlapError) {
        const conflict = error.conflictingMeeting;
        toast({
          variant: 'destructive',
          title: 'ຫ້ອງປະຊຸມບໍ່ວ່າງ',
          description: `ຫ້ອງ ${conflict.roomName} ຖືກຈອງແລ້ວ ເວລາ ${format(conflict.startTime, 'HH:mm')} - ${format(conflict.endTime, 'HH:mm')}. ກະລຸນາເລືອກເວລາ ຫຼື ຫ້ອງອື່ນ.`,
        });
        return;
      }
      console.error("Error booking meeting: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not book the meeting. Please try again.",
      });
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  }

  const getFilteredAndSelectedEmployees = (allEmployees: Employee[], selectedEmails: string[], searchTerm: string) => {
    const selected = allEmployees.filter(emp => selectedEmails.includes(emp.email));
    
    const suggestions = allEmployees.filter(emp => {
      if (selectedEmails.includes(emp.email)) return false;
      if (!searchTerm) return true;
      return emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             emp.email.toLowerCase().includes(searchTerm.toLowerCase());
    });

    return { selected, suggestions };
  }

  const { selected: selectedAttendees, suggestions: suggestedAttendees } = getFilteredAndSelectedEmployees(employees, form.getValues('attendees') || [], attendeesSearch);
  const { selected: selectedPresenters, suggestions: suggestedPresenters } = getFilteredAndSelectedEmployees(employees, form.getValues('presenters') || [], presentersSearch);
  const { selected: selectedCoordinators, suggestions: suggestedCoordinators } = getFilteredAndSelectedEmployees(employees, form.getValues('coordinators') || [], coordinatorsSearch);
  
  const showCreateAttendeeOption = attendeesSearch && !employees.some(emp => emp.name.toLowerCase() === attendeesSearch.toLowerCase());
  const showCreatePresenterOption = presentersSearch && !employees.some(emp => emp.name.toLowerCase() === presentersSearch.toLowerCase());
  const showCreateCoordinatorOption = coordinatorsSearch && !employees.some(emp => emp.name.toLowerCase() === coordinatorsSearch.toLowerCase());
  const showCreateFacilityOption = facilitiesSearch && !facilitiesOptions.some(opt => opt.label.toLowerCase() === facilitiesSearch.toLowerCase());

  const useNativeDatePicker = isIOS();
  
  const handleSuggestionClick = (suggestion: SuggestAlternativeTimesOutput['alternativeTimeSuggestions'][0]) => {
    const suggestedTime = new Date(suggestion.startTime);
    form.setValue('date', suggestedTime);
    form.setValue('startTime', format(suggestedTime, 'HH:mm'));
    form.trigger('startTime'); // Re-validate the field
  };

  const handleSelect = (
    field: "attendees" | "presenters" | "coordinators",
    email: string
  ) => {
    const currentValues = form.getValues(field) || [];
    const newValues = currentValues.includes(email)
      ? currentValues.filter((e) => e !== email)
      : [...currentValues, email];
    form.setValue(field, newValues, { shouldValidate: true });

    switch (field) {
        case 'attendees':
            setAttendeesSearch('');
            break;
        case 'presenters':
            setPresentersSearch('');
            break;
        case 'coordinators':
            setCoordinatorsSearch('');
            break;
    }
  };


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
        
        <div className="flex items-start gap-2 text-sm text-muted-foreground break-words text-justify">
            <FileText className="h-4 w-4 flex-shrink-0 mt-1" />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="w-full">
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
        </div>


        <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>ວັນທີ</FormLabel>
                 {useNativeDatePicker ? (
                  <FormControl>
                    <Input
                      type="date"
                      className="w-full"
                      value={field.value ? format(field.value, 'yyyy-MM-dd') : ''}
                      onChange={(e) => {
                          const dateValue = e.target.value;
                          field.onChange(parse(dateValue, 'yyyy-MM-dd', new Date()));
                      }}
                    />
                  </FormControl>
                ) : (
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
                          format(field.value, "PPP")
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
                      disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="startTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ເວລາເລີ່ມ</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ໄລຍະເວລາ</FormLabel>
                 <Select onValueChange={(value) => field.onChange(Number(value))} defaultValue={String(field.value)}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="15">15 ນາທີ</SelectItem>
                    <SelectItem value="30">30 ນາທີ</SelectItem>
                    <SelectItem value="45">45 ນາທີ</SelectItem>
                    <SelectItem value="60">1 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="90">1.5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="120">2 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="150">2.5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="180">3 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="210">3.5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="240">4 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="270">4.5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="300">5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="330">5.5 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="360">6 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="420">7 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="480">8 ຊົ່ວໂມງ</SelectItem>
                    <SelectItem value="540">9 ຊົ່ວໂມງ</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="endTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ເວລາສິ້ນສຸດ</FormLabel>
                <FormControl>
                  <Input type="time" {...field} readOnly className="bg-muted" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        { (isSuggesting || suggestions.length > 0) && (
          <div className="p-4 bg-accent/50 rounded-lg border border-dashed border-accent-foreground/30 space-y-3">
             <div className="flex items-center gap-2 text-sm text-accent-foreground/80">
                <Lightbulb className="w-4 h-4" />
                <h4 className="font-semibold">Alternative Times</h4>
             </div>
             {isSuggesting ? (
                 <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin"/>
                    <span>Finding available slots...</span>
                 </div>
             ) : (
                <div className="flex flex-wrap gap-2">
                    {suggestions.length > 0 ? (
                        suggestions.map((s, i) => (
                        <Button
                            key={i}
                            type="button"
                            variant="outline"
                            size="sm"
                            className="bg-background hover:bg-background/80"
                            onClick={() => handleSuggestionClick(s)}
                        >
                            {format(new Date(s.startTime), 'p')}
                        </Button>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground">No alternative times found in the next 24 hours.</p>
                    )}
                </div>
             )}
          </div>
        )}

         <FormField
            control={form.control}
            name="room"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ສະຖານທີ</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(value === '__none__' ? '' : value)}
                  value={field.value || ''}
                >
                  <FormControl>
                    <SelectTrigger>
                      <MapPin className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="ເລືອກຫ້ອງປະຊຸມ" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {isOnlineMeeting && (
                      <SelectItem value="__none__">ບໍ່ລະບຸຫ້ອງ (Online Meeting)</SelectItem>
                    )}
                    {rooms.filter(r => r.name !== 'Microsoft Teams Meeting').map((room) => {
                      const roomConflict = selectedSlotRange
                        ? findRoomConflictInList(meetings, room.id, selectedSlotRange.start, selectedSlotRange.end)
                        : null;
                      return (
                        <SelectItem
                          key={room.id}
                          value={room.id}
                          disabled={Boolean(roomConflict) && field.value !== room.id}
                        >
                          {room.name} ({room.location})
                          {roomConflict
                            ? ` — ຖືກຈອງແລ້ວ ${format(roomConflict.startTime, 'HH:mm')} - ${format(roomConflict.endTime, 'HH:mm')}`
                            : ''}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {selectedRoomConflict && (
                  <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-2.5 text-xs text-destructive">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      ຫ້ອງ {selectedRoomConflict.roomName} ຖືກຈອງແລ້ວ ເວລາ{' '}
                      {format(selectedRoomConflict.startTime, 'HH:mm')} -{' '}
                      {format(selectedRoomConflict.endTime, 'HH:mm')}. ກະລຸນາເລືອກຫ້ອງອື່ນ, ປ່ຽນເວລາ
                      {isOnlineMeeting ? ', ຫຼື ເລືອກ ບໍ່ລະບຸຫ້ອງ (Online Meeting)' : ''}.
                    </span>
                  </div>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        
        <FormField
          control={form.control}
          name="isOnlineMeeting"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Online Meeting</FormLabel>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        {isOnlineMeeting && (
            <FormField
              control={form.control}
              name="joinUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Meeting Link</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Link className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="https://teams.microsoft.com/..." {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        )}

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
                            {field.value?.length > 0 ? `${field.value.length} ຄົນ` : 'ເລືອກຜູ້ເຂົ້າຮ່ວມ'}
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
                              <ScrollArea className="h-48">
                                {selectedAttendees.length > 0 && (
                                  <CommandGroup heading="Selected">
                                    {selectedAttendees.map((employee) => (
                                      <CommandItem
                                          key={`selected-${employee.id}`}
                                          value={`${employee.name} ${employee.email}`}
                                          onSelect={() => handleSelect("attendees", employee.email)}
                                      >
                                        <Checkbox className="mr-2" checked={true} />
                                        <span>{employee.name}</span>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                )}

                                {suggestedAttendees.length > 0 && (
                                   <CommandGroup heading="Suggestions">
                                     {suggestedAttendees.map((employee) => (
                                        <CommandItem
                                            key={employee.id}
                                            value={`${employee.name} ${employee.email}`}
                                            onSelect={() => handleSelect("attendees", employee.email)}
                                        >
                                            <Checkbox className="mr-2" checked={false} />
                                            <span>{employee.name}</span>
                                        </CommandItem>
                                    ))}
                                   </CommandGroup>
                                )}
                                
                                {showCreateAttendeeOption && (
                                    <CommandGroup>
                                      <CommandItem
                                          onSelect={() => handleCreateAttendee(attendeesSearch, "attendees")}
                                          className="text-primary"
                                      >
                                          <PlusCircle className="mr-2 h-4 w-4" />
                                          Create and select "{attendeesSearch}"
                                      </CommandItem>
                                    </CommandGroup>
                                )}
                               <CommandEmpty>{!showCreateAttendeeOption && 'No results found.'}</CommandEmpty>
                              </ScrollArea>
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
                                {field.value?.length > 0 ? `${field.value.length} ຄົນ` : 'ເລືອກຜູ້ນຳສະເໜີ'}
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
                              <ScrollArea className="h-48">
                                {selectedPresenters.length > 0 && (
                                  <CommandGroup heading="Selected">
                                    {selectedPresenters.map((employee) => (
                                      <CommandItem
                                        key={`selected-presenter-${employee.id}`}
                                        value={`${employee.name} ${employee.email}`}
                                        onSelect={() => handleSelect("presenters", employee.email)}
                                      >
                                        <Checkbox className="mr-2" checked={true} />
                                        <span>{employee.name}</span>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                )}

                                {suggestedPresenters.length > 0 && (
                                  <CommandGroup heading="Suggestions">
                                    {suggestedPresenters.map((employee) => (
                                      <CommandItem
                                          key={`suggested-presenter-${employee.id}`}
                                          value={`${employee.name} ${employee.email}`}
                                          onSelect={() => handleSelect("presenters", employee.email)}
                                      >
                                        <Checkbox className="mr-2" checked={false} />
                                        <span>{employee.name}</span>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                )}

                                {showCreatePresenterOption && (
                                    <CommandGroup>
                                      <CommandItem
                                          onSelect={() => handleCreateAttendee(presentersSearch, "presenters")}
                                          className="text-primary"
                                      >
                                          <PlusCircle className="mr-2 h-4 w-4" />
                                          Create and select "{presentersSearch}"
                                      </CommandItem>
                                    </CommandGroup>
                                )}
                               <CommandEmpty>{!showCreatePresenterOption && 'No results found.'}</CommandEmpty>
                              </ScrollArea>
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
                                {field.value?.length > 0 ? `${field.value.length} ຄົນ` : 'ເລືອກຜູ້ປະສານງານ'}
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
                                <ScrollArea className="h-48">
                                  {selectedCoordinators.length > 0 && (
                                    <CommandGroup heading="Selected">
                                      {selectedCoordinators.map((employee) => (
                                        <CommandItem
                                          key={`selected-coordinator-${employee.id}`}
                                          value={`${employee.name} ${employee.email}`}
                                          onSelect={() => handleSelect("coordinators", employee.email)}
                                        >
                                          <Checkbox className="mr-2" checked={true} />
                                          <span>{employee.name}</span>
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  )}
                                  
                                  {suggestedCoordinators.length > 0 && (
                                    <CommandGroup heading="Suggestions">
                                      {suggestedCoordinators.map((employee) => (
                                        <CommandItem
                                            key={`suggested-coordinator-${employee.id}`}
                                            value={`${employee.name} ${employee.email}`}
                                            onSelect={() => handleSelect("coordinators", employee.email)}
                                        >
                                            <Checkbox className="mr-2" checked={false} />
                                            <span>{employee.name}</span>
                                        </CommandItem>
                                    ))}
                                    </CommandGroup>
                                  )}
                                  
                                  {showCreateCoordinatorOption && (
                                      <CommandGroup>
                                        <CommandItem
                                            onSelect={() => handleCreateAttendee(coordinatorsSearch, "coordinators")}
                                            className="text-primary"
                                        >
                                            <PlusCircle className="mr-2 h-4 w-4" />
                                            Create and select "{coordinatorsSearch}"
                                        </CommandItem>
                                      </CommandGroup>
                                  )}
                                 <CommandEmpty>{!showCreateCoordinatorOption && 'No results found.'}</CommandEmpty>
                                </ScrollArea>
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
          name="facilities"
          render={({ field }) => (
            <FormItem>
               <FormLabel>ສິ່ງອຳນວຍຄວາມສະດວກ</FormLabel>
                <Popover>
                    <PopoverTrigger asChild>
                         <Button variant="outline" className="w-full justify-start text-muted-foreground">
                            <ConciergeBell className="mr-2 h-4 w-4" />
                            {field.value?.length > 0 ? `${field.value.length} selected` : 'ເລືອກສິ່ງອຳນວຍຄວາມສະດວກ'}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0">
                         <Command>
                            <CommandInput 
                                placeholder="Search facilities..." 
                                value={facilitiesSearch}
                                onValueChange={setFacilitiesSearch}
                                className="h-9"
                            />
                            <CommandList>
                                <CommandGroup>
                                    {facilitiesOptions.map((option) => (
                                        <CommandItem
                                            key={option.id}
                                            value={option.label}
                                            onSelect={() => {
                                                const newValues = field.value?.includes(option.id)
                                                    ? field.value.filter((id) => id !== option.id)
                                                    : [...(field.value || []), option.id];
                                                field.onChange(newValues);
                                            }}
                                        >
                                            <Checkbox
                                                className="mr-2"
                                                checked={field.value?.includes(option.id)}
                                            />
                                            <span>{option.label}</span>
                                        </CommandItem>
                                    ))}
                                    {showCreateFacilityOption && (
                                      <CommandItem
                                          onSelect={() => handleCreateFacility(facilitiesSearch)}
                                          className="text-primary"
                                      >
                                          <PlusCircle className="mr-2 h-4 w-4" />
                                          Create and select "{facilitiesSearch}"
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
        
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            ຍົກເລີກ
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            ຢືນຢັນການຈອງ
          </Button>
        </div>
      </form>
    </Form>
  );
}
