import {
  AbilityBuilder,
  createMongoAbility,
  type MongoAbility,
} from "@casl/ability";

import { normalizePermissionNames, type RbacStatus } from "@/utils/rbac";
import type { AuthSession } from "@/utils/session";

export const ACCESS_ACTION = "access" as const;

export type AppAbility = MongoAbility<[typeof ACCESS_ACTION, string]>;

export function buildAbilityForPermissions(
  permissions: string[],
  rbacStatus: RbacStatus
): AppAbility {
  const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

  if (rbacStatus === "ready") {
    normalizePermissionNames(permissions).forEach((permission) => {
      can(ACCESS_ACTION, permission);
    });
  }

  return build();
}

export function buildAbilityForSession(
  session: Pick<AuthSession, "permissions" | "rbacStatus"> | null
): AppAbility {
  if (!session) {
    return buildAbilityForPermissions([], "invalid");
  }

  return buildAbilityForPermissions(session.permissions, session.rbacStatus);
}
