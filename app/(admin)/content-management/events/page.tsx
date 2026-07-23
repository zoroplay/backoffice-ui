"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Settings } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";
import SportsHierarchyTree, {
  type HierarchyCompetitionNode,
  type HierarchySportNode,
} from "@/app/(admin)/risk-management/components/SportsHierarchyTree";
import CompetitionSettingsModal from "@/app/(admin)/risk-management/event-odds-margins/components/CompetitionSettingsModal";
import EventsTable from "@/app/(admin)/risk-management/event-odds-margins/components/EventsTable";
import type {
  CompetitionSettings,
  EventItem,
} from "@/app/(admin)/risk-management/event-odds-margins/types";

import {
  fetchManagedCategories,
  fetchManagedSports,
  fetchManagedTournaments,
  fetchTournamentEvents,
  updateManagedEvent,
  updateTournamentOddsMargin,
  type ManagedCategory,
  type ManagedEvent,
  type ManagedSport,
  type ManagedTournament,
} from "../sportsApi";

const combinabilityOptions = [
  { value: "single", label: "Single" },
  { value: "double", label: "Double" },
  { value: "treble", label: "Treble" },
  { value: "min_5", label: "Min. 5" },
] as const;

function eventStartTime(event: ManagedEvent) {
  const combined = `${event.eventDate} ${event.eventTime}`.trim();
  return combined || event.eventDate || event.eventTime || "-";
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

function settingsFromTournament(tournament: ManagedTournament): CompetitionSettings {
  return {
    margin: tournament.oddsMargin,
    combinability: tournament.combinability || "single",
    status: tournament.status ? "enabled" : "disabled",
    cashOut: tournament.enableCashout ? "enabled" : "disabled",
  };
}

function EventsManagerPage() {
  const [sports, setSports] = useState<ManagedSport[]>([]);
  const [events, setEvents] = useState<ManagedEvent[]>([]);
  const [expandedSports, setExpandedSports] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const [loadingSports, setLoadingSports] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});
  const [settingsTournamentId, setSettingsTournamentId] = useState<string | null>(null);
  const [settingsForm, setSettingsForm] = useState<CompetitionSettings>({
    margin: 0,
    combinability: "single",
    status: "enabled",
    cashOut: "enabled",
  });
  const [savingSettings, setSavingSettings] = useState(false);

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
          setSports([]);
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
      const categories = await fetchManagedCategories(sportId);
      setSports((current) =>
        current.map((item) =>
          item.sportID === sportId ? { ...item, categories } : item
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
      const tournaments = await fetchManagedTournaments(categoryId);
      setSports((current) =>
        current.map((sport) => ({
          ...sport,
          categories: sport.categories.map((item) =>
            item.categoryID === categoryId ? { ...item, tournaments } : item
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

  const loadEvents = useCallback(async (tournamentId: string) => {
    setLoadingEvents(true);
    try {
      const data = await fetchTournamentEvents(tournamentId);
      setEvents(data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load events"
      );
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const toggleSport = useCallback(async (sportId: string) => {
    const isExpanded = expandedSports[sportId] ?? false;

    setExpandedSports((current) => ({ ...current, [sportId]: !isExpanded }));
    setSelectedSportId(sportId);

    if (!isExpanded) {
      await loadCategories(sportId);
    }
  }, [expandedSports, loadCategories]);

  const toggleCategory = useCallback(async (categoryId: string) => {
    const match = findCategory(sports, categoryId);
    if (!match) return;

    const isExpanded = expandedCategories[categoryId] ?? false;
    setExpandedCategories((current) => ({ ...current, [categoryId]: !isExpanded }));
    setSelectedCategoryId(categoryId);

    if (!isExpanded) {
      await loadTournaments(categoryId);
    }
  }, [expandedCategories, loadTournaments, sports]);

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
    await loadEvents(tournamentId);
  }, [loadEvents]);

  const sportsTree = useMemo<HierarchySportNode<{ tournamentId: string }>[]>(() => {
    return sports.map((sport) => ({
      id: sport.sportID,
      label: sport.sportName,
      regions: sport.categories.map((category: ManagedCategory) => ({
        id: category.categoryID,
        label: category.categoryName,
        competitions: category.tournaments.map((tournament: ManagedTournament) => ({
          id: tournament.tournamentID,
          label: tournament.tournamentName,
          count: tournament.allGames,
          meta: { tournamentId: tournament.tournamentID },
        })),
      })),
    }));
  }, [sports]);

  const visibleEvents = useMemo<EventItem[]>(() => {
    return events.map((event) => ({
      id: event.matchID,
      eventName: event.eventName,
      matchId: event.matchID,
      startTime: eventStartTime(event),
      highlighted: event.highlighted,
      status: event.status === 0 ? "active" : "inactive",
    }));
  }, [events]);

  const selectedTournament = useMemo(
    () =>
      selectedTournamentId ? findTournament(sports, selectedTournamentId)?.tournament ?? null : null,
    [selectedTournamentId, sports]
  );
  const settingsTournament = useMemo(
    () =>
      settingsTournamentId
        ? findTournament(sports, settingsTournamentId)?.tournament ?? null
        : null,
    [settingsTournamentId, sports]
  );

  const handleToggleHighlight = useCallback(async (eventId: string, value: boolean) => {
    try {
      await updateManagedEvent({ matchID: eventId, value, type: 1 });
      setEvents((current) =>
        current.map((event) =>
          event.matchID === eventId ? { ...event, highlighted: value } : event
        )
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update event"
      );
    }
  }, []);

  const handleToggleStatus = useCallback(async (eventId: string) => {
    const event = events.find((item) => item.matchID === eventId);
    if (!event) return;

    if (!window.confirm("This event will not be available for play")) {
      return;
    }

    const nextValue = event.status !== 0;

    try {
      await updateManagedEvent({ matchID: eventId, value: nextValue, type: 0 });
      if (selectedTournamentId) {
        await loadEvents(selectedTournamentId);
      }
      toast.success(nextValue ? "Event activated" : "Event deactivated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update event"
      );
    }
  }, [events, loadEvents, selectedTournamentId]);

  const openSettingsModal = useCallback((tournamentId: string) => {
    const match = findTournament(sports, tournamentId);
    if (!match) return;

    setSettingsTournamentId(tournamentId);
    setSettingsForm(settingsFromTournament(match.tournament));
  }, [sports]);

  const handleSettingsChange = useCallback((
    field: keyof CompetitionSettings,
    value: CompetitionSettings[keyof CompetitionSettings]
  ) => {
    setSettingsForm((current) => ({ ...current, [field]: value }));
  }, []);

  const handleSettingsSave = useCallback(async () => {
    if (!settingsTournamentId) return;

    setSavingSettings(true);
    try {
      await updateTournamentOddsMargin(settingsTournamentId, {
        margin: settingsForm.margin,
        combinability: settingsForm.combinability,
        status: settingsForm.status === "enabled",
        enableCashout: settingsForm.cashOut === "enabled",
      });

      setSports((current) =>
        current.map((sport) => ({
          ...sport,
          categories: sport.categories.map((category) => ({
            ...category,
            tournaments: category.tournaments.map((tournament) =>
              tournament.tournamentID === settingsTournamentId
                ? {
                    ...tournament,
                    oddsMargin: settingsForm.margin,
                    combinability: settingsForm.combinability,
                    status: settingsForm.status === "enabled",
                    enableCashout: settingsForm.cashOut === "enabled",
                  }
                : tournament
            ),
          })),
        }))
      );

      toast.success("Tournament settings updated");
      setSettingsTournamentId(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update tournament settings"
      );
    } finally {
      setSavingSettings(false);
    }
  }, [settingsForm, settingsTournamentId]);

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Events Manager" />

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-3">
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
            renderCompetitionActions={(competition) => (
              <Button
                variant="outline"
                className="h-8 w-8 p-0"
                onClick={(event) => {
                  event.stopPropagation();
                  openSettingsModal(competition.meta?.tournamentId ?? competition.id);
                }}
              >
                <Settings className="h-4 w-4" />
              </Button>
            )}
            headerTitle="Sports"
            headerDescription={
              loadingSports
                ? "Loading sports..."
                : "Browse sports, categories, and tournaments"
            }
          />
        </div>

        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
          <div className="grid gap-4 md:grid-cols-3">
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
          </div>

          {loadingEvents ? (
            <div className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              Loading events...
            </div>
          ) : (
            <EventsTable
              events={visibleEvents}
              onToggleHighlight={handleToggleHighlight}
              onToggleStatus={handleToggleStatus}
            />
          )}
        </div>
      </div>

      <CompetitionSettingsModal
        isOpen={Boolean(settingsTournamentId)}
        competitionName={settingsTournament?.tournamentName ?? "Tournament"}
        form={settingsForm}
        combinabilityOptions={combinabilityOptions}
        onChange={handleSettingsChange}
        onClose={() => {
          if (!savingSettings) {
            setSettingsTournamentId(null);
          }
        }}
        onSave={() => void handleSettingsSave()}
      />
    </div>
  );
}

export default withAuth(EventsManagerPage);
