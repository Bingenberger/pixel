// Baut aus einem Reel-Plan (reels/plaene/<name>.json) den Zeitplan für Remotion
// (remotion/src/reels/<name>.json). Die Szenen stammen aus einer Aufnahme
// (ausgabe/<video>/aufnahme.mp4 + szenen.json), meist der Hochformat-Aufnahme pixel-reels;
// Schnitte fallen auf Schläge der Musik. Übernommen aus den Reels des Grundschul-Wörterbuchs.
//
//   node reels/vorbereiten.mjs 1-pixel-zum-stern
//
// Plan:
// { "schlagzeile": "…", "musik": "datei.mp3", "musikAb": 0, "takt": { "bpm": 100, "erster": 0.58 } (optional),
//   "clips": [{ "video": "pixel-reels", "szene": "r1-legen", "von": 0, "bis": null,
//               "tempo": 1.5, "zeile": "…", "ausschnitt": null | "ganz" | {x,y,b} }] }
// Wartezeiten, die die Aufnahme als „schnitt“ markiert hat, werden übersprungen.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { auf_schlag, ausschnitt } from "./schnitt.mjs";

const FPS = 30;
const ABSPANN = 3.5; // Sekunden
const HIER = dirname(fileURLToPath(import.meta.url));
const VIDEOS = join(HIER, "..");
const REMOTION = join(VIDEOS, "remotion");
const f = (s) => Math.round(s * FPS);

const name = process.argv[2];
if (!name) throw new Error("Aufruf: node reels/vorbereiten.mjs <name>, z. B. 1-pixel-zum-stern");
const plan = JSON.parse(readFileSync(join(HIER, "plaene", `${name}.json`), "utf8"));

// Musik und Takt
const musikQuelle = join(HIER, "musik", plan.musik);
if (!existsSync(musikQuelle)) throw new Error(`Musik fehlt: ${musikQuelle} (nicht im Repository, siehe README)`);
const musikDauer = parseFloat(
  String(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", musikQuelle])),
);
const takt = plan.takt ?? JSON.parse(
  String(execFileSync("uv", ["run", "--project", VIDEOS, "python", join(HIER, "takt.py"), musikQuelle])),
);
const musikAb = plan.musikAb ?? 0;
const periode = 60 / takt.bpm;

// Aufnahmen bereitstellen
const aufnahmen = {};
function aufnahme(video) {
  const ordner = join(VIDEOS, "ausgabe", video);
  if (!existsSync(join(ordner, "aufnahme.mp4"))) {
    throw new Error(`Aufnahme fehlt: ${video} – erst aufnahme/reels_pixel.py (bzw. video_pixel.py) ausführen`);
  }
  if (!aufnahmen[video]) {
    const geraet = JSON.parse(readFileSync(join(ordner, "geraet.json"), "utf8"));
    aufnahmen[video] = { szenen: JSON.parse(readFileSync(join(ordner, "szenen.json"), "utf8")), quelle: { b: geraet.breite, h: geraet.hoehe } };
    const ziel = join(REMOTION, "public", video, "aufnahme.mp4");
    mkdirSync(dirname(ziel), { recursive: true });
    copyFileSync(join(ordner, "aufnahme.mp4"), ziel);
  }
  return aufnahmen[video];
}

function bildausschnitt(angabe, szene, quelle) {
  if (angabe === "ganz") return ausschnitt(null, quelle);
  if (angabe) return { x: angabe.x, y: angabe.y, b: angabe.b, h: Math.round(angabe.b * 1.25) };
  return ausschnitt(szene.zoom ?? null, quelle);
}

let t = 0;
const clips = plan.clips.map((c) => {
  const { szenen, quelle } = aufnahme(c.video);
  const szene = szenen.find((s) => s.id === c.szene);
  if (!szene) throw new Error(`Szene „${c.szene}“ gibt es in ${c.video} nicht`);
  // Ohne eigenes „von“ beginnt der Clip hinter einer markierten Wartezeit am Szenenanfang
  const vonSzene = c.von ?? (szene.schnitt ? szene.schnitt.bis - szene.start : 0);
  const von = szene.start + vonSzene;
  const bis = c.bis != null ? szene.start + c.bis : szene.ende;
  if (bis <= von) throw new Error(`${c.video}/${c.szene}: „bis“ liegt vor „von“`);
  if (szene.schnitt && szene.schnitt.ab > von + 0.01 && szene.schnitt.ab < bis) {
    throw new Error(`${c.video}/${c.szene}: Wartezeit mitten im Clip – „von“ hinter ${(szene.schnitt.bis - szene.start).toFixed(1)} s legen`);
  }
  let ende = auf_schlag(t + (bis - von) / (c.tempo ?? 1), takt, musikAb);
  if (ende <= t + periode / 2) ende = auf_schlag(t + periode, takt, musikAb);
  const clip = {
    video: `${c.video}/aufnahme.mp4`,
    quelle,
    von: f(von),
    ab: f(t),
    laenge: f(ende) - f(t),
    tempo: Math.round(((bis - von) / (ende - t)) * 1000) / 1000,
    ausschnitt: bildausschnitt(c.ausschnitt, szene, quelle),
    zeile: c.zeile ?? null,
  };
  t = ende;
  return clip;
});
const abspannEnde = auf_schlag(t + ABSPANN, takt, musikAb);
const dauer = f(abspannEnde);

if (musikAb + abspannEnde > musikDauer) {
  throw new Error(`Musik zu kurz: ${musikDauer.toFixed(1)} s ab ${musikAb} s, Reel braucht ${abspannEnde.toFixed(1)} s`);
}

const schlaege = [];
for (let s = auf_schlag(0, takt, musikAb); s < abspannEnde; s += periode) schlaege.push(f(s));

const reel = {
  name,
  schlagzeile: plan.schlagzeile,
  musik: `reels/musik/${plan.musik}`,
  musikAb: f(musikAb),
  dauer,
  takt,
  schlaege,
  clips,
  abspann: { ab: f(t), laenge: dauer - f(t) },
};

mkdirSync(join(REMOTION, "public", "reels", "musik"), { recursive: true });
copyFileSync(musikQuelle, join(REMOTION, "public", "reels", "musik", plan.musik));
const ordner = join(REMOTION, "src", "reels");
mkdirSync(ordner, { recursive: true });
writeFileSync(join(ordner, `${name}.json`), JSON.stringify(reel, null, 2) + "\n");
const alle = readdirSync(ordner).filter((d) => d.endsWith(".json")).sort();
writeFileSync(
  join(ordner, "alle.ts"),
  "// Erzeugt von reels/vorbereiten.mjs – nicht von Hand ändern.\n" +
    alle.map((d, i) => `import r${i} from "./${d}";\n`).join("") +
    `export const alle = [${alle.map((_, i) => `r${i}`).join(", ")}];\n`,
);

const sekunden = dauer / FPS;
const hinweis = sekunden < 20 || sekunden > 35 ? " – außerhalb von 20–35 s!" : "";
console.log(`${name}: ${sekunden.toFixed(1)} s, ${clips.length} Clips, ${takt.bpm} BPM${hinweis}`);
