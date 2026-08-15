"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DateRangePicker,
  Range,
  RangeKeyDict,
  DateRangePickerProps,
} from "react-date-range";

// Extend props so we can add optional features
interface FixedDateRangePickerProps extends DateRangePickerProps {
  showSelectionPreview?: boolean;
  showMonthAndYearPickers?: boolean;
}

interface DateRangeFilterProps {
  range: Range; // controlled state from parent
  onChange?: (range: Range) => void; // notify parent
}

const formatDate = (date?: Date) => {
  if (!date) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
};

const formatRange = (range?: Range) => {
  if (!range?.startDate || !range?.endDate) {
    return "";
  }

  return `${formatDate(range.startDate)} - ${formatDate(range.endDate)}`;
};

const isValidDate = (date: Date) => !Number.isNaN(date.getTime());

const createDate = (year: number, month: number, day: number) => {
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return isValidDate(date) ? date : null;
};

const parseDatePart = (value: string) => {
  const trimmedValue = value.trim();
  const isoMatch = trimmedValue.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const slashMatch = trimmedValue.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return createDate(Number(year), Number(month), Number(day));
  }

  if (slashMatch) {
    const [, month, day, year] = slashMatch;
    const normalizedYear = year.length === 2 ? `20${year}` : year;
    return createDate(Number(normalizedYear), Number(month), Number(day));
  }

  const parsedDate = new Date(trimmedValue);
  return isValidDate(parsedDate) ? parsedDate : null;
};

const parseRange = (value: string): Range | null => {
  const parts = value
    .trim()
    .split(/\s+(?:-|to)\s+/i)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length !== 2) {
    return null;
  }

  const startDate = parseDatePart(parts[0]);
  const endDate = parseDatePart(parts[1]);

  if (!startDate || !endDate) {
    return null;
  }

  return {
    startDate: startDate <= endDate ? startDate : endDate,
    endDate: startDate <= endDate ? endDate : startDate,
    key: "selection",
  };
};

export function DateRangeFilter({ range, onChange }: DateRangeFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(formatRange(range));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(formatRange(range));
  }, [range]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isOpen]);

  const handleSelect = (ranges: RangeKeyDict) => {
    const { startDate, endDate } = ranges.selection;
    if (startDate && endDate) {
      const updatedRange: Range = { startDate, endDate, key: "selection" };
      setInputValue(formatRange(updatedRange));
      onChange?.(updatedRange); // notify parent
      setIsOpen(false);
    }
  };

  const commitManualInput = () => {
    const parsedRange = parseRange(inputValue);

    if (parsedRange) {
      setInputValue(formatRange(parsedRange));
      onChange?.(parsedRange);
      return;
    }

    setInputValue(formatRange(range));
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger input */}
      <input
        type="text"
        value={inputValue}
        placeholder="MM/DD/YYYY - MM/DD/YYYY"
        onChange={(event) => setInputValue(event.target.value)}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onBlur={commitManualInput}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commitManualInput();
            setIsOpen(false);
          }

          if (event.key === "Escape") {
            setInputValue(formatRange(range));
            setIsOpen(false);
          }
        }}
        className="w-full min-w-[16rem] rounded border-2 py-2 pl-3 pr-3 text-sm focus:outline-none focus:ring focus:ring-zinc-500 dark:bg-gray-900 dark:text-gray-50 dark:placeholder:text-gray-50"
      />

      {/* Calendar */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 z-10">
          <DateRangePicker
            ranges={[range]}
            onChange={handleSelect}
            {...({
              showSelectionPreview: true,
              showMonthAndYearPickers: true,
            } as FixedDateRangePickerProps)}
            className="shadow-lg border rounded dark:text-black "
          />
        </div>
      )}
    </div>
  );
}

export const defaultDateRange: Range = {
  startDate: new Date(new Date().setDate(new Date().getDate() - 30)), // 30 days ago
  endDate: new Date(), // today
  key: "selection",
};
