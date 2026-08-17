"use client";

import { useState } from "react";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Building2,
  Calendar,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Power,
  Layers,
  Filter,
  FileText,
  Percent,
  Gamepad2,
  Trophy,
  Dices,
  Sparkles,
  RefreshCw,
  Search,
  ExternalLink,
  Coins,
} from "lucide-react";
import { toast } from "sonner";

interface TenantSalesRecord {
  tenantId: number;
  operatorName: string;
  domainName: string;
  currency: string;
  sportsPrematchTurnover: number;
  sportsLiveTurnover: number;
  casinoTurnover: number;
  virtualsTurnover: number;
  totalTurnover: number;
  totalPayout: number;
  totalGgr: number;
  saasFeePercent: number;
  platformFeeDue: number;
}

interface SaaSInvoice {
  id: string;
  tenantId: number;
  operatorName: string;
  billingPeriod: string;
  totalGgr: number;
  platformFeeDue: number;
  currency: string;
  status: "PAID" | "UNPAID" | "OVERDUE";
  dueDate: string;
  tenantStatus: "ACTIVE" | "SUSPENDED";
}

const INITIAL_SALES_RECORDS: TenantSalesRecord[] = [
  {
    tenantId: 45,
    operatorName: "XBet Global",
    domainName: "xbet.com",
    currency: "NGN",
    sportsPrematchTurnover: 12000000,
    sportsLiveTurnover: 18000000,
    casinoTurnover: 15000000,
    virtualsTurnover: 5000000,
    totalTurnover: 50000000,
    totalPayout: 42000000,
    totalGgr: 8000000,
    saasFeePercent: 15,
    platformFeeDue: 1200000,
  },
  {
    tenantId: 46,
    operatorName: "Royal King Bet",
    domainName: "royalkingbet.ng",
    currency: "NGN",
    sportsPrematchTurnover: 8000000,
    sportsLiveTurnover: 10000000,
    casinoTurnover: 7500000,
    virtualsTurnover: 2500000,
    totalTurnover: 28000000,
    totalPayout: 23800000,
    totalGgr: 4200000,
    saasFeePercent: 12,
    platformFeeDue: 504000,
  },
  {
    tenantId: 47,
    operatorName: "GoldCoast Play",
    domainName: "goldcoastplay.com",
    currency: "GHS",
    sportsPrematchTurnover: 2500000,
    sportsLiveTurnover: 3500000,
    casinoTurnover: 4000000,
    virtualsTurnover: 1000000,
    totalTurnover: 11000000,
    totalPayout: 11500000,
    totalGgr: -500000, // Negative GGR scenario
    saasFeePercent: 10,
    platformFeeDue: 0, // Negative GGR carryover rule
  },
  {
    tenantId: 48,
    operatorName: "Safari Stake",
    domainName: "safaristake.ke",
    currency: "KES",
    sportsPrematchTurnover: 15000000,
    sportsLiveTurnover: 20000000,
    casinoTurnover: 12000000,
    virtualsTurnover: 3000000,
    totalTurnover: 50000000,
    totalPayout: 43000000,
    totalGgr: 7000000,
    saasFeePercent: 14,
    platformFeeDue: 980000,
  },
];

const INITIAL_INVOICES: SaaSInvoice[] = [
  {
    id: "INV-2026-08-045",
    tenantId: 45,
    operatorName: "XBet Global",
    billingPeriod: "2026-08",
    totalGgr: 8000000,
    platformFeeDue: 1200000,
    currency: "NGN",
    status: "UNPAID",
    dueDate: "2026-09-05",
    tenantStatus: "ACTIVE",
  },
  {
    id: "INV-2026-08-046",
    tenantId: 46,
    operatorName: "Royal King Bet",
    billingPeriod: "2026-08",
    totalGgr: 4200000,
    platformFeeDue: 504000,
    currency: "NGN",
    status: "PAID",
    dueDate: "2026-09-05",
    tenantStatus: "ACTIVE",
  },
  {
    id: "INV-2026-08-047",
    tenantId: 47,
    operatorName: "GoldCoast Play",
    billingPeriod: "2026-08",
    totalGgr: -500000,
    platformFeeDue: 0,
    currency: "GHS",
    status: "PAID", // Zero fee due to negative GGR
    dueDate: "2026-09-05",
    tenantStatus: "SUSPENDED",
  },
  {
    id: "INV-2026-07-045",
    tenantId: 45,
    operatorName: "XBet Global",
    billingPeriod: "2026-07",
    totalGgr: 7100000,
    platformFeeDue: 1065000,
    currency: "NGN",
    status: "PAID",
    dueDate: "2026-08-05",
    tenantStatus: "ACTIVE",
  },
];

