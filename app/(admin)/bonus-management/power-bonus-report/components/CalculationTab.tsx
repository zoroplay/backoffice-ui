import { useState } from "react";
import { Calculator, RefreshCw } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { DataTable } from "@/components/tables/DataTable";
import Select from "@/components/form/Select";
import { dashboardColumns } from "../columns";
import { DashboardRow } from "../data";
import { createInitialQueryForm } from "../factories";
import { PowerBonusQueryForm, SelectOption } from "../types";
import SectionCard from "./SectionCard";
import ProviderDateRangeFields from "./ProviderDateRangeFields";

type CalculationTabProps = {
  providerOptions: SelectOption[];
  agentOptions: SelectOption[];
  isAgentsLoading: boolean;
  dashboardData: DashboardRow[];
  isRunningCalculation: boolean;
  isLoadingDashboard: boolean;
  onRunCalculation: (form: PowerBonusQueryForm) => Promise<void>;
  onLoadDashboard: (form: PowerBonusQueryForm) => Promise<void>;
};

const CalculationTab = ({
  providerOptions,
  agentOptions,
  isAgentsLoading,
  dashboardData,
  isRunningCalculation,
  isLoadingDashboard,
  onRunCalculation,
  onLoadDashboard,
}: CalculationTabProps) => {
  const [calcForm, setCalcForm] = useState(createInitialQueryForm);
  const [dashForm, setDashForm] = useState(createInitialQueryForm);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
      <SectionCard title="Calculate For Agent" icon={RefreshCw}>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <ProviderDateRangeFields
            value={calcForm}
            onChange={setCalcForm}
            options={providerOptions}
            providerLabelClassName="text-sm font-semibold text-gray-700 dark:text-gray-200"
            dateLabelClassName="text-sm font-semibold text-gray-700 dark:text-gray-200"
          />
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Agent</label>
            <Select
              options={agentOptions}
              placeholder={isAgentsLoading ? "Loading agents..." : "Select agent (optional)"}
              value={calcForm.agentId}
              onChange={(agentId) => setCalcForm((previous) => ({ ...previous, agentId }))}
              className={isAgentsLoading ? "opacity-75" : ""}
            />
          </div>
          <Button onClick={() => onRunCalculation(calcForm)} disabled={isRunningCalculation}>
            {isRunningCalculation ? "Running..." : "Run Calculation"}
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Dashboard Breakdown" icon={Calculator} bodyClassName="p-0">
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <ProviderDateRangeFields
            value={dashForm}
            onChange={setDashForm}
            options={providerOptions}
            providerLabelClassName="text-sm font-semibold text-gray-700 dark:text-gray-200"
            dateLabelClassName="text-sm font-semibold text-gray-700 dark:text-gray-200"
          />
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Agent</label>
            <Select
              options={agentOptions}
              placeholder={isAgentsLoading ? "Loading agents..." : "Select agent (optional)"}
              value={dashForm.agentId}
              onChange={(agentId) => setDashForm((previous) => ({ ...previous, agentId }))}
              className={isAgentsLoading ? "opacity-75" : ""}
            />
          </div>
          <Button onClick={() => onLoadDashboard(dashForm)} disabled={isLoadingDashboard}>
            {isLoadingDashboard ? "Loading..." : "Load Dashboard"}
          </Button>
        </div>
        <div className="p-4">
          <DataTable columns={dashboardColumns} data={dashboardData} loading={isLoadingDashboard} />
        </div>
      </SectionCard>
    </div>
  );
};

export default CalculationTab;
