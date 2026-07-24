import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { agentsApi, normalizeApiError } from "@/lib/api";
import { AgentOption } from "../types";
import { formatAgentOption } from "../utils";

type AgentListPayload = {
  data?: {
    data?: unknown[];
    meta?: {
      lastPage?: number;
    };
  };
};

export const useAgentOptions = () => {
  const [agentOptions, setAgentOptions] = useState<AgentOption[]>([]);
  const [isAgentsLoading, setIsAgentsLoading] = useState(false);

  const fetchAgentOptions = useCallback(async () => {
    try {
      setIsAgentsLoading(true);

      let page = 1;
      let lastPage = 1;
      const collected = new Map<string, AgentOption>();

      do {
        const response = await agentsApi.getAgents({
          page,
          search: "",
          agent_type: "",
          state_id: "",
        });

        const payload = response as AgentListPayload;
        const rows = Array.isArray(payload?.data?.data) ? payload.data.data : [];

        rows.forEach((row) => {
          const option = formatAgentOption(row);
          if (!option) return;
          collected.set(option.value, option);
        });

        const parsedLastPage = Number(payload?.data?.meta?.lastPage ?? 1);
        lastPage = Number.isFinite(parsedLastPage) && parsedLastPage > 0 ? parsedLastPage : 1;
        page += 1;
      } while (page <= lastPage);

      setAgentOptions(Array.from(collected.values()));
    } catch (error) {
      const apiError = normalizeApiError(error);
      toast.error(apiError.message || "Failed to load available agents");
      setAgentOptions([]);
    } finally {
      setIsAgentsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgentOptions();
  }, [fetchAgentOptions]);

  return {
    agentOptions,
    isAgentsLoading,
    refreshAgentOptions: fetchAgentOptions,
  };
};
