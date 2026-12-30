"use client";
import { useState, useEffect, useRef, useMemo } from "react";

// Save as app/[locale]/components/SetAutocomplete.tsx (crea-bea-studio)
//
// Shared "pick a set" input: a text box with a filtered, scrollable list.
// onMouseDown selection fires before the input's onBlur, so the click
// registers before the list closes. Callers pass in {label,key} pairs.
//
// The list shows EVERY matching set (it used to stop at 10, which hid
// High Gloss, Gel Pens and PLUS). After picking a set, focusing the box
// shows the full list again.

export type SetOption = { label: string; key: string };

type Props = {
  value: string;                 // selected option's key; "" = none selected
  onChange: (key: string) => void;
  options: SetOption[];
  noneLabel: string;             // shown as placeholder + as the "clear" row
  placeholder?: string;          // overrides noneLabel as the empty-input placeholder, if given
  maxSuggestions?: number;       // optional limit; default is no limit
  style?: React.CSSProperties;   // applied to the wrapping <div>, e.g. for marginBottom
};

// The most common sets come first, in this order. Every other set follows,
// grouped by type (see groupOf), largest first within each group.
// The names are the set keys from lib/guangna.ts and lib/languoSets.ts.
const TOP_SETS = [
  // Guangna Classic brush 488 to 168
  "GN.8101-488 (488 colors)",
  "GN.8101-408 (360 colors)",
  "GN.8101-366 (366 colors)",
  "GN.8101-360 (360 colors)",
  "GN.8101-288 (288 colors)",
  "GN.8101-240 (240 colors)",
  "GN.8101-168 (168 colors)",
  // Guangna High Gloss
  "GN.586-288 (288 colors)",
  "GN.586-168 (168 colors)",
  // Languo Paint 432 to 192
  "432 Set",
  "384 Set",
  "Brush 288 Set",
  "240 Set",
  "192 Set",
  // Languo Gel Pens and Plus
  "Gel 234 Set",
  "Gel 168/162 Set",
  "PLUS 144 Set",
];

const rankOf = (key: string) => {
  const i = TOP_SETS.indexOf(key);
  return i === -1 ? TOP_SETS.length : i;
};
const sizeOf = (key: string) =>
  Number(key.match(/\((\d+) colors\)/)?.[1] ?? key.match(/\d+/)?.[0] ?? 0);

// Order of the other sets. Guangna: Brush (incl. skin sets), High Gloss,
// Dual Tip (incl. Dual colors), Macaron, Metallic.
// Languo: Qimiart, Paint, Gel, Plus.
const groupOf = (key: string) => {
  if (key.startsWith("GN.")) {
    if (key.startsWith("GN.586")) return 1;
    if (/^GN\.(8109|8102|8106)/.test(key)) return 2;
    if (key.startsWith("GN.8201M")) return 3;
    if (key.startsWith("GN.8301")) return 4;
    return 0;
  }
  if (/qimiart/i.test(key)) return 0;
  if (/^gel/i.test(key)) return 2;
  if (/^plus/i.test(key)) return 3;
  return 1;
};

export default function SetAutocomplete({
  value, onChange, options, noneLabel, placeholder, maxSuggestions, style,
}: Props) {
  const [inputText, setInputText] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const blurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the displayed text in sync whenever `value` changes from
  // outside this component.
  useEffect(() => {
    const match = options.find(o => o.key === value);
    setInputText(match ? match.label : "");
  }, [value, options]);

  const suggestions = useMemo(() => {
    const q = value ? "" : inputText.trim().toLowerCase();
    const sorted = [...options].sort((a, b) => rankOf(a.key) - rankOf(b.key) || groupOf(a.key) - groupOf(b.key) || sizeOf(b.key) - sizeOf(a.key));
    const found = q
      ? sorted.filter(o => o.label.toLowerCase().includes(q) || o.key.toLowerCase().includes(q))
      : sorted;
    return found.slice(0, maxSuggestions);
  }, [value, inputText, options, maxSuggestions]);

  const selectOption = (opt: SetOption | null) => {
    if (opt) {
      setInputText(opt.label);
      onChange(opt.key);
    } else {
      setInputText("");
      onChange("");
    }
    setShowSuggestions(false);
  };

  return (
    <div style={{ position: "relative", ...style }}>
      <input
        type="text"
        value={inputText}
        onChange={e => {
          setInputText(e.target.value);
          setShowSuggestions(true);
          // Typing over a selected value clears the selection right away,
          // so old results don't linger under a half-edited set name.
          if (value) onChange("");
        }}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => { blurTimeout.current = setTimeout(() => setShowSuggestions(false), 120); }}
        placeholder={placeholder ?? noneLabel}
        style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "2px solid var(--border)", fontSize: 13, background: "white" }}
        autoComplete="off"
      />
      {showSuggestions && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 10,
          background: "white", border: "2px solid var(--border)", borderRadius: 10,
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)", maxHeight: 260, overflowY: "auto",
        }}>
          <button
            onMouseDown={() => { if (blurTimeout.current) clearTimeout(blurTimeout.current); selectOption(null); }}
            style={{
              display: "block", width: "100%", textAlign: "left", padding: "9px 14px",
              border: "none", background: "white", cursor: "pointer", fontSize: 13, fontWeight: 600,
              color: "var(--muted)", fontStyle: "italic",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--cream)")}
            onMouseLeave={e => (e.currentTarget.style.background = "white")}
          >
            {noneLabel}
          </button>
          {suggestions.map(opt => (
            <button
              key={opt.key}
              onMouseDown={() => { if (blurTimeout.current) clearTimeout(blurTimeout.current); selectOption(opt); }}
              style={{
                display: "block", width: "100%", textAlign: "left", padding: "9px 14px",
                border: "none", background: "white", cursor: "pointer", fontSize: 13, fontWeight: 600,
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--cream)")}
              onMouseLeave={e => (e.currentTarget.style.background = "white")}
            >
              {opt.label}
            </button>
          ))}
          {suggestions.length === 0 && (
            <div style={{ padding: "9px 14px", fontSize: 13, color: "var(--muted)" }}>No matches</div>
          )}
        </div>
      )}
    </div>
  );
}
