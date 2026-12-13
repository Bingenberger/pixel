import React from "react";
import { Composition, Still } from "remotion";
import { Erklaervideo, type Plan } from "./Erklaervideo";
import { Grafik } from "./Grafik";
import { alle } from "./plaene/alle";
import { Reel, type ReelPlan } from "./Reel";
import { alle as alleReels } from "./reels/alle";
import { InstaSlide, SLIDES } from "./Slides";

const reels = alleReels as unknown as ReelPlan[];
// Das Instagram-Konto kommt beim Rendern aus docs/video/lokal.json (--props), nicht aus dem Repository.

// Vorschau der Grafik-Szenen ohne Aufnahme und Ton (npx remotion still src/index.ts grafik-k6-moodle …)
const GRAFIKEN = ["k6-learningview", "k6-moodle"];
const VorschauGrafik: React.FC<{ id: string }> = ({ id }) => <Grafik szene={{ id, ton: null, dauer: 360, untertitel: [] }} />;

// Die Liste schreibt vorbereiten.mjs; jedes vorbereitete Video erscheint hier von selbst.
const plaene = alle as unknown as Plan[];

export const Root: React.FC = () => (
  <>
    {plaene.map((plan) => (
      <Composition
        key={plan.name}
        id={`video-${plan.name}`}
        component={Erklaervideo}
        durationInFrames={plan.dauer}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ plan }}
      />
    ))}
    {reels.flatMap((plan) =>
      [true, false].map((mitMusik) => (
        <Composition
          key={`${plan.name}-${mitMusik}`}
          id={`reel-${plan.name}${mitMusik ? "" : "-ohne-musik"}`}
          component={Reel}
          durationInFrames={plan.dauer}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ plan, mitMusik, konto: null as string | null }}
        />
      )),
    )}
    {SLIDES.map((_, i) => (
      <Still key={`slide-${i + 1}`} id={`slide-${i + 1}`} component={InstaSlide} width={1080} height={1080}
        defaultProps={{ nr: i + 1, konto: null as string | null }} />
    ))}
    {GRAFIKEN.map((id) => (
      <Composition key={id} id={`grafik-${id}`} component={VorschauGrafik} durationInFrames={360} fps={30} width={1920} height={1080}
        defaultProps={{ id }} />
    ))}
  </>
);
