import { useReducer, useState } from "react";
import { Layers, Plus, Settings, Trash2 } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { DataTable } from "@/components/tables/DataTable";
import Input from "@/components/form/input/InputField";
import Select from "@/components/form/Select";
import { getConfigColumns } from "../columns";
import { PowerBonusConfig } from "../data";
import { createInitialConfigForm, createInitialTierList } from "../factories";
import { tierActions, tierReducer } from "../reducers";
import { safeInt, safeNumber, toDateInputValue } from "../utils";
import { BonusTierForm, PowerBonusConfigForm, SelectOption } from "../types";
import SectionCard from "./SectionCard";

type ConfigTabProps = {
  providerOptions: SelectOption[];
  configs: PowerBonusConfig[];
  isFetchingConfigs: boolean;
  isCreatingConfig: boolean;
  isUpdatingConfig: boolean;
  isDeletingConfig: boolean;
  onCreateConfig: (form: PowerBonusConfigForm, tiers: BonusTierForm[]) => Promise<boolean>;
  onUpdateConfig: (id: string, form: PowerBonusConfigForm, tiers: BonusTierForm[]) => Promise<boolean>;
  onDeleteConfig: (id: string) => Promise<boolean>;
};

const ConfigTab = ({
  providerOptions,
  configs,
  isFetchingConfigs,
  isCreatingConfig,
  isUpdatingConfig,
  isDeletingConfig,
  onCreateConfig,
  onUpdateConfig,
  onDeleteConfig,
}: ConfigTabProps) => {
  const [form, setForm] = useState(createInitialConfigForm);
  const [tiers, dispatchTier] = useReducer(tierReducer, undefined, createInitialTierList);
  const [editingConfigId, setEditingConfigId] = useState<string | null>(null);

  const isEditMode = Boolean(editingConfigId);
  const isSubmitting = isCreatingConfig || isUpdatingConfig;

  const resetForm = () => {
    setForm(createInitialConfigForm());
    dispatchTier(tierActions.reset());
    setEditingConfigId(null);
  };

  const handleEdit = (config: PowerBonusConfig) => {
    setEditingConfigId(config.id);
    setForm({
      provider: config.provider,
      targetStake: config.targetStake,
      startDate: toDateInputValue(config.startDate),
      endDate: toDateInputValue(config.endDate),
      isActive: config.isActive,
    });
    const mappedTiers = config.tiers.map((tier) => ({
      id: tier.id || Date.now().toString(),
      minSelections: tier.minSelections,
      maxSelections: tier.maxSelections,
      rateLowMargin: tier.rateLowMargin,
      rateHighMargin: tier.rateHighMargin,
    }));
    dispatchTier(tierActions.setAll(mappedTiers.length > 0 ? mappedTiers : createInitialTierList()));
  };

  const handleDelete = async (config: PowerBonusConfig) => {
    const confirmed = window.confirm(`Delete configuration ${config.id}?`);
    if (!confirmed) return;

    const removed = await onDeleteConfig(config.id);
    if (removed && editingConfigId === config.id) {
      resetForm();
    }
  };

  const handleCreate = async () => {
    const wasSuccessful = isEditMode
      ? await onUpdateConfig(editingConfigId!, form, tiers)
      : await onCreateConfig(form, tiers);

    if (wasSuccessful) {
      resetForm();
    }
  };

  const configColumns = getConfigColumns({
    onEdit: handleEdit,
    onDelete: handleDelete,
    isDeletingConfig,
  });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
      <SectionCard title={isEditMode ? "Update Configuration" : "Create Configuration"} icon={Plus}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Provider</label>
              <Select
                options={providerOptions}
                placeholder="Select provider"
                value={form.provider}
                onChange={(provider) => setForm((previous) => ({ ...previous, provider }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Target Stake</label>
              <Input
                type="number"
                placeholder="0.00"
                value={form.targetStake}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    targetStake: safeNumber(event.target.value, 0),
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Start Date</label>
              <Input
                type="date"
                value={form.startDate}
                onChange={(event) => setForm((previous) => ({ ...previous, startDate: event.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">End Date</label>
              <Input
                type="date"
                value={form.endDate}
                onChange={(event) => setForm((previous) => ({ ...previous, endDate: event.target.value }))}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="active"
              className="rounded border-gray-300 text-brand-500 focus:ring-brand-500 h-4 w-4"
              checked={form.isActive}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  isActive: event.target.checked,
                }))
              }
            />
            <label htmlFor="active" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Active
            </label>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-500" /> Bonus Tiers
            </h3>
            <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
              <table className="w-full text-sm text-center">
                <thead className="bg-gray-50 dark:bg-gray-900 border-b dark:border-gray-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Min Selections</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Max Selections</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Rate Low Margin (%)</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Rate High Margin (%)</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-800">
                  {tiers.map((tier) => (
                    <tr key={tier.id}>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          className="text-center"
                          value={tier.minSelections}
                          onChange={(event) =>
                            dispatchTier(
                              tierActions.update(tier.id, "minSelections", safeInt(event.target.value, 0))
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          className="text-center"
                          value={tier.maxSelections}
                          onChange={(event) =>
                            dispatchTier(
                              tierActions.update(tier.id, "maxSelections", safeInt(event.target.value, 0))
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          className="text-center"
                          value={tier.rateLowMargin}
                          onChange={(event) =>
                            dispatchTier(
                              tierActions.update(tier.id, "rateLowMargin", safeNumber(event.target.value, 0))
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          className="text-center"
                          value={tier.rateHighMargin}
                          onChange={(event) =>
                            dispatchTier(
                              tierActions.update(tier.id, "rateHighMargin", safeNumber(event.target.value, 0))
                            )
                          }
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => dispatchTier(tierActions.remove(tier.id))}
                          className="text-error-600 h-11 px-3"
                        >
                          <Trash2 className="w-4 h-4 mr-1" /> Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => dispatchTier(tierActions.add())}
                className="border-gray-300 dark:border-gray-700"
              >
                Add Tier
              </Button>
              <Button onClick={handleCreate} disabled={isSubmitting}>
                {isSubmitting ? (isEditMode ? "Updating..." : "Creating...") : isEditMode ? "Update Configuration" : "Create Configuration"}
              </Button>
              <Button variant="outline" className="text-gray-500" onClick={resetForm}>
                {isEditMode ? "Cancel Edit" : "Reset"}
              </Button>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Power Bonus Configurations" icon={Settings} bodyClassName="p-4">
        <DataTable columns={configColumns} data={configs} loading={isFetchingConfigs} />
      </SectionCard>
    </div>
  );
};

export default ConfigTab;
