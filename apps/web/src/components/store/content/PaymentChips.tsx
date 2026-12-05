const PAYMENT_METHODS = ["KHQR", "ABA", "ACLEDA", "Wing"] as const;

/** Accepted payment methods as plain text chips. */
export function PaymentChips() {
  return (
    <ul className="flex flex-wrap gap-2">
      {PAYMENT_METHODS.map((method) => (
        <li key={method} className="rounded-lg border px-2.5 py-1 text-sm font-semibold">
          {method}
        </li>
      ))}
    </ul>
  );
}