export default function ReportingDashboardPage() {
  const [salesRecords, setSalesRecords] = useState<TenantSalesRecord[]>(INITIAL_SALES_RECORDS);
  const [invoices, setInvoices] = useState<SaaSInvoice[]>(INITIAL_INVOICES);
  const [selectedMonth, setSelectedMonth] = useState("2026-08");
  const [activeTab, setActiveTab] = useState<"matrix" | "invoices">("matrix");
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const totalTurnover = salesRecords.reduce((acc, r) => acc + r.totalTurnover, 0);
  const totalPayout = salesRecords.reduce((acc, r) => acc + r.totalPayout, 0);
  const totalGgr = salesRecords.reduce((acc, r) => acc + r.totalGgr, 0);
  const totalRoyalties = salesRecords.reduce((acc, r) => acc + r.platformFeeDue, 0);

  const productBreakdown = [
    {
      name: "Sports Live In-Play",
      turnover: salesRecords.reduce((acc, r) => acc + r.sportsLiveTurnover, 0),
      icon: <Trophy size={18} className="text-emerald-500" />,
      color: "from-emerald-500 to-teal-600",
      pct: 38,
    },
    {
      name: "Sports Pre-Match",
      turnover: salesRecords.reduce((acc, r) => acc + r.sportsPrematchTurnover, 0),
      icon: <Gamepad2 size={18} className="text-brand-500" />,
      color: "from-brand-500 to-indigo-600",
      pct: 27,
    },
    {
      name: "Casino (Pragmatic / Evolution)",
      turnover: salesRecords.reduce((acc, r) => acc + r.casinoTurnover, 0),
      icon: <Dices size={18} className="text-purple-500" />,
      color: "from-purple-500 to-pink-600",
      pct: 27,
    },
    {
      name: "Virtual Games (Betradar)",
      turnover: salesRecords.reduce((acc, r) => acc + r.virtualsTurnover, 0),
      icon: <Sparkles size={18} className="text-amber-500" />,
      color: "from-amber-500 to-orange-600",
      pct: 8,
    },
  ];

  const handleGenerateInvoices = async () => {
    setIsGenerating(true);
    await new Promise((r) => setTimeout(r, 800));

    toast.success(`Successfully ran automated SaaS billing engine for period ${selectedMonth}`);
    setIsGenerating(false);
  };

  const handleToggleKillSwitch = (tenantId: number) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.tenantId === tenantId) {
          const nextStatus = inv.tenantStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
          toast(
            nextStatus === "SUSPENDED"
              ? `Kill Switch Triggered: Tenant #${tenantId} suspended due to unpaid platform fee (HTTP 403 active)`
              : `Tenant #${tenantId} reactivated`
          );
          return { ...inv, tenantStatus: nextStatus };
        }
        return inv;
      })
    );
  };

  const handleMarkInvoicePaid = (invoiceId: string) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === invoiceId) {
          toast.success(`Invoice ${invoiceId} marked as PAID via Bank Wire`);
          return { ...inv, status: "PAID" };
        }
        return inv;
      })
    );
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-400">
              <BarChart3 size={13} /> OLAP Read-Replica Reporting
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <CheckCircle2 size={13} /> Zero OLTP Live Betting Latency
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Global Analytics & SaaS Invoicing
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            God-Eye revenue tracking across all operators, currency-pooled master accounts, and automated end-of-month royalty billing.
          </p>
        </div>

        {/* Month Selector & Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <Calendar size={16} className="text-gray-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-semibold text-gray-900 focus:outline-none dark:text-white"
            >
              <option value="2026-08">August 2026 (Current)</option>
              <option value="2026-07">July 2026</option>
              <option value="2026-06">June 2026</option>
            </select>
          </div>

          <button
            onClick={handleGenerateInvoices}
            disabled={isGenerating}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-brand-600 disabled:opacity-50"
          >
            {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Run SaaS Billing Job
          </button>
        </div>
      </div>

      {/* Macro Global KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Network Turnover
            </span>
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Coins size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">₦{totalTurnover.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">All real-money wagers placed</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Punters Paid Out
            </span>
            <div className="rounded-xl bg-red-50 p-2.5 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">₦{totalPayout.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">RTP: {((totalPayout / totalTurnover) * 100).toFixed(1)}%</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Gross Gaming Revenue (GGR)
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600 dark:text-emerald-400">₦{totalGgr.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">House retained across all skins</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              SBE Platform Royalties
            </span>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Percent size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-purple-600 dark:text-purple-400">₦{totalRoyalties.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">SBE SaaS Cut (10-15% of Net GGR)</p>
        </div>
      </div>

      {/* Product Share Breakdown Banner */}
      <div className="rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Product Category Volume (OLAP Aggregation)</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Segmented turnover across Sports, Casino, and Virtuals.</p>
          </div>
          <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            table: global_sales_fact
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {productBreakdown.map((item) => (
            <div key={item.name} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">{item.name}</span>
                {item.icon}
              </div>
              <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">₦{item.turnover.toLocaleString()}</p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span>Share of Total</span>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">{item.pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                  <div className={`h-1.5 rounded-full bg-gradient-to-r ${item.color}`} style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs Switcher: God-Eye Sales Matrix vs SaaS Invoicing */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("matrix")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "matrix"
                ? "bg-brand-500 text-white shadow-xs"
                : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            <BarChart3 size={15} />
            God-Eye Sales Matrix (by Tenant)
          </button>
          <button
            onClick={() => setActiveTab("invoices")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "invoices"
                ? "bg-brand-500 text-white shadow-xs"
                : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            <FileText size={15} />
            SaaS Invoices & Kill-Switch ({invoices.filter((i) => i.status === "UNPAID").length} Unpaid)
          </button>
        </div>
      </div>

      {activeTab === "matrix" ? (
        /* God-Eye Sales Matrix Table */
        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50/60 font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Tenant ID</th>
                  <th className="px-6 py-4">Operator</th>
                  <th className="px-6 py-4">Turnover (Stakes)</th>
                  <th className="px-6 py-4">Payouts (Wins)</th>
                  <th className="px-6 py-4">Gross Gaming Rev (GGR)</th>
                  <th className="px-6 py-4">Contract Fee</th>
                  <th className="px-6 py-4 text-right">Platform Fee Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {salesRecords.map((r) => (
                  <tr key={r.tenantId} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-brand-600 dark:text-brand-400">
                      #{r.tenantId}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{r.operatorName}</p>
                        <p className="font-mono text-[11px] text-gray-400">{r.domainName}</p>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-gray-900 dark:text-white">
                      {r.currency} {r.totalTurnover.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-red-600 dark:text-red-400">
                      {r.currency} {r.totalPayout.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold">
                      <span className={r.totalGgr < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}>
                        {r.currency} {r.totalGgr.toLocaleString()}
                      </span>
                      {r.totalGgr < 0 && (
                        <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700 dark:bg-red-950 dark:text-red-300">
                          Negative GGR Carryover
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                      {r.saasFeePercent}%
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right font-mono text-sm font-bold text-purple-600 dark:text-purple-400">
                      {r.currency} {r.platformFeeDue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* SaaS Invoicing & Kill-Switch Table */
        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">Monthly SaaS Invoices (Automated Billing)</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                table: tenant_saas_invoices — Unpaid invoices past due date enable the emergency kill switch.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50/60 font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Invoice ID</th>
                  <th className="px-6 py-4">Operator</th>
                  <th className="px-6 py-4">Billing Period</th>
                  <th className="px-6 py-4">Operator GGR</th>
                  <th className="px-6 py-4">Platform Royalty Due</th>
                  <th className="px-6 py-4">Payment Status</th>
                  <th className="px-6 py-4 text-right">Actions / Kill-Switch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-gray-800 dark:text-gray-200">
                      {inv.id}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <p className="font-semibold text-gray-900 dark:text-white">{inv.operatorName}</p>
                      <span className="font-mono text-[10px] text-gray-400">Tenant #{inv.tenantId}</span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono">{inv.billingPeriod}</td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold">
                      {inv.currency} {inv.totalGgr.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-purple-600 dark:text-purple-400">
                      {inv.currency} {inv.platformFeeDue.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                          inv.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                        }`}
                      >
                        {inv.status === "PAID" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                        {inv.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {inv.status === "UNPAID" && (
                          <button
                            onClick={() => handleMarkInvoicePaid(inv.id)}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleKillSwitch(inv.tenantId)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            inv.tenantStatus === "ACTIVE"
                              ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950 dark:text-red-400"
                              : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950 dark:text-emerald-400"
                          }`}
                        >
                          <Power size={12} />
                          {inv.tenantStatus === "ACTIVE" ? "Suspend (Kill-Switch)" : "Reactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
