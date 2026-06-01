'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export type EntSelectOption = {
  value: string;
  label: string;
};

type EntSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: EntSelectOption[];
  'aria-label': string;
  className?: string;
  fullWidth?: boolean;
  disabled?: boolean;
};

export function EntSelect({
  value,
  onChange,
  options,
  'aria-label': ariaLabel,
  className = '',
  fullWidth = false,
  disabled = false,
}: EntSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`ent-select-menu${fullWidth ? ' ent-select-menu--full' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        className="ent-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span className="ent-select-trigger-label">{selected?.label ?? 'Select…'}</span>
        <ChevronDown size={14} className={open ? 'ent-select-chevron is-open' : 'ent-select-chevron'} aria-hidden />
      </button>

      {open && (
        <ul className="ent-select-dropdown" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value || '__empty'} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`ent-select-option${isSelected ? ' is-selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  {isSelected ? (
                    <Check size={14} className="ent-select-option-check" aria-hidden />
                  ) : (
                    <span className="ent-select-option-check" aria-hidden />
                  )}
                  <span>{opt.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
