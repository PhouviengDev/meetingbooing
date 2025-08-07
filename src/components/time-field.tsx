
"use client"

import { DateFieldState, DateSegment as IDateSegment, TimeFieldState, useDateField, useDateSegment, useTimeField } from "react-aria";
import {
  DateInput,
  DatePickerStateOptions,
  Time,
  useDatePickerState,
  useTimeFieldState,
} from "react-stately";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import React from "react";
import { TimeValue } from "react-aria";
import { DateFieldStateOptions } from "@react-stately/datepicker";
import { TimePicker } from "@react-aria/datepicker";
import { getHours, getMinutes } from "date-fns";

interface DateSegmentProps {
  segment: IDateSegment;
  state: TimeFieldState;
}

function DateSegment({ segment, state }: DateSegmentProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { segmentProps } = useDateSegment(segment, state, ref);

  return (
    <div
      {...segmentProps}
      ref={ref}
      className={cn(
        "focus:rounded-[2px] focus:bg-accent focus:text-accent-foreground focus:outline-none",
        "tabular-nums",
        segment.isPlaceholder ? "text-muted-foreground" : "",
      )}
    >
      {segment.text}
    </div>
  );
}

function TimeField({value, onChange}:{value?: Date, onChange?: (time: TimeValue)=>void}) {
    const state = useTimeFieldState({
        value: value ? {hour: getHours(value), minute: getMinutes(value), second: 0, millisecond: 0} : undefined,
        onChange
    });
    const ref = React.useRef<HTMLDivElement>(null);
    const { labelProps, fieldProps } = useTimeField({}, state, ref);
  
    return (
      <div className="flex flex-col items-start">
        <div {...fieldProps} ref={ref} className="inline-flex h-10 w-full flex-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus:outline-none items-center">
          {state.segments.map((segment, i) => (
            <DateSegment key={i} segment={segment} state={state} />
          ))}
        </div>
      </div>
    );
  }

export { TimeField };
