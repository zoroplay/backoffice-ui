"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  BankingMetrics,
  BankingPageShell,
  BankingSection,
  BankingTable,
  money,
} from "../components/BankingPageShell";
import Button from "@/components/ui/button/Button";
import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { withAuth } from "@/utils/withAuth";

type TransactionRow = {
  id: string;
  amount: number;
  doneBy: string;
  previousBalance: number;
  balance: number;
  createdAt: string;
};

type TransferForm = {
  amount: string;
};

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};
}

function responseFailed(value: unknown) {
  const body = asRecord(value);
  return body.success === false || body.status === false;
}

function responseMessage(value: unknown, fallback: string) {
  const body = asRecord(value);
  return (
    body.message ||
    body.error ||
    asRecord(body.data).message ||
    asRecord(body.data).error ||
    fallback
  );
}

function responseRows(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(asRecord(body.data).data)) return asRecord(body.data).data;
  if (Array.isArray(asRecord(body.data).items)) return asRecord(body.data).items;
  return [];
}

function toNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDateTime(value: unknown) {
  if (!value) return "-";

  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function mapTransactionRow(value: unknown): TransactionRow {
  const row = asRecord(value);
  const doneBy = asRecord(row.doneby ?? row.doneBy ?? row.user);

  return {
    id: String(row.id ?? row.reference ?? row.created_at ?? Math.random()),
    amount: toNumber(row.amount),
    doneBy: String(doneBy.username ?? doneBy.name ?? doneBy.email ?? "-"),
    previousBalance: toNumber(row.prev_balance ?? row.previous_balance),
    balance: toNumber(row.balance),
    createdAt: String(row.created_at ?? row.createdAt ?? ""),
  };
}

function blankForm(): TransferForm {
  return {
    amount: "",
  };
}

function OperationBalanceTransferPage() {
  const [rows, setRows] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TransferForm>(blankForm);

  const metrics = useMemo(() => {
    const latest = rows[0];
    const currentBalance = latest ? latest.balance : 0;
    const totalTransferred = rows.reduce((sum, row) => sum + row.amount, 0);

    return [
      { label: "Current Balance", value: money(currentBalance), detail: "Latest operations balance" },
      { label: "Transfers", value: String(rows.length), detail: "Recorded updates" },
      { label: "Transferred Total", value: money(totalTransferred), detail: "Sum of listed amounts" },
      {
        label: "Last Update",
        value: latest ? formatDateTime(latest.createdAt).split(" ")[1] || "-" : "-",
        detail: latest ? formatDateTime(latest.createdAt).split(" ")[0] || "-" : "No updates yet",
      },
    ];
  }, [rows]);

  const loadRows = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const response = await GETREQUEST<unknown>("/admin/settings/get-balance-report");
      if (!response.ok || responseFailed(response.data)) {
        throw new Error(
          response.error ?? responseMessage(response.data, "Unable to fetch balance report")
        );
      }

      setRows(responseRows(response.data).map(mapTransactionRow));
    } catch (error) {
      setRows([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch balance report");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRows(true);
  }, [loadRows]);

  const submitTransfer = useCallback(async () => {
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Amount is required");
      return;
    }

    setSaving(true);

    try {
      const response = await POSTREQUEST<unknown>("/admin/settings/update-balance", {
        amount: form.amount,
      });
      if (!response.ok || responseFailed(response.data)) {
        throw new Error(response.error ?? responseMessage(response.data, "Unable to update balance"));
      }

      const body = asRecord(response.data);
      const newRow = mapTransactionRow(body.data ?? body.payload ?? {});
      toast.success(responseMessage(response.data, "Balance updated"));
      setRows((current) => [newRow, ...current]);
      setForm(blankForm());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update balance");
    } finally {
      setSaving(false);
    }
  }, [form.amount]);

  return (
    <BankingPageShell
      title="Operations Account & Transfers"
      description="Review operations balance history and submit manual balance updates using the same Nuxt-backed report and update endpoints."
    >
      <BankingMetrics metrics={metrics} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr),420px]">
        <BankingSection title="Balance History">
          <div className="mb-4 flex justify-end">
            <Button
              variant="outline"
              onClick={() => void loadRows(false)}
              disabled={refreshing}
              startIcon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
            >
              Refresh
            </Button>
          </div>

          <BankingTable
            columns={[
              { label: "Amount", key: "amount", align: "right" },
              { label: "Done By", key: "doneBy" },
              { label: "Prev Balance", key: "previousBalance", align: "right" },
              { label: "Balance", key: "balance", align: "right" },
              { label: "Date", key: "createdAt" },
            ]}
            rows={
              loading
                ? [
                    {
                      id: "loading",
                      amount: <span className="text-gray-500 dark:text-gray-400">Loading...</span>,
                      doneBy: "",
                      previousBalance: "",
                      balance: "",
                      createdAt: "",
                    },
                  ]
                : rows.length
                  ? rows.map((row) => ({
                      ...row,
                      amount: money(row.amount),
                      previousBalance: money(row.previousBalance),
                      balance: money(row.balance),
                      createdAt: formatDateTime(row.createdAt),
                    }))
                  : [
                      {
                        id: "empty",
                        amount: <span className="text-gray-500 dark:text-gray-400">No record found</span>,
                        doneBy: "",
                        previousBalance: "",
                        balance: "",
                        createdAt: "",
                      },
                    ]
            }
          />
        </BankingSection>

        <BankingSection title="Update Balance">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submitTransfer();
            }}
          >
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Amount</span>
              <input
                value={form.amount}
                onChange={(event) => setForm({ amount: event.target.value })}
                className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                placeholder="Amount"
              />
            </label>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setForm(blankForm())}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </BankingSection>
      </div>
    </BankingPageShell>
  );
}

export default withAuth(OperationBalanceTransferPage);
