import { Gamepad2, PackageCheck, QrCode, type LucideIcon } from "lucide-react";

type Step = { icon: LucideIcon; title: string; text: string };

const STEPS: Step[] = [
  { icon: Gamepad2, title: "Choose a game", text: "Pick your game and the package you want." },
  { icon: QrCode, title: "Enter player ID and pay", text: "Type your player ID, then pay by scanning the KHQR code." },
  { icon: PackageCheck, title: "Delivered", text: "The top-up is sent to your player ID. Track it in My orders." },
];

/** Three-step "how it works" list. */
export function HowItWorks() {
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {STEPS.map((step, i) => (
        <li key={step.title} className="space-y-2 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <step.icon className="size-[18px] text-(--brand-text)" aria-hidden />
            <span className="text-sm font-semibold">
              {i + 1}. {step.title}
            </span>
          </div>
          <p className="text-muted-foreground text-sm">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
