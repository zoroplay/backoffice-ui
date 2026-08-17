"use client";

import { useState } from "react";
import {
  Coins,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  Building2,
  Search,
  CheckCircle2,
  AlertCircle,
  History,
  Lock,
  Wallet,
  Sparkles,
  RefreshCw,
  Plus,
  Minus,
  Sliders,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";

interface TenantWallet {
  id: number;
  operatorName: string;
  domainName: string;
  currency: string;
  b2bBalance: number;
  creditLimit: number;
  status: "ACTIVE" | "SUSPENDED";
}

interface B2BLedgerEntry {
  id: string;
  tenantId: number;
  tenantName: string;
  type: "CREDIT_ISSUED" | "SETTLEMENT_DEDUCTION" | "REVOCATION" | "LIMIT_INCREASE";
  amount: number;
  currency: string;
  balanceAfter: number;
  authorizedBy: string;
  notes: string;
  createdAt: string;
}

const INITIAL_WALLETS: TenantWallet[] = [
  {
    id: 45,
    operatorName: "XBet Global",
    domainName: "xbet.com",
    currency: "NGN",
    b2bBalance: 5000000,
    creditLimit: 10000000,
    status: "ACTIVE",
  },
  {
    id: 46,
    operatorName: "Royal King Bet",
    domainName: "royalkingbet.ng",
    currency: "NGN",
    b2bBalance: 2500000,
    creditLimit: 5000000,
    status: "ACTIVE",
  },
  {
    id: 47,
    operatorName: "GoldCoast Play",
    domainName: "goldcoastplay.com",
    currency: "GHS",
    b2bBalance: 1200000,
    creditLimit: 3000000,
    status: "SUSPENDED",
  },
  {
    id: 48,
    operatorName: "Safari Stake",
    domainName: "safaristake.ke",
    currency: "KES",
    b2bBalance: 8000000,
    creditLimit: 12000000,
    status: "ACTIVE",
  },
];

const INITIAL_LEDGER: B2BLedgerEntry[] = [
  {
    id: "tx-b2b-9801",
    tenantId: 45,
    tenantName: "XBet Global",
    type: "CREDIT_ISSUED",
    amount: 5000000,
    currency: "NGN",
    balanceAfter: 5000000,
    authorizedBy: "Master Admin (Executive)",
    notes: "Initial weekend retail shop liquidity injection",
    createdAt: "2026-08-16 14:32:00",
  },
  {
    id: "tx-b2b-9784",
    tenantId: 48,
    tenantName: "Safari Stake",
    type: "CREDIT_ISSUED",
    amount: 3000000,
    currency: "KES",
    balanceAfter: 8000000,
    authorizedBy: "Master Admin (Executive)",
    notes: "Approved retail agent expansion credit",
    createdAt: "2026-08-15 11:20:10",
  },
  {
    id: "tx-b2b-9650",
    tenantId: 46,
    tenantName: "Royal King Bet",
    type: "SETTLEMENT_DEDUCTION",
    amount: 1500000,
    currency: "NGN",
    balanceAfter: 2500000,
    authorizedBy: "Master Billing Service (Cron)",
    notes: "Monthly SaaS platform fee settlement deduction",
    createdAt: "2026-08-14 00:01:05",
  },
];

export default function FundAccountPage() {
  const [wallets, setWallets] = useState<TenantWallet[]>(INITIAL_WALLETS);
  const [ledger, setLedger] = useState<B2BLedgerEntry[]>(INITIAL_LEDGER);
  const [selectedTenantId, setSelectedTenantId] = useState<number>(45);
  const [actionType, setActionType] = useState<"ISSUE" | "DEDUCT" | "LIMIT">("ISSUE");
  const [amountInput, setAmountInput] = useState<string>("1000000");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const selectedTenant = wallets.find((w) => w.id === selectedTenantId) || wallets[0];
  const numAmount = parseFloat(amountInput) || 0;

  // Projected Balance calculation
  let projectedBalance = selectedTenant.b2bBalance;
  let projectedLimit = selectedTenant.creditLimit;

  if (actionType === "ISSUE") {
    projectedBalance += numAmount;
  } else if (actionType === "DEDUCT") {
    projectedBalance -= numAmount;
  } else if (actionType === "LIMIT") {
    projectedLimit = numAmount;
  }

  const isOverdraftViolation = actionType === "DEDUCT" && projectedBalance < 0 && Math.abs(projectedBalance) > selectedTenant.creditLimit;

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();

    if (numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0");
      return;
    }

    if (isOverdraftViolation) {
      toast.error("HTTP 403: Action exceeds allowed credit limit (Overdraft Protection Active)");
      return;
    }

    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));

    const txId = `tx-b2b-${Math.floor(1000 + Math.random() * 9000)}`;
    const typeLabel =
      actionType === "ISSUE"
        ? "CREDIT_ISSUED"
        : actionType === "DEDUCT"
        ? "SETTLEMENT_DEDUCTION"
        : "LIMIT_INCREASE";

    const newLedgerEntry: B2BLedgerEntry = {
      id: txId,
      tenantId: selectedTenant.id,
      tenantName: selectedTenant.operatorName,
      type: typeLabel,
      amount: numAmount,
      currency: selectedTenant.currency,
      balanceAfter: actionType === "LIMIT" ? selectedTenant.b2bBalance : projectedBalance,
      authorizedBy: "Master Admin (God-Mode)",
      notes: notes.trim() || (actionType === "ISSUE" ? "Manual liquidity credit" : "Manual credit deduction"),
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 19),
    };

    setWallets((prev) =>
      prev.map((w) => {
        if (w.id === selectedTenant.id) {
          return {
            ...w,
            b2bBalance: actionType === "LIMIT" ? w.b2bBalance : projectedBalance,
            creditLimit: actionType === "LIMIT" ? projectedLimit : w.creditLimit,
          };
        }
        return w;
      })
    );

    setLedger((prev) => [newLedgerEntry, ...prev]);
    setIsSubmitting(false);
    setNotes("");

    toast.success(
      actionType === "ISSUE"
        ? `Successfully credited ${selectedTenant.currency} ${numAmount.toLocaleString()} to ${selectedTenant.operatorName}`
        : actionType === "DEDUCT"
        ? `Deducted ${selectedTenant.currency} ${numAmount.toLocaleString()} from ${selectedTenant.operatorName}`
        : `Credit limit updated to ${selectedTenant.currency} ${numAmount.toLocaleString()}`
    );
  };

  const totalIssued = wallets.reduce((acc, w) => acc + w.b2bBalance, 0);
  const totalLimits = wallets.reduce((acc, w) => acc + w.creditLimit, 0);

  const filteredWallets = wallets.filter(
    (w) =>
      w.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.domainName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.currency.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
              <Coins size={13} /> Master B2B Ledger
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <ShieldCheck size={13} /> Append-Only Log
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Operator Credit & Liquidity Engine
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            SBE God-Mode Central Bank: Issue B2B working capital to micro-operators, adjust credit limits, and prevent overdraft defaults.
          </p>
        </div>
      </div>

      {/* Liquidity KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total B2B Credit Circulating
            </span>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Coins size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">₦{totalIssued.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Working capital across all operators</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Overdraft Credit Ceiling
            </span>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Sliders size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">₦{totalLimits.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Maximum allowable platform risk</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Overdraft Guard (Kill-Switch)
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600 dark:text-emerald-400">Active</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Blocks transfers if balance &lt; -Limit</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Audit Immutability
            </span>
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <History size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{ledger.length} Records</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Zero updates/deletes permitted</p>
        </div>
      </div>

      {/* Main Action Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Credit Action Form (5 Cols) */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleTransaction}
            className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="border-b border-gray-200/80 bg-gray-50/50 px-6 py-5 dark:border-gray-800 dark:bg-gray-950/40">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                  <Wallet size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Execute B2B Transfer</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Directly updates operator working liquidity.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {/* Select Operator */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Target Micro-Operator
                </label>
                <select
                  value={selectedTenantId}
                  onChange={(e) => setSelectedTenantId(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm font-semibold text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      #{w.id} - {w.operatorName} ({w.domainName}) [{w.currency}]
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Type Tabs */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Action Type
                </label>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                  <button
                    type="button"
                    onClick={() => setActionType("ISSUE")}
                    className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition-all ${
                      actionType === "ISSUE"
                        ? "bg-emerald-500 text-white shadow-xs"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    }`}
                  >
                    <Plus size={14} /> Issue Credit
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType("DEDUCT")}
                    className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition-all ${
                      actionType === "DEDUCT"
                        ? "bg-red-500 text-white shadow-xs"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    }`}
                  >
                    <Minus size={14} /> Revoke / Settle
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType("LIMIT")}
                    className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition-all ${
                      actionType === "LIMIT"
                        ? "bg-purple-500 text-white shadow-xs"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    }`}
                  >
                    <Sliders size={14} /> Set Limit
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Amount ({selectedTenant.currency})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="1000000"
                    className="h-11 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                </div>
                {/* Presets */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[500000, 1000000, 2500000, 5000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(preset.toString())}
                      className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      +{preset >= 1000000 ? `${preset / 1000000}M` : `${preset / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Audit Notes / Reason
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Retail shop liquidity expansion float"
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>

              {/* Projection Card */}
              <div className="rounded-2xl border border-gray-200/80 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Projected Balance State
                </span>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-400">
                    <span>Current Balance:</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {selectedTenant.currency} {selectedTenant.b2bBalance.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-400">
                    <span>Adjustment:</span>
                    <span
                      className={`font-mono font-bold ${
                        actionType === "ISSUE"
                          ? "text-emerald-600"
                          : actionType === "DEDUCT"
                          ? "text-red-600"
                          : "text-purple-600"
                      }`}
                    >
                      {actionType === "ISSUE" ? "+" : actionType === "DEDUCT" ? "-" : "Limit: "}
                      {selectedTenant.currency} {numAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 dark:border-gray-800 flex items-center justify-between font-semibold">
                    <span className="text-gray-900 dark:text-white">New Balance:</span>
                    <span
                      className={`font-mono text-sm font-bold ${
                        projectedBalance < 0 ? "text-red-600" : "text-emerald-600"
                      }`}
                    >
                      {selectedTenant.currency} {projectedBalance.toLocaleString()}
                    </span>
                  </div>
                </div>

                {isOverdraftViolation && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    <AlertCircle size={15} />
                    Overdraft limit of {selectedTenant.currency} {selectedTenant.creditLimit.toLocaleString()} breached!
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting || isOverdraftViolation}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Committing to B2B Ledger...
                  </>
                ) : (
                  <>
                    <Coins size={16} />
                    Authorize & Commit Transaction
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Wallets Overview & Live Ledger (7 Cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Operator B2B Balances Table */}
          <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Operator B2B Wallets</h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">table: tenant_b2b_wallets</span>
            </div>

            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredWallets.map((w) => {
                const isSelected = w.id === selectedTenantId;
                const creditUtilization = Math.min(100, Math.round((w.b2bBalance / w.creditLimit) * 100));

                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedTenantId(w.id)}
                    className={`flex items-center justify-between p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-brand-50/60 dark:bg-brand-950/30"
                        : "hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 font-mono text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        #{w.id}
                      </span>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{w.operatorName}</p>
                        <p className="font-mono text-xs text-gray-400">{w.domainName}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                        {w.currency === "NGN" ? "₦" : w.currency === "GHS" ? "GH₵" : "KSh"}
                        {w.b2bBalance.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 rounded-full bg-gray-200 dark:bg-gray-700">
                          <div
                            className="h-1.5 rounded-full bg-brand-500"
                            style={{ width: `${creditUtilization}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400">Limit: {w.creditLimit / 1000000}M</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Immutable B2B Ledger Table */}
          <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <History size={16} className="text-gray-500" />
                <h2 className="text-base font-bold text-gray-900 dark:text-white">Master B2B Ledger Audit</h2>
              </div>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                APPEND-ONLY
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-gray-50/60 font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Tx ID</th>
                    <th className="px-4 py-3">Tenant</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {ledger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-gray-400">{entry.id}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-900 dark:text-white">
                        {entry.tenantName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] ${
                            entry.type === "CREDIT_ISSUED"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : entry.type === "SETTLEMENT_DEDUCTION"
                              ? "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {entry.type === "CREDIT_ISSUED" ? (
                            <ArrowDownLeft size={10} />
                          ) : (
                            <ArrowUpRight size={10} />
                          )}
                          {entry.type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-gray-900 dark:text-white">
                        {entry.currency === "NGN" ? "₦" : entry.currency === "GHS" ? "GH₵" : "KSh"}
                        {entry.amount.toLocaleString()}
                      </td>
                      <td className="max-w-[150px] truncate px-4 py-3 text-gray-500 dark:text-gray-400" title={entry.notes}>
                        {entry.notes}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] text-gray-400">
                        {entry.createdAt}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
