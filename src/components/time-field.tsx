
"use client"

import { useTimeField, useLocale, useDateSegment } from "react-aria";
import { useTimeFieldState } from "react-stately";
import { cn } from "@/lib/utils";
import React from "react";
import type { TimeValue } from "react-aria";
import { getHours, getMinutes } from "date-fns";

function TimeSegment({ segment, state }: { segment: any; state: any }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { segmentProps } = useDateSegment(segment, state, ref);

  return (
    <div
      {...segmentProps}
      ref={ref}
      style={{
        ...segmentProps.style,
      }}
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

function TimeField(props: {value?: Date, onChange?: (time: TimeValue)=>void, "aria-label": string}) {
    const { locale } = useLocale();
    const state = useTimeFieldState({
        ...props,
        value: props.value ? {hour: getHours(props.value), minute: getMinutes(props.value), second: 0, millisecond: 0} : null,
        locale,
    });

    const ref = React.useRef<HTMLDivElement>(null);
    const { labelProps, fieldProps } = useTimeField(props, state, ref);
  
    return (
      <div className="flex flex-col items-start w-full">
        <div {...fieldProps} ref={ref} className="inline-flex h-10 w-full flex-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus:outline-none items-center">
          {state.segments.map((segment, i) => (
            <TimeSegment key={i} segment={segment} state={state} />
          ))}
        </div>
      </div>
    );
  }

export { TimeField };

    