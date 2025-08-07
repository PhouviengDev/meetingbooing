"use client";

import { useState } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  Building,
  Loader2,
  Sparkles,
  Search,
} from "lucide-react";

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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { conflictFreeSchedule } from "@/ai/flows/conflict-free-schedule";
import { suggestRooms } from "@/ai/flows/suggest-rooms";
import { suggestAlternativeTimes } from "@/ai/flows/alternative-suggestions";

const formSchema = z.object({
  title: z.string().min(2, { message: "Title must be at least 2 characters." }),
  date: z.date({ required_error: "A date is required." }),
  time: z.string({ required_error: "A time is required." }),
  duration: z.string({ required_error: "A duration is required." }),
  participants: z.string().min(1, { message: "At least one participant is required." }),
  meetingType: z.string().min(1, { message: "Meeting type is required." }),
  amenities: z.array(z.string()).default([]),
});

const amenitiesList = [
  { id: "projector", label: "Projector" },
  { id: "whiteboard", label: "Whiteboard" },
  { id: "ac", label: "AC" },
  { id: "video-conferencing", label: "Video Conferencing" },
];

export default function MeetingBookingForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [roomSuggestions, setRoomSuggestions] = useState<any[]>([]);
  const [alternativeSuggestions, setAlternativeSuggestions] = useState<any[]>([]);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      participants: "me@example.com, ",
      amenities: [],
    },
  });

  async function handleSuggestRooms() {
    const values = form.getValues();
    if (!values.date || !values.time || !values.duration || !values.participants) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please fill in date, time, duration, and participants to get suggestions.",
      });
      return;
    }
    
    setIsSuggesting(true);
    setRoomSuggestions([]);
    setAlternativeSuggestions([]);
    try {
      const startTime = new Date(values.date);
      const [hours, minutes] = values.time.split(':');
      startTime.setHours(parseInt(hours), parseInt(minutes));

      const res = await suggestRooms({
        meetingSize: values.participants.split(',').length,
        meetingType: values.meetingType,
        startTime: startTime.toISOString(),
        durationMinutes: parseInt(values.duration),
        requiredAmenities: values.amenities,
      });

      if (res.suggestedRooms && res.suggestedRooms.length > 0) {
        setRoomSuggestions(res.suggestedRooms);
      } else {
        toast({ title: "No suggestions found.", description: "Try adjusting your criteria." });
      }
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "AI Error", description: "Failed to get room suggestions." });
    } finally {
      setIsSuggesting(false);
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setAlternativeSuggestions([]);

    const startTime = new Date(values.date);
    const [hours, minutes] = values.time.split(':');
    startTime.setHours(parseInt(hours), parseInt(minutes));

    const endTime = new Date(startTime.getTime() + parseInt(values.duration) * 60000);

    try {
      const result = await conflictFreeSchedule({
        meetingSize: values.participants.split(',').length,
        meetingType: values.meetingType,
        preferredSlotStart: startTime.toISOString(),
        preferredSlotEnd: endTime.toISOString(),
        attendees: values.participants.split(',').map(e => e.trim()),
        requiredAmenities: values.amenities,
      });

      if (result.conflictDetails) {
        toast({
          variant: "destructive",
          title: "Booking Conflict",
          description: result.conflictDetails,
        });

        const alternatives = await suggestAlternativeTimes({
          meetingDurationMinutes: parseInt(values.duration),
          desiredStartTime: startTime.toISOString(),
          attendees: values.participants.split(',').map(e => e.trim()),
          roomId: result.recommendedRoom || 'any',
        });
        setAlternativeSuggestions(alternatives.alternativeTimeSuggestions);

      } else {
        toast({
          title: "Meeting Booked!",
          description: `Room ${result.recommendedRoom} booked from ${format(new Date(result.startTime), 'p')} to ${format(new Date(result.endTime), 'p')}.`,
        });
        form.reset();
        setRoomSuggestions([]);
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Booking Failed",
        description: "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full shadow-lg border-none bg-card/80 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="h-6 w-6" />
          New Meeting
        </CardTitle>
        <CardDescription>
          Fill in the details to book a new meeting.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meeting Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Q3 Strategy Review" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Date</FormLabel>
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
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-2">
                   <FormField
                      control={form.control}
                      name="time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Time</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {[...Array(24).keys()].flatMap(h => [`${String(h).padStart(2,'0')}:00`, `${String(h).padStart(2,'0')}:30`]).map(time => <SelectItem key={time} value={time}>{time}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="duration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="15">15 min</SelectItem>
                              <SelectItem value="30">30 min</SelectItem>
                              <SelectItem value="45">45 min</SelectItem>
                              <SelectItem value="60">60 min</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
              </div>
              <FormField
                  control={form.control}
                  name="participants"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Participants</FormLabel>
                      <FormControl>
                        <Input placeholder="user1@example.com, user2@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
              />
               <FormField
                  control={form.control}
                  name="meetingType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a meeting type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="presentation">Presentation</SelectItem>
                              <SelectItem value="team-meeting">Team Meeting</SelectItem>
                              <SelectItem value="workshop">Workshop</SelectItem>
                               <SelectItem value="1-on-1">1-on-1</SelectItem>
                               <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                      <FormMessage />
                    </FormItem>
                  )}
              />
              <FormField
                control={form.control}
                name="amenities"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                       <FormLabel className="text-base">Amenities</FormLabel>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                    {amenitiesList.map((item) => (
                      <FormField
                        key={item.id}
                        control={form.control}
                        name="amenities"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={item.id}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(item.id)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, item.id])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== item.id
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal">
                                {item.label}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                    </div>
                  </FormItem>
                )}
              />

              <div className="pt-4">
                 <Button type="button" variant="outline" onClick={handleSuggestRooms} className="w-full" disabled={isSuggesting}>
                    {isSuggesting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="mr-2 h-4 w-4" />
                    )}
                    Suggest Available Rooms
                  </Button>
              </div>

            {isSuggesting && <div className="text-center p-4"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary"/></div>}

             {roomSuggestions.length > 0 && (
                <div className="space-y-2 pt-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-primary"><Sparkles className="h-5 w-5"/>Room Suggestions</h3>
                    <div className="grid grid-cols-1 gap-2">
                        {roomSuggestions.map(room => (
                            <Card key={room.roomName} className="p-3 bg-secondary/50">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{room.roomName} <span className="text-sm font-normal text-muted-foreground">({room.roomCapacity} people)</span></p>
                                        <p className="text-xs text-muted-foreground">{room.reason}</p>
                                    </div>
                                    <Badge variant={room.isAvailable ? 'default' : 'destructive'} className={cn(room.isAvailable ? 'bg-green-500' : '')}>
                                        {room.suitabilityScore}% Match
                                    </Badge>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
            
            {alternativeSuggestions.length > 0 && (
                <div className="space-y-2 pt-4">
                    <h3 className="text-lg font-semibold text-amber-600">Alternative Times</h3>
                    <div className="grid grid-cols-1 gap-2">
                        {alternativeSuggestions.map((alt, i) => (
                            <Card key={i} className="p-3 bg-amber-50 border border-amber-200">
                                 <p className="font-semibold">{format(new Date(alt.startTime), "PPP 'at' p")}</p>
                                 <p className="text-xs text-muted-foreground">{alt.reason}</p>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Book Meeting
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
