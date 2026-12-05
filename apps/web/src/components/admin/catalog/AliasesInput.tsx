'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { parseAliases } from './labels';

type Props = {
  id?: string;
  value: string[] | undefined;
  onChange: (aliases: string[]) => void;
  onBlur?: () => void;
};

/** Comma-separated text input bound to a string[] (keeps the raw text while typing). */
export function AliasesInput({ id, value, onChange, onBlur }: Props) {
  const joined = (value ?? []).join(', ');
  const [text, setText] = useState(joined);

  useEffect(() => {
    // Sync when the form is reset from outside (e.g. dialog reopened for another game).
    setText((current) => (parseAliases(current).join(', ') === joined ? current : joined));
  }, [joined]);

  return (
    <Input
      id={id}
      value={text}
      placeholder='mlbb, ml, mobile legends'
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseAliases(e.target.value));
      }}
      onBlur={onBlur}
    />
  );
}

export default AliasesInput;
