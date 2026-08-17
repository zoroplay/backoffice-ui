import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "SBE Global Admin | Login",
  description: "Sign in to access the global backoffice",
};

export default function SignIn() {
  return <SignInForm />;
}
