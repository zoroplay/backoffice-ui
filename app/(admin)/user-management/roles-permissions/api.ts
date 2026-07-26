import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import {
  mapPermissionsResponse,
  mapRolesResponse,
} from "@/utils/rbac";
export type { PermissionRecord, RoleRecord } from "@/utils/rbac";

type AnyRecord = Record<string, any>;

export type RoleType = "admin" | "agency" | "player";

export type RoleFormValue = {
  roleID?: string;
  name: string;
  description: string;
  type: RoleType | "";
};

export type PermissionFormValue = {
  id?: string;
  name: string;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" ? (value as AnyRecord) : {};
}

function requestSucceeded(value: unknown) {
  const record = asRecord(value);
  return record.success === true || record.status === true || record.status_code === 200 || record.status_code === 201;
}

export async function fetchRoles() {
  const response = await GETREQUEST<unknown>("/admin/roles");

  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load roles");
  }

  return mapRolesResponse(response.data).map((role) => ({
    ...role,
    type: role.type as RoleType | string,
  }));
}

export async function fetchPermissions() {
  const response = await GETREQUEST<unknown>("/admin/permissions");

  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load permissions");
  }

  return mapPermissionsResponse(response.data);
}

export async function saveRole(value: RoleFormValue) {
  const response = await POSTREQUEST<unknown>("/admin/roles", {
    name: value.name,
    description: value.description,
    type: value.type,
    roleID: value.roleID ?? "",
    id: value.roleID ?? "",
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to save role");
  }

  return response.data;
}

export async function deleteRole(roleId: string) {
  const response = await GETREQUEST<unknown>(`/admin/settings/roles/delete/${encodeURIComponent(roleId)}`);

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to delete role");
  }

  return response.data;
}

export async function savePermission(value: PermissionFormValue) {
  const response = await POSTREQUEST<unknown>("/admin/permissions", {
    name: value.name,
    id: value.id ?? "",
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to save permission");
  }

  return response.data;
}

export async function deletePermission(permissionId: string) {
  const response = await GETREQUEST<unknown>(
    `/admin/settings/permissions/delete/${encodeURIComponent(permissionId)}`
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to delete permission");
  }

  return response.data;
}

export async function assignRolePermissions(roleId: string, permissionIds: string[]) {
  const response = await POSTREQUEST<unknown>("/admin/assign_permission", {
    roleId,
    permissionIds,
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to save permissions");
  }

  return response.data;
}
