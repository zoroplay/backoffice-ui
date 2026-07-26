import {
  mapCurrentUserRecord,
  mapPermissionRecord,
  mapRoleRecord,
  normalizePermissionIds,
  normalizePermissionNames,
  normalizeRbacStatus,
  resolveRoleForUser,
  type CurrentUserRecord,
  type PermissionRecord,
  type RbacStatus,
  type RoleRecord,
  withResolvedRolePermissions,
} from "@/utils/rbac";

export type AuthUser = CurrentUserRecord;

export type AuthSession = {
  token: string;
  user: AuthUser | null;
  response: unknown;
  role: RoleRecord | null;
  permissions: string[];
  permissionIds: string[];
  rolesCatalog: RoleRecord[];
  permissionsCatalog: PermissionRecord[];
  rbacStatus: RbacStatus;
};

const TOKEN_KEY = "token";
const AUTH_DATA_KEY = "authData";
const COOKIE_NAME = "sbe_admin_token";

const canUseBrowserStorage = () => typeof window !== "undefined";

function safeParse<T>(value: string | null): T | null {
  if (!value) return null;

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function normalizeToken(rawToken: unknown): string {
  if (typeof rawToken === "string") return rawToken;
  if (rawToken === null || rawToken === undefined) return "";
  return String(rawToken);
}

export function toAuthorizationToken(rawToken: unknown): string {
  const token = normalizeToken(rawToken).trim();

  if (!token) return "";
  if (/^Bearer\s+/i.test(token)) return token;

  return `Bearer ${token}`;
}

function extractUser(response: any): AuthUser | null {
  const data = response?.user ?? response?.data?.user ?? response?.data?.admin ?? response?.data ?? response;

  if (!data || typeof data !== "object") return null;

  const mapped = mapCurrentUserRecord(data);
  return mapped.id || mapped.username ? mapped : null;
}

function setSessionCookie(token: string) {
  if (!canUseBrowserStorage()) return;

  const maxAge = token ? 60 * 60 * 24 : 0;
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(
    token
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getStoredToken(): string {
  if (!canUseBrowserStorage()) return "";

  return normalizeToken(safeParse(localStorage.getItem(TOKEN_KEY)) ?? localStorage.getItem(TOKEN_KEY));
}

export function getStoredSession(): AuthSession | null {
  if (!canUseBrowserStorage()) return null;

  const stored = safeParse<any>(localStorage.getItem(AUTH_DATA_KEY));
  const token = getStoredToken();

  if (!token) return null;

  const user = extractUser(stored);
  const rolesCatalogSource = stored?.rolesCatalog ?? stored?.roles ?? [];
  const permissionsCatalogSource =
    stored?.permissionsCatalog ??
    (Array.isArray(stored?.permissions) &&
    stored.permissions.every((entry: unknown) => entry && typeof entry === "object")
      ? stored.permissions
      : []);

  const rolesCatalog = Array.isArray(rolesCatalogSource)
    ? rolesCatalogSource.map(mapRoleRecord)
    : [];
  const permissionsCatalog = Array.isArray(permissionsCatalogSource)
    ? permissionsCatalogSource.map(mapPermissionRecord)
    : [];
  const resolvedRole = withResolvedRolePermissions(
    stored?.role
      ? mapRoleRecord(stored.role)
      : resolveRoleForUser(user, rolesCatalog, user?.roleId),
    permissionsCatalog
  );
  const permissions = normalizePermissionNames(stored?.permissions);
  const permissionIds = normalizePermissionIds(stored?.permissionIds);
  const derivedPermissions = resolvedRole?.permissionNames ?? [];
  const derivedPermissionIds = resolvedRole?.permissionIds ?? [];
  const rbacStatus =
    stored?.rbacStatus !== undefined
      ? normalizeRbacStatus(stored.rbacStatus)
      : resolvedRole || permissions.length > 0
        ? "ready"
        : "invalid";

  return {
    token,
    user,
    response: stored?.response ?? stored,
    role: resolvedRole,
    permissions: permissions.length > 0 ? permissions : derivedPermissions,
    permissionIds: permissionIds.length > 0 ? permissionIds : derivedPermissionIds,
    rolesCatalog,
    permissionsCatalog,
    rbacStatus,
  };
}

export function storeSession(
  response: unknown,
  token: string,
  access: Partial<
    Pick<
      AuthSession,
      | "user"
      | "role"
      | "permissions"
      | "permissionIds"
      | "rolesCatalog"
      | "permissionsCatalog"
      | "rbacStatus"
    >
  > = {}
) {
  if (!canUseBrowserStorage()) return;

  const normalizedToken = normalizeToken(token);
  const normalizedUser = access.user ?? extractUser(response);
  const rolesCatalog = Array.isArray(access.rolesCatalog) ? access.rolesCatalog : [];
  const permissionsCatalog = Array.isArray(access.permissionsCatalog)
    ? access.permissionsCatalog
    : [];
  const role = access.role ?? null;
  const permissions = normalizePermissionNames(access.permissions ?? []);
  const permissionIds = normalizePermissionIds(access.permissionIds ?? []);
  const payload =
    response && typeof response === "object"
      ? {
          ...(response as Record<string, unknown>),
          response,
          user: normalizedUser,
          role,
          permissions,
          permissionIds,
          rolesCatalog,
          permissionsCatalog,
          rbacStatus: access.rbacStatus ?? "incomplete",
        }
      : {
          data: response,
          response,
          user: normalizedUser,
          role,
          permissions,
          permissionIds,
          rolesCatalog,
          permissionsCatalog,
          rbacStatus: access.rbacStatus ?? "incomplete",
        };

  localStorage.setItem(TOKEN_KEY, JSON.stringify(normalizedToken));
  localStorage.setItem(AUTH_DATA_KEY, JSON.stringify(payload));
  setSessionCookie(normalizedToken);
}

export function clearSession() {
  if (!canUseBrowserStorage()) return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(AUTH_DATA_KEY);
  setSessionCookie("");
}

export function hasPermission(session: AuthSession | null, permission: string) {
  if (!permission) return true;
  if (!session || session.rbacStatus !== "ready") return false;
  return session.permissions.includes(permission);
}

export function hasAnyPermission(
  session: AuthSession | null,
  permissions: string[]
) {
  if (!permissions.length) return true;
  if (!session || session.rbacStatus !== "ready") return false;
  return permissions.some((permission) => session.permissions.includes(permission));
}

export function hasRole(session: AuthSession | null, roleName: string) {
  if (!roleName) return true;
  if (!session || session.rbacStatus !== "ready") return false;
  return (
    session.role?.name === roleName ||
    session.user?.role === roleName
  );
}
