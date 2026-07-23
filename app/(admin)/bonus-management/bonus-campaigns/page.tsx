"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, PencilLine, Trash2 } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { withAuth } from "@/utils/withAuth";

import {
  createCampaign,
  defaultCampaignForm,
  deleteCampaign,
  fetchBonuses,
  fetchCampaigns,
  normalizeCampaignForm,
  updateCampaign,
  type BonusRecord,
  type CampaignFormValue,
  type CampaignRecord,
} from "../api";

function BonusCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [bonusOptions, setBonusOptions] = useState<BonusRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [activeTab, setActiveTab] = useState("campaigns");
  const [form, setForm] = useState<CampaignFormValue>(defaultCampaignForm);

  const selectedBonusName = useMemo(
    () => bonusOptions.find((bonus) => bonus.id === form.bonusId)?.name ?? "",
    [bonusOptions, form.bonusId]
  );

  async function loadData() {
    setLoading(true);
    try {
      const [campaignRows, bonusRows] = await Promise.all([fetchCampaigns(), fetchBonuses()]);
      setCampaigns(campaignRows);
      setBonusOptions(bonusRows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load campaigns");
      setCampaigns([]);
      setBonusOptions([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function resetForm() {
    setForm(defaultCampaignForm());
    setActiveTab("campaigns");
  }

  function editCampaign(campaign: CampaignRecord) {
    setForm(normalizeCampaignForm(campaign));
    setActiveTab("create");
  }

  async function handleDelete(campaign: CampaignRecord) {
    const confirmed = window.confirm("You will not be able to recover this item");
    if (!confirmed) return;

    setActiveId(campaign.id);
    try {
      await deleteCampaign(campaign.id);
      toast.success("Item has been removed");
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete campaign");
    } finally {
      setActiveId("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || !form.bonusCode.trim() || !form.bonusId) {
      toast.error("Name, bonus code, and bonus selection are required");
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await updateCampaign(form);
        toast.success("Campaign updated");
      } else {
        await createCampaign(form);
        toast.success("Campaign created");
      }
      resetForm();
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save campaign");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Campaigns" />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b border-gray-200 bg-gray-100 p-3 dark:border-gray-700 dark:bg-gray-800">
            <TabsList className="h-auto rounded-lg bg-white/50 p-1 dark:bg-gray-900/50">
              <TabsTrigger
                value="campaigns"
                className="rounded-md px-6 py-2 text-sm font-medium text-gray-600 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm dark:text-gray-400 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
              >
                Campaigns
              </TabsTrigger>
              <TabsTrigger
                value="create"
                className="rounded-md px-6 py-2 text-sm font-medium text-gray-600 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm dark:text-gray-400 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
              >
                Create New Campaign
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="campaigns" className="m-0 space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Manage campaign names, bonus codes, active windows, and linked bonus definitions.
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={!campaigns.length}
                startIcon={<Download className="h-4 w-4" />}
                onClick={() => downloadCampaignsCsv(campaigns)}
              >
                Export CSV
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead>
                  <tr>
                    {["Campaign Name", "Bonus Code", "Start Date", "End Date", "Action"].map((header) => (
                      <th
                        key={header}
                        className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        Loading Please wait....
                      </td>
                    </tr>
                  ) : campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        No record found
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((campaign) => (
                      <tr key={campaign.id}>
                        <td className="whitespace-nowrap px-4 py-3">{campaign.name}</td>
                        <td className="whitespace-nowrap px-4 py-3">{campaign.bonusCode}</td>
                        <td className="whitespace-nowrap px-4 py-3">{campaign.startDate}</td>
                        <td className="whitespace-nowrap px-4 py-3">{campaign.endDate}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={activeId === campaign.id}
                              onClick={() => editCampaign(campaign)}
                            >
                              <PencilLine className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={activeId === campaign.id}
                              onClick={() => void handleDelete(campaign)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="create" className="m-0 p-6">
            <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Name">
                  <input
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    className={inputClassName}
                  />
                </Field>

                <Field label="Bonus Code">
                  <input
                    value={form.bonusCode}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        bonusCode: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </Field>

                <Field label="Choose Bonus">
                  <select
                    value={form.bonusId}
                    onChange={(event) => setForm((current) => ({ ...current, bonusId: event.target.value }))}
                    className={inputClassName}
                  >
                    <option value="">Select Bonus</option>
                    {bonusOptions.map((bonus) => (
                      <option key={bonus.id} value={bonus.id}>
                        {bonus.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Start Date">
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
                    className={inputClassName}
                  />
                </Field>

                <Field label="End Date">
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
                    className={inputClassName}
                  />
                </Field>

                <Field label="Affiliate Ids">
                  <input
                    value={form.affiliateIds}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        affiliateIds: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </Field>

                <Field label="Trackier Campaign Id">
                  <input
                    value={form.trackierCampaignId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        trackierCampaignId: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </Field>

                <Field label="Selected Bonus">
                  <input value={selectedBonusName} readOnly className={`${inputClassName} bg-gray-50 dark:bg-gray-800`} />
                </Field>
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Submit"}
                </Button>
                <Button type="button" variant="outline" disabled={saving} onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function downloadCampaignsCsv(rows: CampaignRecord[]) {
  const header = ["Campaign Name", "Bonus Code", "Start Date", "End Date"];
  const body = rows.map((row) => [row.name, row.bonusCode, row.startDate, row.endDate]);
  const csv = [header, ...body]
    .map((line) =>
      line
        .map((value) => {
          if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
            return `"${value.replace(/"/g, "\"\"")}"`;
          }
          return value;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "bonus_campaigns.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(BonusCampaignsPage);
