'use client';

import { usePathname, useRouter } from 'next/navigation';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';

export type QueryParamOption = { value: string; label: string };

type Props = {
  /** Search param driven by this select, e.g. "status". */
  name: string;
  /** Current value ("" = all). */
  value: string;
  options: QueryParamOption[];
  allLabel: string;
  ariaLabel: string;
};

/** Filter select that writes `?name=value` (keeping other params) and lets the server page reload the data. */
export function QueryParamSelect({ name, value, options, allLabel, ariaLabel }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  function onChange(next: string) {
    const params = new URLSearchParams(window.location.search);
    if (next) params.set(name, next);
    else params.delete(name);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <NativeSelect size='sm' value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel}>
      <NativeSelectOption value=''>{allLabel}</NativeSelectOption>
      {options.map((o) => (
        <NativeSelectOption key={o.value} value={o.value}>
          {o.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

export default QueryParamSelect;
