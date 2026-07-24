"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";

import {
  fetchWeeklyCouponBootstrap,
  fetchWeeklyCouponEvents,
  populateWeeklyCouponRow,
  saveWeeklyCoupon,
  type WeeklyCouponEvent,
  type WeeklyCouponRow,
  type WeeklyCouponTournament,
} from "../api";

const EMPTY_EVENT_OPTIONS: WeeklyCouponEvent[] = [];

export default function WeeklyCouponClient() {
  const [tournaments, setTournaments] = useState<WeeklyCouponTournament[]>([]);
  const [rows, setRows] = useState<WeeklyCouponRow[]>([]);
  const [eventsByTournamentId, setEventsByTournamentId] = useState<
    Record<string, WeeklyCouponEvent[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [loadingTournamentId, setLoadingTournamentId] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedCount = useMemo(
    () => rows.filter((row) => row.tournamentId && row.eventId).length,
    [rows]
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const result = await fetchWeeklyCouponBootstrap();
        if (cancelled) return;
        setTournaments(result.tournaments);
        setRows(result.rows);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load weekly coupon configuration"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  async function ensureEvents(tournamentId: string) {
    if (!tournamentId || eventsByTournamentId[tournamentId]) return;

    setLoadingTournamentId(tournamentId);
    try {
      const events = await fetchWeeklyCouponEvents(tournamentId);
      setEventsByTournamentId((current) => ({
        ...current,
        [tournamentId]: events,
      }));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load tournament events"
      );
    } finally {
      setLoadingTournamentId("");
    }
  }

  async function handleTournamentChange(index: number, tournamentId: string) {
    const tournament =
      tournaments.find((item) => item.id === tournamentId) ?? null;

    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index
          ? populateWeeklyCouponRow(row, tournament, null)
          : row
      )
    );

    if (tournamentId) {
      await ensureEvents(tournamentId);
    }
  }

  function handleEventChange(index: number, eventId: string) {
    setRows((current) =>
      current.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const tournament =
          tournaments.find((item) => item.id === row.tournamentId) ?? null;
        const events = eventsByTournamentId[row.tournamentId] ?? EMPTY_EVENT_OPTIONS;
        const event = events.find((item) => item.eventId === eventId) ?? null;
        return populateWeeklyCouponRow(row, tournament, event);
      })
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveWeeklyCoupon(rows);
      toast.success("Weekly coupon saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save weekly coupon");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Weekly Coupon Fixtures
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Loads tournaments and saved coupon rows from the CMS endpoints, then
            resolves event odds exactly as the Nuxt workflow does.
          </p>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Selected:{" "}
          <span className="font-semibold text-gray-900 dark:text-white">
            {selectedCount}/49
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-gray-500 dark:text-gray-400">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading weekly coupon...
        </div>
      ) : (
        <>
          <div className="overflow-x-auto p-5">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {[
                    "Division",
                    "S/N",
                    "Event ID",
                    "Event",
                    "1",
                    "X",
                    "2",
                    "Date",
                    "Time",
                  ].map((head) => (
                    <th
                      key={head}
                      className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                {rows.map((row, index) => {
                  const eventOptions =
                    eventsByTournamentId[row.tournamentId] ?? EMPTY_EVENT_OPTIONS;
                  const loadingEvents = loadingTournamentId === row.tournamentId;

                  return (
                    <tr key={index}>
                      <td className="min-w-64 px-4 py-3">
                        <select
                          value={row.tournamentId}
                          onChange={(event) =>
                            void handleTournamentChange(index, event.target.value)
                          }
                          className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                        >
                          <option value="">Select Tournament</option>
                          {tournaments.map((tournament) => (
                            <option key={tournament.id} value={tournament.id}>
                              {tournament.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {index + 1}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.eventId || "-"}
                      </td>
                      <td className="min-w-80 px-4 py-3">
                        <select
                          value={row.eventId}
                          onChange={(event) =>
                            handleEventChange(index, event.target.value)
                          }
                          disabled={!row.tournamentId || loadingEvents}
                          className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900"
                        >
                          <option value="">
                            {loadingEvents ? "Loading events..." : "Select Event"}
                          </option>
                          {eventOptions.map((eventOption) => (
                            <option
                              key={`${eventOption.id}-${eventOption.eventId}`}
                              value={eventOption.eventId}
                            >
                              {eventOption.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.odd1 || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.oddX || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.odd2 || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.eventDate || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {row.eventTime || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end border-t border-gray-200 px-5 py-4 dark:border-gray-800">
            <Button type="button" onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
