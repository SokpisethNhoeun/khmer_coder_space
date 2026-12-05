import type { Metadata } from "next";
import { StaffForgotForm } from "@/components/dashboard/auth/staff-forgot-form";

export const metadata: Metadata = { title: "Reset password" };

export default function StaffForgotPasswordPage() {
  return <StaffForgotForm />;
}
