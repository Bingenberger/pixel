// Instagram-Reel im Hochformat (1080×1920): Schlagzeile oben, App-Aufnahme (4:5) in der Mitte, Abspann
// mit Eule, Adresse und – falls in lokal.json angegeben – Konto. Schnitte und Puls fallen auf Schläge der
// Musik (reels/vorbereiten.mjs). Aufbau wie bei den Reels des Grundschul-Wörterbuchs.
import React from "react";
import {
  AbsoluteFill,
  Audio,
  Freeze,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Eule, FARBE, karo, PixelFigur, textSchrift, titelSchrift } from "./Erklaervideo";

export const ADRESSE = "bingenberger.github.io/pixel";

const KARTE = { x: 100, y: 600, b: 880, h: 1100 }; // 4:5

type Ausschnitt = { x: number; y: number; b: number; h: number };
type Clip = {
  video: string;
  quelle: { b: number; h: number };
  von: number;
  ab: number;
  laenge: number;
  tempo: number;
  ausschnitt: Ausschnitt;
  zeile: string | null;
};
export type ReelPlan = {
  name: string;
  schlagzeile: string;
  musik: string;
  musikAb: number;
  dauer: number;
  schlaege: number[];
  clips: Clip[];
  abspann: { ab: number; laenge: number };
};

const hintergrund = `${karo("rgba(255,255,255,.07)", 54)}, linear-gradient(170deg, ${FARBE.tinteHell} 0%, ${FARBE.tinte} 100%)`;

export const Marke: React.FC<{ groesse: number; hell?: boolean }> = ({ groesse, hell }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: groesse * 0.25, fontFamily: titelSchrift,
    fontSize: groesse * 0.6, fontWeight: 700, color: hell ? "white" : FARBE.tinte, lineHeight: 1 }}>
    <Eule groesse={groesse * 1.1} />
    Pixel
    <span style={{ fontWeight: 400, opacity: 0.8, fontSize: groesse * 0.42 }}>Programmieren in der Grundschule</span>
  </span>
);

// Leichtes Pochen im Takt (für die Karte)
function puls(frame: number, schlaege: number[]): number {
  const letzter = [...schlaege].reverse().find((s) => s <= frame);
  if (letzter == null) return 0;
  return Math.max(0, 1 - (frame - letzter) / 8);
}

const ClipBild: React.FC<{ clip: Clip }> = ({ clip }) => {
  const frame = useCurrentFrame();
  const a = clip.ausschnitt;
  const k = KARTE.b / a.b;
  return (
    <div style={{ width: KARTE.b, height: KARTE.h, overflow: "hidden", position: "relative", background: FARBE.papier }}>
      <div style={{ position: "absolute", left: -a.x * k, top: -a.y * k, width: clip.quelle.b * k, height: clip.quelle.h * k }}>
        <Freeze frame={Math.round(frame * clip.tempo)}>
          <OffthreadVideo src={staticFile(clip.video)} trimBefore={clip.von} muted style={{ width: "100%", height: "100%" }} />
        </Freeze>
      </div>
    </div>
  );
};

const Zeile: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  return (
    <div style={{ position: "absolute", top: 455, width: "100%", display: "flex", justifyContent: "center",
      transform: `scale(${0.7 + 0.3 * s})`, opacity: s }}>
      <div style={{ background: FARBE.stern, color: FARBE.tinte, fontSize: 54, fontWeight: 700, padding: "14px 36px",
        borderRadius: 20, maxWidth: 960, textAlign: "center", lineHeight: 1.15, boxShadow: "0 10px 30px rgba(0,0,0,.25)" }}>
        {text}
      </div>
    </div>
  );
};

const Abspann: React.FC<{ konto: string | null }> = ({ konto }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 12 } });
  const text = spring({ frame: frame - 8, fps, config: { damping: 14 } });
  const lauf = interpolate(frame, [10, 40], [-260, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: hintergrund, justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
      <div style={{ transform: `scale(${logo})`, background: "white", borderRadius: 60, padding: "24px 40px", display: "flex",
        alignItems: "flex-end", gap: 10 }}>
        <Eule groesse={240} />
        <PixelFigur groesse={110} laeuft={frame < 40} style={{ transform: `translateX(${lauf}px)`, marginBottom: 8 }} />
      </div>
      <div style={{ opacity: text, transform: `translateY(${(1 - text) * 40}px)`, color: "white", textAlign: "center", marginTop: 50 }}>
        <div style={{ fontFamily: titelSchrift, fontSize: 110, fontWeight: 700, lineHeight: 1.0 }}>Pixel</div>
        <div style={{ fontSize: 50, fontWeight: 700, marginTop: 10 }}>Programmieren in der Grundschule</div>
        <div style={{ fontSize: 42, fontWeight: 700, margin: "26px 0 44px", color: FARBE.stern }}>kostenlos · ohne Anmeldung · auch offline</div>
        <div style={{ fontSize: 56, fontWeight: 700, background: "rgba(255,255,255,0.16)", borderRadius: 20, padding: "16px 40px" }}>{ADRESSE}</div>
        {konto && <div style={{ fontSize: 46, fontWeight: 700, marginTop: 34, opacity: 0.9 }}>{konto}</div>}
      </div>
    </AbsoluteFill>
  );
};

export const Reel: React.FC<{ plan: ReelPlan; mitMusik: boolean; konto?: string | null }> = ({ plan, mitMusik, konto }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kopf = spring({ frame, fps, config: { damping: 13, stiffness: 160 } });
  const p = puls(frame, plan.schlaege);
  const ausblenden = interpolate(frame, [plan.dauer - fps * 1.5, plan.dauer - 1], [1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: textSchrift, background: hintergrund }}>
      {mitMusik && <Audio src={staticFile(plan.musik)} trimBefore={plan.musikAb} volume={() => 0.9 * ausblenden} />}

      <div style={{ position: "absolute", top: 110, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ background: "white", borderRadius: 999, padding: "12px 38px", boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>
          <Marke groesse={66} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 245, width: "100%", padding: "0 70px", boxSizing: "border-box",
        textAlign: "center", color: "white", fontFamily: titelSchrift, fontSize: 84, fontWeight: 700, lineHeight: 1.05,
        transform: `translateY(${(1 - kopf) * -40}px)`, opacity: kopf, textShadow: "0 4px 18px rgba(0,0,0,0.25)" }}>
        {plan.schlagzeile}
      </div>

      <div style={{ position: "absolute", left: KARTE.x, top: KARTE.y + 40, borderRadius: 36, overflow: "hidden",
        boxShadow: "0 30px 70px rgba(0,0,0,0.4)", border: `6px solid rgba(230,167,0,${0.55 + 0.45 * p})`,
        transform: `scale(${1 + 0.012 * p})` }}>
        {plan.clips.map((c, i) => (
          <Sequence key={i} from={c.ab} durationInFrames={c.laenge} layout="none">
            <ClipBild clip={c} />
          </Sequence>
        ))}
      </div>
      {plan.clips.map((c, i) =>
        c.zeile ? (
          <Sequence key={`z${i}`} from={c.ab} durationInFrames={c.laenge} layout="none">
            <Zeile text={c.zeile} />
          </Sequence>
        ) : null,
      )}

      <Sequence from={plan.abspann.ab}>
        <Abspann konto={konto ?? null} />
      </Sequence>
    </AbsoluteFill>
  );
};
