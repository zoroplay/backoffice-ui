"use client";

import { useState } from "react";
import {
  Building2,
  Globe,
  Percent,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  Copy,
  Check,
  ExternalLink,
  Lock,
  Server,
  Zap,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Eye,
  EyeOff,
  Layers,
  Coins,
  ArrowRight,
  Search,
  Power,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

interface ProvisionedTenant {
  id: number;
  operatorName: string;
  domainName: string;
  saasFee: number;
  currency: string;
  b2bCredit: number;
  creditLimit: number;
  status: "ACTIVE" | "SUSPENDED" | "PROVISIONING";
  createdAt: string;
  adminEmail: string;
  tempPassword?: string;
  brandId: string;
}

const INITIAL_MOCK_TENANTS: ProvisionedTenant[] = [
  {
    id: 45,
    operatorName: "XBet Global",
    domainName: "xbet.com",
    saasFee: 15,
    currency: "NGN",
    b2bCredit: 5000000,
    creditLimit: 10000000,
    status: "ACTIVE",
    createdAt: "2026-08-01",
    adminEmail: "admin@xbet.com",
    brandId: "BRAND_XBET_NGN",
  },
  {
    id: 46,
    operatorName: "Royal King Bet",
    domainName: "royalkingbet.ng",
    saasFee: 12,
    currency: "NGN",
    b2bCredit: 2500000,
    creditLimit: 5000000,
    status: "ACTIVE",
    createdAt: "2026-08-05",
    adminEmail: "admin@royalkingbet.ng",
    brandId: "BRAND_ROYAL_NGN",
  },
  {
    id: 47,
    operatorName: "GoldCoast Play",
    domainName: "goldcoastplay.com",
    saasFee: 10,
    currency: "GHS",
    b2bCredit: 1200000,
    creditLimit: 3000000,
    status: "SUSPENDED",
    createdAt: "2026-08-10",
    adminEmail: "admin@goldcoastplay.com",
    brandId: "BRAND_GOLDCOAST_GHS",
  },
  {
    id: 48,
    operatorName: "Safari Stake",
    domainName: "safaristake.ke",
    saasFee: 14,
    currency: "KES",
    b2bCredit: 8000000,
    creditLimit: 12000000,
    status: "ACTIVE",
    createdAt: "2026-08-14",
    adminEmail: "admin@safaristake.ke",
    brandId: "BRAND_SAFARI_KES",
  },
];

const CURRENCY_POOLS = [
  { code: "NGN", label: "Nigerian Naira (NGN)", poolAccount: "SportsbookengineNGN", symbol: "₦" },
  { code: "GHS", label: "Ghanaian Cedi (GHS)", poolAccount: "SportsbookengineGHS", symbol: "GH₵" },
  { code: "KES", label: "Kenyan Shilling (KES)", poolAccount: "SportsbookengineKES", symbol: "KSh" },
  { code: "USD", label: "US Dollar (USD)", poolAccount: "SportsbookengineUSD", symbol: "$" },
];

export default function CreateClientPage() {
  const [tenants, setTenants] = useState<ProvisionedTenant[]>(INITIAL_MOCK_TENANTS);
  const [activeTab, setActiveTab] = useState<"form" | "list">("form");
  const [searchQuery, setSearchQuery] = useState("");

  // Form State
  const [operatorName, setOperatorName] = useState("");
  const [domainName, setDomainName] = useState("");
  const [saasFee, setSaasFee] = useState<number>(10);
  const [currency, setCurrency] = useState("NGN");
  const [initialCredit, setInitialCredit] = useState<string>("5000000");
  const [enableCasino, setEnableCasino] = useState(true);
  const [enableVirtuals, setEnableVirtuals] = useState(true);

  // Provisioning Lifecycle States
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [provisionStep, setProvisionStep] = useState(0);
  const [provisionedResult, setProvisionedResult] = useState<ProvisionedTenant | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const cleanDomain = domainName.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!operatorName.trim()) {
      toast.error("Operator Name is required");
      return;
    }
    if (!cleanDomain) {
      toast.error("Domain Name is required");
      return;
    }

    setIsProvisioning(true);
    setProvisionStep(1);

    // Step 1: Database isolation & RLS
    await new Promise((r) => setTimeout(r, 600));
    setProvisionStep(2);

    // Step 2: Cloudflare for SaaS edge SSL & DNS routing
    await new Promise((r) => setTimeout(r, 800));
    setProvisionStep(3);

    // Step 3: Default Super Admin generation
    await new Promise((r) => setTimeout(r, 600));
    setProvisionStep(4);

    // Step 4: Currency pooled B2B wallet & Brand mapping
    await new Promise((r) => setTimeout(r, 600));
    setProvisionStep(5);

    await new Promise((r) => setTimeout(r, 400));

    const newTenantId = Math.floor(49 + Math.random() * 100);
    const generatedPassword = `SBE#${Math.random().toString(36).slice(-6)}!${Math.floor(10 + Math.random() * 90)}`;
    const brandId = `BRAND_${cleanDomain.split(".")[0].toUpperCase()}_${currency}`;

    const newTenant: ProvisionedTenant = {
      id: newTenantId,
      operatorName: operatorName.trim(),
      domainName: cleanDomain,
      saasFee,
      currency,
      b2bCredit: parseFloat(initialCredit) || 0,
      creditLimit: (parseFloat(initialCredit) || 0) * 2,
      status: "ACTIVE",
      createdAt: new Date().toISOString().split("T")[0],
      adminEmail: `admin@${cleanDomain}`,
      tempPassword: generatedPassword,
      brandId,
    };

    setTenants((prev) => [newTenant, ...prev]);
    setProvisionedResult(newTenant);
    setIsProvisioning(false);
    toast.success(`Micro-operator ${cleanDomain} provisioned successfully!`);
  };

  const resetForm = () => {
    setOperatorName("");
    setDomainName("");
    setSaasFee(10);
    setInitialCredit("5000000");
    setProvisionedResult(null);
    setProvisionStep(0);
  };

  const toggleTenantStatus = (id: number) => {
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextStatus = t.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
          toast(
            nextStatus === "SUSPENDED"
              ? `Kill Switch Triggered: Tenant ${t.domainName} suspended (HTTP 403 lockout enabled)`
              : `Tenant ${t.domainName} reactivated successfully`
          );
          return { ...t, status: nextStatus };
        }
        return t;
      })
    );
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.domainName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.currency.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner / Breadcrumb Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600 ring-1 ring-inset ring-brand-500/20 dark:bg-brand-950/50 dark:text-brand-400">
              <Zap size={13} className="fill-current" /> SBE God-Mode Engine
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <ShieldCheck size={13} /> PostgreSQL RLS Active
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            1-Click Tenant Provisioning
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Spin up isolated white-label micro-operators with automated Cloudflare SSL, database multi-tenancy, and B2B credit lines in ~30 seconds.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <button
            onClick={() => setActiveTab("form")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              activeTab === "form"
                ? "bg-brand-500 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            <Sparkles size={16} />
            Provision Client
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              activeTab === "list"
                ? "bg-brand-500 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            <Building2 size={16} />
            Tenant Directory ({tenants.length})
          </button>
        </div>
      </div>

      {/* Quick Architecture KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Tenants
            </span>
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Building2 size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {tenants.filter((t) => t.status === "ACTIVE").length}
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              +{tenants.length} Total Registered
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">100% tenant-isolated database storage</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Edge SSL Routing
            </span>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Globe size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">Cloudflare SaaS</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Auto SSL issuance in &lt; 60 seconds</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Platform Royalty Cut
            </span>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Percent size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">10% - 15%</span>
            <span className="text-xs font-medium text-purple-600 dark:text-purple-400">GGR Basis</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Automated end-of-month SaaS invoicing</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Emergency Kill-Switch
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Power size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">Operational</span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Instant tenant suspension upon default</p>
        </div>
      </div>

      {activeTab === "form" ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Main Form Column (7 Cols) */}
          <div className="lg:col-span-7">
            {provisionedResult ? (
              /* Success State Card */
              <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-xl dark:border-emerald-900/50 dark:bg-gray-900">
                <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-8 text-white">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                      <CheckCircle2 size={28} className="text-white" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
                        Deployment Complete
                      </span>
                      <h2 className="text-2xl font-bold">{provisionedResult.operatorName} is Live!</h2>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-emerald-100">
                    Database row-level security policy applied. Edge hostname registered on Cloudflare. Default Super Admin account ready for login.
                  </p>
                </div>

                <div className="space-y-6 p-6 sm:p-8">
                  {/* Key Credentials Box */}
                  <div className="space-y-3 rounded-2xl border border-gray-200/80 bg-gray-50/70 p-5 dark:border-gray-800 dark:bg-gray-950/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Operator Access & Credentials
                    </h3>

                    {/* Tenant ID */}
                    <div className="flex items-center justify-between rounded-xl bg-white p-3 shadow-xs dark:bg-gray-900">
                      <div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Assigned Tenant ID</span>
                        <p className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                          #{provisionedResult.id}
                        </p>
                      </div>
                      <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-600 dark:bg-brand-950/80 dark:text-brand-300">
                        RLS Isolated
                      </span>
                    </div>

                    {/* Login URL */}
                    <div className="flex items-center justify-between rounded-xl bg-white p-3 shadow-xs dark:bg-gray-900">
                      <div className="min-w-0 pr-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">Backoffice Login URL</span>
                        <p className="truncate font-mono text-sm font-semibold text-gray-900 dark:text-white">
                          https://bo.{provisionedResult.domainName}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleCopy(`https://bo.${provisionedResult.domainName}`, "Login URL")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          {copiedField === "Login URL" ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                        <a
                          href={`https://${provisionedResult.domainName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors hover:bg-brand-100 dark:bg-brand-950 dark:text-brand-400 dark:hover:bg-brand-900"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </div>

                    {/* Super Admin Email */}
                    <div className="flex items-center justify-between rounded-xl bg-white p-3 shadow-xs dark:bg-gray-900">
                      <div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Super Admin Email</span>
                        <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
                          {provisionedResult.adminEmail}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCopy(provisionedResult.adminEmail, "Admin Email")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                      >
                        {copiedField === "Admin Email" ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>

                    {/* Temporary Password */}
                    <div className="flex items-center justify-between rounded-xl bg-white p-3 shadow-xs dark:bg-gray-900">
                      <div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Temporary Password</span>
                        <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
                          {showPassword ? provisionedResult.tempPassword : "••••••••••••••••"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setShowPassword(!showPassword)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => handleCopy(provisionedResult.tempPassword || "", "Password")}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          {copiedField === "Password" ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    {/* Casino Brand ID */}
                    <div className="flex items-center justify-between rounded-xl bg-white p-3 shadow-xs dark:bg-gray-900">
                      <div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">Casino Aggregator Brand ID</span>
                        <p className="font-mono text-sm font-semibold text-purple-600 dark:text-purple-400">
                          {provisionedResult.brandId}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCopy(provisionedResult.brandId, "Brand ID")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                      >
                        {copiedField === "Brand ID" ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      onClick={resetForm}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
                    >
                      <Sparkles size={16} />
                      Provision Another Tenant
                    </button>
                    <button
                      onClick={() => setActiveTab("list")}
                      className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                      <Building2 size={16} />
                      View Directory
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Provisioning Form */
              <form
                onSubmit={handleProvision}
                className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="border-b border-gray-200/80 bg-gray-50/50 px-6 py-5 dark:border-gray-800 dark:bg-gray-950/40">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
                      <SlidersHorizontal size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 dark:text-white">Tenant Parameters</h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Defines domain routing, SaaS royalty terms, and multi-tenant database context.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 p-6 sm:p-8">
                  {/* Operator Name */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                      Legal Business / Operator Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="text"
                        required
                        value={operatorName}
                        onChange={(e) => setOperatorName(e.target.value)}
                        placeholder="e.g. ApexBet Interactive Ltd."
                        className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                      />
                    </div>
                  </div>

                  {/* Domain Name */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                      Primary Web Domain <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Globe className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="text"
                        required
                        value={domainName}
                        onChange={(e) => setDomainName(e.target.value)}
                        placeholder="e.g. apexbet.ng or xbet.com"
                        className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                      />
                    </div>
                    {cleanDomain && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>Backoffice will resolve at:</span>
                        <code className="rounded bg-gray-100 px-2 py-0.5 font-mono text-brand-600 dark:bg-gray-800 dark:text-brand-400">
                          https://bo.{cleanDomain}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* Currency Pool & SaaS Fee Row */}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {/* Base Currency Pool */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                        Currency Pool
                      </label>
                      <div className="relative">
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        >
                          {CURRENCY_POOLS.map((pool) => (
                            <option key={pool.code} value={pool.code}>
                              {pool.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Uses master pool:{" "}
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          {CURRENCY_POOLS.find((c) => c.code === currency)?.poolAccount}
                        </span>
                      </p>
                    </div>

                    {/* SaaS Royalty Fee */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                          SaaS Fee (% of GGR)
                        </label>
                        <span className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                          {saasFee}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={5}
                          max={30}
                          step={1}
                          value={saasFee}
                          onChange={(e) => setSaasFee(Number(e.target.value))}
                          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-brand-500 dark:bg-gray-700"
                        />
                      </div>
                      {/* Presets */}
                      <div className="mt-2 flex gap-1.5">
                        {[8, 10, 12, 15, 20].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setSaasFee(preset)}
                            className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                              saasFee === preset
                                ? "bg-brand-500 text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                            }`}
                          >
                            {preset}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Initial B2B Working Credit */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                      Initial B2B Liquidity Credit ({currency})
                    </label>
                    <div className="relative">
                      <Coins className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="number"
                        value={initialCredit}
                        onChange={(e) => setInitialCredit(e.target.value)}
                        placeholder="5000000"
                        className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                      />
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Allocates operational credit in the Master B2B Ledger for funding retail cashiers and bonuses.
                    </p>
                  </div>

                  {/* Provider Toggles */}
                  <div className="rounded-2xl border border-gray-200/80 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                      Seamless Product Sub-Distribution
                    </span>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 cursor-pointer dark:border-gray-700 dark:bg-gray-900">
                        <input
                          type="checkbox"
                          checked={enableCasino}
                          onChange={(e) => setEnableCasino(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                        />
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">Casino Aggregators</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Pragmatic, Evolution, Spribe</p>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 cursor-pointer dark:border-gray-700 dark:bg-gray-900">
                        <input
                          type="checkbox"
                          checked={enableVirtuals}
                          onChange={(e) => setEnableVirtuals(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                        />
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">Virtual Games</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Betradar & Golden Race</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isProvisioning}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 py-3.5 text-sm font-bold text-white shadow-md shadow-brand-500/20 transition-all hover:from-brand-600 hover:to-brand-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isProvisioning ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        Executing Provisioning Pipeline...
                      </>
                    ) : (
                      <>
                        <Zap size={18} className="fill-current" />
                        Deploy & Provision Micro-Operator
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Live Pipeline Monitor & Info (5 Cols) */}
          <div className="space-y-6 lg:col-span-5">
            {/* Live Automated Pipeline Terminal */}
            <div className="overflow-hidden rounded-3xl border border-gray-800 bg-gray-950 p-6 text-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-800 pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-500" />
                  <div className="h-3 w-3 rounded-full bg-yellow-500" />
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                  <span className="ml-2 font-mono text-xs text-gray-400">sbe-provisioner://edge-pipeline</span>
                </div>
                {isProvisioning && (
                  <span className="flex items-center gap-1.5 rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-medium text-brand-400">
                    <span className="h-1.5 w-1.5 animate-ping rounded-full bg-brand-400" />
                    Executing
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-4 font-mono text-xs">
                {[
                  { step: 1, label: "Database Isolation", desc: "Assign tenant_id & compile PostgreSQL RLS policy" },
                  { step: 2, label: "Cloudflare for SaaS", desc: "Register custom hostname & issue edge SSL" },
                  { step: 3, label: "Security & SuperAdmin", desc: "Generate admin credentials & bcrypt password hash" },
                  { step: 4, label: "Master B2B Ledger", desc: "Initialize tenant_b2b_wallets & starting credit line" },
                  { step: 5, label: "Brand ID Mapping", desc: "Bind casino aggregator Brand ID to internal tenant" },
                ].map(({ step, label, desc }) => {
                  const isDone = provisionStep > step || (!isProvisioning && provisionedResult !== null);
                  const isCurrent = isProvisioning && provisionStep === step;

                  return (
                    <div
                      key={step}
                      className={`flex items-start gap-3 rounded-xl p-3 transition-colors ${
                        isCurrent
                          ? "border border-brand-500/40 bg-brand-950/40 text-brand-200"
                          : isDone
                          ? "border border-emerald-900/30 bg-emerald-950/20 text-emerald-300"
                          : "border border-transparent text-gray-500"
                      }`}
                    >
                      <div className="mt-0.5">
                        {isDone ? (
                          <CheckCircle2 size={16} className="text-emerald-400" />
                        ) : isCurrent ? (
                          <RefreshCw size={16} className="animate-spin text-brand-400" />
                        ) : (
                          <div className="h-4 w-4 rounded-full border border-gray-700 text-center text-[10px] leading-4 text-gray-500">
                            {step}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-200">{label}</p>
                        <p className="mt-0.5 text-[11px] text-gray-400">{desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-xl border border-gray-800 bg-gray-900/60 p-3.5">
                <p className="text-[11px] text-gray-400">
                  <span className="font-semibold text-white">Zero Server Spin-up:</span> Uses a single shared codebase with multi-tenant domain resolution middleware. Costs $0 per new client instance.
                </p>
              </div>
            </div>

            {/* Architecture Explainer Card */}
            <div className="rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                  <Layers size={18} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white">The Row-Level Tenancy Model</h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                Every tenant lives in the same high-performance PostgreSQL cluster. Context Injection middleware enforces{" "}
                <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-purple-600 dark:bg-gray-800 dark:text-purple-400">
                  SET LOCAL app.current_tenant_id = X
                </code>{" "}
                before every query, ensuring zero cross-tenant data contamination.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Tenant Directory Table View */
        <div className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {/* Table Header & Search */}
          <div className="flex flex-col gap-4 border-b border-gray-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Active Micro-Tenants</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Manage global permissions, B2B credit lines, and the emergency kill-switch.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search operator, domain, currency..."
                  className="h-10 w-64 rounded-xl border border-gray-300 bg-white pl-9 pr-4 text-xs text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>

              <button
                onClick={() => setActiveTab("form")}
                className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              >
                <Sparkles size={14} />
                + Provision New
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50/60 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Tenant ID</th>
                  <th className="px-6 py-4">Operator & Domain</th>
                  <th className="px-6 py-4">Currency Pool</th>
                  <th className="px-6 py-4">SaaS Fee</th>
                  <th className="px-6 py-4">B2B Working Credit</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Kill-Switch Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {filteredTenants.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-bold text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                        #{t.id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{t.operatorName}</p>
                        <a
                          href={`https://${t.domainName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 font-mono text-xs text-brand-600 hover:underline dark:text-brand-400"
                        >
                          {t.domainName} <ExternalLink size={11} />
                        </a>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-400">
                        {t.currency}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="font-mono font-semibold text-gray-900 dark:text-white">{t.saasFee}%</span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div>
                        <p className="font-mono font-bold text-gray-900 dark:text-white">
                          {t.currency === "NGN" ? "₦" : t.currency === "GHS" ? "GH₵" : t.currency === "KES" ? "KSh" : "$"}
                          {t.b2bCredit.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          Limit: {t.creditLimit.toLocaleString()}
                        </p>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          t.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${t.status === "ACTIVE" ? "bg-emerald-500" : "bg-red-500"}`}
                        />
                        {t.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <button
                        onClick={() => toggleTenantStatus(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                          t.status === "ACTIVE"
                            ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/60"
                            : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-900/60"
                        }`}
                      >
                        <Power size={13} />
                        {t.status === "ACTIVE" ? "Suspend (Kill-Switch)" : "Reactivate"}
                      </button>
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
