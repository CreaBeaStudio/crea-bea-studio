"use client";

import { useState } from "react";
import Image from "next/image";

type Props = { beforeImage: string; afterImage: string; beforeLabel: string; afterLabel: string };

export default function HomeSlider({ beforeImage, afterImage, beforeLabel, afterLabel }: Props) {
  const [pos, setPos] = useState(50);
  const label = { position: "absolute" as const, top: 10, background: "rgba(0,0,0,0.6)", color: "white", borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 700 };

  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "0.58", borderRadius: 14, overflow: "hidden", background: "white" }}>
      <Image src={afterImage} alt={afterLabel} fill sizes="(max-width: 768px) 90vw, 380px" style={{ objectFit: "cover" }} />
      <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={beforeImage} alt={beforeLabel} fill sizes="(max-width: 768px) 90vw, 380px" style={{ objectFit: "cover" }} />
      </div>
      <span style={{ ...label, left: 10 }}>{beforeLabel}</span>
      <span style={{ ...label, right: 10 }}>{afterLabel}</span>

      {/* pink line and button */}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: `${pos}%`, width: 4, marginLeft: -2, background: "var(--pink)" }}>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 52, height: 52, borderRadius: "50%", background: "var(--pink)", border: "3px solid white", boxShadow: "0 4px 14px rgba(0,0,0,0.3)", color: "white", fontSize: 22, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>
          ↔
        </div>
      </div>

      {/* invisible control: works with mouse, touch and keyboard */}
      <input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))}
        aria-label={`${beforeLabel} / ${afterLabel}`}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", margin: 0, opacity: 0, cursor: "ew-resize", touchAction: "pan-y" }} />
    </div>
  );
}
