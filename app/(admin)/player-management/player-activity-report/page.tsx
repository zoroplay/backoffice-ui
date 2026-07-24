"use client";

import { useState } from "react";

import {
  PlayerManagementShell,
  PlayerSection,
  PlayerTable,
} from "../components/PlayerManagementShell";

const groupOptions = [
  { label: "Player", value: "player" },
  { label: "Day", value: "day" },
  { label: "Month", value: "month" },
  { label: "Client Type", value: "client_type" },
];

export default function PlayerActivityReportPage() {
  const [groupBy, setGroupBy] = useState("player");

  return (
    <PlayerManagementShell
      title="Player Activity Report"
      description="The source Nuxt page for this route is a reporting shell with date filters, grouping controls, and a results table. This React route keeps that page purpose and filter surface without inventing an unsupported backend workflow."
    >
      <PlayerSection title="Filters">
        <form className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Current Month</option>
            </select>
            <input
              type="datetime-local"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
            <input
              type="datetime-local"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Pre Match/Live</option>
            </select>
            <input
              placeholder="Username"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Location</option>
            </select>
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Client Type</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>All</option>
            </select>
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Today</option>
            </select>
            <input
              type="datetime-local"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
            <input
              type="datetime-local"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option>Sports Balance</option>
            </select>
            <input
              placeholder="< X"
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Group By
            </p>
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
                        : "border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300" />
              Enable Paging
            </label>
            <button className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              Search
            </button>
            <button
              type="button"
              className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
            >
              clear all filters
            </button>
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
          rows={[
            {
              id: "placeholder-row",
              group: "June",
              username: "N0.00",
              name: "N0.00",
              location: "N0.00",
              sportsBalance: "0%",
              virtualBalance: "-",
              total: "-",
            },
          ]}
        />
      </PlayerSection>
    </PlayerManagementShell>
  );
}
