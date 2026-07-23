"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { withAuth } from "@/utils/withAuth";
import SportsHierarchyTree, {
  type HierarchyCompetitionNode,
  type HierarchySportNode,
} from "@/app/(admin)/risk-management/components/SportsHierarchyTree";

import {
  deleteManagedOddsOverride,
  fetchManagedCategories,
  fetchManagedFixtures,
  fetchManagedMarkets,
  fetchManagedOddsOverrides,
  fetchManagedSports,
  fetchManagedTournaments,
  updateManagedOdds,
  type ManagedFixture,
  type ManagedMarket,
  type ManagedMarketOutcome,
  type ManagedOddsOverride,
  type ManagedSport,
  type ManagedTournament,
} from "../sportsApi";

type OverrideStatusFilter = "all" | "active" | "inactive";

function stringId(value: string | null | undefined) {
  return value ?? "";
}

function findSport(sports: ManagedSport[], sportId: string) {
  return sports.find((sport) => sport.sportID === sportId) ?? null;
}

function findCategory(sports: ManagedSport[], categoryId: string) {
  for (const sport of sports) {
    const category = sport.categories.find((item) => item.categoryID === categoryId);
    if (category) return category;
  }

  return null;
}

function findTournament(sports: ManagedSport[], tournamentId: string) {
  for (const sport of sports) {
    for (const category of sport.categories) {
      const tournament = category.tournaments.find(
        (item) => item.tournamentID === tournamentId
      );
      if (tournament) {
        return { sport, category, tournament };
      }
    }
  }

  return null;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function uniqueOutcomes(outcomes: ManagedMarketOutcome[]) {
  return outcomes.filter(
    (outcome, index, rows) =>
      index ===
      rows.findIndex(
        (item) =>
          item.outcomeID === outcome.outcomeID &&
          stringId(item.marketID) === stringId(outcome.marketID)
      )
  );
}

function BookOddsPage() {
  const [sports, setSports] = useState<ManagedSport[]>([]);
  const [fixtures, setFixtures] = useState<ManagedFixture[]>([]);
  const [markets, setMarkets] = useState<ManagedMarket[]>([]);
  const [expandedSports, setExpandedSports] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const [selectedMarketId, setSelectedMarketId] = useState<string>("");
  const [selectedSpecifiers, setSelectedSpecifiers] = useState<Record<string, string>>({});
  const [loadingSports, setLoadingSports] = useState(true);
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});
  const [loadingFixtures, setLoadingFixtures] = useState(false);
  const [savingOddsKey, setSavingOddsKey] = useState<string | null>(null);
  const [overrideRows, setOverrideRows] = useState<ManagedOddsOverride[]>([]);
  const [overrideLoading, setOverrideLoading] = useState(false);
  const [overrideLoadingMore, setOverrideLoadingMore] = useState(false);
  const [overrideMatchId, setOverrideMatchId] = useState("");
  const [overrideStatus, setOverrideStatus] = useState<OverrideStatusFilter>("all");
  const [overrideTotal, setOverrideTotal] = useState(0);
  const [overrideOffset, setOverrideOffset] = useState(0);
  const overrideLimit = 50;

  useEffect(() => {
    let cancelled = false;

    async function loadSports() {
      setLoadingSports(true);
      try {
        const data = await fetchManagedSports();
        if (!cancelled) {
          setSports(data);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : "Failed to load sports"
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingSports(false);
        }
      }
    }

    void loadSports();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadCategories = useCallback(async (sportId: string) => {
    const key = `sport-${sportId}`;
    if (loadingKeys[key]) return;

    const sport = findSport(sports, sportId);
    if (sport?.categories.length) return;

    setLoadingKeys((current) => ({ ...current, [key]: true }));
    try {
      const data = await fetchManagedCategories(sportId);
      setSports((current) =>
        current.map((item) =>
          item.sportID === sportId ? { ...item, categories: data } : item
        )
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load categories"
      );
    } finally {
      setLoadingKeys((current) => ({ ...current, [key]: false }));
    }
  }, [loadingKeys, sports]);

  const loadTournaments = useCallback(async (categoryId: string) => {
    const key = `category-${categoryId}`;
    if (loadingKeys[key]) return;

    const category = findCategory(sports, categoryId);
    if (category?.tournaments.length) return;

    setLoadingKeys((current) => ({ ...current, [key]: true }));
    try {
      const data = await fetchManagedTournaments(categoryId);
      setSports((current) =>
        current.map((sport) => ({
          ...sport,
          categories: sport.categories.map((item) =>
            item.categoryID === categoryId ? { ...item, tournaments: data } : item
          ),
        }))
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load tournaments"
      );
    } finally {
      setLoadingKeys((current) => ({ ...current, [key]: false }));
    }
  }, [loadingKeys, sports]);

  const loadMarkets = useCallback(async (sportId: string) => {
    try {
      const data = await fetchManagedMarkets(sportId, null);
      setMarkets(data);
      return data;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load markets"
      );
      setMarkets([]);
      return [];
    }
  }, []);

  const loadFixtures = useCallback(async (tournamentId: string, sportId: string) => {
    setLoadingFixtures(true);
    try {
      const data = await fetchManagedFixtures(tournamentId, sportId, "");
      setFixtures(data);
      return data;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load fixtures"
      );
      setFixtures([]);
      return [];
    } finally {
      setLoadingFixtures(false);
    }
  }, []);

  const loadOverrides = useCallback(async (append = false) => {
    const nextOffset = append ? overrideOffset + overrideLimit : 0;
    if (append) {
      setOverrideLoadingMore(true);
    } else {
      setOverrideLoading(true);
    }

    try {
      const result = await fetchManagedOddsOverrides({
        limit: overrideLimit,
        offset: nextOffset,
        matchID: overrideMatchId.trim() || undefined,
        active:
          overrideStatus === "all"
            ? undefined
            : overrideStatus === "active",
      });

      setOverrideRows((current) =>
        append ? [...current, ...result.overrides] : result.overrides
      );
      setOverrideTotal(result.total);
      setOverrideOffset(nextOffset);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load custom odds overrides"
      );
      if (!append) {
        setOverrideRows([]);
        setOverrideTotal(0);
        setOverrideOffset(0);
      }
    } finally {
      setOverrideLoading(false);
      setOverrideLoadingMore(false);
    }
  }, [overrideMatchId, overrideOffset, overrideStatus]);

  useEffect(() => {
    void loadOverrides(false);
  }, [loadOverrides]);

  const sportsTree = useMemo<HierarchySportNode<{ tournamentId: string }>[]>(() => {
    return sports.map((sport) => ({
      id: sport.sportID,
      label: sport.sportName,
      regions: sport.categories.map((category) => ({
        id: category.categoryID,
        label: category.categoryName,
        competitions: category.tournaments.map((tournament) => ({
          id: tournament.tournamentID,
          label: tournament.tournamentName,
          count: tournament.allGames,
          meta: { tournamentId: tournament.tournamentID },
        })),
      })),
    }));
  }, [sports]);

  const availableMarkets = useMemo(() => {
    const fixtureMarketIds = new Set<string>();
    fixtures.forEach((fixture) => {
      fixture.outcomes.forEach((outcome) => {
        if (outcome.marketID) {
          fixtureMarketIds.add(outcome.marketID);
        }
      });
    });

    return markets
      .filter((market) => fixtureMarketIds.has(market.marketID))
      .sort((left, right) => left.priority - right.priority);
  }, [fixtures, markets]);

  useEffect(() => {
    if (!availableMarkets.length) {
      setSelectedMarketId("");
      return;
    }

    if (!availableMarkets.some((market) => market.marketID === selectedMarketId)) {
      setSelectedMarketId(availableMarkets[0]?.marketID ?? "");
    }
  }, [availableMarkets, selectedMarketId]);

  const selectedMarket = useMemo(
    () =>
      availableMarkets.find((market) => market.marketID === selectedMarketId) ?? null,
    [availableMarkets, selectedMarketId]
  );

  const marketOutcomes = useMemo(() => {
    if (selectedMarket?.outcomes.length) return selectedMarket.outcomes;

    const rows: ManagedMarketOutcome[] = [];
    fixtures.forEach((fixture) => {
      fixture.outcomes.forEach((outcome) => {
        if (outcome.marketID === selectedMarketId) {
          rows.push(outcome);
        }
      });
    });
    return rows;
  }, [fixtures, selectedMarket, selectedMarketId]);

  const availableSpecifiers = useMemo(() => {
    return Array.from(
      new Set(
        marketOutcomes
          .map((outcome) => outcome.specifier)
          .filter((specifier) => Boolean(specifier))
      )
    );
  }, [marketOutcomes]);

  useEffect(() => {
    if (!availableSpecifiers.length) {
      setSelectedSpecifiers({});
      return;
    }

    const fallback = availableSpecifiers[0];
    setSelectedSpecifiers((current) => {
      const next = { ...current };
      fixtures.forEach((fixture) => {
        if (!next[fixture.matchID]) {
          next[fixture.matchID] = fallback;
        }
      });
      return next;
    });
  }, [availableSpecifiers, fixtures]);

  const outcomeTemplates = useMemo(
    () => uniqueOutcomes(marketOutcomes),
    [marketOutcomes]
  );

  const getOutcomeOdds = useCallback((
    fixture: ManagedFixture,
    template: ManagedMarketOutcome
  ) => {
    const selectedSpecifier = selectedSpecifiers[fixture.matchID];
    const match = fixture.outcomes.find((outcome) => {
      const sameOutcome =
        outcome.outcomeID === template.outcomeID ||
        (outcome.marketID === template.marketID &&
          outcome.outcomeName === template.outcomeName);
      if (!sameOutcome) return false;
      if (availableSpecifiers.length && selectedSpecifier) {
        return outcome.specifier === selectedSpecifier;
      }
      return true;
    });

    if (match && match.odds && match.status === 0) {
      return match.odds;
    }

    return "-";
  }, [availableSpecifiers.length, selectedSpecifiers]);

  const toggleSport = useCallback(async (sportId: string) => {
    const isExpanded = expandedSports[sportId] ?? false;
    setExpandedSports((current) => ({ ...current, [sportId]: !isExpanded }));
    setSelectedSportId(sportId);
    setSelectedCategoryId(null);
    setSelectedTournamentId(null);
    setFixtures([]);

    if (!isExpanded) {
      await Promise.all([loadCategories(sportId), loadMarkets(sportId)]);
    }
  }, [expandedSports, loadCategories, loadMarkets]);

  const toggleCategory = useCallback(async (categoryId: string) => {
    const isExpanded = expandedCategories[categoryId] ?? false;
    setExpandedCategories((current) => ({ ...current, [categoryId]: !isExpanded }));
    setSelectedCategoryId(categoryId);

    if (!isExpanded) {
      await loadTournaments(categoryId);
    }
  }, [expandedCategories, loadTournaments]);

  const selectTournament = useCallback(async (
    sportId: string,
    categoryId: string,
    competition: HierarchyCompetitionNode<{ tournamentId: string }>
  ) => {
    const tournamentId = competition.meta?.tournamentId ?? competition.id;
    setSelectedSportId(sportId);
    setSelectedCategoryId(categoryId);
    setSelectedTournamentId(tournamentId);
    setExpandedSports((current) => ({ ...current, [sportId]: true }));
    setExpandedCategories((current) => ({ ...current, [categoryId]: true }));
    if (selectedSportId !== sportId) {
      await loadMarkets(sportId);
    }
    await loadFixtures(tournamentId, sportId);
  }, [loadFixtures, loadMarkets, selectedSportId]);

  const nudgeOdds = useCallback(async (
    fixture: ManagedFixture,
    template: ManagedMarketOutcome,
    direction: number
  ) => {
    const currentValue = Number(getOutcomeOdds(fixture, template));
    if (!Number.isFinite(currentValue)) return;

    const odds = Math.max(1.01, currentValue + direction).toFixed(2);
    const key = `${fixture.matchID}:${template.outcomeID}:${selectedSpecifiers[fixture.matchID] ?? ""}`;
    setSavingOddsKey(key);
    try {
      await updateManagedOdds({
        marketID: template.marketID,
        matchID: fixture.matchID,
        oddID: template.outcomeID,
        odds,
        specifier: selectedSpecifiers[fixture.matchID] ?? template.specifier ?? "",
      });
      setFixtures((current) =>
        current.map((row) =>
          row.matchID === fixture.matchID
            ? {
                ...row,
                outcomes: row.outcomes.map((outcome) =>
                  outcome.marketID === template.marketID &&
                  outcome.outcomeID === template.outcomeID &&
                  (selectedSpecifiers[fixture.matchID]
                    ? outcome.specifier === selectedSpecifiers[fixture.matchID]
                    : true)
                    ? { ...outcome, odds }
                    : outcome
                ),
              }
            : row
        )
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update odds");
    } finally {
      setSavingOddsKey(null);
    }
  }, [getOutcomeOdds, selectedSpecifiers]);

  const saveOdds = useCallback(async (
    fixture: ManagedFixture,
    template: ManagedMarketOutcome,
    odds: string
  ) => {
    if (!odds || odds === "-") return;

    const key = `${fixture.matchID}:${template.outcomeID}:${selectedSpecifiers[fixture.matchID] ?? ""}`;
    setSavingOddsKey(key);
    try {
      await updateManagedOdds({
        marketID: template.marketID,
        matchID: fixture.matchID,
        oddID: template.outcomeID,
        odds,
        specifier: selectedSpecifiers[fixture.matchID] ?? template.specifier ?? "",
      });
      setFixtures((current) =>
        current.map((row) =>
          row.matchID === fixture.matchID
            ? {
                ...row,
                outcomes: row.outcomes.map((outcome) =>
                  outcome.marketID === template.marketID &&
                  outcome.outcomeID === template.outcomeID &&
                  (selectedSpecifiers[fixture.matchID]
                    ? outcome.specifier === selectedSpecifiers[fixture.matchID]
                    : true)
                    ? { ...outcome, odds }
                    : outcome
                ),
              }
            : row
        )
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update odds");
    } finally {
      setSavingOddsKey(null);
    }
  }, [selectedSpecifiers]);

  const selectedTournament = useMemo(
    () =>
      selectedTournamentId ? findTournament(sports, selectedTournamentId)?.tournament ?? null : null,
    [selectedTournamentId, sports]
  );

  const exportOverrides = useCallback(() => {
    if (!overrideRows.length) {
      toast.error("No data to export");
      return;
    }

    downloadCsv(
      `custom_odds_overrides_${Date.now()}.csv`,
      [
        [
          "Event Name",
          "Sport",
          "Tournament",
          "Kick-Off",
          "Market",
          "Outcome",
          "Custom Odds",
          "Specifier",
          "Status",
          "Match ID",
          "Market ID",
          "Outcome ID",
        ],
        ...overrideRows.map((row) => [
          row.matchName || `${row.homeTeam} vs ${row.awayTeam}`,
          row.sportName || "-",
          row.tournamentName || "-",
          row.matchDate || "-",
          row.marketName || row.marketID,
          row.outcomeName || row.outcomeID,
          row.customOdds,
          row.specifier || "-",
          row.active ? "Active" : "Inactive",
          row.matchID,
          row.marketID,
          row.outcomeID,
        ]),
      ]
    );
  }, [overrideRows]);

  const deleteOverride = useCallback(async (row: ManagedOddsOverride) => {
    if (!window.confirm("Do you want to delete this custom odds override?")) {
      return;
    }

    try {
      await deleteManagedOddsOverride({
        matchID: row.matchID,
        marketID: row.marketID,
        outcomeID: row.outcomeID,
        specifier: row.specifier || "",
      });
      setOverrideRows((current) =>
        current.filter(
          (item) =>
            !(
              item.matchID === row.matchID &&
              item.marketID === row.marketID &&
              item.outcomeID === row.outcomeID &&
              item.specifier === row.specifier
            )
        )
      );
      setOverrideTotal((current) => Math.max(0, current - 1));
      toast.success("Custom odds override deleted");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete custom odds override"
      );
    }
  }, []);

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Odds Adjustment" />

      <Tabs defaultValue="upcoming" className="space-y-4">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming Events</TabsTrigger>
          <TabsTrigger value="custom">Custom Odds</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
            <SportsHierarchyTree<{ tournamentId: string }>
              data={sportsTree}
              expandedSports={expandedSports}
              expandedRegions={expandedCategories}
              selectedSportId={selectedSportId}
              selectedRegionId={selectedCategoryId}
              selectedCompetitionId={selectedTournamentId}
              onToggleSport={(sportId) => void toggleSport(sportId)}
              onToggleRegion={(categoryId) => void toggleCategory(categoryId)}
              onSelectCompetition={(sportId, categoryId, competition) =>
                void selectTournament(sportId, categoryId, competition)
              }
              headerTitle="Sports"
              headerDescription={
                loadingSports ? "Loading sports..." : "Browse upcoming events by tournament"
              }
            />

            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Sport
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                    {selectedSportId
                      ? findSport(sports, selectedSportId)?.sportName ?? "-"
                      : "-"}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Category
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                    {selectedCategoryId
                      ? findCategory(sports, selectedCategoryId)?.categoryName ?? "-"
                      : "-"}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Tournament
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                    {selectedTournament?.tournamentName ?? "-"}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <label className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Market ({availableMarkets.length})
                  </label>
                  <select
                    value={selectedMarketId}
                    onChange={(event) => setSelectedMarketId(event.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    {!availableMarkets.length ? (
                      <option value="">Select market</option>
                    ) : null}
                    {availableMarkets.map((market) => (
                      <option key={market.marketID} value={market.marketID}>
                        {market.marketName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                        Kick-Off
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                        Event
                      </th>
                      {outcomeTemplates.map((outcome) => (
                        <th
                          key={`${outcome.marketID}-${outcome.outcomeID}`}
                          className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {outcome.outcomeName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                    {loadingFixtures ? (
                      <tr>
                        <td
                          colSpan={Math.max(2, outcomeTemplates.length + 2)}
                          className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                        >
                          Loading fixtures...
                        </td>
                      </tr>
                    ) : null}
                    {!loadingFixtures && fixtures.length ? (
                      fixtures.map((fixture) => (
                        <tr key={fixture.matchID}>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                            {fixture.date}
                          </td>
                          <td className="min-w-[260px] px-4 py-3 text-gray-900 dark:text-white">
                            <div className="space-y-2">
                              <div className="font-medium">{fixture.name}</div>
                              {availableSpecifiers.length ? (
                                <select
                                  value={
                                    selectedSpecifiers[fixture.matchID] ??
                                    availableSpecifiers[0]
                                  }
                                  onChange={(event) =>
                                    setSelectedSpecifiers((current) => ({
                                      ...current,
                                      [fixture.matchID]: event.target.value,
                                    }))
                                  }
                                  className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                >
                                  {availableSpecifiers.map((specifier) => (
                                    <option key={specifier} value={specifier}>
                                      {specifier}
                                    </option>
                                  ))}
                                </select>
                              ) : null}
                            </div>
                          </td>
                          {outcomeTemplates.map((outcome) => {
                            const odds = getOutcomeOdds(fixture, outcome);
                            const saveKey = `${fixture.matchID}:${outcome.outcomeID}:${selectedSpecifiers[fixture.matchID] ?? ""}`;
                            return (
                              <td
                                key={`${fixture.matchID}-${outcome.outcomeID}`}
                                className="px-4 py-3"
                              >
                                <div className="flex min-w-[150px] items-center justify-center gap-2">
                                  <input
                                    defaultValue={odds === "-" ? "" : odds}
                                    disabled={odds === "-"}
                                    onBlur={(event) =>
                                      void saveOdds(fixture, outcome, event.target.value)
                                    }
                                    className="h-9 w-20 rounded-md border border-gray-300 bg-white px-2 text-center text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                  />
                                  <div className="flex flex-col gap-1">
                                    <button
                                      type="button"
                                      disabled={odds === "-" || savingOddsKey === saveKey}
                                      onClick={() => void nudgeOdds(fixture, outcome, 0.01)}
                                      className="rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"
                                    >
                                      +
                                    </button>
                                    <button
                                      type="button"
                                      disabled={odds === "-" || savingOddsKey === saveKey}
                                      onClick={() => void nudgeOdds(fixture, outcome, -0.01)}
                                      className="rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"
                                    >
                                      -
                                    </button>
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    ) : null}
                    {!loadingFixtures && !fixtures.length ? (
                      <tr>
                        <td
                          colSpan={Math.max(2, outcomeTemplates.length + 2)}
                          className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                        >
                          No events found
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="grid gap-4 md:grid-cols-[minmax(0,220px)_minmax(0,180px)_auto_auto_auto]">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Match ID
                </label>
                <input
                  value={overrideMatchId}
                  onChange={(event) => setOverrideMatchId(event.target.value)}
                  placeholder="Filter by Match ID"
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Status
                </label>
                <select
                  value={overrideStatus}
                  onChange={(event) =>
                    setOverrideStatus(event.target.value as OverrideStatusFilter)
                  }
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button onClick={() => void loadOverrides(false)}>
                  <Search className="h-4 w-4" />
                  Filter
                </Button>
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setOverrideMatchId("");
                    setOverrideStatus("all");
                    setOverrideOffset(0);
                    setTimeout(() => {
                      void loadOverrides(false);
                    }, 0);
                  }}
                >
                  Reset
                </Button>
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={exportOverrides}>
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {[
                      "Event Name",
                      "Sport",
                      "Tournament",
                      "Kick-Off",
                      "Market",
                      "Outcome",
                      "Custom Odds",
                      "Specifier",
                      "Status",
                      "Actions",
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
                  {overrideLoading ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                      >
                        Loading custom odds overrides...
                      </td>
                    </tr>
                  ) : null}
                  {!overrideLoading && overrideRows.length ? (
                    overrideRows.map((row) => (
                      <tr key={`${row.matchID}-${row.marketID}-${row.outcomeID}-${row.specifier}`}>
                        <td className="px-4 py-3 text-gray-900 dark:text-white">
                          {row.matchName || `${row.homeTeam} vs ${row.awayTeam}`}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.sportName || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.tournamentName || "-"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.matchDate || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.marketName || row.marketID}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.outcomeName || row.outcomeID}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                          {row.customOdds}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {row.specifier || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={
                              row.active
                                ? "rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-500/10 dark:text-green-300"
                                : "rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            }
                          >
                            {row.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => void deleteOverride(row)}
                            className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : null}
                  {!overrideLoading && !overrideRows.length ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                      >
                        No custom odds overrides found
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            {overrideTotal > 0 ? (
              <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Showing {overrideRows.length} of {overrideTotal} records
                </p>
                {overrideRows.length < overrideTotal ? (
                  <Button
                    variant="outline"
                    onClick={() => void loadOverrides(true)}
                    disabled={overrideLoadingMore}
                  >
                    {overrideLoadingMore ? "Loading..." : "Load More"}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default withAuth(BookOddsPage);
