import React, { useEffect, useMemo, useState } from "react";

/**
 * Searchable selector that accepts existing values or a new value.
 * New track/topic names are persisted with the content record on Save.
 */
export default function CreatableCombobox({
  label,
  value = "",
  options = [],
  onChange,
  placeholder = "Search or create…",
  disabled = false,
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  useEffect(() => setQuery(value || ""), [value]);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return options.filter((option) =>
      String(option).toLocaleLowerCase().includes(term)
    );
  }, [options, query]);

  const exactMatch = options.find(
    (option) => String(option).toLocaleLowerCase() === query.trim().toLocaleLowerCase()
  );

  const choose = (option) => {
    onChange?.(option);
    setQuery(option);
    setOpen(false);
  };

  const create = () => {
    const next = query.trim().replace(/\s+/g, " ");
    if (!next) return;
    choose(exactMatch || next);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (filtered.length === 1 && filtered[0].toLocaleLowerCase() === query.trim().toLocaleLowerCase()) {
        choose(filtered[0]);
      } else if (!exactMatch && query.trim()) {
        create();
      } else if (exactMatch) {
        choose(exactMatch);
      }
    }
    if (event.key === "Escape") setOpen(false);
  };

  return (
    <div className="relative w-full">
      <div className={`flex min-h-[42px] items-center gap-2 rounded-xl border bg-white px-3 transition dark:bg-slate-950 ${open ? "border-emerald-500 ring-4 ring-emerald-500/10" : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 shrink-0 text-slate-400">
          <circle cx="8.8" cy="8.8" r="5.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="m13.2 13.2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          aria-label={label}
          aria-expanded={open}
          aria-autocomplete="list"
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            if (!event.target.value) onChange?.("");
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => window.setTimeout(() => setOpen(false), 140)}
          className="min-w-0 flex-1 bg-transparent py-2 text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-slate-100"
        />
        {query && !disabled && (
          <button type="button" aria-label={`Clear ${label}`} onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); onChange?.(""); setOpen(true); }} className="rounded-md px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">×</button>
        )}
        <span aria-hidden="true" className="text-xs text-slate-400">⌄</span>
      </div>

      {open && !disabled && (
        <div className="absolute left-0 right-0 z-[120] mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900">
          {filtered.length > 0 ? (
            <div className="space-y-0.5">
              {filtered.map((option) => (
                <button
                  type="button"
                  key={option}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-slate-100 dark:hover:bg-slate-800 ${value === option ? "bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" : "text-slate-700 dark:text-slate-200"}`}
                >
                  <span className="truncate">{option}</span>
                  {value === option && <span className="text-xs text-emerald-600">Selected</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="px-3 py-2 text-xs text-slate-500">No matching {label?.toLowerCase() || "options"}.</p>
          )}
          {query.trim() && !exactMatch && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={create}
              className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-100 text-sm dark:bg-emerald-900">+</span>
              <span>Create “{query.trim().replace(/\s+/g, " ")}”</span>
            </button>
          )}
          {options.length === 0 && !query.trim() && (
            <p className="px-3 py-2 text-xs text-slate-500">No existing options yet. Type a name to create one.</p>
          )}
        </div>
      )}
    </div>
  );
}
