"use client";

import { useMemo } from "react";
import type { Range } from "react-date-range";

import { DateRangeFilter } from "@/components/common/DateRangeFilter";

type DateRangeValueFormat = "iso-date" | "iso-date-time" | "dmy-date" | "dmy-date-time";

type DateRangeFieldsProps = {
  startValue: string;
  endValue: string;
  onChange: (range: { startValue: string; endValue: string }) => void;
  format?: DateRangeValueFormat;
  className?: string;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function createDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function parseDateValue(value: string, format: DateRangeValueFormat) {
  const datePart = value.trim().split(/[ T]/)[0];

  if (!datePart) {
    return null;
  }

  if (format === "dmy-date" || format === "dmy-date-time") {
    const match = datePart.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (!match) return null;

    const [, day, month, year] = match;
    return createDate(Number(year), Number(month), Number(day));
  }

  const match = datePart.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;

  const [, year, month, day] = match;
  return createDate(Number(year), Number(month), Number(day));
}

function formatDateValue(date: Date, format: DateRangeValueFormat, endOfDay = false) {
  const time = endOfDay ? "23:59:59" : "00:00:00";

  if (format === "dmy-date") {
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
  }

  if (format === "dmy-date-time") {
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${time}`;
  }

  const isoDate = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  if (format === "iso-date-time") {
    return `${isoDate} ${time}`;
  }

  return isoDate;
}

export function DateRangeFields({
  startValue,
  endValue,
  onChange,
  format = "iso-date",
  className,
}: DateRangeFieldsProps) {
  const range = useMemo<Range>(() => {
    const startDate = parseDateValue(startValue, format) ?? new Date();
    const endDate = parseDateValue(endValue, format) ?? startDate;

    return {
      startDate,
      endDate,
      key: "selection",
    };
  }, [endValue, format, startValue]);

  return (
    <div className={className}>
      <DateRangeFilter
        range={range}
        onChange={(nextRange) => {
          if (!nextRange.startDate || !nextRange.endDate) return;

          onChange({
            startValue: formatDateValue(nextRange.startDate, format),
            endValue: formatDateValue(nextRange.endDate, format, true),
          });
        }}
      />
    </div>
  );
}