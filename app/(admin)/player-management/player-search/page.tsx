"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, MoreHorizontal, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Infotext } from "@/components/common/Info";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Pagination from "@/components/tables/Pagination";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { emptyPagination, formatDate, money, type Pagination as PaginationMeta } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import {
  fetchPlayerSearchPage,
  type PlayerSearchRow,
} from "@/app/(admin)/player-management/playerAccountsApi";
import {
  updatePlayerReportStatus,
  verifyPlayerReportAccount,
} from "@/app/(admin)/player-management/reportsApi";
import { useSearch } from "@/context/SearchContext";
import { withAuth } from "@/utils/withAuth";

const pageSize = 50;

function PlayerSmartSearchPage() {
  const { query, resetQuery, setPlaceholder, resetPlaceholder } = useSearch();
  const [rows, setRows] = useState<PlayerSearchRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    ...emptyPagination,
    per_page: pageSize,
  });
  const [loading, setLoading] = useState(false);
  const [actingId, setActingId] = useState("");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const lastKnownLastPage = useRef(1);

  useEffect(() => {
    setPlaceholder("Search by Customer Code, Name, Username, Email, or Phone...");

    return () => {
      resetPlaceholder();
    };
  }, [resetPlaceholder, setPlaceholder]);

  const loadResults = useCallback(async (page: number, searchKey: string) => {
    setLoading(true);

    try {
      const result = await fetchPlayerSearchPage(
        { searchKey },
        page,
        lastKnownLastPage.current,
        pageSize
      );
      lastKnownLastPage.current = result.pagination.last_page ?? 1;
      setRows(result.rows);
      setPagination(result.pagination);
      setExpandedIds([]);
    } catch (error) {
      setRows([]);
      setPagination({
        ...emptyPagination,
        current_page: page,
        per_page: pageSize,
      });
      toast.error(error instanceof Error ? error.message : "Unable to load players");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadResults(1, query.trim());
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [loadResults, query]);

  const toggleExpanded = useCallback((playerId: string) => {
    setExpandedIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId]
    );
  }, []);

  const handleVerify = useCallback(
    async (player: PlayerSearchRow) => {
      const confirmed = window.confirm("Verify this account?");
      if (!confirmed) return;

      setActingId(player.id);

      try {
        await verifyPlayerReportAccount(player.id);
        toast.success("Account verified");
        await loadResults(pagination.current_page, query.trim());
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to verify account");
      } finally {
        setActingId("");
      }
    },
    [loadResults, pagination.current_page, query]
  );

  const handleStatusChange = useCallback(
    async (player: PlayerSearchRow, status: number, label: string) => {
      const confirmed = window.confirm(`Are you sure you want to ${label.toLowerCase()} this account?`);
      if (!confirmed) return;

      setActingId(player.id);

      try {
        await updatePlayerReportStatus(player.id, status);
        toast.success("Player status updated");
        await loadResults(pagination.current_page, query.trim());
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update player status");
      } finally {
        setActingId("");
      }
    },
    [loadResults, pagination.current_page, query]
  );

  const summaryText = useMemo(() => {
    if (loading) return "Loading players...";
    if (!rows.length) return "No data";
    return `Showing ${pagination.from} to ${pagination.to} entries${
      pagination.current_page < (pagination.last_page ?? 1) ? " (More pages available)" : ""
    }`;
  }, [loading, pagination.current_page, pagination.from, pagination.last_page, pagination.to, rows.length]);

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Player Smart Search" />
      <Infotext text="Use the global search to retrieve players by customer code, name, username, email, or phone number." />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
            <input type="checkbox" checked readOnly disabled className="h-4 w-4 rounded border-gray-300" />
            Enable Paging (50 per page)
          </label>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                resetQuery();
                void loadResults(1, "");
              }}
            >
              Clear all filters
            </Button>
            <Button
              variant="outline"
              disabled={loading}
              onClick={() => void loadResults(pagination.current_page, query.trim())}
              startIcon={<RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Code",
                  "Username",
                  "Full Name",
                  "Player Status",
                  "Email",
                  "Phone Number",
                  "Registered On",
                  "Country",
                  "Currency",
                  "Verification Status",
                  "Quick Actions",
                ].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    Loading players...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No data
                  </td>
                </tr>
              ) : (
                rows.map((player) => {
                  const expanded = expandedIds.includes(player.id);

                  return (
                    <Fragment key={player.id}>
                      <tr key={player.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className="text-gray-500 transition hover:text-brand-500"
                              onClick={() => toggleExpanded(player.id)}
                              aria-label={expanded ? "Collapse player summary" : "Expand player summary"}
                            >
                              {expanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                            <Link
                              href={`/player-management/player-info/${encodeURIComponent(player.id)}`}
                              className="font-medium text-brand-500 hover:underline"
                            >
                              {player.code}
                            </Link>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.username}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.fullName}</td>
                        <td className="px-4 py-3">
                          <Badge
                            color={
                              player.statusCode === 1
                                ? "success"
                                : player.statusCode === 4
                                  ? "error"
                                  : "warning"
                            }
                            variant="light"
                            size="sm"
                          >
                            {player.statusLabel}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.email}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.phoneNumber}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(player.registered)}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.country}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{player.currency}</td>
                        <td className="px-4 py-3">
                          <Badge color={player.verified ? "success" : "neutral"} variant="light" size="sm">
                            {player.verified ? "Yes" : "No"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <PlayerSearchActions
                            player={player}
                            acting={actingId === player.id}
                            onVerify={handleVerify}
                            onStatusChange={handleStatusChange}
                          />
                        </td>
                      </tr>
                      {expanded ? (
                        <tr key={`${player.id}-expanded`} className="bg-gray-50/60 dark:bg-gray-900/40">
                          <td colSpan={11} className="px-4 py-4">
                            <div className="grid gap-4 xl:grid-cols-3">
                              <SummaryCard
                                title="Short Summary"
                                rows={[
                                  ["Username", player.username],
                                  ["Code", player.code],
                                  ["Full name", player.fullName],
                                  ["Email", player.email],
                                  ["Phone Number", player.phoneNumber],
                                  ["Status", player.statusLabel],
                                  ["Verification Status", player.verified ? "Verified" : "Not Verified"],
                                ]}
                              />
                              <SummaryCard
                                title="Account Data"
                                rows={[
                                  ["Registration Date", formatDate(player.registered)],
                                  ["Last Login Date", formatDate(player.lastLogin)],
                                  ["Country", player.country],
                                  ["Currency", player.currency],
                                ]}
                              />
                              <SummaryCard
                                title="Balance Data"
                                rows={[
                                  ["Sport Balance", money(player.availableBalance)],
                                  ["Bonus Balance", money(player.bonusBalance)],
                                  ["Total Balance", money(player.availableBalance + player.bonusBalance)],
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400">{summaryText}</p>
          {pagination.last_page && pagination.last_page > 1 ? (
            <Pagination
              currentPage={pagination.current_page}
              totalPages={pagination.last_page}
              onPageChange={(page) => void loadResults(page, query.trim())}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}

function PlayerSearchActions({
  player,
  acting,
  onVerify,
  onStatusChange,
}: {
  player: PlayerSearchRow;
  acting: boolean;
  onVerify: (player: PlayerSearchRow) => void;
  onStatusChange: (player: PlayerSearchRow, status: number, label: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        disabled={acting}
        onClick={() => setOpen((current) => !current)}
      >
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      <Dropdown isOpen={open} onClose={() => setOpen(false)} className="w-52">
        <div className="py-2">
          <DropdownItem
            tag="a"
            href={`/player-management/player-info/${encodeURIComponent(player.id)}`}
            onItemClick={() => setOpen(false)}
          >
            View Player
          </DropdownItem>
          {!player.verified ? (
            <DropdownItem
              onClick={() => {
                setOpen(false);
                onVerify(player);
              }}
            >
              Verify Account
            </DropdownItem>
          ) : null}
          {player.statusCode !== 1 ? (
            <DropdownItem
              onClick={() => {
                setOpen(false);
                onStatusChange(player, 1, "Activate");
              }}
            >
              Activate Account
            </DropdownItem>
          ) : null}
          {player.statusCode === 1 ? (
            <DropdownItem
              onClick={() => {
                setOpen(false);
                onStatusChange(player, 3, "Freeze");
              }}
            >
              Freeze Account
            </DropdownItem>
          ) : null}
          {player.statusCode === 1 ? (
            <DropdownItem
              onClick={() => {
                setOpen(false);
                onStatusChange(player, 4, "Terminate");
              }}
            >
              Terminate Account
            </DropdownItem>
          ) : null}
        </div>
      </Dropdown>
    </div>
  );
}

function SummaryCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<[string, string]>;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="border-b border-gray-200 bg-brand-500 px-4 py-3 text-sm font-semibold text-white dark:border-gray-800">
        {title}
      </div>
      <dl className="divide-y divide-gray-100 dark:divide-gray-900">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
            <dd className="text-right font-medium text-gray-900 dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default withAuth(PlayerSmartSearchPage);
