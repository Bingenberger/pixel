# Erklärvideo, Reels und Slides

Ein Video (etwa 8 Minuten) stellt Pixel vor: Übersichtsseite, Bedienung einer App, die Lernapps,
das Studio, den Bereich für Lehrkräfte und die Wege in die Klasse (Browser, HTML-Datei, Link und
QR-Code, Kursbaukasten, LearningView, Moodle, Hefte, Handbuch). Aufbau wie bei den Erklärvideos des
Grundschulwörterbuchs: Playwright nimmt auf, VoiceStudio spricht, Remotion schneidet.

Im Repository liegen nur Skripte und Texte. Aufnahme, Ton und fertiges Video bleiben lokal
(`ausgabe/`, `remotion/public/`, `fertig/` sind in `.gitignore`).

## Ablauf

```bash
python3 build.py --all --scorm --hefte --handbuch          # dist/ aktuell (wird aufgenommen)
cd docs/video
uv sync
(cd remotion && npm ci)

uv run --project . python aufnahme/video_pixel.py          # → ausgabe/pixel-erklaervideo/
PROBE=1 uv run --project . python aufnahme/video_pixel.py  # zusätzlich je Szene ein Standbild in probe/
./fertigstellen.sh                                         # Ton → Zeitplan → fertig/pixel-erklaervideo.mp4
```

`fertigstellen.sh` erzeugt außerdem `fertig/pixel-erklaervideo.vtt` (Untertitel) und
`fertig/pixel-erklaervideo-kapitel.txt` (Kapitelmarken, z. B. für die Videobeschreibung).
Ohne Ton schätzt `node remotion/vorbereiten.mjs pixel-erklaervideo` die Sprechdauer; so lässt sich
der Schnitt in `npx remotion studio` vorab ansehen.

## Dateien

| Datei | Inhalt |
|---|---|
| `sprecher/pixel-erklaervideo.json` | Sprechertext: Intro, Kapitel, ein Text je Szene, Grafik-Szenen, Outro |
| `aufnahme/video_pixel.py` | Aufnahme der Szenen (Szenen-IDs wie im Sprechertext) |
| `aufnahme/werkzeug.py` | Aufnahme-Werkzeug: `dist/` unter der Pages-Adresse (lokal ausgeliefert), Zeiger, Zoom, Schnitt, Einblendung einer Heftseite |
| `aufnahme/lernstand.js` | spielt vor Kapitel 5 Runden für vier ausgedachte Kinder (mit typischen Fehlern) |
| `sprecher/sprechen.py` | Vertonung mit VoiceStudio (Stimme „Erklaerstimme abgen“), Prüfung auf Rauschen und Tonhöhe |
| `remotion/vorbereiten.mjs` | Zeitplan aus Aufnahme und Tonspuren, Untertitel, Kapitelmarken |
| `remotion/src/Erklaervideo.tsx` | Titelkarten, Kapitelkarten, Bildschirmszenen mit Zoom, Heftseite, Fortschritt |
| `remotion/src/Grafik.tsx` | Schrittkarten für LearningView und Moodle (keine Aufnahme fremder Plattformen) |
| `remotion/src/Reel.tsx`, `remotion/src/Slides.tsx` | Instagram-Reels und -Slides |
| `aufnahme/reels_pixel.py`, `reels/`, `slides/` | Aufnahme, Pläne und Skripte für Reels und Slides |

## Hinweise

- Texte ändern: `sprecher/pixel-erklaervideo.json` bearbeiten, die betroffene Tonspur in
  `remotion/public/pixel-erklaervideo/ton/` löschen, `./fertigstellen.sh` erneut aufrufen.
  Einzelne Abschnitte neu sprechen: `uv run --project . python sprecher/sprechen.py pixel-erklaervideo --nur k2-legen`.
- Aussprache (z. B. „SCORM“, „QR-Code“, die Adresse) steht in `AUSSPRACHE` in `sprecher/sprechen.py`.
- Die Tonhöhenprüfung braucht `sprecher/referenz/grundton.json` (lokal, nicht im Repository; wie in abgen).
- Der Aufnahme-Browser hat keine Sprachausgabe; `werkzeug.py` meldet ihm eine stumme deutsche Stimme,
  damit die Apps aussehen wie auf einem Schulgerät.
- Ein Kontaktfeld (`kontakt`) zeigt die Schlusskarte nur, wenn es im Sprechertext steht.
- Nach Änderungen an den Apps: neu aufnehmen und die Standbilder in `probe/` durchsehen.
- Die Aufnahme lädt die Seiten unter `https://bingenberger.github.io/pixel/`, beantwortet aus dem
  lokalen `dist/`. So zeigen Link-Dialog und QR-Codes das echte Ziel.

## Instagram: Reels und Slides

**Reels** (1080×1920, 20–30 s, ohne Sprecherin): eigene Aufnahme im Hochformat 4:5
(`aufnahme/reels_pixel.py` → `ausgabe/pixel-reels/`). Die Pläne in `reels/plaene/` wählen Szenen,
Tempo und eine Zeile je Clip; die Schnitte fallen auf den Takt der Musik (`reels/takt.py` oder fester
Takt im Plan). Übernommen aus den Reels des Grundschul-Wörterbuchs.

| Plan | Schlagzeile |
|---|---|
| `1-pixel-zum-stern` | Programmieren ab Klasse 2 – mit Pixel |
| `2-eigenes-spiel` | Kinder programmieren ihr eigenes Spiel |
| `3-fuer-lehrkraefte` | Für Lehrkräfte: sehen, wo es hakt |

```bash
# Musik nach reels/musik/ legen (nicht im Repository):
#   ikoliks-children-ukulele-upbeat-positive-pop-rock-622115.mp3 (Pixabay, wie im Grundschul-Wörterbuch)
uv run --project . python aufnahme/reels_pixel.py
reels/rendern.sh                    # alle Pläne, oder: reels/rendern.sh 1-pixel-zum-stern
```

Ergebnis: `fertig/reels/<plan>.mp4` (mit Musik) und `<plan>-ohne-musik.mp4` (ohne Ton, für Musik aus
der Instagram-Bibliothek).

**Slides** (Karussell, 1080×1080, 8 Bilder): Texte in `remotion/src/Slides.tsx`, Bildschirmfotos und
Heftseite aus `slides/bilder.py`.

```bash
slides/rendern.sh                   # → fertig/slides/slide-1.png … slide-8.png
```

Das Instagram-Konto für Abspann und letzte Slide steht in `lokal.json` (nicht im Repository):
`{"konto": "@…"}`. Ohne die Datei erscheint nur die Adresse.
