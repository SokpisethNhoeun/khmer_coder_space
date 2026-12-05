import { getCurrentStore } from "@/lib/store";
import { ForgotForm } from "@/components/store/auth/ForgotForm";

export const metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const store = await getCurrentStore();
  if (!store || store.status !== "ACTIVE") return null;
  return <ForgotForm />;
}
