"use client";

import { useState } from "react";
import {
  Globe,
  Shield,
  Bell,
  Database,
  Palette,
  Dices,
  Sliders,
  Building2,
  Server,
  KeyRound,
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
  Edit2,
  Save,
  Sparkles,
  ExternalLink,
  Percent,
  Scale,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface ProviderMasterAccount {
  id: string;
  providerName: string;
  currency: string;
  masterAccountId: string;
  status: "ACTIVE" | "MAINTENANCE";
  webhookUrl: string;
}

interface TenantBrandMapping {
  id: string;
  tenantId: number;
  operatorName: string;
  providerName: string;
  brandId: string;
  currency: string;
}

const INITIAL_MASTER_ACCOUNTS: ProviderMasterAccount[] = [
  {
    id: "mpa-1",
    providerName: "PRAGMATIC_PLAY",
    currency: "NGN",
    masterAccountId: "SportsbookengineNGN",
    status: "ACTIVE",
    webhookUrl: "https://api.sportsbookengine.com/wallet/debit",
  },
  {
    id: "mpa-2",
    providerName: "EVOLUTION_GAMING",
    currency: "NGN",
    masterAccountId: "SportsbookengineNGN",
    status: "ACTIVE",
    webhookUrl: "https://api.sportsbookengine.com/wallet/debit",
  },
  {
    id: "mpa-3",
    providerName: "BETRADAR_VIRTUALS",
    currency: "GHS",
    masterAccountId: "SportsbookengineGHS",
    status: "ACTIVE",
    webhookUrl: "https://api.sportsbookengine.com/wallet/debit",
  },
  {
    id: "mpa-4",
    providerName: "PRAGMATIC_PLAY",
    currency: "USD",
    masterAccountId: "SportsbookengineUSD",
    status: "ACTIVE",
    webhookUrl: "https://api.sportsbookengine.com/wallet/debit",
  },
];

const INITIAL_BRAND_MAPPINGS: TenantBrandMapping[] = [
  {
    id: "tpm-1",
    tenantId: 45,
    operatorName: "XBet Global",
    providerName: "PRAGMATIC_PLAY",
    brandId: "BRAND_XBET_NGN",
    currency: "NGN",
  },
  {
    id: "tpm-2",
    tenantId: 45,
    operatorName: "XBet Global",
    providerName: "EVOLUTION_GAMING",
    brandId: "BRAND_XBET_EVO_NGN",
    currency: "NGN",
  },
  {
    id: "tpm-3",
    tenantId: 46,
    operatorName: "Royal King Bet",
    providerName: "PRAGMATIC_PLAY",
    brandId: "BRAND_ROYAL_NGN",
    currency: "NGN",
  },
  {
    id: "tpm-4",
    tenantId: 47,
    operatorName: "GoldCoast Play",
    providerName: "BETRADAR_VIRTUALS",
    brandId: "BRAND_GOLDCOAST_GHS",
    currency: "GHS",
  },
  {
    id: "tpm-5",
    tenantId: 48,
    operatorName: "Safari Stake",
    providerName: "PRAGMATIC_PLAY",
    brandId: "BRAND_SAFARI_KES",
    currency: "KES",
  },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"casino" | "risk" | "edge" | "general">("casino");
  const [masterAccounts, setMasterAccounts] = useState<ProviderMasterAccount[]>(INITIAL_MASTER_ACCOUNTS);
  const [brandMappings, setBrandMappings] = useState<TenantBrandMapping[]>(INITIAL_BRAND_MAPPINGS);

  // Risk Limit Settings State
  const [globalMaxLiability, setGlobalMaxLiability] = useState<number>(25000000);
  const [defaultAutoRejectDelay, setDefaultAutoRejectDelay] = useState<number>(3);
  const [defaultMaxPayout, setDefaultMaxPayout] = useState<number>(20000000);
  const [negativeGgrCarryover, setNegativeGgrCarryover] = useState<boolean>(true);

  // Modal State for New Brand Mapping
  const [showAddMappingModal, setShowAddMappingModal] = useState(false);
  const [newTenantId, setNewTenantId] = useState<number>(45);
  const [newProvider, setNewProvider] = useState("PRAGMATIC_PLAY");
  const [newBrandId, setNewBrandId] = useState("");
  const [newCurrency, setNewCurrency] = useState("NGN");

  const handleSaveRiskSettings = () => {
    toast.success("Global Platform Risk & Liability Settings updated successfully");
  };

  const handleAddMapping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandId.trim()) {
      toast.error("Brand ID is required");
      return;
    }

    const mapping: TenantBrandMapping = {
      id: `tpm-${Math.floor(100 + Math.random() * 900)}`,
      tenantId: newTenantId,
      operatorName: newTenantId === 45 ? "XBet Global" : newTenantId === 46 ? "Royal King Bet" : "New Tenant",
      providerName: newProvider,
      brandId: newBrandId.trim(),
      currency: newCurrency,
    };

    setBrandMappings((prev) => [mapping, ...prev]);
    setShowAddMappingModal(false);
    setNewBrandId("");
    toast.success(`Brand ID mapping ${mapping.brandId} created successfully`);
  };

  const handleDeleteMapping = (id: string) => {
    setBrandMappings((prev) => prev.filter((m) => m.id !== id));
    toast.info("Brand ID mapping removed");
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Server size={13} /> Global Architecture Config
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Platform Master Settings
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Configure currency-pooled casino accounts, provider Brand IDs, global risk ceilings, and Cloudflare edge parameters.
          </p>
        </div>
      </div>

      {/* Main Settings Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-4 dark:border-gray-800">
        <button
          onClick={() => setActiveTab("casino")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "casino"
              ? "bg-brand-500 text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          <Dices size={16} />
          Casino & Provider Brand IDs
        </button>

        <button
          onClick={() => setActiveTab("risk")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "risk"
              ? "bg-brand-500 text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          <Shield size={16} />
          Global Risk & Liability Ceilings
        </button>

        <button
          onClick={() => setActiveTab("edge")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "edge"
              ? "bg-brand-500 text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          <Globe size={16} />
          Edge Routing (Cloudflare SaaS)
        </button>

        <button
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "general"
              ? "bg-brand-500 text-white shadow-xs"
              : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          <Sliders size={16} />
          General Platform Specs
        </button>
      </div>

      {activeTab === "casino" && (
        <div className="space-y-8">
          {/* Master Provider Accounts */}
          <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Currency-Pooled Master Accounts (table: master_provider_accounts)
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    One single master API contract per currency pool. Eliminates per-tenant provider setup costs.
                  </p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Single Seamless Wallet API Active
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-gray-50/60 font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                  <tr>
                    <th className="px-6 py-4">Aggregator Provider</th>
                    <th className="px-6 py-4">Currency Pool</th>
                    <th className="px-6 py-4">Master Account ID</th>
                    <th className="px-6 py-4">Single Seamless Callback URL</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {masterAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                      <td className="whitespace-nowrap px-6 py-4 font-bold text-gray-900 dark:text-white">
                        {acc.providerName}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                          {acc.currency}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-purple-600 dark:text-purple-400">
                        {acc.masterAccountId}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-mono text-gray-500 dark:text-gray-400">
                        {acc.webhookUrl}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                          <CheckCircle2 size={11} /> {acc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tenant Brand ID Mappings */}
          <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-4 border-b border-gray-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Tenant Provider Brand ID Mappings (table: tenant_provider_mappings)
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Maps internal integer tenant_id to third-party Brand IDs injected into game launch payloads.
                </p>
              </div>

              <button
                onClick={() => setShowAddMappingModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-brand-600"
              >
                <Plus size={14} /> Add Brand ID Mapping
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-gray-50/60 font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                  <tr>
                    <th className="px-6 py-4">Tenant</th>
                    <th className="px-6 py-4">Game Provider</th>
                    <th className="px-6 py-4">Injected Brand ID</th>
                    <th className="px-6 py-4">Currency</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {brandMappings.map((map) => (
                    <tr key={map.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="font-semibold text-gray-900 dark:text-white">{map.operatorName}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-gray-400">#{map.tenantId}</span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-bold text-gray-700 dark:text-gray-300">
                        {map.providerName}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-mono font-bold text-purple-600 dark:text-purple-400">
                        {map.brandId}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-bold text-gray-900 dark:text-white">
                        {map.currency}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteMapping(map.id)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "risk" && (
        <div className="max-w-3xl rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="rounded-xl bg-red-50 p-2.5 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <Scale size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Master Risk Pool Ceilings</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Enforced by the pre-transaction interceptor to protect SBE master liquidity.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            {/* PLATFORM_MAX_LIABILITY */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-white">
                Global Platform Maximum Liability Per Market (PLATFORM_MAX_LIABILITY)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={globalMaxLiability}
                  onChange={(e) => setGlobalMaxLiability(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-gray-300 bg-white px-4 font-mono font-bold text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                Any bet whose potential payout causes total market liability to exceed ₦{globalMaxLiability.toLocaleString()} is instantly rejected with RISK_REJECTION.
              </p>
            </div>

            {/* Default Max Ticket Payout */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-white">
                Default Single Ticket Payout Ceiling (max_payout_per_bet)
              </label>
              <input
                type="number"
                value={defaultMaxPayout}
                onChange={(e) => setDefaultMaxPayout(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-4 font-mono font-bold text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                Hard ceiling for new micro-operators: ₦{defaultMaxPayout.toLocaleString()} max win per ticket.
              </p>
            </div>

            {/* Anti-Courtsiding Live Delay */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-white">
                Default Live In-Play Anti-Courtsiding Delay (Seconds)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={defaultAutoRejectDelay}
                onChange={(e) => setDefaultAutoRejectDelay(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-gray-300 bg-white px-4 font-mono font-bold text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                Pauses live bet processing for {defaultAutoRejectDelay}s to verify no instantaneous goals occurred.
              </p>
            </div>

            {/* Negative GGR Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/40">
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Negative GGR Monthly Rollover</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  If operators suffer a net loss for the month, waive platform fee and carry negative balance over.
                </p>
              </div>
              <input
                type="checkbox"
                checked={negativeGgrCarryover}
                onChange={(e) => setNegativeGgrCarryover(e.target.checked)}
                className="h-5 w-5 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
            </div>

            <button
              onClick={handleSaveRiskSettings}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-600"
            >
              <Save size={16} />
              Save Master Risk Parameters
            </button>
          </div>
        </div>
      )}

      {activeTab === "edge" && (
        <div className="max-w-3xl rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Globe size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Cloudflare for SaaS Edge Network</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Automated SSL generation & Host header context resolution.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-xs">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/40">
              <p className="font-semibold text-gray-900 dark:text-white">Edge Resolution Pipeline:</p>
              <p className="mt-1 text-gray-600 dark:text-gray-400">
                When a punter visits <code className="font-mono text-brand-600">xbet.com</code>, Cloudflare intercepts the request, routes it to the Hetzner Kubernetes ingress, and Next.js middleware performs a &lt;1ms Redis lookup for <code className="font-mono">domain:xbet.com</code> to inject <code className="font-mono">tenant_id: 45</code>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <span className="font-semibold text-gray-900 dark:text-white">SSL Issuance Protocol</span>
                <p className="mt-1 text-emerald-600 dark:text-emerald-400">Automated ACME via Cloudflare API</p>
              </div>
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                <span className="font-semibold text-gray-900 dark:text-white">Redis Cache TTL</span>
                <p className="mt-1 text-gray-600 dark:text-gray-400">Permanent (invalidated on domain update)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "general" && (
        <div className="max-w-3xl rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Sportsbook Engine Version Specs</h2>
          <div className="mt-4 space-y-3 font-mono text-xs text-gray-600 dark:text-gray-400">
            <div className="flex justify-between border-b border-gray-100 py-2 dark:border-gray-800">
              <span>Engine Architecture:</span>
              <span className="font-bold text-gray-900 dark:text-white">Modular Monolith + Row-Level Security</span>
            </div>
            <div className="flex justify-between border-b border-gray-100 py-2 dark:border-gray-800">
              <span>Primary OLTP Database:</span>
              <span className="font-bold text-gray-900 dark:text-white">PostgreSQL (Patroni HA Bare-Metal)</span>
            </div>
            <div className="flex justify-between border-b border-gray-100 py-2 dark:border-gray-800">
              <span>Secondary OLAP Data Warehouse:</span>
              <span className="font-bold text-gray-900 dark:text-white">Read-Replica (WAL Streaming)</span>
            </div>
            <div className="flex justify-between border-b border-gray-100 py-2 dark:border-gray-800">
              <span>App Mode:</span>
              <span className="font-bold text-brand-600 dark:text-brand-400">GLOBAL_ADMIN (God-Mode)</span>
            </div>
          </div>
        </div>
      )}

      {/* Add Brand ID Mapping Modal */}
      {showAddMappingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">New Brand ID Mapping</h3>
              <button
                onClick={() => setShowAddMappingModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMapping} className="space-y-4 p-6 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Target Tenant
                </label>
                <select
                  value={newTenantId}
                  onChange={(e) => setNewTenantId(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value={45}>#45 - XBet Global</option>
                  <option value={46}>#46 - Royal King Bet</option>
                  <option value={47}>#47 - GoldCoast Play</option>
                  <option value={48}>#48 - Safari Stake</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Game Aggregator Provider
                </label>
                <select
                  value={newProvider}
                  onChange={(e) => setNewProvider(e.target.value)}
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="PRAGMATIC_PLAY">PRAGMATIC_PLAY</option>
                  <option value="EVOLUTION_GAMING">EVOLUTION_GAMING</option>
                  <option value="BETRADAR_VIRTUALS">BETRADAR_VIRTUALS</option>
                  <option value="SPRIBE_AVIATOR">SPRIBE_AVIATOR</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Provider-Issued Brand ID
                </label>
                <input
                  type="text"
                  required
                  value={newBrandId}
                  onChange={(e) => setNewBrandId(e.target.value)}
                  placeholder="e.g. BRAND_XBET_NGN"
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 font-mono text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Assigned Currency
                </label>
                <select
                  value={newCurrency}
                  onChange={(e) => setNewCurrency(e.target.value)}
                  className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="NGN">NGN (Nigerian Naira)</option>
                  <option value="GHS">GHS (Ghanaian Cedi)</option>
                  <option value="KES">KES (Kenyan Shilling)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-500 py-3 text-xs font-bold text-white shadow-xs hover:bg-brand-600"
              >
                <Plus size={14} /> Save Mapping
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
