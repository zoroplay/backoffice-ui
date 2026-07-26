"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { EyeCloseIcon, EyeIcon } from "@/app/icons";
import { clientId as runtimeClientId } from "@/utils/runtimeConfig";
import {
  mapCurrentUserRecord,
  mapPermissionsResponse,
  mapRolesResponse,
  resolveRoleForUser,
  type RbacStatus,
  withResolvedRolePermissions,
} from "@/utils/rbac";
import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { getStoredSession, storeSession } from "@/utils/session";
import { toast } from "sonner";

// Define the validation schema using Zod
const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(10, "Password must be at most 10 characters"),
});

// Infer the form data type from the schema
type LoginFormInputs = z.infer<typeof loginSchema>;

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const session = getStoredSession();
    if (!session?.token) return;

    const redirect =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("redirect")
        : null;
    const defaultPath =
      session.user?.role === "Customer Relations"
        ? "/player-management/online-players-report"
        : "/dashboard";

    router.replace(redirect?.startsWith("/") ? redirect : defaultPath);
  }, [router]);

  // Set up react-hook-form with the Zod resolver
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
  });

  // Handle form submission
  const onSubmit = async (data: LoginFormInputs) => {
    await handleLogin(data);
  };

  const handleLogin = async (data: LoginFormInputs) => {
    setLoading(true);

    try {
      const clientId = runtimeClientId();
      const response = await POSTREQUEST<any>("/auth/login?source=admin", {
        ...data,
        source: "admin",
        clientId,
      });
      const token = response.data?.data?.token;

      if (!response.ok || response.data?.success === false || !token) {
        toast.error(response.error || response.data?.error || "Invalid username or password");
        return;
      }

      const loginUser = mapCurrentUserRecord(response.data?.data);
      storeSession(response.data, token, {
        user: loginUser,
        rbacStatus: "incomplete",
      });

      const [detailsResponse, permissionsResponse, rolesResponse] = await Promise.all([
        clientId
          ? GETREQUEST<any>(`/auth/details/${clientId}`)
          : Promise.resolve({ ok: false, data: null }),
        GETREQUEST<any>("/admin/permissions"),
        GETREQUEST<any>("/admin/roles"),
      ]);

      const user = detailsResponse.ok
        ? mapCurrentUserRecord(detailsResponse.data?.data ?? detailsResponse.data)
        : loginUser;
      const permissionsCatalog = permissionsResponse.ok
        ? mapPermissionsResponse(permissionsResponse.data)
        : [];
      const rolesCatalog = rolesResponse.ok ? mapRolesResponse(rolesResponse.data) : [];
      const resolvedRole = withResolvedRolePermissions(
        resolveRoleForUser(user, rolesCatalog, loginUser.roleId),
        permissionsCatalog
      );
      const resolvedPermissionIds = resolvedRole?.permissionIds ?? [];
      const resolvedPermissionNames = resolvedRole?.permissionNames ?? [];

      let rbacStatus: RbacStatus = "ready";

      if (!detailsResponse.ok || !permissionsResponse.ok || !rolesResponse.ok) {
        rbacStatus = "incomplete";
      } else if (!resolvedRole) {
        rbacStatus = "invalid";
      }

      const authData = {
        ...response.data,
        data: {
          ...response.data?.data,
          ...(user?.raw ?? {}),
        },
      };

      storeSession(authData, token, {
        user,
        role: resolvedRole,
        permissions: resolvedPermissionNames,
        permissionIds: resolvedPermissionIds,
        rolesCatalog,
        permissionsCatalog,
        rbacStatus,
      });

      const redirect =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const defaultPath =
        user.role === "Customer Relations"
          ? "/player-management/online-players-report"
          : "/dashboard";

      if (rbacStatus === "ready") {
        toast.success("Login successful");
      } else {
        toast.error(
          rbacStatus === "invalid"
            ? "Login succeeded, but your role permissions could not be resolved."
            : "Login succeeded, but authorization data could not be fully loaded."
        );
      }

      router.push(redirect?.startsWith("/") ? redirect : defaultPath);
    } catch (err) {
      console.error("Login error:", err);
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full">
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Sign In
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Enter your username and password to sign in!
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-6">
                {/* Email Field */}
                <div>
                  <Label>
                    Username <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    placeholder="username"
                    type="text"
                    {...register("username")}
                  />
                  {errors.username && (
                    <p className="text-error-500 text-xs mt-1">
                      {errors.username.message}
                    </p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <Label>
                    Password <span className="text-error-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      {...register("password")}
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    >
                      {showPassword ? (
                        <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                      ) : (
                        <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                      )}
                    </span>
                  </div>
                  {errors.password && (
                    <p className="text-error-500 text-xs mt-1">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <div>
                  <Button
                    className="w-full"
                    size="sm"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : "Sign in"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
