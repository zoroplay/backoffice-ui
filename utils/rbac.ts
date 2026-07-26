export type AnyRecord = Record<string, unknown>;

export type RbacStatus = "ready" | "incomplete" | "invalid";

export type PermissionRecord = {
  id: string;
  name: string;
  description: string;
  raw: AnyRecord;
};

export type RoleRecord = {
  id: string;
  name: string;
  type: string;
  description: string;
  permissionIds: string[];
  permissionNames: string[];
  raw: AnyRecord;
};

export type CurrentUserRecord = {
  id: string;
  name: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  roleId: string;
  country: string;
  currency: string;
  address: string;
  gender: string;
  dateOfBirth: string;
  status: number | null;
  affiliateAccess: boolean;
  raw: AnyRecord;
};

export const PermissionName = {
  ACTIVITY_LOGS: "Activity Logs",
  BANKING: "Banking",
  BONUS_MANAGEMENT: "Bonus Management",
  CANCEL_TICKET: "Cancel Ticket",
  CASINO: "Casino",
  CASHOUT_SETTINGS: "Cashout Settings",
  COMMISSION: "Commission",
  COMMUNICATIONS: "Communications",
  CONFIGURATIONS: "Configurations",
  CONTENT_MANAGEMENT: "Content Management",
  CUT_X_SETTINGS: "Cut X Settings",
  DELETE_TICKET: "Delete Ticket",
  DELETE_USER: "Delete User",
  EDIT_COMMISSION_PROFILE: "Edit Commission Profile",
  EDIT_TICKET: "Edit ticket",
  EXPOSURE_MONITOR: "Exposure Monitor",
  EXPOSURE_MONITOR_SETTINGS: "Exposure Monitor Settings",
  FUND_NETWORK: "Fund Network",
  JACKPOT: "Jackpot",
  MARK_AS_WON: "Mark as won",
  NETWORK: "Network",
  NETWORK_SETTINGS: "Network settings",
  PLAYER_MANAGEMENT: "Player Management",
  PLAYER_SEGMENTATION: "Player Segmentation",
  POOLS_MANAGEMENT: "Pools Management",
  PROMOTIONS: "Promotions",
  REPORTING_AND_BI: "Reporting and BI",
  RISK_MANAGEMENT: "Risk Management",
  ROLES_AND_PERMISSIONS: "Roles and Permissions",
  TICKETS: "Tickets",
  TIPSTER_SETTINGS: "Tipster Settings",
  USER_MANAGEMENT: "User Management",
  VOID_TICKET: "Void Ticket",
} as const;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function stringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function numberValue(value: unknown, fallback: number | null = null) {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function listFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value.map(asRecord);

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data.map(asRecord);
  if (Array.isArray(asRecord(record.data).data)) {
    return (asRecord(record.data).data as unknown[]).map(asRecord);
  }

  return [];
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function permissionIdFromAssignment(value: unknown) {
  const record = asRecord(value);
  const permission = asRecord(record.permission);

  return stringValue(
    permission.id ??
      record.permissionID ??
      record.permissionId ??
      record.permission_id ??
      record.id
  );
}

function permissionNameFromAssignment(value: unknown) {
  const record = asRecord(value);
  const permission = asRecord(record.permission);

  return stringValue(permission.name ?? record.name);
}

export function mapPermissionRecord(value: unknown): PermissionRecord {
  const record = asRecord(value);

  return {
    id: stringValue(record.id ?? record.permissionID ?? record.permissionId),
    name: stringValue(record.name),
    description: stringValue(record.description),
    raw: record,
  };
}

export function mapRoleRecord(value: unknown): RoleRecord {
  const record = asRecord(value);
  const assignments = Array.isArray(record.role_permissions)
    ? record.role_permissions
    : [];

  return {
    id: stringValue(record.id ?? record.roleID ?? record.roleId),
    name: stringValue(record.name),
    type: stringValue(record.type),
    description: stringValue(record.description),
    permissionIds: uniqueStrings(assignments.map(permissionIdFromAssignment)),
    permissionNames: uniqueStrings(assignments.map(permissionNameFromAssignment)),
    raw: record,
  };
}

export function mapCurrentUserRecord(value: unknown): CurrentUserRecord {
  const record = asRecord(value);

  return {
    id: stringValue(record.id),
    name: stringValue(record.name || record.firstName || record.username),
    username: stringValue(record.username),
    firstName: stringValue(record.firstName),
    lastName: stringValue(record.lastName),
    email: stringValue(record.email),
    phone: stringValue(record.phone),
    role: stringValue(record.role),
    roleId: stringValue(record.roleId),
    country: stringValue(record.country),
    currency: stringValue(record.currency),
    address: stringValue(record.address),
    gender: stringValue(record.gender),
    dateOfBirth: stringValue(record.dateOfBirth),
    status: numberValue(record.status),
    affiliateAccess: record.affiliateAccess === true,
    raw: record,
  };
}

export function mapPermissionsResponse(value: unknown) {
  return listFrom(value).map(mapPermissionRecord);
}

export function mapRolesResponse(value: unknown) {
  return listFrom(value).map(mapRoleRecord);
}

export function resolveRoleForUser(
  user: CurrentUserRecord | null,
  roles: RoleRecord[],
  fallbackRoleId?: unknown
) {
  const roleId = stringValue(user?.roleId ?? fallbackRoleId);
  if (!roleId) return null;

  return roles.find((role) => role.id === roleId) ?? null;
}

export function resolvePermissionNamesForRole(
  role: RoleRecord | null,
  permissionsCatalog: PermissionRecord[]
) {
  if (!role) return [];

  const permissionNameById = new Map(
    permissionsCatalog.map((permission) => [permission.id, permission.name])
  );

  return uniqueStrings([
    ...role.permissionNames,
    ...role.permissionIds
      .map((permissionId) => permissionNameById.get(permissionId) ?? "")
      .filter(Boolean),
  ]);
}

export function withResolvedRolePermissions(
  role: RoleRecord | null,
  permissionsCatalog: PermissionRecord[]
) {
  if (!role) return null;

  return {
    ...role,
    permissionIds: uniqueStrings(role.permissionIds),
    permissionNames: resolvePermissionNamesForRole(role, permissionsCatalog),
  };
}

export function normalizePermissionNames(value: unknown) {
  if (!Array.isArray(value)) return [];

  return uniqueStrings(
    value.map((entry) => {
      if (typeof entry === "string") return entry;
      return stringValue(asRecord(entry).name);
    })
  );
}

export function normalizePermissionIds(value: unknown) {
  if (!Array.isArray(value)) return [];

  return uniqueStrings(
    value.map((entry) => {
      if (typeof entry === "string" || typeof entry === "number") {
        return String(entry);
      }

      const record = asRecord(entry);
      return stringValue(
        record.id ?? record.permissionID ?? record.permissionId ?? record.permission_id
      );
    })
  );
}

export function normalizeRbacStatus(value: unknown): RbacStatus {
  if (value === "ready" || value === "incomplete" || value === "invalid") {
    return value;
  }

  return "invalid";
}
