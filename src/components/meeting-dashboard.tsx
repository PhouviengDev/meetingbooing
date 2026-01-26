"use client";

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import MeetingList from './meeting-list';
import {
  AlarmClock,
  CalendarCheck2,
  CalendarClock,
  Users,
  User,
  List,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  FileSpreadsheet,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { collection, onSnapshot, query, where, Timestamp, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, isWithinInterval, format, addDays, addHours, subDays, isToday, formatInTimeZone } from 'date-fns';
import { la } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import type { Meeting } from '@/lib/types';
import type { User as FirebaseUser } from 'firebase/auth';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { generatePdf } from '@/lib/pdf-generator';
import { generateExcel } from '@/lib/excel-generator';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";


type StatFilterType = 'today' | 'this_week' | 'upcoming' | 'in_progress' | 'all';

function StatCard({
  title,
  value,
  icon,
  color,
  onClick,
  isActive,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  onClick: () => void;
  isActive: boolean;
}) {
  return (
     <Button 
        onClick={onClick}
        variant="ghost" 
        className={cn(
            "h-auto w-full p-0 text-left",
            isActive && "ring-2 ring-primary ring-offset-2 rounded-lg"
        )}
     >
        <Card className="p-1 flex items-center justify-between gap-2 shadow-soft bg-card w-full h-full">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-white"
              style={{ background: color }}
            >
              {icon}
            </div>
            <p className="text-xs" style={{ color: color }}>{title}</p>
          </div>
          <div className="text-base font-bold" style={{ color }}>{value}</div>
        </Card>
    </Button>
  );
}

const meetingTypes = [
    { value: 'all', label: 'ທຸກປະເພດ' },
    { value: "Chairman Committee", label: "ຄະນະປະທານ" },
    { value: "Vice Chairman Committee", label: "ຄະນະຮອງປະທານ" },
    { value: "Director Committee", label: "ຄະນະຜູ້ອຳນວຍການ" },
    { value: "Department and Section Committee", label: "ຄະນະຝ່າຍ ແລະ ຂະແໜງ" },
];

const timeOfDayOptions = [
    { value: 'all', label: 'ໝົດມື້' },
    { value: 'morning', label: 'ຕອນເຊົ້າ' },
    { value: 'evening', label: 'ຕອນບ່າຍ' },
]

interface MeetingDashboardProps {
  onEditMeeting: (meeting: Meeting) => void;
  userRole: string;
  user: FirebaseUser | null;
}

export default function MeetingDashboard({ onEditMeeting, userRole, user }: MeetingDashboardProps) {
  const [todaysMeetingsCount, setTodaysMeetingsCount] = useState(0);
  const [thisWeekMeetingsCount, setThisWeekMeetingsCount] = useState(0);
  const [upcomingMeetingsCount, setUpcomingMeetingsCount] = useState(0);
  const [inProgressMeetingsCount, setInProgressMeetingsCount] = useState(0);
  const [meetingTypeFilter, setMeetingTypeFilter] = useState('all');
  const [timeOfDayFilter, setTimeOfDayFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [statFilter, setStatFilter] = useState<StatFilterType>('all');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadPdfDialogOpen, setIsDownloadPdfDialogOpen] = useState(false);
  const [department, setDepartment] = useState('');
  const [isExcelDownloading, setIsExcelDownloading] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const { toast } = useToast();


  useEffect(() => {
    const now = new Date();
    const startOfCurrentWeek = startOfWeek(now, { weekStartsOn: 1 });
    const endOfCurrentWeek = endOfWeek(now, { weekStartsOn: 1 });
    
    const startOfSelectedWeek = startOfWeek(selectedDate, { weekStartsOn: 1 });
    const endOfSelectedWeek = endOfWeek(selectedDate, { weekStartsOn: 1 });

    const startDate = startOfCurrentWeek < startOfSelectedWeek ? startOfCurrentWeek : startOfSelectedWeek;
    const endDate = endOfCurrentWeek > endOfSelectedWeek ? endOfCurrentWeek : endOfSelectedWeek;

    // A broader query to get meetings that could be in either the current week or selected week
    const meetingsQuery = query(
      collection(db, "meetings"),
      where("startTime", ">=", Timestamp.fromDate(startDate)),
      where("startTime", "<=", Timestamp.fromDate(endDate))
    );

    const unsubscribe = onSnapshot(meetingsQuery, (querySnapshot) => {
      const startOfSelectedDay = startOfDay(selectedDate);
      const endOfSelectedDay = endOfDay(selectedDate);
      const oneHourFromNow = addHours(now, 1);

      let weeklyCount = 0;
      let dailyCount = 0;
      let inProgressCount = 0;
      let upcomingCount = 0;

      const allMeetings = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startTime: data.startTime.toDate(),
          endTime: data.endTime.toDate(),
          status: data.status || 'scheduled',
        };
      }).filter(meeting => meeting.status !== 'cancelled');

      allMeetings.forEach(meeting => {
        const startTime = meeting.startTime;
        const endTime = meeting.endTime;
        
        // This week: startTime is between the start and end of the CURRENT week.
        if (isWithinInterval(startTime, { start: startOfCurrentWeek, end: endOfCurrentWeek })) {
          weeklyCount++;
        }
        
        // Today: startTime is between the start and end of SELECTED day.
        if (isWithinInterval(startTime, { start: startOfSelectedDay, end: endOfSelectedDay })) {
          dailyCount++;
        }
        
        // In Progress: The current time is between the meeting's start and end time.
        if (isWithinInterval(now, { start: startTime, end: endTime })) {
          inProgressCount++;
        }
        
        // Upcoming: startTime is between now and one hour from now.
        if (isWithinInterval(startTime, { start: now, end: oneHourFromNow })) {
          upcomingCount++;
        }
      });

      setThisWeekMeetingsCount(weeklyCount);
      setTodaysMeetingsCount(dailyCount);
      setInProgressMeetingsCount(inProgressCount);
      setUpcomingMeetingsCount(upcomingCount);
    });

    return () => unsubscribe();
  }, [selectedDate]);

  const handleDownloadPdf = async () => {
    if (!department.trim()) {
      toast({
          variant: "destructive",
          title: "Department Required",
          description: "Please enter the department name.",
      });
      return;
    }
    setIsDownloading(true);
    try {
      const start = startOfDay(selectedDate);
      const end = endOfDay(selectedDate);

      const q = query(
        collection(db, "meetings"),
        where("startTime", ">=", Timestamp.fromDate(start)),
        where("startTime", "<=", Timestamp.fromDate(end)),
        orderBy("startTime", "asc")
      );

      const querySnapshot = await getDocs(q);
      const meetingsForPdf: Meeting[] = [];
      querySnapshot.forEach((doc) => {
          const data = doc.data();
          if (data.status === 'scheduled') {
            meetingsForPdf.push({
                id: doc.id,
                ...data,
                startTime: data.startTime.toDate().toISOString(),
                endTime: data.endTime.toDate().toISOString(),
            } as Meeting);
          }
      });

      if (meetingsForPdf.length === 0) {
          toast({
              variant: "default",
              title: "No Meetings",
              description: "There are no meetings scheduled for the selected date to generate a PDF.",
          });
          setIsDownloading(false);
          return;
      }
      
      const committeeOrder = [
        "Chairman Committee",
        "Vice Chairman Committee",
        "Director Committee",
        "Department and Section Committee"
      ];
      
      meetingsForPdf.sort((a, b) => {
        const aRank = committeeOrder.indexOf(a.title);
        const bRank = committeeOrder.indexOf(b.title);

        if (aRank !== bRank) {
          const finalARank = aRank === -1 ? committeeOrder.length : aRank;
          const finalBRank = bRank === -1 ? committeeOrder.length : bRank;
          return finalARank - finalBRank;
        }

        const aTime = new Date(a.startTime).getTime();
        const bTime = new Date(b.startTime).getTime();
        return aTime - bTime;
      });

      await generatePdf(meetingsForPdf, department);
      setIsDownloadPdfDialogOpen(false);
      setDepartment('');
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        variant: "destructive",
        title: "PDF Generation Failed",
        description: "There was an error while generating the PDF. Please try again.",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadExcel = async () => {
    setIsExcelDownloading(true);
    try {
      const start = startOfDay(selectedDate);
      const end = endOfDay(selectedDate);

      const q = query(
        collection(db, "meetings"),
        where("startTime", ">=", Timestamp.fromDate(start)),
        where("startTime", "<=", Timestamp.fromDate(end)),
        orderBy("startTime", "asc")
      );

      const querySnapshot = await getDocs(q);
      const meetingsForExcel: Meeting[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status === 'scheduled') {
          meetingsForExcel.push({
            id: doc.id,
            ...data,
            startTime: data.startTime.toDate().toISOString(),
            endTime: data.endTime.toDate().toISOString(),
          } as Meeting);
        }
      });

      if (meetingsForExcel.length === 0) {
        toast({
          variant: "default",
          title: "No Meetings",
          description: "There are no meetings scheduled for the selected date to generate an Excel file.",
        });
        return;
      }

      const committeeOrder = [
        "Chairman Committee",
        "Vice Chairman Committee",
        "Director Committee",
        "Department and Section Committee"
      ];

      meetingsForExcel.sort((a, b) => {
        const aRank = committeeOrder.indexOf(a.title);
        const bRank = committeeOrder.indexOf(b.title);

        if (aRank !== bRank) {
          const finalARank = aRank === -1 ? committeeOrder.length : aRank;
          const finalBRank = bRank === -1 ? committeeOrder.length : bRank;
          return finalARank - finalBRank;
        }

        const aTime = new Date(a.startTime).getTime();
        const bTime = new Date(b.startTime).getTime();
        return aTime - bTime;
      });

      generateExcel(meetingsForExcel);
    } catch (error) {
      console.error("Error generating Excel:", error);
      toast({
        variant: "destructive",
        title: "Excel Generation Failed",
        description: "There was an error while generating the Excel file. Please try again.",
      });
    } finally {
      setIsExcelDownloading(false);
    }
  };


  const handleStatFilterClick = (filter: StatFilterType) => {
    setStatFilter(currentFilter => {
        const newFilter = currentFilter === filter ? 'all' : filter;
        if (newFilter === 'today' || newFilter === 'in_progress' || newFilter === 'upcoming') {
            setSelectedDate(new Date());
        }
        return newFilter;
    });
  };

  const handlePrevDay = () => {
    setSelectedDate(prevDate => subDays(prevDate, 1));
  };

  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate, 1));
  };
  
  const handleSetToday = () => {
    setSelectedDate(new Date());
  }

  const statCardTitle = isToday(selectedDate) ? "ກອງປະຊຸມມື້ນີ້" : `ປະຊຸມວັນທີ ${format(selectedDate, 'dd/MM')}`;
  
  return (
    <TooltipProvider>
      <div className="grid grid-cols-1 gap-1 lg:grid-cols-3">
        <div className="col-span-1 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-4">
          <StatCard
            title={statCardTitle}
            value={todaysMeetingsCount}
            icon={<CalendarCheck2 />}
            color="#4f46e5"
            onClick={() => handleStatFilterClick('today')}
            isActive={statFilter === 'today'}
          />
          <StatCard
            title="ກອງປະຊຸມອາທິດນີ້"
            value={thisWeekMeetingsCount}
            icon={<CalendarClock />}
            color="#d946ef"
            onClick={() => handleStatFilterClick('this_week')}
            isActive={statFilter === 'this_week'}
          />
          <StatCard
            title="ກອງປະຊຸມໃນອີກ 1 ຊົ່ວໂມງຖັດໄປ"
            value={upcomingMeetingsCount}
            icon={<AlarmClock />}
            color="#22c55e"
            onClick={() => handleStatFilterClick('upcoming')}
            isActive={statFilter === 'upcoming'}
          />
          <StatCard
            title="ກຳລັງປະຊຸມ"
            value={inProgressMeetingsCount}
            icon={<User />}
            color="#f97316"
            onClick={() => handleStatFilterClick('in_progress')}
            isActive={statFilter === 'in_progress'}
          />
        </div>

        <div className="lg:col-span-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mb-1">
              <div className='flex items-center gap-2'>
                <h2 className="text-base font-semibold text-center sm:text-left flex-shrink-0">
                    ລາຍການວາລະກອງປະຊຸມ
                </h2>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={() => setIsDownloadPdfDialogOpen(true)} disabled={isExcelDownloading}>
                        <Download className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>ດາວໂຫຼດ PDF</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleDownloadExcel} disabled={isExcelDownloading || isDownloading}>
                        {isExcelDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <FileSpreadsheet className="h-4 w-4" />
                        )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>ດາວໂຫຼດ Excel</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="grid grid-cols-2 gap-1 w-full sm:w-auto sm:min-w-[360px]">
                  <Select value={meetingTypeFilter} onValueChange={setMeetingTypeFilter}>
                      <SelectTrigger className="h-8">
                          <SelectValue placeholder="Filter by type" />
                      </SelectTrigger>
                      <SelectContent>
                          {meetingTypes.map(type => (
                              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                  <Select value={timeOfDayFilter} onValueChange={setTimeOfDayFilter}>
                      <SelectTrigger className="h-8">
                          <SelectValue placeholder="Filter by time" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeOfDayOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                        ))}
                      </SelectContent>
                  </Select>
              </div>
          </div>
          <div className="border-b mb-1">
            <div className="flex items-center justify-center p-1 gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePrevDay}>
                  <ChevronLeft className="h-4 w-4" />
              </Button>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "h-8 w-auto min-w-[150px] justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: la }) : <span>ເລືອກວັນທີ</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    locale={la}
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) setSelectedDate(date);
                      setIsCalendarOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Button variant="outline" className="h-8" onClick={handleSetToday}>
                ມື້ນີ້
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNextDay}>
                  <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="pt-0">
              <MeetingList 
                  selectedDate={selectedDate} 
                  meetingTypeFilter={meetingTypeFilter} 
                  timeOfDayFilter={timeOfDayFilter} 
                  statFilter={statFilter} 
                  onEdit={onEditMeeting} 
                  userRole={userRole} 
                  user={user} 
              />
          </div>
        </div>
      </div>
      <Dialog open={isDownloadPdfDialogOpen} onOpenChange={(isOpen) => {
        setIsDownloadPdfDialogOpen(isOpen);
        if (!isOpen) {
          setDepartment('');
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Download Meeting</DialogTitle>
            <DialogDescription>
             ກະລຸນາໃສ່ຊື່ພະແນກ ທີ່ຈະເພີ່ມຢູ່ໃນໝາຍເຫດ
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 grid gap-4">
            <Label htmlFor="department">ພະແນກ</Label>
            <Input 
              id="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Human Resources" 
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDownloadPdfDialogOpen(false); setDepartment(''); }}>ຍົກເລີກ</Button>
            <Button onClick={handleDownloadPdf} disabled={isDownloading}>
              {isDownloading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              ຢືນຢັນ ແລະ ດາວໂຫຼດ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
