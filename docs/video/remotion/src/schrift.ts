// Andika – dieselbe Schrift wie in den Apps und Heften (assets/fonts, von vorbereiten.mjs nach public/pixel kopiert).
// Ohne Netz: kein Google-Fonts-Abruf beim Rendern.
import { continueRender, delayRender, staticFile } from "remotion";

export const SCHRIFT = "Andika Pixel";

if (typeof document !== "undefined") {
  const warten = delayRender("Andika laden");
  Promise.all(
    [
      ["400", "pixel/andika-400.woff2"],
      ["700", "pixel/andika-700.woff2"],
    ].map(([gewicht, datei]) =>
      new FontFace(SCHRIFT, `url(${staticFile(datei)}) format("woff2")`, { weight: gewicht }).load().then((f) => document.fonts.add(f)),
    ),
  )
    .then(() => continueRender(warten))
    .catch((e) => {
      console.error(e);
      continueRender(warten);
    });
}
