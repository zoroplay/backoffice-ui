"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationBadge,
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  createPaymentMethod,
  deletePaymentMethod,
  fetchPaymentMethods,
  type PaymentMethodPayload,
  type PaymentMethodRecord,
  updatePaymentMethod,
} from "../api";

type PaymentMethodFormState = PaymentMethodPayload;

const blankPaymentMethod: PaymentMethodFormState = {
  title: "",
  provider: "",
  publicKey: "",
  secretKey: "",
  liveKey: "",
  merchantId: "",
  baseUrl: "",
  forDisbursement: false,
  status: true,
};

function formStateFromMethod(method: PaymentMethodRecord): PaymentMethodFormState {
  return {
    id: method.id,
    title: method.title,
    provider: method.provider,
    publicKey: method.publicKey,
    secretKey: method.secretKey,
    liveKey: method.liveKey,
    merchantId: method.merchantId,
    baseUrl: method.baseUrl,
    forDisbursement: method.forDisbursement,
    status: method.status,
  };
}

function isValidPaymentMethodForm(form: PaymentMethodFormState) {
  return Boolean(
    form.title.trim() &&
      form.provider.trim() &&
      form.secretKey.trim() &&
      form.publicKey.trim() &&
      form.liveKey.trim() &&
      form.merchantId.trim() &&
      form.baseUrl.trim()
  );
}

function PaymentField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

function PaymentToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-md border border-gray-200 px-4 py-3 dark:border-gray-800">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
      />
    </label>
  );
}

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethodRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [editForm, setEditForm] = useState<PaymentMethodFormState>(blankPaymentMethod);
  const [createForm, setCreateForm] = useState<PaymentMethodFormState>(blankPaymentMethod);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingCreate, setSavingCreate] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const selectedMethod = useMemo(
    () => methods.find((method) => method.id === selectedId) ?? null,
    [methods, selectedId]
  );

  const loadMethods = useCallback(
    async (preserveSelection = true) => {
      const spinner = methods.length > 0 ? setRefreshing : setLoading;
      spinner(true);

      try {
        const rows = await fetchPaymentMethods();
        setMethods(rows);
        setSelectedId((current) => {
          if (
            preserveSelection &&
            current &&
            rows.some((method) => method.id === current)
          ) {
            return current;
          }
          return rows[0]?.id ?? "";
        });
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Unable to load payment methods"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [methods.length]
  );

  useEffect(() => {
    void loadMethods(false);
  }, [loadMethods]);

  useEffect(() => {
    if (!selectedMethod) {
      setEditForm(blankPaymentMethod);
      return;
    }
    setEditForm(formStateFromMethod(selectedMethod));
  }, [selectedMethod]);

  async function submitEdit(event: React.FormEvent) {
    event.preventDefault();

    if (!editForm.id) return;
    if (!isValidPaymentMethodForm(editForm)) {
      toast.error("All payment method fields are required");
      return;
    }

    setSavingEdit(true);
    try {
      await updatePaymentMethod(editForm);
      toast.success("Payment method has been saved");
      await loadMethods();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update payment method"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function removeMethod() {
    if (!editForm.id) return;

    setDeletingId(editForm.id);
    try {
      await deletePaymentMethod(editForm.id);
      toast.success("Payment method has been deleted");
      await loadMethods(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete payment method"
      );
    } finally {
      setDeletingId("");
    }
  }

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();

    if (!isValidPaymentMethodForm(createForm)) {
      toast.error("All payment method fields are required");
      return;
    }

    setSavingCreate(true);
    try {
      await createPaymentMethod(createForm);
      toast.success("Payment method has been saved");
      setCreateForm(blankPaymentMethod);
      await loadMethods(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save payment method"
      );
    } finally {
      setSavingCreate(false);
    }
  }

  return (
    <ConfigurationShell
      title="Payment Methods Management"
      description="Manage wallet payment providers with the same live list, detail editing, create flow, and delete flow the Nuxt settings page used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Methods",
            value: String(methods.length),
            detail: "Loaded from wallet settings",
          },
          {
            label: "Enabled",
            value: String(methods.filter((method) => method.status).length),
            detail: "Currently active",
          },
          {
            label: "Disbursement",
            value: String(
              methods.filter((method) => method.forDisbursement).length
            ),
            detail: "Withdrawal-capable",
          },
          {
            label: "Route Parity",
            value: "Live",
            detail: "Nuxt endpoints restored",
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr),minmax(360px,420px)]">
        <ConfigurationSection
          title="Payment Method Details"
          description="Nuxt rendered provider tabs on the left and loaded the full provider detail form for the selected method."
        >
          {loading ? (
            <div className="flex min-h-[320px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading payment methods...
            </div>
          ) : methods.length === 0 ? (
            <div className="rounded-md border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              No payment methods available
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[240px,minmax(0,1fr)]">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Providers
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadMethods()}
                    className="inline-flex items-center rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                  >
                    <RefreshCw
                      className={`mr-1.5 h-3.5 w-3.5 ${
                        refreshing ? "animate-spin" : ""
                      }`}
                    />
                    Refresh
                  </button>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800">
                  {methods.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedId(method.id)}
                      className={`flex w-full items-center justify-between border-b border-gray-200 px-4 py-3 text-left last:border-b-0 dark:border-gray-800 ${
                        selectedId === method.id
                          ? "bg-brand-50 dark:bg-brand-500/10"
                          : "hover:bg-gray-50 dark:hover:bg-gray-900"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {method.provider || method.title || "Untitled"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {method.title || "No display title"}
                        </p>
                      </div>
                      <ConfigurationBadge
                        tone={method.status ? "success" : "neutral"}
                      >
                        {method.status ? "Enabled" : "Disabled"}
                      </ConfigurationBadge>
                    </button>
                  ))}
                </div>
              </div>

              <form className="space-y-5" onSubmit={submitEdit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <PaymentToggle
                    label={`Enable ${editForm.provider || "provider"}`}
                    checked={Boolean(editForm.status)}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, status: value }))
                    }
                  />
                  <PaymentToggle
                    label="Default withdrawal"
                    checked={editForm.forDisbursement}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        forDisbursement: value,
                      }))
                    }
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <PaymentField
                    label="Display Title"
                    value={editForm.title}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, title: value }))
                    }
                  />
                  <PaymentField
                    label="Provider Name"
                    value={editForm.provider}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        provider: value,
                      }))
                    }
                  />
                  <PaymentField
                    label="API Secret Key"
                    value={editForm.secretKey}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        secretKey: value,
                      }))
                    }
                  />
                  <PaymentField
                    label="API Public Key"
                    value={editForm.publicKey}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        publicKey: value,
                      }))
                    }
                  />
                  <PaymentField
                    label="Live Key"
                    value={editForm.liveKey}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        liveKey: value,
                      }))
                    }
                  />
                  <PaymentField
                    label="Merchant ID"
                    value={editForm.merchantId}
                    onChange={(value) =>
                      setEditForm((current) => ({
                        ...current,
                        merchantId: value,
                      }))
                    }
                  />
                </div>

                <PaymentField
                  label="Base URL"
                  value={editForm.baseUrl}
                  onChange={(value) =>
                    setEditForm((current) => ({ ...current, baseUrl: value }))
                  }
                />

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={removeMethod}
                    disabled={deletingId === editForm.id || savingEdit}
                    className="inline-flex items-center rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    {deletingId === editForm.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Delete This Method
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="inline-flex items-center rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingEdit ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Save
                  </button>
                </div>
              </form>
            </div>
          )}
        </ConfigurationSection>

        <ConfigurationSection
          title="Add New Payment Method"
          description="This preserves the Nuxt create form and refreshes the live list after a successful save."
        >
          <form className="space-y-5" onSubmit={submitCreate}>
            <PaymentToggle
              label="Use for withdrawal"
              checked={createForm.forDisbursement}
              onChange={(value) =>
                setCreateForm((current) => ({
                  ...current,
                  forDisbursement: value,
                }))
              }
            />

            <div className="grid gap-4">
              <PaymentField
                label="Display Title"
                value={createForm.title}
                onChange={(value) =>
                  setCreateForm((current) => ({ ...current, title: value }))
                }
              />
              <PaymentField
                label="Provider Name"
                value={createForm.provider}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    provider: value,
                  }))
                }
              />
              <PaymentField
                label="API Secret Key"
                value={createForm.secretKey}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    secretKey: value,
                  }))
                }
              />
              <PaymentField
                label="API Public Key"
                value={createForm.publicKey}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    publicKey: value,
                  }))
                }
              />
              <PaymentField
                label="Live Key"
                value={createForm.liveKey}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    liveKey: value,
                  }))
                }
              />
              <PaymentField
                label="Merchant ID"
                value={createForm.merchantId}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    merchantId: value,
                  }))
                }
              />
              <PaymentField
                label="Base URL"
                value={createForm.baseUrl}
                onChange={(value) =>
                  setCreateForm((current) => ({
                    ...current,
                    baseUrl: value,
                  }))
                }
              />
            </div>

            <button
              type="submit"
              disabled={savingCreate}
              className="inline-flex w-full items-center justify-center rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingCreate ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Save
            </button>
          </form>
        </ConfigurationSection>
      </div>
    </ConfigurationShell>
  );
}
