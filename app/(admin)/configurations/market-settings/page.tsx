"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationBadge,
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  createFixtureMarketGroup,
  deleteFixtureMarketGroup,
  deleteHighlightMarket,
  fetchDerivedMarketSettings,
  fetchFixtureMarketGroups,
  fetchFixtureMarkets,
  fetchFixtureSports,
  fetchHighlightMarkets,
  fetchPriorityTournaments,
  saveDerivedMarketSettings,
  saveHighlightMarkets,
  updateFixtureMarketGroup,
  updateFixtureMarketGroupStatus,
  type DerivedMarketSetting,
  type FixtureMarket,
  type FixtureMarketGroup,
  type FixturePriorityItem,
  type FixtureSport,
  type HighlightMarket,
} from "../fixtureApi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type MarketTab = "grouping" | "highlights" | "derived";

type GroupFormState = {
  id: string;
  name: string;
  priority: string;
  selectedMarketIds: string[];
};

const emptyGroupForm = (): GroupFormState => ({
  id: "",
  name: "",
  priority: "0",
  selectedMarketIds: [],
});

function marketLabel(market: FixtureMarket) {
  return market.specifier
    ? `${market.name} (${market.specifier})`
    : market.name;
}

function toggleSelection(current: string[], value: string, checked: boolean) {
  if (checked) {
    return current.includes(value) ? current : [...current, value];
  }

  return current.filter((item) => item !== value);
}

function ChecklistSelector({
  label,
  options,
  selectedValues,
  onToggle,
  emptyMessage,
}: {
  label: string;
  options: Array<{ value: string; label: string; helper?: string }>;
  selectedValues: string[];
  onToggle: (value: string, checked: boolean) => void;
  emptyMessage: string;
}) {
  const [query, setQuery] = useState("");

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;

    return options.filter((option) => {
      return (
        option.label.toLowerCase().includes(normalized) ||
        option.helper?.toLowerCase().includes(normalized)
      );
    });
  }, [options, query]);

  return (
    <div className="space-y-3">
      <div>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search list"
          className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

      <div className="max-h-72 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-800">
        {filteredOptions.length ? (
          filteredOptions.map((option) => {
            const checked = selectedValues.includes(option.value);
            return (
              <label
                key={option.value}
                className="flex cursor-pointer items-start gap-3 border-b border-gray-100 px-4 py-3 last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => onToggle(option.value, event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                />
                <div>
                  <div className="text-sm font-medium text-gray-800 dark:text-gray-100">
                    {option.label}
                  </div>
                  {option.helper ? (
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {option.helper}
                    </div>
                  ) : null}
                </div>
              </label>
            );
          })
        ) : (
          <div className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
            {emptyMessage}
          </div>
        )}
      </div>
    </div>
  );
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

