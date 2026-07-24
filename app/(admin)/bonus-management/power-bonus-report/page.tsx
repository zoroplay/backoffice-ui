"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { withAuth } from "@/utils/withAuth";
import { Calculator, Settings, Users, Wallet } from "lucide-react";
import { providerOptions } from "./constants";
import AssignmentsTab from "./components/AssignmentsTab";
import CalculationTab from "./components/CalculationTab";
import ConfigTab from "./components/ConfigTab";
import PayTab from "./components/PayTab";
import { useAgentOptions } from "./hooks/useAgentOptions";
import { usePowerBonusActions } from "./hooks/usePowerBonusActions";

const PowerBonusReportPage = () => {
  const { agentOptions, isAgentsLoading } = useAgentOptions();
  const {
    configs,
    assignments,
    dashboardData,
    loading,
    createConfig,
    updateConfig,
    deleteConfig,
    assignAgent,
    fetchAgentAssignments,
    runCalculation,
    loadDashboard,
    payBonus,
  } = usePowerBonusActions();

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Power Bonus Report" />

      <Tabs defaultValue="configurations" className="w-full">
        <TabsList className="mb-6 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          <TabsTrigger value="configurations" className="px-6 py-2.5 rounded-lg">
            <Settings className="w-4 h-4 mr-2" /> Configurations
          </TabsTrigger>
          <TabsTrigger value="assignments" className="px-6 py-2.5 rounded-lg">
            <Users className="w-4 h-4 mr-2" /> Assignments
          </TabsTrigger>
          <TabsTrigger value="calculation" className="px-6 py-2.5 rounded-lg">
            <Calculator className="w-4 h-4 mr-2" /> Calculation & Dashboard
          </TabsTrigger>
          <TabsTrigger value="pay" className="px-6 py-2.5 rounded-lg">
            <Wallet className="w-4 h-4 mr-2" /> Pay Bonus
          </TabsTrigger>
        </TabsList>

        <TabsContent value="configurations">
          <ConfigTab
            providerOptions={providerOptions}
            configs={configs}
            isFetchingConfigs={loading.isFetchingConfigs}
            isCreatingConfig={loading.isCreatingConfig}
            isUpdatingConfig={loading.isUpdatingConfig}
            isDeletingConfig={loading.isDeletingConfig}
            onCreateConfig={createConfig}
            onUpdateConfig={updateConfig}
            onDeleteConfig={deleteConfig}
          />
        </TabsContent>

        <TabsContent value="assignments">
          <AssignmentsTab
            providerOptions={providerOptions}
            agentOptions={agentOptions}
            isAgentsLoading={isAgentsLoading}
            assignments={assignments}
            configs={configs}
            isAssigningAgent={loading.isAssigningAgent}
            isLoadingAssignments={loading.isLoadingAssignments}
            onAssignAgent={assignAgent}
            onLoadAssignments={fetchAgentAssignments}
          />
        </TabsContent>

        <TabsContent value="calculation">
          <CalculationTab
            providerOptions={providerOptions}
            agentOptions={agentOptions}
            isAgentsLoading={isAgentsLoading}
            dashboardData={dashboardData}
            isRunningCalculation={loading.isRunningCalculation}
            isLoadingDashboard={loading.isLoadingDashboard}
            onRunCalculation={runCalculation}
            onLoadDashboard={loadDashboard}
          />
        </TabsContent>

        <TabsContent value="pay">
          <PayTab
            providerOptions={providerOptions}
            isPayingBonus={loading.isPayingBonus}
            onPayBonus={payBonus}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default withAuth(PowerBonusReportPage);
