"use client";

import { useState } from "react";
import { Download, Search } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";

import {
  PlayerSection,
  PlayerTable,
} from "../components/PlayerManagementShell";

type GroupBy = "player" | "day" | "month" | "client_type";
type PlayerActivityRow = {
  id: string;
  group: string;
  username: string;
  name: string;
  location: string;
  sportsBalance: string;
  virtualBalance: string;
  total: string;
};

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

export default function PlayerActivityReportPage() {
  const [groupBy, setGroupBy] = useState<GroupBy>("player");
  const [dates, setDates] = useState(defaultDates);
  const [username, setUsername] = useState("");
  const [enablePaging, setEnablePaging] = useState(false);
  const [balanceValue, setBalanceValue] = useState("");
  const rows: PlayerActivityRow[] = [];

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Player Activity Report" />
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
                disabled={!rows.length}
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
    </div>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";
