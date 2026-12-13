// Quadratische Instagram-Slides (Karussell, 1080×1080) zur Vorstellung von Pixel.
// Bilder: slides/bilder.py (Bildschirmfotos aus dist/, Heftseite aus dem PDF). Rendern: slides/rendern.sh.
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Eule, FARBE, karo, PixelFigur, textSchrift, titelSchrift } from "./Erklaervideo";
import { ADRESSE, Marke } from "./Reel";

type Slide =
  | { art: "titel" }
  | { art: "bild"; titel: string; text: string; bild: string; bildBreite?: number }
  | { art: "schluss" };

export const SLIDES: Slide[] = [
  { art: "titel" },
  {
    art: "bild",
    titel: "Erst im Raum, dann im Heft",
    text: "Zwei Arbeitshefte mit Lösungsheften und Material zum Ausdrucken: Befehlskarten, Bodenraster, Roboterspiel.",
    bild: "slides/heft.png",
  },
  {
    art: "bild",
    titel: "Sieben Lernapps",
    text: "Von Abläufen im Alltag bis zu Wiederholung, Ereignissen, Bedingungen und Zählern – in drei Lernwegen.",
    bild: "slides/regal.png",
  },
  {
    art: "bild",
    titel: "Fehler sind Lernstoff",
    text: "Pixel läuft im Takt des Programms. Geht etwas schief, markiert die App den Befehl – nie rot, nie „falsch“.",
    bild: "slides/fehler.png",
  },
  {
    art: "bild",
    titel: "Das Studio",
    text: "Eigene Projekte und kleine Spiele, angeleitet durch Auftragskarten. Als App speichern und zu Hause vorführen.",
    bild: "slides/studio.png",
  },
  {
    art: "bild",
    titel: "Für Lehrkräfte",
    text: "Kompetenzen je Kind, typische Fehlvorstellungen und die ganze Klasse auf einen Blick. Die Daten bleiben auf dem Gerät.",
    bild: "slides/klasse.png",
  },
  {
    art: "bild",
    titel: "Per QR-Code zur Übung",
    text: "Übung und Stufe einstellen, Code an die Tafel oder ins Heft – die Kinder landen direkt in der Aufgabe.",
    bild: "slides/qr.png",
    bildBreite: 700,
  },
  { art: "schluss" },
];

const Seitenzahl: React.FC<{ nr: number; hell?: boolean }> = ({ nr, hell }) => (
  <div style={{ position: "absolute", right: 56, bottom: 44, fontFamily: textSchrift, fontSize: 30, fontWeight: 700,
    color: hell ? "rgba(255,255,255,.75)" : FARBE.tinteHell }}>
    {nr} / {SLIDES.length}{nr < SLIDES.length ? "  →" : ""}
  </div>
);

const dunkel = `${karo("rgba(255,255,255,.07)", 54)}, radial-gradient(circle at 25% 20%, ${FARBE.tinteHell} 0%, ${FARBE.tinte} 65%, #22272a 100%)`;
const hell = `${karo(FARBE.karo, 40)}, ${FARBE.papier}`;

const Titel: React.FC = () => (
  <AbsoluteFill style={{ background: dunkel, padding: 90, justifyContent: "center", color: "white", fontFamily: textSchrift }}>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
      <div style={{ background: "white", borderRadius: 44, padding: "16px 26px", display: "flex" }}><Eule groesse={170} /></div>
      <PixelFigur groesse={110} />
    </div>
    <div style={{ fontFamily: titelSchrift, fontSize: 150, fontWeight: 700, lineHeight: 1, marginTop: 50 }}>Pixel</div>
    <div style={{ fontSize: 62, fontWeight: 700, lineHeight: 1.1, marginTop: 14 }}>Programmieren in der Grundschule</div>
    <div style={{ fontSize: 42, fontWeight: 700, marginTop: 34, color: FARBE.stern, lineHeight: 1.25 }}>
      Hefte, sieben Lernapps und ein Studio<br />für die Klassen 2 bis 4
    </div>
    <div style={{ fontSize: 34, marginTop: 40, opacity: 0.85 }}>kostenlos · ohne Anmeldung · auch offline</div>
    <Seitenzahl nr={1} hell />
  </AbsoluteFill>
);

const Bild: React.FC<{ s: Extract<Slide, { art: "bild" }>; nr: number }> = ({ s, nr }) => (
  <AbsoluteFill style={{ background: hell, padding: "56px 70px", fontFamily: textSchrift, color: FARBE.tinte }}>
    <Marke groesse={52} />
    <div style={{ fontFamily: titelSchrift, fontSize: 72, fontWeight: 700, lineHeight: 1.05, marginTop: 34 }}>{s.titel}</div>
    <div style={{ fontSize: 34, lineHeight: 1.35, marginTop: 16, maxWidth: 920 }}>{s.text}</div>
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 26, minHeight: 0 }}>
      <Img
        src={staticFile(s.bild)}
        style={{ maxWidth: s.bildBreite ?? 940, maxHeight: "100%", objectFit: "contain", borderRadius: 24,
          border: `4px solid ${FARBE.tinte}`, boxShadow: "0 20px 50px rgba(47,52,55,.22)", background: "white" }}
      />
    </div>
    <div style={{ height: 40 }} />
    <Seitenzahl nr={nr} />
  </AbsoluteFill>
);

const Schluss: React.FC<{ konto: string | null }> = ({ konto }) => (
  <AbsoluteFill style={{ background: dunkel, padding: 80, justifyContent: "center", alignItems: "center", textAlign: "center",
    color: "white", fontFamily: textSchrift }}>
    <div style={{ background: "white", borderRadius: 44, padding: "14px 24px", display: "flex" }}><Eule groesse={150} /></div>
    <div style={{ fontFamily: titelSchrift, fontSize: 80, fontWeight: 700, lineHeight: 1.05, marginTop: 40 }}>Überall einsetzbar</div>
    <div style={{ fontSize: 36, lineHeight: 1.4, marginTop: 26, opacity: 0.92 }}>
      Im Browser, am Whiteboard, als Datei ohne Internet,<br />in LearningView, Moodle und Logineo LMS.
    </div>
    <div style={{ fontSize: 52, fontWeight: 700, marginTop: 46, background: "rgba(255,255,255,0.16)", borderRadius: 20, padding: "14px 36px" }}>
      {ADRESSE}
    </div>
    {konto && <div style={{ fontSize: 38, fontWeight: 700, marginTop: 28, color: FARBE.stern }}>{konto}</div>}
    <Seitenzahl nr={SLIDES.length} hell />
  </AbsoluteFill>
);

export const InstaSlide: React.FC<{ nr: number; konto?: string | null }> = ({ nr, konto }) => {
  const s = SLIDES[nr - 1];
  if (s.art === "titel") return <Titel />;
  if (s.art === "schluss") return <Schluss konto={konto ?? null} />;
  return <Bild s={s} nr={nr} />;
};
