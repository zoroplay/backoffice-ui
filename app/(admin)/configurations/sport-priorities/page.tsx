"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  deleteFixtureBoostedPriority,
  fetchFixtureSports,
  fetchPriorityCategories,
  fetchPriorityFixtures,
  fetchPriorityTournaments,
  saveCategoryPriority,
  saveFixturePriority,
  saveTournamentPriority,
  type FixturePriorityItem,
  type FixtureSport,
} from "../fixtureApi";

type PriorityMode = "categories" | "tournaments" | "fixtures";

type ModeState = {
  sportId: string;
  tournamentId: string;
  items: FixturePriorityItem[];
  tournaments: FixturePriorityItem[];
  itemId: string;
  priority: string;
  boostedPriority: string;
  highlightPriority: string;
  searchQuery: string;
  currentPage: number;
  perPage: number;
  loading: boolean;
  saving: boolean;
};

const priorityModes: Array<{
  key: PriorityMode;
  title: string;
  itemLabel: string;
  requiresTournament: boolean;
}> = [
  {
    key: "categories",
    title: "Categories",
    itemLabel: "Category",
    requiresTournament: false,
  },
  {
    key: "tournaments",
    title: "Tournaments",
    itemLabel: "Tournament",
    requiresTournament: false,
  },
  {
    key: "fixtures",
    title: "Fixtures",
    itemLabel: "Fixture",
    requiresTournament: true,
  },
];

function defaultModeState(): ModeState {
  return {
    sportId: "",
    tournamentId: "",
    items: [],
    tournaments: [],
    itemId: "",
    priority: "",
    boostedPriority: "",
    highlightPriority: "",
    searchQuery: "",
    currentPage: 1,
    perPage: 25,
    loading: false,
    saving: false,
  };
}

