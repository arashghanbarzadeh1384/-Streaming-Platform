"use client";

import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { faIR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  month?: Date;
  onMonthChange?: (month: Date) => void;
  className?: string;
}

const weekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export function Calendar({ selected, onSelect, month: controlledMonth, onMonthChange, className }: CalendarProps) {
  const [internalMonth, setInternalMonth] = useState(() => controlledMonth ?? selected ?? new Date());
  const month = controlledMonth ?? internalMonth;

  function changeMonth(next: Date) {
    if (onMonthChange) onMonthChange(next);
    else setInternalMonth(next);
  }

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 6 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 6 }),
  });

  return (
    <div className={cn("w-full max-w-sm rounded-2xl border border-border bg-surface p-4", className)}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(subMonths(month, 1))} aria-label="ماه قبل">
          <ChevronRight />
        </Button>
        <h2 className="text-sm font-bold">{format(month, "MMMM yyyy", { locale: faIR })}</h2>
        <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(addMonths(month, 1))} aria-label="ماه بعد">
          <ChevronLeft />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekDays.map((day) => (
          <span key={day} className="py-1 text-[11px] font-semibold text-muted-2" aria-hidden="true">{day}</span>
        ))}
        {days.map((day) => {
          const active = selected ? isSameDay(day, selected) : false;
          const outside = !isSameMonth(day, month);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect?.(day)}
              aria-label={format(day, "d MMMM yyyy", { locale: faIR })}
              aria-pressed={active}
              className={cn(
                "flex size-9 items-center justify-center rounded-lg text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                outside && "text-muted-2/45",
                isToday(day) && !active && "border border-primary/30 text-primary",
                active && "bg-primary font-bold text-primary-foreground hover:bg-primary",
              )}
            >
              {formatNumber(day.getDate())}
            </button>
          );
        })}
      </div>
    </div>
  );
}
