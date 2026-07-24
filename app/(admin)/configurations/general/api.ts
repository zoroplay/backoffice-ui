"use client";

import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { uploadFileToFirebase } from "@/utils/firebaseUpload";

type AnyRecord = Record<string, any>;

export type GeneralCountry = {
  id: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  dial_code: string;
};

export type GeneralSettingsValues = {
  logo: string;
  print_logo: string;
  min_withdrawal: string;
  max_withdrawal: string;
  slider_speed: string;
  allow_registration: string;
  weekly_bonus: string;
  announcement: string;
  booking_duration: string;
  max_event_weeks: string;
  min_tipster_length: string;
  currency_symbol: string;
  min_deposit: string;
  payment_day: string;
  ticket_type: string;
  enable_bank_account: string;
  auto_disbursement: string;
  auto_disbursement_min: string;
  auto_disbursement_max: string;
  auto_disbursement_per_day: string;
  uses_accts: string;
  liability_threshold: string;
  enable_elbet_user: string;
  allow_deposit_commission: string;
  allow_withdrawal_commission: string;
  enable_email_notifications: string;
  enable_sms_notifications: string;
  deposit_commission_percent: string;
  withdrawal_commission_percent: string;
  country: string;
  currency_code: string;
  dial_code: string;
  power_bonus_start_day: string;
  enable_power_bonus: string;
  trackier_api_key: string;
  trackier_auth_code: string;
  affiliate_api_key: string;
  affiliate_auth_code: string;
  affiliate_brand_id: string;
  enable_tax: string;
  excise_tax: string;
  wth_tax: string;
  allow_web_affiliate_commission: string;
  web_affiliate_commission: string;
};

function clientId() {
  return String(process.env.NEXT_PUBLIC_CLIENT_ID ?? "");
}

function envBase(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key as keyof NodeJS.ProcessEnv];
    if (typeof value === "string" && value.trim()) {
      return value.replace(/\/+$/, "");
    }
  }

  return "";
}