export default function MarketSettingsPage() {
  const [activeTab, setActiveTab] = useState<MarketTab>("grouping");
  const [sports, setSports] = useState<FixtureSport[]>([]);
  const [marketsBySport, setMarketsBySport] = useState<Record<string, FixtureMarket[]>>({});
  const [loadingSetup, setLoadingSetup] = useState(true);

  const [groupSportId, setGroupSportId] = useState("");
  const [groups, setGroups] = useState<FixtureMarketGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupForm, setGroupForm] = useState<GroupFormState>(emptyGroupForm);
  const [savingGroup, setSavingGroup] = useState(false);

  const [highlightSportId, setHighlightSportId] = useState("");
  const [highlightRows, setHighlightRows] = useState<HighlightMarket[]>([]);
  const [highlightSelection, setHighlightSelection] = useState<string[]>([]);
  const [loadingHighlights, setLoadingHighlights] = useState(false);
  const [savingHighlights, setSavingHighlights] = useState(false);

  const [derivedSettings, setDerivedSettings] = useState<DerivedMarketSetting[]>([]);
  const [loadingDerived, setLoadingDerived] = useState(false);
  const [savingDerived, setSavingDerived] = useState(false);
  const [derivedSportId, setDerivedSportId] = useState("");
  const [derivedTournamentId, setDerivedTournamentId] = useState("");
  const [derivedTournaments, setDerivedTournaments] = useState<FixturePriorityItem[]>([]);
  const [selectedDerivedIds, setSelectedDerivedIds] = useState<string[]>([]);
  const [tournamentNames, setTournamentNames] = useState<Record<string, string>>({});

  const sportOptions = useMemo(
    () => sports.map((sport) => ({ value: sport.id, label: sport.name })),
    [sports]
  );

  const groupMarkets = useMemo(
    () => marketsBySport[groupSportId] ?? [],
    [groupSportId, marketsBySport]
  );

  const highlightMarkets = useMemo(
    () => marketsBySport[highlightSportId] ?? [],
    [highlightSportId, marketsBySport]
  );

  const derivedMarketOptions = useMemo(() => {
    const unique = new Map<string, { value: string; label: string }>();
    derivedSettings.forEach((setting) => {
      if (!unique.has(setting.derivedMarketId)) {
        unique.set(setting.derivedMarketId, {
          value: setting.derivedMarketId,
          label: setting.marketName,
        });
      }
    });
    return Array.from(unique.values());
  }, [derivedSettings]);

  const filteredDerivedSettings = useMemo(() => {
    return derivedSettings.filter((setting) => {
      const sportMatches = !derivedSportId || setting.sportId === derivedSportId;
      const tournamentMatches =
        !derivedTournamentId || setting.tournamentId === derivedTournamentId;
      return sportMatches && tournamentMatches;
    });
  }, [derivedSettings, derivedSportId, derivedTournamentId]);

  const derivedTournamentOptions = useMemo(
    () =>
      derivedTournaments.map((tournament) => ({
        value: tournament.id,
        label: tournament.name,
      })),
    [derivedTournaments]
  );

  const loadSetup = useCallback(async () => {
    setLoadingSetup(true);
    try {
      const [sportsResult, derivedResult] = await Promise.all([
        fetchFixtureSports(),
        fetchDerivedMarketSettings(),
      ]);
      setSports(sportsResult);
      setDerivedSettings(derivedResult);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load market settings"
      );
    } finally {
      setLoadingSetup(false);
    }
  }, []);

  useEffect(() => {
    void loadSetup();
  }, [loadSetup]);

  const ensureMarketsForSport = useCallback(async (sportId: string) => {
    if (!sportId) return [];
    if (marketsBySport[sportId]) return marketsBySport[sportId];

    const rows = await fetchFixtureMarkets(sportId);
    setMarketsBySport((current) => ({ ...current, [sportId]: rows }));
    return rows;
  }, [marketsBySport]);

  const loadGroups = useCallback(async (sportId: string) => {
    if (!sportId) {
      setGroups([]);
      return;
    }

    setLoadingGroups(true);
    try {
      const rows = await fetchFixtureMarketGroups(sportId);
      setGroups(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load market groups");
      setGroups([]);
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  const loadHighlights = useCallback(async (sportId: string) => {
    if (!sportId) {
      setHighlightRows([]);
      setHighlightSelection([]);
      return;
    }

    setLoadingHighlights(true);
    try {
      const rows = await fetchHighlightMarkets(sportId);
      const orderedRows = [...rows].sort((left, right) => left.priority - right.priority);
      setHighlightRows(orderedRows);
      setHighlightSelection(orderedRows.map((row) => row.marketId));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load highlight markets"
      );
      setHighlightRows([]);
      setHighlightSelection([]);
    } finally {
      setLoadingHighlights(false);
    }
  }, []);

  async function handleGroupSportChange(sportId: string) {
    setGroupSportId(sportId);
    setGroupForm(emptyGroupForm());
    if (!sportId) {
      setGroups([]);
      return;
    }

    try {
      await Promise.all([ensureMarketsForSport(sportId), loadGroups(sportId)]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load sport data");
    }
  }

  async function handleHighlightSportChange(sportId: string) {
    setHighlightSportId(sportId);
    if (!sportId) {
      setHighlightRows([]);
      setHighlightSelection([]);
      return;
    }

    try {
      await Promise.all([ensureMarketsForSport(sportId), loadHighlights(sportId)]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load sport data");
    }
  }

  async function handleDerivedSportChange(sportId: string) {
    setDerivedSportId(sportId);
    setDerivedTournamentId("");
    setSelectedDerivedIds([]);
    setDerivedTournaments([]);

    if (!sportId) return;

    try {
      const tournaments = await fetchPriorityTournaments(
        sportId,
        "2026-07-23",
        "2026-07-23"
      );
      setDerivedTournaments(tournaments);
      setTournamentNames((current) => ({
        ...current,
        ...Object.fromEntries(tournaments.map((item) => [item.id, item.name])),
      }));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load tournaments"
      );
      setDerivedTournaments([]);
    }
  }

  function handleDerivedTournamentChange(tournamentId: string) {
    setDerivedTournamentId(tournamentId);
    if (!derivedSportId || !tournamentId) {
      setSelectedDerivedIds([]);
      return;
    }

    const orderedIds = filteredDerivedSettings
      .filter((setting) => setting.sportId === derivedSportId && setting.tournamentId === tournamentId)
      .map((setting) => setting.derivedMarketId);

    setSelectedDerivedIds(Array.from(new Set(orderedIds)));
  }

  async function saveGroup(event: React.FormEvent) {
    event.preventDefault();

    if (!groupSportId) {
      toast.error("Please select a sport");
      return;
    }
    if (!groupForm.name.trim()) {
      toast.error("Please enter a group name");
      return;
    }
    if (!groupForm.selectedMarketIds.length) {
      toast.error("Please select at least one market");
      return;
    }

    setSavingGroup(true);
    try {
      const payload = {
        sportId: groupSportId,
        name: groupForm.name.trim(),
        priority: Number(groupForm.priority) || 0,
        marketIds: groupForm.selectedMarketIds,
      };

      if (groupForm.id) {
        await updateFixtureMarketGroup({ id: groupForm.id, ...payload });
        toast.success("Market group updated");
      } else {
        await createFixtureMarketGroup(payload);
        toast.success("Market group created");
      }

      setGroupForm(emptyGroupForm());
      await loadGroups(groupSportId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save market group");
    } finally {
      setSavingGroup(false);
    }
  }

  async function toggleGroupStatus(group: FixtureMarketGroup, status: number) {
    const confirmed = window.confirm("Are you sure?");
    if (!confirmed) return;

    try {
      await updateFixtureMarketGroupStatus({
        id: group.id,
        sportId: groupSportId,
        groupName: group.groupName,
        status,
      });
      toast.success("Status has been updated");
      await loadGroups(groupSportId);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update market group status"
      );
    }
  }

  async function removeGroup(group: FixtureMarketGroup) {
    const confirmed = window.confirm("You will not be able to recover this item");
    if (!confirmed) return;

    try {
      await deleteFixtureMarketGroup(group.id);
      toast.success("Market group has been removed");
      await loadGroups(groupSportId);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete market group"
      );
    }
  }

  async function saveHighlights(event: React.FormEvent) {
    event.preventDefault();

    if (!highlightSportId) {
      toast.error("Please select a sport");
      return;
    }
    if (!highlightSelection.length) {
      toast.error("Please select at least one highlight market");
      return;
    }

    const selectedMarkets = highlightSelection
      .map((marketId) =>
        highlightMarkets.find((market) => market.id === marketId) ?? null
      )
      .filter((market): market is FixtureMarket => market !== null);

    setSavingHighlights(true);
    try {
      await saveHighlightMarkets(
        highlightSportId,
        selectedMarkets.map((market, index) => ({
          marketId: market.id,
          priority: index + 1,
          specifier: market.specifier,
          outcomes: market.outcomes,
        }))
      );
      toast.success("Highlight markets saved successfully");
      await loadHighlights(highlightSportId);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save highlight markets"
      );
    } finally {
      setSavingHighlights(false);
    }
  }

  async function removeHighlight(row: HighlightMarket) {
    const confirmed = window.confirm(
      "This market will be removed from the sport highlights"
    );
    if (!confirmed) return;

    try {
      await deleteHighlightMarket(row.id);
      toast.success("Highlight market deleted successfully");
      await loadHighlights(highlightSportId);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete highlight market"
      );
    }
  }

  async function reloadDerivedSettings() {
    setLoadingDerived(true);
    try {
      setDerivedSettings(await fetchDerivedMarketSettings());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load derived markets"
      );
      setDerivedSettings([]);
    } finally {
      setLoadingDerived(false);
    }
  }

  async function saveDerived(event: React.FormEvent) {
    event.preventDefault();

    if (!derivedSportId) {
      toast.error("Please select a sport");
      return;
    }
    if (!derivedTournamentId) {
      toast.error("Please select a tournament");
      return;
    }
    if (!selectedDerivedIds.length) {
      toast.error("Please select at least one derived market");
      return;
    }

    setSavingDerived(true);
    try {
      await saveDerivedMarketSettings(
        selectedDerivedIds.map((derivedMarketId) => ({
          derivedMarketId,
          sportId: derivedSportId,
          tournamentId: derivedTournamentId,
        }))
      );
      toast.success("Derived markets saved successfully");
      await reloadDerivedSettings();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save derived markets"
      );
    } finally {
      setSavingDerived(false);
    }
  }

  return (
    <ConfigurationShell
      title="Market Settings"
      description="Configure market grouping, highlight markets, and derived markets from the same live fixture and sports endpoints the Nuxt settings route used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Sports",
            value: String(sports.length),
            detail: "Fixture API sports",
          },
          {
            label: "Market Groups",
            value: String(groups.length),
            detail: "For the selected sport",
          },
          {
            label: "Highlights",
            value: String(highlightRows.length),
            detail: "Current highlight rows",
          },
          {
            label: "Derived Rules",
            value: String(derivedSettings.length),
            detail: "Loaded derived market settings",
          },
        ]}
      />

      <ConfigurationSection
        title="Market Configuration"
        description="Nuxt split this route into Market Grouping, Highlight Markets, and Derived Markets. The React page preserves those three workflows against the live fixture contracts."
      >
        {loadingSetup ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading market settings...
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as MarketTab)}>
            <TabsList className="h-auto flex-wrap rounded-lg border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-800 dark:bg-gray-900">
              <TabsTrigger value="grouping" className="rounded-md px-4 py-2 text-sm">
                Market Grouping
              </TabsTrigger>
              <TabsTrigger value="highlights" className="rounded-md px-4 py-2 text-sm">
                Highlight Markets
              </TabsTrigger>
              <TabsTrigger value="derived" className="rounded-md px-4 py-2 text-sm">
                Derived Markets
              </TabsTrigger>
            </TabsList>

            <TabsContent value="grouping" className="mt-4">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr),400px]">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[240px] flex-1">
                      <SelectField
                        label="Sport"
                        value={groupSportId}
                        onChange={(value) => void handleGroupSportChange(value)}
                        options={sportOptions}
                        placeholder="Select sport"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadGroups(groupSportId)}
                      disabled={!groupSportId || loadingGroups}
                      className="inline-flex h-10 items-center rounded-md border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                    >
                      <RefreshCw
                        className={`mr-2 h-4 w-4 ${loadingGroups ? "animate-spin" : ""}`}
                      />
                      Reload
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          {["Name", "Markets", "Priority", "Status", "Actions"].map((heading) => (
                            <th
                              key={heading}
                              className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                        {loadingGroups ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                              Loading market groups...
                            </td>
                          </tr>
                        ) : groups.length ? (
                          groups.map((group) => (
                            <tr key={group.id}>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {group.name}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {group.marketIds.length}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {group.priority}
                              </td>
                              <td className="px-4 py-3">
                                <ConfigurationBadge tone={group.status === 1 ? "success" : "warning"}>
                                  {group.status === 1 ? "Active" : "Disabled"}
                                </ConfigurationBadge>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-3 text-sm">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setGroupForm({
                                        id: group.id,
                                        name: group.name,
                                        priority: String(group.priority),
                                        selectedMarketIds: group.marketIds,
                                      })
                                    }
                                    className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void removeGroup(group)}
                                    className="inline-flex items-center font-medium text-red-600 hover:text-red-700 dark:text-red-300 dark:hover:text-red-200"
                                  >
                                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void toggleGroupStatus(
                                        group,
                                        group.status === 1 ? 0 : 1
                                      )
                                    }
                                    className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                                  >
                                    {group.status === 1 ? "Disable" : "Enable"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              Please select a sport to display market groups.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <form className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800" onSubmit={saveGroup}>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    {groupForm.id ? "Edit Market Group" : "Add Market Group"}
                  </h3>

                  <SelectField
                    label="Sport"
                    value={groupSportId}
                    onChange={(value) => void handleGroupSportChange(value)}
                    options={sportOptions}
                    placeholder="Select sport"
                  />

                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Name
                    </span>
                    <input
                      value={groupForm.name}
                      onChange={(event) =>
                        setGroupForm((current) => ({ ...current, name: event.target.value }))
                      }
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Priority
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={groupForm.priority}
                      onChange={(event) =>
                        setGroupForm((current) => ({ ...current, priority: event.target.value }))
                      }
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                  </label>

                  <ChecklistSelector
                    label="Markets"
                    options={groupMarkets.map((market) => ({
                      value: market.id,
                      label: marketLabel(market),
                      helper: market.outcomes.length
                        ? `${market.outcomes.length} outcomes`
                        : undefined,
                    }))}
                    selectedValues={groupForm.selectedMarketIds}
                    onToggle={(value, checked) =>
                      setGroupForm((current) => ({
                        ...current,
                        selectedMarketIds: toggleSelection(
                          current.selectedMarketIds,
                          value,
                          checked
                        ),
                      }))
                    }
                    emptyMessage={
                      groupSportId
                        ? "No markets found for the selected sport."
                        : "Select a sport to load markets."
                    }
                  />

                  <div className="grid gap-2">
                    <button
                      type="submit"
                      disabled={savingGroup}
                      className="inline-flex h-10 items-center justify-center rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingGroup ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupForm(emptyGroupForm())}
                      className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="highlights" className="mt-4">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr),400px]">
                <div className="space-y-4">
                  <div className="min-w-[240px]">
                    <SelectField
                      label="Sport"
                      value={highlightSportId}
                      onChange={(value) => void handleHighlightSportChange(value)}
                      options={sportOptions}
                      placeholder="Select sport"
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          {["Market", "Specifier", "Outcomes", "Priority", "Action"].map((heading) => (
                            <th
                              key={heading}
                              className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                        {loadingHighlights ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                              Loading highlight markets...
                            </td>
                          </tr>
                        ) : highlightRows.length ? (
                          highlightRows.map((row) => (
                            <tr key={row.id}>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {row.marketName}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {row.specifier || "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {row.outcomes.length
                                  ? row.outcomes.map((outcome) => outcome.name).join(", ")
                                  : "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {row.priority}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => void removeHighlight(row)}
                                  className="inline-flex items-center text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-300 dark:hover:text-red-200"
                                >
                                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              Select a sport to display highlight markets.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <form className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800" onSubmit={saveHighlights}>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Set Sport Highlight Markets
                  </h3>

                  <SelectField
                    label="Sport"
                    value={highlightSportId}
                    onChange={(value) => void handleHighlightSportChange(value)}
                    options={sportOptions}
                    placeholder="Select sport"
                  />

                  <ChecklistSelector
                    label="Markets"
                    options={highlightMarkets.map((market) => ({
                      value: market.id,
                      label: marketLabel(market),
                      helper: market.outcomes.length
                        ? market.outcomes.map((outcome) => outcome.name).join(", ")
                        : undefined,
                    }))}
                    selectedValues={highlightSelection}
                    onToggle={(value, checked) =>
                      setHighlightSelection((current) =>
                        toggleSelection(current, value, checked)
                      )
                    }
                    emptyMessage={
                      highlightSportId
                        ? "No markets found for the selected sport."
                        : "Select a sport to load markets."
                    }
                  />

                  <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                    Selected order is saved as the highlight priority order.
                  </div>

                  <div className="grid gap-2">
                    <button
                      type="submit"
                      disabled={savingHighlights}
                      className="inline-flex h-10 items-center justify-center rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingHighlights ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save Highlight Markets
                    </button>
                    <button
                      type="button"
                      onClick={() => setHighlightSelection(highlightRows.map((row) => row.marketId))}
                      className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="derived" className="mt-4">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr),400px]">
                <div className="space-y-4">
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr),minmax(0,1fr),auto]">
                    <SelectField
                      label="Sport"
                      value={derivedSportId}
                      onChange={(value) => void handleDerivedSportChange(value)}
                      options={sportOptions}
                      placeholder="Select sport"
                    />
                    <SelectField
                      label="Tournament"
                      value={derivedTournamentId}
                      onChange={handleDerivedTournamentChange}
                      options={derivedTournamentOptions}
                      placeholder="Select tournament"
                      disabled={!derivedSportId}
                    />
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => void reloadDerivedSettings()}
                        className="inline-flex h-10 items-center rounded-md border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                      >
                        <RefreshCw
                          className={`mr-2 h-4 w-4 ${loadingDerived ? "animate-spin" : ""}`}
                        />
                        Reload
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          {["Sport", "Tournament", "Derived Market"].map((heading) => (
                            <th
                              key={heading}
                              className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                        {loadingDerived ? (
                          <tr>
                            <td colSpan={3} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                              Loading derived market settings...
                            </td>
                          </tr>
                        ) : filteredDerivedSettings.length ? (
                          filteredDerivedSettings.map((setting) => (
                            <tr key={setting.key}>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {sports.find((sport) => sport.id === setting.sportId)?.name ||
                                  setting.sportId}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {tournamentNames[setting.tournamentId] || setting.tournamentId}
                              </td>
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                {setting.marketName}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                              No derived market settings found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <form className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800" onSubmit={saveDerived}>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Set Tournament Derived Markets
                  </h3>

                  <SelectField
                    label="Sport"
                    value={derivedSportId}
                    onChange={(value) => void handleDerivedSportChange(value)}
                    options={sportOptions}
                    placeholder="Select sport"
                  />

                  <SelectField
                    label="Tournament"
                    value={derivedTournamentId}
                    onChange={handleDerivedTournamentChange}
                    options={derivedTournamentOptions}
                    placeholder="Select tournament"
                    disabled={!derivedSportId}
                  />

                  <ChecklistSelector
                    label="Derived Markets"
                    options={derivedMarketOptions}
                    selectedValues={selectedDerivedIds}
                    onToggle={(value, checked) =>
                      setSelectedDerivedIds((current) =>
                        toggleSelection(current, value, checked)
                      )
                    }
                    emptyMessage="No derived market options are available from the current fixture settings."
                  />

                  <div className="grid gap-2">
                    <button
                      type="submit"
                      disabled={savingDerived}
                      className="inline-flex h-10 items-center justify-center rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingDerived ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save Derived Markets
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDerivedTournamentId("");
                        setSelectedDerivedIds([]);
                      }}
                      className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </ConfigurationSection>
    </ConfigurationShell>
  );
}
