import { useState } from "react";
import { Layers, Plus, Search } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { DataTable } from "@/components/tables/DataTable";
import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import { assignmentColumns } from "../columns";
import { AgentAssignment, PowerBonusConfig } from "../data";
import { createInitialAssignForm } from "../factories";
import { PowerBonusAssignmentForm, SelectOption } from "../types";
import SectionCard from "./SectionCard";

type AssignmentsTabProps = {
  providerOptions: SelectOption[];
  agentOptions: SelectOption[];
  isAgentsLoading: boolean;
  assignments: AgentAssignment[];
  configs: PowerBonusConfig[];
  isAssigningAgent: boolean;
  isLoadingAssignments: boolean;
  onAssignAgent: (form: PowerBonusAssignmentForm) => Promise<boolean>;
  onLoadAssignments: (agentId: string) => Promise<void>;
};

const AssignmentsTab = ({
  providerOptions,
  agentOptions,
  isAgentsLoading,
  assignments,
  configs,
  isAssigningAgent,
  isLoadingAssignments,
  onAssignAgent,
  onLoadAssignments,
}: AssignmentsTabProps) => {
  const [assignForm, setAssignForm] = useState(createInitialAssignForm);
  const [searchAgentId, setSearchAgentId] = useState("");

  const configurationOptions: SelectOption[] = configs.map((config) => ({
    value: config.id,
    label: `${config.id} (${config.provider})`,
  }));

  const handleAssign = async () => {
    const assigned = await onAssignAgent(assignForm);
    if (assigned) {
      setAssignForm(createInitialAssignForm());
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <SectionCard title="Assign Agent to Power Bonus" icon={Plus}>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Agent</label>
              <Select
                options={agentOptions}
                placeholder={isAgentsLoading ? "Loading agents..." : "Select agent"}
                value={assignForm.agentId}
                onChange={(agentId) => setAssignForm((previous) => ({ ...previous, agentId }))}
                className={isAgentsLoading ? "opacity-75" : ""}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Power Bonus</label>
              {configurationOptions.length > 0 ? (
                <Select
                  options={configurationOptions}
                  placeholder="Select configuration"
                  value={assignForm.powerBonusId}
                  onChange={(powerBonusId) => setAssignForm((previous) => ({ ...previous, powerBonusId }))}
                />
              ) : (
                <Input
                  placeholder="Ex: PB-001"
                  value={assignForm.powerBonusId}
                  onChange={(event) =>
                    setAssignForm((previous) => ({ ...previous, powerBonusId: event.target.value }))
                  }
                />
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Provider</label>
              <Select
                options={providerOptions}
                placeholder="Select provider"
                value={assignForm.provider}
                onChange={(provider) => setAssignForm((previous) => ({ ...previous, provider }))}
              />
            </div>
            <Button className="w-full mt-2" onClick={handleAssign} disabled={isAssigningAgent}>
              {isAssigningAgent ? "Assigning..." : "Assign Agent"}
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Fetch Agent Assignments" icon={Search}>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Agent</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select
                  options={agentOptions}
                  placeholder={isAgentsLoading ? "Loading agents..." : "Select agent"}
                  value={searchAgentId}
                  onChange={setSearchAgentId}
                  className={isAgentsLoading ? "opacity-75" : ""}
                />
                <Button onClick={() => onLoadAssignments(searchAgentId)} disabled={isLoadingAssignments}>
                  {isLoadingAssignments ? "Loading..." : "Load"}
                </Button>
              </div>
            </div>
            {assignments.length > 0 ? (
              <div className="mt-4">
                <DataTable columns={assignmentColumns} data={assignments} />
              </div>
            ) : (
              <div className="mt-4 p-4 border rounded-xl border-dashed border-gray-200 dark:border-gray-800 text-center text-gray-400 text-sm">
                Assignments table will appear here after loading
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="All Assignments" icon={Layers} bodyClassName="p-4">
        <DataTable columns={assignmentColumns} data={assignments} loading={isLoadingAssignments} />
      </SectionCard>
    </div>
  );
};

export default AssignmentsTab;