function newApiBase() {
  return envBase(
    "NEXT_PUBLIC_NEW_API",
    "NEXT_PUBLIC_NEW_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function newApiUrl(path: string) {
  const base = newApiBase();
  if (!base) {
    throw new Error("New API base URL is not configured");
  }
  return externalUrl(base, path);
}

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function stringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function listFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value as AnyRecord[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as AnyRecord[];
  if (Array.isArray(record.data?.data)) return record.data.data as AnyRecord[];
  if (Array.isArray(record.countries)) return record.countries as AnyRecord[];
  return [];
}

function requestError(
  response: { ok: boolean; error?: string; data: unknown },
  fallback: string
) {
  const body = asRecord(response.data);
  return (
    response.error ||
    body.message ||
    body.error ||
    body.status_description ||
    fallback
  );
}

function requestSucceeded(value: unknown) {
  const record = asRecord(value);
  return (
    record.success === true ||
    record.status === true ||
    record.ok === true ||
    record.status_code === 200 ||
    record.status_code === 201
  );
}

export function defaultGeneralSettings(): GeneralSettingsValues {
  return {
    logo: "",
    print_logo: "",
    min_withdrawal: "5000",
    max_withdrawal: "1000000",
    slider_speed: "3000",
    allow_registration: "Yes",
    weekly_bonus: "Yes",
    announcement: "",
    booking_duration: "3",
    max_event_weeks: "2",
    min_tipster_length: "5",
    currency_symbol: "",
    min_deposit: "100",
    payment_day: "tuesday",
    ticket_type: "1",
    enable_bank_account: "1",
    auto_disbursement: "1",
    auto_disbursement_min: "1000",
    auto_disbursement_max: "20000",
    auto_disbursement_per_day: "5",
    uses_accts: "1",
    liability_threshold: "0",
    enable_elbet_user: "0",
    allow_deposit_commission: "0",
    allow_withdrawal_commission: "0",
    enable_email_notifications: "0",
    enable_sms_notifications: "0",
    deposit_commission_percent: "0",
    withdrawal_commission_percent: "0",
    country: "",
    currency_code: "",
    dial_code: "",
    power_bonus_start_day: "",
    enable_power_bonus: "0",
    trackier_api_key: "",
    trackier_auth_code: "",
    affiliate_api_key: "",
    affiliate_auth_code: "",
    affiliate_brand_id: "",
    enable_tax: "0",
    excise_tax: "0",
    wth_tax: "0",
    allow_web_affiliate_commission: "0",
    web_affiliate_commission: "",
  };
}

function generalOptionMap() {
  return {
    Logo: "logo",
    PrintLogo: "print_logo",
    MinWithdrawal: "min_withdrawal",
    MaxWithdrawal: "max_withdrawal",
    AllowRegistration: "allow_registration",
    Currency: "currency_symbol",
    MinDeposit: "min_deposit",
    PaymentDay: "payment_day",
    EnableBankAcct: "enable_bank_account",
    LiabilityThreshold: "liability_threshold",
    CurrencyCode: "currency_code",
    DialCode: "dial_code",
    PowerBonusStartDate: "power_bonus_start_day",
    taxEnabled: "enable_tax",
    logo: "logo",
    print_logo: "print_logo",
    min_withdrawal: "min_withdrawal",
    max_withdrawal: "max_withdrawal",
    slider_speed: "slider_speed",
    allow_registration: "allow_registration",
    weekly_bonus: "weekly_bonus",
    announcement: "announcement",
    booking_duration: "booking_duration",
    max_event_weeks: "max_event_weeks",
    min_tipster_length: "min_tipster_length",
    currency_symbol: "currency_symbol",
    curreny_symbol: "currency_symbol",
    min_deposit: "min_deposit",
    payment_day: "payment_day",
    ticket_type: "ticket_type",
    enable_bank_account: "enable_bank_account",
    auto_disbursement: "auto_disbursement",
    auto_disbursement_min: "auto_disbursement_min",
    auto_disbursement_max: "auto_disbursement_max",
    auto_disbursement_per_day: "auto_disbursement_per_day",
    uses_accts: "uses_accts",
    liability_threshold: "liability_threshold",
    enable_elbet_user: "enable_elbet_user",
    allow_deposit_commission: "allow_deposit_commission",
    allow_withdrawal_commission: "allow_withdrawal_commission",
    enable_email_notifications: "enable_email_notifications",
    enable_sms_notifications: "enable_sms_notifications",
    deposit_commission_percent: "deposit_commission_percent",
    withdrawal_commission_percent: "withdrawal_commission_percent",
    country: "country",
    currency_code: "currency_code",
    dial_code: "dial_code",
    power_bonus_start_day: "power_bonus_start_day",
    enable_power_bonus: "enable_power_bonus",
    trackier_api_key: "trackier_api_key",
    trackier_auth_code: "trackier_auth_code",
    affiliate_api_key: "affiliate_api_key",
    affiliate_auth_code: "affiliate_auth_code",
    affiliate_brand_id: "affiliate_brand_id",
    enable_tax: "enable_tax",
    excise_tax: "excise_tax",
    wth_tax: "wth_tax",
    allow_web_affiliate_commission: "allow_web_affiliate_commission",
    web_affiliate_commission: "web_affiliate_commission",
  } as const;
}

function applyGeneralSetting(
  settings: GeneralSettingsValues,
  option: string,
  value: unknown
) {
  const optionMap = generalOptionMap();
  const field = optionMap[option as keyof typeof optionMap];
  if (!field || value === undefined || value === null) {
    return settings;
  }

  return {
    ...settings,
    [field]: stringValue(value),
  };
}

function normalizeGeneralSettings(value: unknown) {
  const defaults = defaultGeneralSettings();

  if (Array.isArray(value)) {
    return value.reduce((current, entry) => {
      const record = asRecord(entry);
      return applyGeneralSetting(current, stringValue(record.option), record.value);
    }, defaults);
  }

  const record = asRecord(value);
  const entries = Object.entries(record);
  if (!entries.length) return defaults;

  return entries.reduce((current, [option, entry]) => {
    return applyGeneralSetting(current, option, entry);
  }, defaults);
}

export async function fetchGeneralSettings() {
  const response = await GETREQUEST<any>(
    newApiUrl(
      `/admin/settings/${encodeURIComponent(clientId())}/risk-management?category=general`
    )
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load general settings"));
  }

  const body = asRecord(response.data);
  return normalizeGeneralSettings(body.data ?? body);
}

export async function fetchGeneralCountries() {
  const response = await GETREQUEST<any>("/content-management/countries");

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load countries"));
  }

  return listFrom(response.data).map((item) => {
    const record = asRecord(item);
    return {
      id: stringValue(record.id ?? record.countryId ?? record.value),
      name: stringValue(record.name ?? record.country ?? record.label),
      currency_code: stringValue(record.currency_code ?? record.currencyCode),
      currency_symbol: stringValue(
        record.currency_symbol ?? record.currencySymbol
      ),
      dial_code: stringValue(record.dial_code ?? record.dialCode),
    } satisfies GeneralCountry;
  });
}

export async function saveGeneralSettings(payload: {
  values: GeneralSettingsValues;
  logoFile: File | null;
  printLogoFile: File | null;
}) {
  const values = { ...payload.values };

  if (payload.logoFile) {
    values.logo = await uploadFileToFirebase(payload.logoFile, "Logo");
  }

  if (payload.printLogoFile) {
    values.print_logo = await uploadFileToFirebase(payload.printLogoFile, "Logo");
  }

  const formData = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    formData.append(key, value);
  });

  const response = await POSTREQUEST<any>(
    newApiUrl(`/admin/settings/${encodeURIComponent(clientId())}/save`),
    formData
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save general settings"));
  }

  return values;
}
