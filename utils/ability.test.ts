import { describe, expect, it } from "vitest";

import {
  ACCESS_ACTION,
  buildAbilityForPermissions,
  buildAbilityForSession,
} from "@/utils/ability";

describe("CASL ability builder", () => {
  it("allows access for resolved permissions when RBAC is ready", () => {
    const ability = buildAbilityForPermissions(
      ["User Management", "Delete Ticket"],
      "ready"
    );

    expect(ability.can(ACCESS_ACTION, "User Management")).toBe(true);
    expect(ability.can(ACCESS_ACTION, "Delete Ticket")).toBe(true);
    expect(ability.can(ACCESS_ACTION, "Unknown Permission")).toBe(false);
  });

  it("denies access when RBAC is not ready", () => {
    const ability = buildAbilityForPermissions(["User Management"], "incomplete");

    expect(ability.can(ACCESS_ACTION, "User Management")).toBe(false);
  });

  it("builds a deny-by-default ability for empty sessions", () => {
    const ability = buildAbilityForSession(null);

    expect(ability.can(ACCESS_ACTION, "User Management")).toBe(false);
  });
});
