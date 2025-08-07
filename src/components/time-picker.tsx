
"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { setHours, setMinutes } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TimePickerProps {
  date: Date;
  setDate: (date: Date) => void;
}

export function TimePicker({ date, setDate }: TimePickerProps) {
  const handleHourChange = (hour: string) => {
    const newDate = setHours(date, parseInt(hour));
    setDate(newDate);
  };

  const handleMinuteChange = (minute: string) => {
    const newDate = setMinutes(date, parseInt(minute));
    setDate(newDate);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="hours" className="text-sm font-medium">
          Hour
        </Label>
        <Select
          onValueChange={handleHourChange}
          defaultValue={String(date.getHours()).padStart(2, '0')}
        >
          <SelectTrigger id="hours">
            <SelectValue placeholder="Select hour" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 24 }, (_, i) => (
              <SelectItem key={i} value={String(i)}>
                {String(i).padStart(2, "0")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="minutes" className="text-sm font-medium">
          Minute
        </Label>
        <Select
          onValueChange={handleMinuteChange}
          defaultValue={String(date.getMinutes()).padStart(2, '0')}
        >
          <SelectTrigger id="minutes">
            <SelectValue placeholder="Select minute" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 60 }, (_, i) => (
              <SelectItem key={i} value={String(i)}>
                {String(i).padStart(2, "0")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
