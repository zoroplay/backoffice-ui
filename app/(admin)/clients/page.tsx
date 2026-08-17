"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Globe,
  Users,
  Activity,
  Search,
  ExternalLink,
  Plus,
  ShieldCheck,
  Coins,
  Power,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  Layers,
  KeyRound,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface ClientTenant {
  id: number;
  operatorName: string;
  domainName: string;
  saasFee: number;
  currency: string;
  b2bCredit: number;
  creditLimit: number;
  monthlyGgr: number;
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  adminEmail: string;
  brandId: string;
  cloudflareSsl: "PROVISIONED" | "PENDING";
  activePlayers: number;
}

const INITIAL_CLIENTS: ClientTenant[] = [
  {
    id: 45,
    operatorName: "XBet Global",
    domainName: "xbet.com",
    saasFee: 15,
    currency: "NGN",
    b2bCredit: 5000000,
    creditLimit: 10000000,
    monthlyGgr: 42000000,
    status: "ACTIVE",
    createdAt: "2026-08-01",
    adminEmail: "admin@xbet.com",
    brandId: "BRAND_XBET_NGN",
    cloudflareSsl: "PROVISIONED",
    activePlayers: 18450,
  },
  {
    id: 46,
    operatorName: "Royal King Bet",
    domainName: "royalkingbet.ng",
    saasFee: 12,
    currency: "NGN",
    b2bCredit: 2500000,
    creditLimit: 5000000,
    monthlyGgr: 21500000,
    status: "ACTIVE",
    createdAt: "2026-08-05",
    adminEmail: "admin@royalkingbet.ng",
    brandId: "BRAND_ROYAL_NGN",
    cloudflareSsl: "PROVISIONED",
    activePlayers: 9200,
  },
  {
    id: 47,
    operatorName: "GoldCoast Play",
    domainName: "goldcoastplay.com",
    saasFee: 10,
    currency: "GHS",
    b2bCredit: 1200000,
    creditLimit: 3000000,
    monthlyGgr: 8400000,
    status: "SUSPENDED",
    createdAt: "2026-08-10",
    adminEmail: "admin@goldcoastplay.com",
    brandId: "BRAND_GOLDCOAST_GHS",
    cloudflareSsl: "PROVISIONED",
    activePlayers: 4100,
  },
  {
    id: 48,
    operatorName: "Safari Stake",
    domainName: "safaristake.ke",
    saasFee: 14,
    currency: "KES",
    b2bCredit: 8000000,
    creditLimit: 12000000,
    monthlyGgr: 35000000,
    status: "ACTIVE",
    createdAt: "2026-08-14",
    adminEmail: "admin@safaristake.ke",
    brandId: "BRAND_SAFARI_KES",
    cloudflareSsl: "PROVISIONED",
    activePlayers: 14600,
  },
];

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientTenant[]>(INITIAL_CLIENTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedClient, setSelectedClient] = useState<ClientTenant | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const toggleKillSwitch = (id: number) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const next = c.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
          toast(
            next === "SUSPENDED"
              ? `Kill Switch Triggered: ${c.domainName} suspended (HTTP 403 active)`
              : `Operator ${c.domainName} reactivated`
          );
          return { ...c, status: next };
        }
        return c;
      })
    );
  };

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.domainName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.brandId.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCurrency = currencyFilter === "ALL" || c.currency === currencyFilter;
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;

    return matchesSearch && matchesCurrency && matchesStatus;
  });

  const totalGgr = clients.reduce((acc, c) => acc + c.monthlyGgr, 0);
  const totalPlayers = clients.reduce((acc, c) => acc + c.activePlayers, 0);
  const activeTenantsCount = clients.filter((c) => c.status === "ACTIVE").length;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Layers size={13} /> Multi-Tenant Registry
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <ShieldCheck size={13} /> PostgreSQL RLS
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Client Directory
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Master control of all provisioned micro-operators, domain mappings, and operational liquidity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/network/fund-account"
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-xs transition-colors hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <Coins size={16} className="text-amber-500" />
            Fund B2B Credit
          </Link>
          <Link
            href="/user-management/create-client"
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
          >
            <Plus size={16} />
            Provision Client
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Operators
            </span>
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Building2 size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{clients.length}</p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">{activeTenantsCount} Active / {clients.length - activeTenantsCount} Suspended</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Cross-Tenant GGR (MTD)
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Activity size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">₦{totalGgr.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Aggregated from OLAP Fact Tables</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Active Punters
            </span>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Users size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{totalPlayers.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Across 4 isolated currency skins</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Edge Infrastructure
            </span>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Globe size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">Cloudflare SaaS</p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">100% SSL Certificates Valid</p>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* Filters Bar */}
        <div className="flex flex-col gap-3 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by operator, domain, or brand ID..."
              className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-4 text-xs text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-3">
            {/* Currency Filter */}
            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="ALL">All Currencies</option>
              <option value="NGN">NGN (Nigeria)</option>
              <option value="GHS">GHS (Ghana)</option>
              <option value="KES">KES (Kenya)</option>
              <option value="USD">USD (Global)</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="SUSPENDED">Suspended Only</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/60 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4">Tenant</th>
                <th className="px-6 py-4">Domain & SSL</th>
                <th className="px-6 py-4">SaaS Fee</th>
                <th className="px-6 py-4">B2B Credit Line</th>
                <th className="px-6 py-4">MTD GGR</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <tr
                    key={client.id}
                    className="cursor-pointer transition-colors hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                    onClick={() => setSelectedClient(client)}
                  >
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 font-mono text-xs font-bold text-brand-600 dark:bg-brand-950 dark:text-brand-400">
                          #{client.id}
                        </span>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{client.operatorName}</p>
                          <p className="font-mono text-xs text-purple-600 dark:text-purple-400">{client.brandId}</p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <div>
                        <a
                          href={`https://${client.domainName}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 font-mono text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                        >
                          {client.domainName} <ExternalLink size={11} />
                        </a>
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={11} /> Cloudflare Auto-SSL
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="font-mono font-bold text-gray-900 dark:text-white">{client.saasFee}%</span>
                      <p className="text-[11px] text-gray-400">of Net GGR</p>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <div>
                        <p className="font-mono font-bold text-gray-900 dark:text-white">
                          {client.currency === "NGN" ? "₦" : client.currency === "GHS" ? "GH₵" : "KSh"}
                          {client.b2bCredit.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          Limit: {client.creditLimit.toLocaleString()}
                        </p>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {client.currency === "NGN" ? "₦" : client.currency === "GHS" ? "GH₵" : "KSh"}
                        {client.monthlyGgr.toLocaleString()}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          client.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            client.status === "ACTIVE" ? "bg-emerald-500" : "bg-red-500"
                          }`}
                        />
                        {client.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => toggleKillSwitch(client.id)}
                          title={client.status === "ACTIVE" ? "Trigger Kill-Switch (Suspend)" : "Reactivate Tenant"}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            client.status === "ACTIVE"
                              ? "border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
                              : "border border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                          }`}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          onClick={() => setSelectedClient(client)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-400">
                    No matching tenants found. Try adjusting your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tenant Detail Modal */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {selectedClient.operatorName} (Tenant #{selectedClient.id})
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Host: {selectedClient.domainName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800 dark:bg-gray-950/40">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Currency Pool</span>
                  <p className="mt-1 font-bold text-gray-900 dark:text-white">{selectedClient.currency}</p>
                </div>
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800 dark:bg-gray-950/40">
                  <span className="text-xs text-gray-500 dark:text-gray-400">SaaS Revenue Share</span>
                  <p className="mt-1 font-bold text-gray-900 dark:text-white">{selectedClient.saasFee}% of GGR</p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Casino Aggregator Brand ID</span>
                  <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400">
                    {selectedClient.brandId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Super Admin Email</span>
                  <span className="font-mono text-xs text-gray-900 dark:text-white">
                    {selectedClient.adminEmail}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">B2B Working Credit Balance</span>
                  <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    ₦{selectedClient.b2bCredit.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Link
                  href="/network/fund-account"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-500 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
                >
                  <Coins size={14} />
                  Adjust Credit Line
                </Link>
                <button
                  onClick={() => {
                    toggleKillSwitch(selectedClient.id);
                    setSelectedClient(null);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                    selectedClient.status === "ACTIVE"
                      ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                      : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                  }`}
                >
                  <Power size={14} />
                  {selectedClient.status === "ACTIVE" ? "Trigger Kill-Switch" : "Reactivate Tenant"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
