import { describe, expect, it } from "vitest";

import {
  hasAnyPermission,
  hasPermission,
  hasRole,
  toAuthorizationToken,
  type AuthSession,
} from "@/utils/session";

const readySession: AuthSession = {
  token: "token",
  user: {
    id: "247",
    name: "Luke",
    username: "Luke",
    firstName: "Luke",
    lastName: "Luke",
    email: "Luke@sbe.com",
    phone: "3",
    role: "Super Admin",
    roleId: "2",
    country: "",
    currency: "NGN",
    address: "2",
    gender: "Male",
    dateOfBirth: "",
    status: 1,
    affiliateAccess: false,
    raw: {},
  },
  response: null,
  role: {
    id: "2",
    name: "Super Admin",
    type: "admin",
    description: "",
    permissionIds: ["1", "2"],
    permissionNames: ["User Management", "Delete Ticket"],
    raw: {},
  },
  permissions: ["User Management", "Delete Ticket"],
  permissionIds: ["1", "2"],
  rolesCatalog: [],
  permissionsCatalog: [],
  rbacStatus: "ready",
};

describe("session RBAC helpers", () => {
  it("normalizes bearer tokens for authenticated API requests", () => {
    expect(toAuthorizationToken("abc123")).toBe("Bearer abc123");
    expect(toAuthorizationToken("Bearer abc123")).toBe("Bearer abc123");
    expect(toAuthorizationToken("")).toBe("");
  });

  it("fails closed when RBAC is not ready", () => {
    const incompleteSession: AuthSession = {
      ...readySession,
      rbacStatus: "incomplete",
    };

    expect(hasPermission(incompleteSession, "User Management")).toBe(false);
    expect(hasAnyPermission(incompleteSession, ["User Management"])).toBe(false);
    expect(hasRole(incompleteSession, "Super Admin")).toBe(false);
  });

  it("authorizes only known permissions and roles once RBAC is ready", () => {
    expect(hasPermission(readySession, "User Management")).toBe(true);
    expect(hasPermission(readySession, "Unknown Permission")).toBe(false);
    expect(hasAnyPermission(readySession, ["Unknown Permission", "Delete Ticket"])).toBe(true);
    expect(hasRole(readySession, "Super Admin")).toBe(true);
    expect(hasRole(readySession, "Customer Relations")).toBe(false);
  });
});
