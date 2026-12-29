"use client";

// Save this file as app/[locale]/components/WithdrawalConsent.tsx
//
// Required checkbox next to every paid button: the customer agrees to
// immediate delivery and acknowledges losing the 14-day right of withdrawal.

import { useTranslations } from "next-intl";

export default function WithdrawalConsent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const t = useTranslations("consent");
  return (
    <label style={{ display: "flex", alignItems: "flex-start", gap: 8, flexBasis: "100%", margin: "8px 0 12px", fontSize: 13, lineHeight: 1.5, textAlign: "left", color: "var(--ink)", cursor: "pointer" }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3, flexShrink: 0 }} />
      <span>{t("withdrawal")}</span>
    </label>
  );
}
