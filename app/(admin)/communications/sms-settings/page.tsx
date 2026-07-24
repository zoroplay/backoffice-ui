"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { Edit2, RefreshCw, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  createSmsGateway,
  deleteSmsGateway,
  fetchSmsGateways,
  updateSmsGateway,
  type SmsGateway,
  type SmsGatewayPayload,
} from "./api";

type GatewayFormState = {
  display_name: string;
  gateway_name: string;
  sender_id: string;
  api_key: string;
  username: string;
  password: string;
  status: boolean;
};

const blankForm = (): GatewayFormState => ({
  display_name: "",
  gateway_name: "",
  sender_id: "",
  api_key: "",
  username: "",
  password: "",
  status: false,
});

function maskApiKey(key: string) {
  if (!key || key.length < 8) return "********";
  return `${key.slice(0, 4)}********${key.slice(-4)}`;
}

function maskPassword() {
  return "********";
}

function toPayload(form: GatewayFormState): SmsGatewayPayload {
  return {
    display_name: form.display_name.trim(),
    gateway_name: form.gateway_name.trim(),
    sender_id: form.sender_id.trim(),
    api_key: form.api_key.trim(),
    username: form.username.trim(),
    password: form.password.trim(),
    status: form.status ? 1 : 0,
  };
}

function toForm(gateway: SmsGateway): GatewayFormState {
  return {
    display_name: gateway.displayName,
    gateway_name: gateway.gatewayName,
    sender_id: gateway.senderId,
    api_key: gateway.apiKey,
    username: gateway.username,
    password: gateway.password,
    status: gateway.status,
  };
}

function SmsSettingsPage() {
  const [gateways, setGateways] = useState<SmsGateway[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingGateway, setEditingGateway] = useState<SmsGateway | null>(null);
  const [addForm, setAddForm] = useState<GatewayFormState>(blankForm);
  const [editForm, setEditForm] = useState<GatewayFormState>(blankForm);

  useEffect(() => {
    void loadGateways();
  }, []);

  async function loadGateways() {
    setLoading(true);
    try {
      setGateways(await fetchSmsGateways());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load SMS gateways");
      setGateways([]);
    } finally {
      setLoading(false);
    }
  }

  function validateForm(form: GatewayFormState) {
    if (!form.display_name.trim()) return "Display Name is required";
    if (!form.gateway_name.trim()) return "Gateway Name is required";
    if (!form.sender_id.trim()) return "Sender ID is required";
    if (!form.api_key.trim()) return "API Key is required";
    if (!form.username.trim()) return "Username is required";
    if (!form.password.trim()) return "Password is required";
    return "";
  }

  async function handleCreate() {
    const validationError = validateForm(addForm);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await createSmsGateway(toPayload(addForm));
      toast.success(String(response.message || "SMS gateway saved"));
      setAddForm(blankForm());
      await loadGateways();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save SMS gateway");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate() {
    if (!editingGateway) return;

    const validationError = validateForm(editForm);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await updateSmsGateway(editingGateway.id, {
        ...toPayload(editForm),
        id: editingGateway.id,
      });
      toast.success("SMS gateway updated");
      setEditingGateway(null);
      setEditForm(blankForm());
      await loadGateways();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update SMS gateway");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(gateway: SmsGateway) {
    if (!window.confirm("Are you sure? You won't be able to revert this!")) return;

    try {
      await deleteSmsGateway(gateway.id);
      toast.success("SMS gateway deleted");
      await loadGateways();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete SMS gateway");
    }
  }

  function openEditModal(gateway: SmsGateway) {
    setEditingGateway(gateway);
    setEditForm(toForm(gateway));
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="SMS Gateway Settings" />

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-gray-500 dark:text-gray-400">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading SMS gateways...
          </div>
        ) : !gateways.length ? (
          <div className="px-5 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            No SMS Gateway has been setup
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {[
                    "ID",
                    "Display Name",
                    "Gateway Name",
                    "Sender ID",
                    "API Key",
                    "Username",
                    "Password",
                    "Status",
                    "Actions",
                  ].map((head) => (
                    <th
                      key={head}
                      className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                {gateways.map((gateway) => (
                  <tr key={gateway.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {gateway.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900 dark:text-white">
                      {gateway.displayName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {gateway.gatewayName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {gateway.senderId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">
                      {maskApiKey(gateway.apiKey)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {gateway.username}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">
                      {maskPassword()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          gateway.status
                            ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                            : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                        }`}
                      >
                        {gateway.status ? "Enabled" : "Disabled"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(gateway)}
                          className="rounded-md border border-brand-200 p-2 text-brand-600 hover:bg-brand-50 dark:border-brand-500/30 dark:text-brand-300 dark:hover:bg-brand-500/10"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(gateway)}
                          className="rounded-md border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Add New SMS Gateway
          </h2>
        </div>
        <GatewayForm
          form={addForm}
          onChange={setAddForm}
          submitting={submitting}
          submitLabel="Save"
          onSubmit={() => void handleCreate()}
        />
      </section>

      {editingGateway ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl dark:bg-gray-950">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Edit SMS Gateway
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingGateway(null);
                  setEditForm(blankForm());
                }}
                className="rounded-md border border-gray-300 p-2 dark:border-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <GatewayForm
              form={editForm}
              onChange={setEditForm}
              submitting={submitting}
              submitLabel="Save"
              onSubmit={() => void handleUpdate()}
            />
            <div className="flex justify-end border-t border-gray-200 px-5 py-4 dark:border-gray-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingGateway(null);
                  setEditForm(blankForm());
                }}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function GatewayForm({
  form,
  onChange,
  submitting,
  submitLabel,
  onSubmit,
}: {
  form: GatewayFormState;
  onChange: Dispatch<SetStateAction<GatewayFormState>>;
  submitting: boolean;
  submitLabel: string;
  onSubmit: () => void;
}) {
  return (
    <form
      className="space-y-5 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="inline-flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300">
        <input
          type="checkbox"
          checked={form.status}
          onChange={(event) =>
            onChange((current) => ({ ...current, status: event.target.checked }))
          }
          className="h-4 w-4 rounded border-gray-300"
        />
        Enable
      </label>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          ["Display Name", "display_name"],
          ["Gateway Name", "gateway_name"],
          ["Sender ID", "sender_id"],
          ["API Key", "api_key"],
          ["Username", "username"],
          ["Password", "password"],
        ].map(([label, key]) => (
          <label
            key={key}
            className="text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            {label}
            <input
              type="text"
              value={form[key as keyof GatewayFormState] as string}
              onChange={(event) =>
                onChange((current) => ({
                  ...current,
                  [key]: event.target.value,
                }))
              }
              className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </label>
        ))}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Please wait.." : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default withAuth(SmsSettingsPage);
