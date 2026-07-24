import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";

type AnyRecord = Record<string, unknown>;

export type SureOddRecord = {
  id?: string | number;
  title?: string;
  amount?: number | string;
  description?: string;
  banner?: string;
  image_path?: string;
  imagePath?: string;
  [key: string]: unknown;
};

export type SureOddFormValue = {
  id?: string;
  title: string;
  amount: string;
  description: string;
  banner: string;
};

export type SureOddPaymentRecord = {
  id?: string | number;
  payed_by?: string;
  paidBy?: string;
  phone_number?: string;
  phoneNumber?: string;
  status?: number | string;
  sure_odd?: {
    title?: string;
  };
  sureOddTitle?: string;
  [key: string]: unknown;
};

export type SureOddPaymentsPagination = {
  total: number;
  per_page: number;
  from: number;
  to: number;
  current_page: number;
  last_page: number;
};

export type SureOddPaymentsResult = {
  rows: SureOddPaymentRecord[];
  pagination: SureOddPaymentsPagination;
};

export const defaultSureOddForm: SureOddFormValue = {
  title: "",
  amount: "",
  description: "",
  banner: "",
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function requestSucceeded(value: unknown) {
  const record = asRecord(value);
  return record.success === true || record.status === true || record.status_code === 200;
}

function responseMessage(value: unknown, fallback: string) {
  const record = asRecord(value);
  return String(record.message || record.description || record.error || fallback);
}

function listFrom<T>(value: unknown) {
  if (Array.isArray(value)) return value as T[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as T[];
  if (Array.isArray(asRecord(record.data).data)) return asRecord(record.data).data as T[];
  if (Array.isArray(record.results)) return record.results as T[];

  return [] as T[];
}

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function paginationFrom(value: unknown, page: number, count: number): SureOddPaymentsPagination {
  const record = asRecord(value);
  const meta = asRecord(record.meta ?? record.pagination ?? record.data);
  const perPage = numberValue(meta.perPage ?? meta.per_page ?? record.per_page, count || 20);
  const total = numberValue(meta.total ?? record.total, count);
  const currentPage = numberValue(meta.currentPage ?? meta.current_page ?? meta.page ?? record.current_page, page);
  const lastPage = numberValue(
    meta.lastPage ?? meta.last_page ?? record.last_page,
    perPage ? Math.max(1, Math.ceil(total / perPage)) : 1
  );

  return {
    total,
    per_page: perPage,
    from: total ? (currentPage - 1) * perPage + 1 : 0,
    to: total ? Math.min(currentPage * perPage, total) : count,
    current_page: currentPage,
    last_page: lastPage,
  };
}

export function sureOddId(value: Partial<SureOddRecord>) {
  return String(value.id ?? "");
}

export function sureOddTitle(value: Partial<SureOddRecord>) {
  return String(value.title ?? "Untitled sure odd");
}

export function sureOddAmount(value: Partial<SureOddRecord>) {
  const parsed = Number(value.amount ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function sureOddImage(value: Partial<SureOddRecord>) {
  return String(value.image_path ?? value.banner ?? value.imagePath ?? "");
}

export function normalizeSureOddForm(value?: Partial<SureOddRecord> | null): SureOddFormValue {
  return {
    id: value?.id === undefined || value?.id === null ? undefined : String(value.id),
    title: String(value?.title ?? ""),
    amount:
      value?.amount === undefined || value?.amount === null ? "" : String(value.amount),
    description: String(value?.description ?? ""),
    banner: sureOddImage(value ?? {}),
  };
}

export function sureOddPaymentId(value: Partial<SureOddPaymentRecord>) {
  return String(value.id ?? "");
}

export function sureOddPaymentName(value: Partial<SureOddPaymentRecord>) {
  return String(value.payed_by ?? value.paidBy ?? "-");
}

export function sureOddPaymentPhone(value: Partial<SureOddPaymentRecord>) {
  return String(value.phone_number ?? value.phoneNumber ?? "-");
}

export function sureOddPaymentTitle(value: Partial<SureOddPaymentRecord>) {
  return String(value.sureOddTitle ?? value.sure_odd?.title ?? "-");
}

export function sureOddPaymentStatus(value: Partial<SureOddPaymentRecord>) {
  return Number(value.status ?? 0) === 1 ? 1 : 0;
}

export async function fetchSureOdds() {
  const response = await GETREQUEST<unknown>("/api/admin/content-management/sure-odds");
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load sure odds");
  }
  return listFrom<SureOddRecord>(response.data);
}

export async function fetchSureOdd(id: string) {
  const response = await GETREQUEST<unknown>(
    `/api/admin/content-management/sure-odds/get/${encodeURIComponent(id)}`
  );
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load sure odd");
  }

  const record = asRecord(response.data);
  if (record.id || record.title) return record as SureOddRecord;
  if (record.data && typeof record.data === "object") return asRecord(record.data) as SureOddRecord;

  return null;
}

export async function saveSureOdd(value: SureOddFormValue) {
  const response = await POSTREQUEST<unknown>("/api/admin/content-management/sure-odds", value);
  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to save sure odd"));
  }
  return response.data;
}

export async function deleteSureOdd(id: string) {
  const response = await GETREQUEST<unknown>(
    `/api/admin/content-management/sure-odds/delete/${encodeURIComponent(id)}`
  );
  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to delete sure odd")
    );
  }
  return response.data;
}

export async function fetchSureOddPayments(page = 1): Promise<SureOddPaymentsResult> {
  const response = await GETREQUEST<unknown>(
    `/api/admin/content-management/sure-odd-payments?page=${encodeURIComponent(String(page))}`
  );
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load sure odd payments");
  }

  const rows = listFrom<SureOddPaymentRecord>(response.data);
  return {
    rows,
    pagination: paginationFrom(response.data, page, rows.length),
  };
}
