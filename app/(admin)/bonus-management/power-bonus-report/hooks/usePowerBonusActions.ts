import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { bonusesApi } from "@/lib/api/modules/bonus.service";
import { AgentAssignment, DashboardRow, PowerBonusConfig } from "../data";
import { BonusTierForm, PowerBonusConfigForm, PowerBonusPayoutForm, PowerBonusQueryForm } from "../types";
import { hasProviderAndDateRange, hasValues, normalizePowerBonusConfigs, toCreateConfigPayload } from "../utils";

const initialLoadingState = {
  isFetchingConfigs: false,
  isCreatingConfig: false,
  isUpdatingConfig: false,
  isDeletingConfig: false,
  isAssigningAgent: false,
  isLoadingAssignments: false,
  isRunningCalculation: false,
  isLoadingDashboard: false,
  isPayingBonus: false,
};

export const usePowerBonusActions = () => {
  const [configs, setConfigs] = useState<PowerBonusConfig[]>([]);
  const [assignments, setAssignments] = useState<AgentAssignment[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardRow[]>([]);
  const [loading, setLoading] = useState(initialLoadingState);

  const setLoadingState = useCallback((key: keyof typeof initialLoadingState, value: boolean) => {
    setLoading((previous) => ({ ...previous, [key]: value }));
  }, []);

  const fetchConfigs = useCallback(async () => {
    try {
      setLoadingState("isFetchingConfigs", true);
      const data = await bonusesApi.getPowerBonusConfigurations();
      setConfigs(normalizePowerBonusConfigs(data));
    } catch {
      toast.error("Failed to fetch configurations");
    } finally {
      setLoadingState("isFetchingConfigs", false);
    }
  }, [setLoadingState]);

  const createConfig = useCallback(
    async (form: PowerBonusConfigForm, tiers: BonusTierForm[]) => {
      if (!hasValues([form.provider, form.startDate, form.endDate])) {
        toast.error("Please fill all required fields");
        return false;
      }

      try {
        setLoadingState("isCreatingConfig", true);
        await bonusesApi.createPowerBonusConfiguration(toCreateConfigPayload(form, tiers));
        toast.success("Configuration created successfully");
        await fetchConfigs();
        return true;
      } catch {
        toast.error("Failed to create configuration");
        return false;
      } finally {
        setLoadingState("isCreatingConfig", false);
      }
    },
    [fetchConfigs, setLoadingState]
  );

  const updateConfig = useCallback(
    async (id: string, form: PowerBonusConfigForm, tiers: BonusTierForm[]) => {
      if (!id) {
        toast.error("Missing configuration id");
        return false;
      }
      if (!hasValues([form.provider, form.startDate, form.endDate])) {
        toast.error("Please fill all required fields");
        return false;
      }

      try {
        setLoadingState("isUpdatingConfig", true);
        await bonusesApi.updatePowerBonusConfiguration(id, toCreateConfigPayload(form, tiers));
        toast.success("Configuration updated successfully");
        await fetchConfigs();
        return true;
      } catch {
        toast.error("Failed to update configuration");
        return false;
      } finally {
        setLoadingState("isUpdatingConfig", false);
      }
    },
    [fetchConfigs, setLoadingState]
  );

  const deleteConfig = useCallback(
    async (id: string) => {
      if (!id) {
        toast.error("Missing configuration id");
        return false;
      }

      try {
        setLoadingState("isDeletingConfig", true);
        await bonusesApi.deletePowerBonusConfiguration(id);
        toast.success("Configuration deleted successfully");
        await fetchConfigs();
        return true;
      } catch {
        toast.error("Failed to delete configuration");
        return false;
      } finally {
        setLoadingState("isDeletingConfig", false);
      }
    },
    [fetchConfigs, setLoadingState]
  );

  const assignAgent = useCallback(
    async (form: { agentId: string; powerBonusId: string; provider: string }) => {
      if (!hasValues([form.agentId, form.powerBonusId, form.provider])) {
        toast.error("Please fill all assignment fields");
        return false;
      }

      try {
        setLoadingState("isAssigningAgent", true);
        await bonusesApi.assignAgentToPowerBonus(form);
        toast.success("Agent assigned successfully");
        return true;
      } catch {
        toast.error("Failed to assign agent");
        return false;
      } finally {
        setLoadingState("isAssigningAgent", false);
      }
    },
    [setLoadingState]
  );

  const fetchAgentAssignments = useCallback(
    async (agentId: string) => {
      if (!agentId) {
        toast.error("Please select an agent");
        return;
      }

      try {
        setLoadingState("isLoadingAssignments", true);
        const data = await bonusesApi.listAgentPowerBonusAssignments(agentId);
        const assignmentList = Array.isArray(data) ? data : [];
        setAssignments(assignmentList);
        toast.success(`Found ${assignmentList.length} assignments`);
      } catch {
        toast.error("Failed to fetch agent assignments");
      } finally {
        setLoadingState("isLoadingAssignments", false);
      }
    },
    [setLoadingState]
  );

  const runCalculation = useCallback(
    async (form: PowerBonusQueryForm) => {
      if (!hasProviderAndDateRange(form)) {
        toast.error("Provider and date range are required");
        return;
      }
      if (!isSameMonthRange(form.from, form.to)) {
        toast.error("Power bonus search must be within one calendar month.");
        return;
      }

      try {
        setLoadingState("isRunningCalculation", true);
        await bonusesApi.calculatePowerBonusForAgent({
          provider: form.provider,
          from: form.from,
          to: form.to,
          agentId: form.agentId || undefined,
        });
        toast.success("Calculation triggered successfully");
      } catch {
        toast.error("Failed to run calculation");
      } finally {
        setLoadingState("isRunningCalculation", false);
      }
    },
    [setLoadingState]
  );

  const loadDashboard = useCallback(
    async (form: PowerBonusQueryForm) => {
      if (!hasProviderAndDateRange(form)) {
        toast.error("Provider and date range are required");
        return;
      }
      if (!isSameMonthRange(form.from, form.to)) {
        toast.error("Power bonus search must be within one calendar month.");
        return;
      }

      try {
        setLoadingState("isLoadingDashboard", true);
        const data = await bonusesApi.getPowerBonusDashboard({
          provider: form.provider,
          from: form.from,
          to: form.to,
          agentId: form.agentId || undefined,
        });
        setDashboardData(Array.isArray(data) ? data : []);
        toast.success("Dashboard data loaded");
      } catch {
        toast.error("Failed to load dashboard");
      } finally {
        setLoadingState("isLoadingDashboard", false);
      }
    },
    [setLoadingState]
  );

  const payBonus = useCallback(
    async (form: PowerBonusPayoutForm) => {
      if (!hasValues([form.provider, form.from, form.to])) {
        toast.error("Please select provider and dates in Dashboard tab first");
        return;
      }
      if (!isSameMonthRange(form.from, form.to)) {
        toast.error("Power bonus payout must be within one calendar month.");
        return;
      }

      try {
        setLoadingState("isPayingBonus", true);
        await bonusesApi.payPowerBonusToAgents(form);
        toast.success("Payout process triggered successfully");
      } catch {
        toast.error("Failed to trigger payout");
      } finally {
        setLoadingState("isPayingBonus", false);
      }
    },
    [setLoadingState]
  );

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  return {
    configs,
    assignments,
    dashboardData,
    loading,
    fetchConfigs,
    createConfig,
    updateConfig,
    deleteConfig,
    assignAgent,
    fetchAgentAssignments,
    runCalculation,
    loadDashboard,
    payBonus,
  };
};
  const isSameMonthRange = (from: string, to: string) => {
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) return false;
    return (
      fromDate.getFullYear() === toDate.getFullYear() &&
      fromDate.getMonth() === toDate.getMonth()
    );
  };
