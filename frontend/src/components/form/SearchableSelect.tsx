"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
}

interface SearchableSelectProps<T extends string | number> {
  label: string;
  placeholder: string;
  options: SelectOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  onFocusField?: () => void;
  disabled?: boolean;
  disabledHint?: string;
  loading?: boolean;
  autoSelected?: boolean;
  error?: string;
  searchable?: boolean;
  emptyMessage?: string;
}

export function SearchableSelect<T extends string | number>({
  label,
  placeholder,
  options,
  value,
  onChange,
  onFocusField,
  disabled = false,
  disabledHint,
  loading = false,
  autoSelected = false,
  error,
  searchable = true,
  emptyMessage = "No matching options",
}: SearchableSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const controlId = useId();
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (open && searchable) {
      searchInputRef.current?.focus();
    }
  }, [open, searchable]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  const displayText = selectedOption
    ? selectedOption.label
    : value !== null
      ? String(value)
      : placeholder;

  const handleToggle = () => {
    if (disabled) return;
    onFocusField?.();
    setOpen((prev) => {
      if (prev) setQuery("");
      return !prev;
    });
  };

  return (
    <div ref={containerRef} className="relative flex flex-col">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={controlId} className="text-xs font-medium tracking-wide text-[#111111]">
          {label}
        </label>
        {autoSelected && value !== null && (
          <span className="text-[10px] font-medium tracking-wide text-[#38852D]">
            Auto-selected
          </span>
        )}
      </div>

      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={handleToggle}
        className={`flex h-10 w-full items-center justify-between border px-3 text-left text-sm transition-colors ${
          disabled
            ? "cursor-not-allowed border-[#EBEBEB] bg-[#FAFAFA] text-[#A3A3A3]"
            : error
              ? "border-[#B91C1C] bg-[#FFFFFF] text-[#111111]"
              : open
                ? "border-[#111111] bg-[#FFFFFF] text-[#111111]"
                : "border-[#D9D9D9] bg-[#FFFFFF] text-[#111111] hover:border-[#111111]"
        }`}
      >
        <span
          className={`truncate ${
            value !== null && !disabled ? "font-medium text-[#111111]" : "text-[#888888]"
          }`}
        >
          {loading && !value ? "Loading options…" : displayText}
        </span>

        <span className="ml-2 flex shrink-0 items-center gap-1">
          {value !== null && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label={`Clear ${label}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
                setOpen(false);
                setQuery("");
              }}
              className="p-0.5 text-[#888888] hover:text-[#111111]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[#777777] transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </span>
      </button>

      {disabled && disabledHint && (
        <p className="mt-1 text-[11px] text-[#888888]">{disabledHint}</p>
      )}
      {error && <p className="mt-1 text-[11px] text-[#B91C1C]">{error}</p>}

      {open && !disabled && (
        <div className="absolute top-[calc(100%+2px)] left-0 z-40 w-full border border-[#111111] bg-[#FFFFFF] shadow-sm">
          {searchable && (
            <div className="flex items-center border-b border-[#EBEBEB] px-2.5 py-2">
              <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-[#888888]" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter ${label.toLowerCase()}…`}
                aria-label={`Search ${label}`}
                className="w-full bg-transparent text-xs text-[#111111] placeholder:text-[#999999] focus:outline-none"
              />
            </div>
          )}

          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="max-h-52 overflow-y-auto py-1"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-[#888888]">{emptyMessage}</li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li
                    key={String(opt.value)}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex cursor-pointer items-center justify-between px-3 py-2 text-xs transition-colors ${
                      isSelected
                        ? "bg-[#111111] font-medium text-[#FFFFFF]"
                        : "text-[#111111] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
