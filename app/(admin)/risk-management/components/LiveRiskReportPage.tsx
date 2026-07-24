"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { money } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";

import {
  defaultRiskFilters,
  disableRiskMarket,
  fetchRiskReport,
  fetchRiskSports,
  type RiskFilters,
  type RiskReportMode,
  type RiskReportRow,
  type SettingsSport,
} from "../liveRiskReports";

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

export default function LiveRiskReportPage({ mode }: { mode: RiskReportMode }) {
  const [filters, setFilters] = useState<RiskFilters>(defaultRiskFilters);
  const [sports, setSports] = useState<SettingsSport[]>([]);
  const [rows, setRows] = useState<RiskReportRow[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sportsLoading, setSportsLoading] = useState(true);
  const [disablingMarketId, setDisablingMarketId] = useState<string | null>(null);

  const selectedSport = sports.find((sport) => sport.name === filters.sport) ?? null;
  const marketOptions = selectedSport?.markets ?? [];

  const totals = useMemo(
    () => ({
      stakes: rows.reduce((sum, row) => sum + row.stake, 0),
      winnings: rows.reduce((sum, row) => sum + row.winnings, 0),
      activeMarkets: rows.filter((row) => row.marketStatus === 1).length,
    }),
    [rows]
  );

  useEffect(() => {
    let mounted = true;

    async function loadSports() {
      setSportsLoading(true);
      try {
        const result = await fetchRiskSports();
        if (mounted) setSports(result);
      } catch (error) {
        if (mounted) {
          setSports([]);
          toast.error(error instanceof Error ? error.message : "Unable to load sports");
        }
      } finally {
        if (mounted) setSportsLoading(false);
      }
    }

    void loadSports();

    return () => {
      mounted = false;
    };
  }, []);

  async function runSearch(nextFilters = filters) {
    setLoading(true);
    setHasSearched(true);

    try {
      setRows(await fetchRiskReport(mode, nextFilters));
    } catch (error) {
      setRows([]);
      toast.error(error instanceof Error ? error.message : `Unable to fetch ${mode} report`);
    } finally {
      setLoading(false);
    }
  }

  function resetFilters() {
    setFilters(defaultRiskFilters());
    setRows([]);
    setHasSearched(false);
  }

  async function handleDisableMarket(row: RiskReportRow) {
    if (!window.confirm(`Disable ${row.marketName} for ${row.event}?`)) return;

    setDisablingMarketId(row.marketId || row.id);
    try {
      const message = await disableRiskMarket(row.fixtureId, row.marketId);
      toast.success(message);
      await runSearch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to disable market");
    } finally {
      setDisablingMarketId(null);
    }
  }

  const title = mode === "liability" ? "Liability" : "Profitability";
  const intro =
    mode === "liability"
      ? "Review live risk exposure and disable active fixture markets directly from the report, matching the Nuxt liability workflow."
      : "Review live profitability output using the same risk filters and endpoint contract as the Nuxt profitability report.";

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle={title} />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              {intro}
            </p>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <MetricCard label="Rows" value={String(rows.length)} />
            <MetricCard label="Stake" value={money(totals.stakes)} />
            <MetricCard
              label={mode === "liability" ? "Potential Winnings" : "Potential Winnings"}
              value={money(totals.winnings)}
              detail={mode === "liability" ? `${totals.activeMarkets} active markets` : undefined}
            />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-6"
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}
        >
          <input
            value={filters.from}
            onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
            placeholder="YYYY-MM-DD HH:mm:ss"
            className={inputClassName}
          />
          <input
            value={filters.to}
            onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
            placeholder="YYYY-MM-DD HH:mm:ss"
            className={inputClassName}
          />
          <select
            value={filters.type}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                type: event.target.value as RiskFilters["type"],
              }))
            }
            className={inputClassName}
          >
            <option value="">Pre Match/Live</option>
            <option value="pre">Pre-Match</option>
            <option value="live">Live</option>
          </select>
          <select
            value={filters.sport}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                sport: event.target.value,
                market: "",
              }))
            }
            className={inputClassName}
            disabled={sportsLoading}
          >
            <option value="">{sportsLoading ? "Loading sports..." : "Select Sports"}</option>
            {sports.map((sport) => (
              <option key={sport.id || sport.name} value={sport.name}>
                {sport.name}
              </option>
            ))}
          </select>
          <select
            value={filters.market}
            onChange={(event) => setFilters((current) => ({ ...current, market: event.target.value }))}
            className={inputClassName}
            disabled={!filters.sport}
          >
            <option value="">{filters.sport ? "Select Market" : "Select sport first"}</option>
            {marketOptions.map((market) => (
              <option key={market.id || market.name} value={market.name}>
                {market.name}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </Button>
            <Button type="button" variant="outline" onClick={resetFilters} disabled={loading}>
              Clear
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Sport",
                  "Tournament",
                  "Event",
                  "Date",
                  "Market",
                  "Selection",
                  "Price",
                  "Bet Count",
                  "Stake",
                  "Potential Winnings",
                ].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading report...
                  </td>
                </tr>
              ) : !hasSearched ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Use the filters above to load the live {title.toLowerCase()} report.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No data
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3">{row.sport || "-"}</td>
                    <td className="px-4 py-3">{row.tournament || "-"}</td>
                    <td className="px-4 py-3">{row.event || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.date || "-"}</td>
                    <td className="px-4 py-3">
                      {mode === "liability" && row.marketStatus === 1 ? (
                        <button
                          type="button"
                          onClick={() => void handleDisableMarket(row)}
                          className="text-left text-green-600 hover:underline disabled:opacity-50 dark:text-green-400"
                          disabled={disablingMarketId === (row.marketId || row.id)}
                          title="Disable Market"
                        >
                          {row.marketName || "-"}
                        </button>
                      ) : mode === "liability" && row.marketStatus === 0 ? (
                        <span className="text-red-500">{row.marketName || "-"}</span>
                      ) : (
                        row.marketName || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">{row.oddName || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.price || 0}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.betCount}</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(row.stake)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(row.winnings)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">{value}</p>
      {detail ? <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{detail}</p> : null}
    </div>
  );
}
