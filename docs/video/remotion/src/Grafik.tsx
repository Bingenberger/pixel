// Grafik-Szenen ohne Aufnahme: Pixel in LearningView und in Moodle/Logineo LMS.
// Bewusst schematisch (Schrittkarten, keine nachgebaute Oberfläche der Plattformen);
// Inhalte wie im Lehrerhandbuch, Kapitel „Einsatz in LearningView und Moodle“.
import React from "react";
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { type Block, Eule, FARBE, karo, textSchrift, titelSchrift, Untertitelzeile } from "./Erklaervideo";

type Schritt = { titel: string; text: React.ReactNode; zeichen: React.ReactNode };

const Datei: React.FC<{ endung: string; farbe: string }> = ({ endung, farbe }) => (
  <svg viewBox="0 0 64 80" style={{ height: 96 }}>
    <path d="M6 4h36l16 16v54a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="white" stroke={FARBE.tinte} strokeWidth={3.5} />
    <path d="M42 4v16h16" fill="none" stroke={FARBE.tinte} strokeWidth={3.5} />
    <rect x={0} y={40} width={64} height={24} rx={4} fill={farbe} />
    <text x={32} y={57} textAnchor="middle" fontSize={15} fontWeight={700} fill="white" fontFamily={textSchrift}>{endung}</text>
  </svg>
);

const Symbol: React.FC<{ d: string }> = ({ d }) => (
  <svg viewBox="0 0 24 24" style={{ height: 84 }} fill="none" stroke={FARBE.tinte} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const REGLER = "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4";
const TABELLE = "M3 4h18v16H3zM3 9h18M3 14h18M9 4v16";
const HAKEN = "M4 12l5 5L20 6";
const KURS = "M12 15V4M7 9l5-5 5 5M4 15v5h16v-5"; // Hochladen

const b: React.CSSProperties = { fontWeight: 700 };

// Als Funktion: Erklaervideo.tsx und Grafik.tsx importieren einander, FARBE steht erst beim Rendern fest.
const inhalte = (): Record<string, { titel: string; unter: string; schritte: Schritt[] }> => ({
  "k6-learningview": {
    titel: "Pixel in LearningView",
    unter: "eine App = eine Aufgabe",
    schritte: [
      { titel: "HTML-Datei laden", zeichen: <Datei endung="HTML" farbe={FARBE.block} />, text: <>Übersichtsseite oder Kursbaukasten</> },
      { titel: "Aufgabe anlegen", zeichen: <Symbol d={KURS} />, text: <>Datei hochladen, Abgabeform <span style={b}>„keine“</span></> },
      { titel: "Einstellen", zeichen: <Symbol d={REGLER} />, text: <>Lernweg, Stufe und Übungen in den Einstellungen der Aufgabe</> },
      { titel: "Überblick", zeichen: <Symbol d={TABELLE} />, text: <>Klassenübersicht: Einstufung je Kind, im Studio der Bausteine-Nachweis</> },
    ],
  },
  "k6-moodle": {
    titel: "Pixel in Moodle und Logineo LMS",
    unter: "jede App als SCORM-Paket",
    schritte: [
      { titel: "SCORM-Paket laden", zeichen: <Datei endung="ZIP" farbe={FARBE.lila} />, text: <>Übersichtsseite oder Kursbaukasten</> },
      { titel: "Lernpaket anlegen", zeichen: <Symbol d={KURS} />, text: <>ZIP-Datei als Lernpaket in den Kurs laden</> },
      { titel: "Abschluss", zeichen: <Symbol d={HAKEN} />, text: <>Bewertung <span style={b}>„höchste Bewertung“</span>, Abschluss <span style={b}>„Status: abgeschlossen“</span></> },
      { titel: "Gespeichert", zeichen: <Symbol d={TABELLE} />, text: <>Stufen, Sterne, Fehlvorstellungen, Bausteine-Nachweis</> },
    ],
  },
});

export const Grafik: React.FC<{ szene: Block }> = ({ szene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inhalt = inhalte()[szene.id];
  if (!inhalt) throw new Error(`Grafik ${szene.id}: kein Inhalt in Grafik.tsx`);
  const n = inhalt.schritte.length;
  // Karten nacheinander einblenden, verteilt über die ersten drei Viertel der Szene
  const abstand = Math.max(12, Math.floor((szene.dauer * 0.75) / n));
  const kopf = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 18 });
  return (
    <AbsoluteFill style={{ background: `${karo(FARBE.karo, 40)}, ${FARBE.papier}`, fontFamily: textSchrift, color: FARBE.tinte }}>
      <div style={{ position: "absolute", left: 120, top: 90, display: "flex", alignItems: "center", gap: 36, opacity: kopf, transform: `translateY(${(1 - kopf) * 20}px)` }}>
        <Eule groesse={130} />
        <div>
          <div style={{ fontFamily: titelSchrift, fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>{inhalt.titel}</div>
          <div style={{ fontSize: 42, marginTop: 8, color: FARBE.tinteHell }}>{inhalt.unter}</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 330, display: "flex", gap: 34 }}>
        {inhalt.schritte.map((s, i) => {
          const k = spring({ frame: frame - 10 - i * abstand, fps, config: { damping: 200 }, durationInFrames: 18 });
          const aktiv = frame >= 10 + i * abstand && (i === n - 1 || frame < 10 + (i + 1) * abstand);
          return (
            <div key={i} style={{
              flex: 1, background: "white", borderRadius: 28, padding: "34px 30px 38px", minHeight: 430,
              border: `5px solid ${aktiv ? FARBE.stern : FARBE.tinte}`,
              boxShadow: aktiv ? "0 18px 40px rgba(0,0,0,.18)" : "0 8px 20px rgba(0,0,0,.08)",
              opacity: k, transform: `translateY(${(1 - k) * 40}px)`,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ width: 70, height: 70, borderRadius: 35, background: FARBE.tinte, color: "white", fontSize: 40, fontWeight: 700,
                  display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
                {s.zeichen}
              </div>
              <div style={{ fontSize: 46, fontWeight: 700, marginTop: 26, lineHeight: 1.1 }}>{s.titel}</div>
              <div style={{ fontSize: 36, marginTop: 16, lineHeight: 1.3 }}>{s.text}</div>
            </div>
          );
        })}
      </div>
      {szene.ton && <Sequence from={Math.round(0.4 * 30)}><Audio src={staticFile(szene.ton)} /></Sequence>}
      <Untertitelzeile zeilen={szene.untertitel} />
    </AbsoluteFill>
  );
};
