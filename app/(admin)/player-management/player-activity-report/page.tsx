"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";

import Button from "@/components/ui/button/Button";

import {
  PlayerManagementShell,
  PlayerSection,
  PlayerTable,
} from "../components/PlayerManagementShell";

type GroupBy = "player" | "day" | "month" | "client_type";

const groupOptions: Array<{ label: string; value: GroupBy }> = [
  { label: "Player", value: "player" },
  { label: "Day", value: "day" },
  { label: "Month", value: "month" },
  { label: "Client Type", value: "client_type" },
];

function defaultDates() {
  return {
    from: "",
    to: "",
    activityFrom: "",
    activityTo: "",
  };
}

function exportPlaceholderCsv() {
  const rows = [
    ["Group", "Username", "Name", "Location", "Sports Balance", "Virtual Balance", "Total"],
    ["June", "N0.00", "N0.00", "N0.00", "0%", "", ""],
  ];
  const csv = rows
    .map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "player_activity_report.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function PlayerActivityReportPage() {
  const [groupBy, setGroupBy] = useState<GroupBy>("player");
  const [dates, setDates] = useState(defaultDates);
  const [username, setUsername] = useState("");
  const [enablePaging, setEnablePaging] = useState(false);
  const [balanceValue, setBalanceValue] = useState("");

  const rows = useMemo(
    () => [
      {
        id: "placeholder-row",
        group: "June",
        username: "N0.00",
        name: "N0.00",
        location: "N0.00",
        sportsBalance: "0%",
        virtualBalance: "",
        total: "",
      },
    ],
    []
  );

  return (
    <PlayerManagementShell
      title="Player Activity Report"
      description="Nuxt exposes this route as a reporting shell with grouped filters, a paging toggle, and an exportable results table, but without a wired backend query. This page preserves that structure without inventing unsupported API behavior."
    >
      <PlayerSection title="Filters">
        <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className={inputClassName}>
              <option value="">Current Month</option>
            </select>
            <input
              value={dates.from}
              onChange={(event) => setDates((current) => ({ ...current, from: event.target.value }))}
              className={inputClassName}
              placeholder="DD-MM-YYYY HH:mm"
            />
            <input
              value={dates.to}
              onChange={(event) => setDates((current) => ({ ...current, to: event.target.value }))}
              className={inputClassName}
              placeholder="DD-MM-YYYY HH:mm"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className={inputClassName}>
              <option value="">Pre Match/Live</option>
            </select>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Username"
              className={inputClassName}
            />
            <select className={inputClassName}>
              <option value="">Location</option>
            </select>
            <select className={inputClassName}>
              <option value="">Client Type</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className={inputClassName}>
              <option value="">All</option>
            </select>
            <select className={inputClassName}>
              <option value="">Today</option>
            </select>
            <input
              value={dates.activityFrom}
              onChange={(event) =>
                setDates((current) => ({ ...current, activityFrom: event.target.value }))
              }
              className={inputClassName}
              placeholder="DD-MM-YYYY HH:mm"
            />
            <input
              value={dates.activityTo}
              onChange={(event) =>
                setDates((current) => ({ ...current, activityTo: event.target.value }))
              }
              className={inputClassName}
              placeholder="DD-MM-YYYY HH:mm"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className={inputClassName}>
              <option value="">Sports Balance</option>
            </select>
            <input
              value={balanceValue}
              onChange={(event) => setBalanceValue(event.target.value)}
              placeholder="< X"
              className={inputClassName}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Group By</p>
            <div className="flex flex-wrap gap-3">
              {groupOptions.map((option) => {
                const active = groupBy === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setGroupBy(option.value)}
                    className={`rounded-md border px-3 py-2 text-sm font-medium ${
                      active
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={enablePaging}
                onChange={(event) => setEnablePaging(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Enable Paging
            </label>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" startIcon={<Search size={16} />}>
                Search
              </Button>
              <Button
                type="button"
                variant="outline"
                startIcon={<Download size={16} />}
                onClick={exportPlaceholderCsv}
              >
                Export
              </Button>
              <button
                type="button"
                onClick={() => {
                  setGroupBy("player");
                  setDates(defaultDates());
                  setUsername("");
                  setEnablePaging(false);
                  setBalanceValue("");
                }}
                className="px-2 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
              >
                clear all filters
              </button>
            </div>
          </div>
        </form>
      </PlayerSection>

      <PlayerSection title="Results">
        <PlayerTable
          columns={[
            { label: "Group", key: "group" },
            { label: "Username", key: "username" },
            { label: "Name", key: "name" },
            { label: "Location", key: "location" },
            { label: "Sports Balance", key: "sportsBalance", align: "right" },
            { label: "Virtual Balance", key: "virtualBalance", align: "right" },
            { label: "Total", key: "total", align: "right" },
          ]}
          rows={rows}
        />
      </PlayerSection>
    </PlayerManagementShell>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";