function numberOrNull(value: string) {
  if (value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

function emptyMessage(mode: PriorityMode) {
  if (mode === "categories") return "Select a sport to display categories";
  if (mode === "tournaments") return "Select a sport to display tournaments";
  return "Select a sport and tournament to display fixtures";
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function SportPrioritiesPage() {
  const [sports, setSports] = useState<FixtureSport[]>([]);
  const [sportsLoading, setSportsLoading] = useState(true);
  const [activeMode, setActiveMode] = useState<PriorityMode>("categories");
  const [states, setStates] = useState<Record<PriorityMode, ModeState>>({
    categories: defaultModeState(),
    tournaments: defaultModeState(),
    fixtures: defaultModeState(),
  });

  const currentConfig = useMemo(
    () => priorityModes.find((mode) => mode.key === activeMode) ?? priorityModes[0],
    [activeMode]
  );
  const currentState = states[activeMode];

  const filteredItems = useMemo(() => {
    const query = currentState.searchQuery.trim().toLowerCase();
    if (!query) return currentState.items;

    return currentState.items.filter((item) => {
      return (
        item.name.toLowerCase().includes(query) ||
        String(item.priority).includes(query) ||
        String(item.boostedPriority).includes(query) ||
        String(item.highlightPriority).includes(query)
      );
    });
  }, [currentState.items, currentState.searchQuery]);

  const paginatedItems = useMemo(() => {
    const start = (currentState.currentPage - 1) * currentState.perPage;
    return filteredItems.slice(start, start + currentState.perPage);
  }, [currentState.currentPage, currentState.perPage, filteredItems]);

  const selectedItem = useMemo(
    () => currentState.items.find((item) => item.id === currentState.itemId) ?? null,
    [currentState.itemId, currentState.items]
  );

  const sportOptions = useMemo(
    () => sports.map((sport) => ({ value: sport.id, label: sport.name })),
    [sports]
  );

  const tournamentOptions = useMemo(
    () =>
      currentState.tournaments.map((tournament) => ({
        value: tournament.id,
        label: tournament.name,
      })),
    [currentState.tournaments]
  );

  const loadSports = useCallback(async () => {
    setSportsLoading(true);
    try {
      setSports(await fetchFixtureSports());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load sports");
      setSports([]);
    } finally {
      setSportsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSports();
  }, [loadSports]);

  function setModeState(mode: PriorityMode, updater: (current: ModeState) => ModeState) {
    setStates((current) => ({ ...current, [mode]: updater(current[mode]) }));
  }

  async function loadItemsForMode(mode: PriorityMode, sportId: string) {
    setModeState(mode, (current) => ({ ...current, loading: true }));

    try {
      const items =
        mode === "categories"
          ? await fetchPriorityCategories(sportId)
          : await fetchPriorityTournaments(sportId);

      setModeState(mode, (current) => ({
        ...current,
        items,
        loading: false,
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load priorities");
      setModeState(mode, (current) => ({
        ...current,
        items: [],
        loading: false,
      }));
    }
  }

  async function handleSportChange(mode: PriorityMode, sportId: string) {
    setModeState(mode, (current) => ({
      ...defaultModeState(),
      sportId,
      perPage: current.perPage,
    }));

    if (!sportId) return;

    if (mode === "fixtures") {
      setModeState(mode, (current) => ({ ...current, loading: true }));
      try {
        const tournaments = await fetchPriorityTournaments(sportId);
        setModeState(mode, (current) => ({
          ...current,
          tournaments,
          loading: false,
        }));
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Unable to load tournaments"
        );
        setModeState(mode, (current) => ({
          ...current,
          tournaments: [],
          loading: false,
        }));
      }
      return;
    }

    await loadItemsForMode(mode, sportId);
  }

  async function handleTournamentChange(mode: PriorityMode, tournamentId: string) {
    setModeState(mode, (current) => ({
      ...current,
      tournamentId,
      itemId: "",
      priority: "",
      boostedPriority: "",
      highlightPriority: "",
      searchQuery: "",
      currentPage: 1,
      items: [],
    }));

    if (!tournamentId) return;

    const sportId = states[mode].sportId;
    if (!sportId) return;

    setModeState(mode, (current) => ({ ...current, loading: true }));
    try {
      const items = await fetchPriorityFixtures(sportId, tournamentId);
      setModeState(mode, (current) => ({ ...current, items, loading: false }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load fixtures");
      setModeState(mode, (current) => ({ ...current, items: [], loading: false }));
    }
  }

  function selectItem(mode: PriorityMode, itemId: string) {
    setModeState(mode, (current) => {
      const item = current.items.find((entry) => entry.id === itemId) ?? null;
      return {
        ...current,
        itemId,
        priority: item ? String(item.priority) : "",
        boostedPriority: item ? String(item.boostedPriority || "") : "",
        highlightPriority: item ? String(item.highlightPriority || "") : "",
      };
    });
  }

  function updateLocalItem(
    mode: PriorityMode,
    itemId: string,
    patch: Partial<Pick<FixturePriorityItem, "priority" | "boostedPriority" | "highlightPriority">>
  ) {
    setModeState(mode, (current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      ),
    }));
  }

  async function reloadActiveList() {
    const state = states[activeMode];
    if (!state.sportId) return;

    if (activeMode === "fixtures") {
      if (!state.tournamentId) return;
      await handleTournamentChange("fixtures", state.tournamentId);
      return;
    }

    await loadItemsForMode(activeMode, state.sportId);
  }

  async function savePriority(event: React.FormEvent) {
    event.preventDefault();

    if (!currentState.sportId) {
      toast.error("Please select a sport");
      return;
    }

    if (currentConfig.requiresTournament && !currentState.tournamentId) {
      toast.error("Please select a tournament");
      return;
    }

    if (!selectedItem) {
      toast.error(`Please select a ${currentConfig.itemLabel.toLowerCase()}`);
      return;
    }

    setModeState(activeMode, (current) => ({ ...current, saving: true }));

    try {
      if (activeMode === "categories") {
        const priority = numberOrNull(currentState.priority);
        if (priority === null) {
          toast.error("Please enter a valid priority");
          return;
        }

        await saveCategoryPriority(currentState.sportId, selectedItem.id, priority);
        updateLocalItem("categories", selectedItem.id, { priority });
        toast.success("Category priority saved successfully");
      } else if (activeMode === "tournaments") {
        const priority = numberOrNull(currentState.priority);
        if (priority === null) {
          toast.error("Please enter a valid priority");
          return;
        }

        await saveTournamentPriority(
          currentState.sportId,
          selectedItem.id,
          priority
        );
        updateLocalItem("tournaments", selectedItem.id, { priority });
        toast.success("Tournament priority saved successfully");
      } else {
        const priority = numberOrNull(currentState.priority);
        const boostedPriority = numberOrNull(currentState.boostedPriority);
        const highlightPriority = numberOrNull(currentState.highlightPriority);

        if (
          priority === null &&
          boostedPriority === null &&
          highlightPriority === null
        ) {
          toast.error("Please enter at least one priority value");
          return;
        }

        await saveFixturePriority(selectedItem.id, {
          priority,
          boostedPriority,
          highlightPriority,
        });
        updateLocalItem("fixtures", selectedItem.id, {
          ...(priority !== null ? { priority } : {}),
          ...(boostedPriority !== null ? { boostedPriority } : {}),
          ...(highlightPriority !== null ? { highlightPriority } : {}),
        });
        toast.success("Fixture priorities saved successfully");
      }

      setModeState(activeMode, (current) => ({
        ...current,
        itemId: "",
        priority: "",
        boostedPriority: "",
        highlightPriority: "",
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save priority");
    } finally {
      setModeState(activeMode, (current) => ({ ...current, saving: false }));
    }
  }

  async function removeBoostedPriority() {
    if (activeMode !== "fixtures" || !selectedItem) return;

    setModeState("fixtures", (current) => ({ ...current, saving: true }));
    try {
      await deleteFixtureBoostedPriority(selectedItem.id);
      updateLocalItem("fixtures", selectedItem.id, { boostedPriority: 0 });
      setModeState("fixtures", (current) => ({
        ...current,
        boostedPriority: "",
      }));
      toast.success("Boosted priority removed successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to remove boosted priority"
      );
    } finally {
      setModeState("fixtures", (current) => ({ ...current, saving: false }));
    }
  }

  return (
    <ConfigurationShell
      title="Sport Priorities"
      description="Manage category, tournament, and fixture priorities from the live fixture API. The React page keeps the original priority modes, sport-driven loading, fixture-level boosted and highlight priorities, search, and inline editing flow."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Sports",
            value: String(sports.length),
            detail: "Loaded from fixture API",
          },
          {
            label: "Mode",
            value: currentConfig.title,
            detail: "Active priority editor",
          },
          {
            label: "Loaded Items",
            value: String(currentState.items.length),
            detail: `${currentConfig.itemLabel} rows`,
          },
          {
            label: "Selected Sport",
            value:
              sports.find((sport) => sport.id === currentState.sportId)?.name || "-",
            detail: "Current filter scope",
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr),360px]">
        <ConfigurationSection
          title={`${currentConfig.title} Priority`}
          description="Nuxt exposed category, tournament, and fixture modes with live list loading, search, pagination, and edit-in-place priority updates."
        >
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[180px,minmax(0,1fr),auto]">
              <SelectField
                label="Mode"
                value={activeMode}
                onChange={(value) => setActiveMode(value as PriorityMode)}
                options={priorityModes.map((mode) => ({
                  value: mode.key,
                  label: mode.title,
                }))}
                placeholder="Select mode"
              />

              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Search list
                </span>
                <input
                  value={currentState.searchQuery}
                  onChange={(event) =>
                    setModeState(activeMode, (current) => ({
                      ...current,
                      searchQuery: event.target.value,
                      currentPage: 1,
                    }))
                  }
                  className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  placeholder="Search by name or priority"
                />
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => void reloadActiveList()}
                  className="inline-flex h-10 items-center rounded-md border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                >
                  <RefreshCw
                    className={`mr-2 h-4 w-4 ${
                      currentState.loading ? "animate-spin" : ""
                    }`}
                  />
                  Reload
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      {currentConfig.itemLabel}
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      {activeMode === "fixtures" ? "Upcoming Priority" : "Priority"}
                    </th>
                    {activeMode === "fixtures" ? (
                      <>
                        <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                          Boosted Priority
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                          Highlight Priority
                        </th>
                      </>
                    ) : null}
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {currentState.loading ? (
                    <tr>
                      <td
                        colSpan={activeMode === "fixtures" ? 5 : 3}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                        Loading, please wait...
                      </td>
                    </tr>
                  ) : paginatedItems.length ? (
                    paginatedItems.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {item.name}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {item.priority}
                        </td>
                        {activeMode === "fixtures" ? (
                          <>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                              {item.boostedPriority}
                            </td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                              {item.highlightPriority}
                            </td>
                          </>
                        ) : null}
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => selectItem(activeMode, item.id)}
                            className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
                          >
                            Set Priority
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={activeMode === "fixtures" ? 5 : 3}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        {emptyMessage(activeMode)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredItems.length ? (
              <div className="flex flex-col gap-3 rounded-md border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center lg:justify-between">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {(currentState.currentPage - 1) * currentState.perPage + 1}-
                  {Math.min(
                    currentState.currentPage * currentState.perPage,
                    filteredItems.length
                  )}{" "}
                  of {filteredItems.length}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentState.currentPage <= 1}
                    onClick={() =>
                      setModeState(activeMode, (current) => ({
                        ...current,
                        currentPage: current.currentPage - 1,
                      }))
                    }
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Page {currentState.currentPage}
                  </span>
                  <button
                    type="button"
                    disabled={
                      currentState.currentPage * currentState.perPage >=
                      filteredItems.length
                    }
                    onClick={() =>
                      setModeState(activeMode, (current) => ({
                        ...current,
                        currentPage: current.currentPage + 1,
                      }))
                    }
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </ConfigurationSection>

        <ConfigurationSection
          title={
            activeMode === "fixtures"
              ? "Manage Fixture Priorities"
              : `Manage ${currentConfig.itemLabel} Priority`
          }
          description="The original page selected a sport, optionally selected a tournament, picked an item from the active list, then saved the priority values to the fixture API."
        >
          <form className="space-y-4" onSubmit={savePriority}>
            <SelectField
              label="Sport"
              value={currentState.sportId}
              onChange={(value) => void handleSportChange(activeMode, value)}
              options={sportOptions}
              placeholder={sportsLoading ? "Loading sports..." : "Select sport"}
              disabled={sportsLoading}
            />

            {currentConfig.requiresTournament ? (
              <SelectField
                label="Tournament"
                value={currentState.tournamentId}
                onChange={(value) => void handleTournamentChange(activeMode, value)}
                options={tournamentOptions}
                placeholder="Select tournament"
                disabled={!currentState.sportId || currentState.loading}
              />
            ) : null}

            <SelectField
              label={currentConfig.itemLabel}
              value={currentState.itemId}
              onChange={(value) => selectItem(activeMode, value)}
              options={currentState.items.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              placeholder={`Select ${currentConfig.itemLabel.toLowerCase()}`}
              disabled={!currentState.items.length}
            />

            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {activeMode === "fixtures" ? "Upcoming Priority" : "Priority"}
              </span>
              <input
                type="number"
                min="0"
                value={currentState.priority}
                onChange={(event) =>
                  setModeState(activeMode, (current) => ({
                    ...current,
                    priority: event.target.value,
                  }))
                }
                className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                placeholder={
                  activeMode === "fixtures"
                    ? "Enter upcoming priority"
                    : "Enter priority"
                }
              />
            </label>

            {activeMode === "fixtures" ? (
              <>
                <label className="block">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Boosted Priority
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={currentState.boostedPriority}
                    onChange={(event) =>
                      setModeState("fixtures", (current) => ({
                        ...current,
                        boostedPriority: event.target.value,
                      }))
                    }
                    className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    placeholder="Enter boosted priority"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Highlight Priority
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={currentState.highlightPriority}
                    onChange={(event) =>
                      setModeState("fixtures", (current) => ({
                        ...current,
                        highlightPriority: event.target.value,
                      }))
                    }
                    className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    placeholder="Enter highlight priority"
                  />
                </label>
              </>
            ) : null}

            <div className="grid gap-2">
              <button
                type="submit"
                disabled={currentState.saving}
                className="inline-flex h-10 items-center justify-center rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {currentState.saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Save Priority
              </button>

              {activeMode === "fixtures" ? (
                <button
                  type="button"
                  disabled={
                    currentState.saving ||
                    !selectedItem ||
                    Number(selectedItem.boostedPriority) <= 0
                  }
                  onClick={() => void removeBoostedPriority()}
                  className="h-10 rounded-md border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                >
                  Remove From Boosted
                </button>
              ) : null}

              <button
                type="button"
                onClick={() =>
                  setModeState(activeMode, (current) => ({
                    ...current,
                    itemId: "",
                    priority: "",
                    boostedPriority: "",
                    highlightPriority: "",
                  }))
                }
                className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              >
                Reset
              </button>
            </div>
          </form>
        </ConfigurationSection>
      </div>
    </ConfigurationShell>
  );
}
