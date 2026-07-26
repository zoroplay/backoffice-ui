import { describe, expect, it } from "vitest";

import {
  PermissionName,
  mapCurrentUserRecord,
  mapPermissionsResponse,
  mapRolesResponse,
  resolvePermissionNamesForRole,
  resolveRoleForUser,
  withResolvedRolePermissions,
} from "@/utils/rbac";

describe("rbac mappers", () => {
  it("maps permissions from the backend payload", () => {
    const permissions = mapPermissionsResponse({
      status: 1,
      data: [
        { id: 14, name: "Exposure Monitor", description: "monitor bets" },
      ],
    });

    expect(permissions).toEqual([
      {
        id: "14",
        name: "Exposure Monitor",
        description: "monitor bets",
        raw: {
          id: 14,
          name: "Exposure Monitor",
          description: "monitor bets",
        },
      },
    ]);
  });

  it("maps roles with nested role_permissions and resolves permission names", () => {
    const permissions = mapPermissionsResponse({
      data: [
        { id: 24, name: "Roles and Permissions", description: "" },
        { id: 54, name: "Delete User", description: "" },
      ],
    });
    const roles = mapRolesResponse({
      data: [
        {
          id: 2,
          name: "Super Admin",
          type: "admin",
          description: "root",
          role_permissions: [
            {
              permissionID: 24,
              permission: { id: 24, name: "Roles and Permissions" },
            },
            {
              permissionID: 54,
            },
          ],
        },
      ],
    });

    const user = mapCurrentUserRecord({
      id: 247,
      username: "Luke",
      firstName: "Luke",
      role: "Super Admin",
      roleId: 2,
    });
    const role = resolveRoleForUser(user, roles, user.roleId);
    const resolvedRole = withResolvedRolePermissions(role, permissions);

    expect(role?.permissionIds).toEqual(["24", "54"]);
    expect(resolvePermissionNamesForRole(resolvedRole, permissions)).toEqual([
      "Roles and Permissions",
      "Delete User",
    ]);
  });

  it("uses exact centralized permission names for known UI rules", () => {
    expect(PermissionName.EXPOSURE_MONITOR).toBe("Exposure Monitor");
    expect(PermissionName.CUT_X_SETTINGS).toBe("Cut X Settings");
    expect(PermissionName.DELETE_TICKET).toBe("Delete Ticket");
  });
});
