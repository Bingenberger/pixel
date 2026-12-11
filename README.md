# Pixel – Coding-Lernumgebung für die Grundschule (GGS Niederkassel)

Arbeitsgrundlage ist `CODING_LERNAPPS.md` (Spezifikation mit allen Aufträgen). Der Kern stammt aus den Mathe-Lernapps,
Herkunft und Abweichungen stehen in [`KERN_HERKUNFT.md`](KERN_HERKUNFT.md).

Jede App wird zu **einer** HTML-Datei gebaut, die per Doppelklick offline läuft, dazu ein SCORM-1.2-Paket. Dieselbe Datei läuft in LearningView.

| App | Stand |
|---|---|
| `k0_demo` Befehle (Demo für den Kern, nicht im Regal) | fertig (Auftrag 0), Standards ergänzt (Auftrag 1) |

| Kern | Stand |
|---|---|
| Standards und Fehlercodes (K5) | fertig (Auftrag 1) |

## Bauen und testen

```bash
python3 build.py k0_demo --scorm     # dist/k0_demo.html, dist/scorm/k0_demo_scorm.zip, dist/texte/k0_demo_kindertexte.txt
python3 build.py --all --scorm       # alle Apps, Regal (dist/index.html), Kursbaukasten, Sammel-ZIPs
./test.sh k0_demo --webkit --kern    # bauen + alle Tests in Chromium und WebKit, mit den Kern-Tests
```

Für die Browser-Tests (nur Entwicklung) werden Node.js und Playwright gebraucht:
`PW_PATH` = Pfad zum playwright-Modul, `CHROME_PATH` = Chromium, `WEBKIT_PATH` = WebKit-Startskript (`pw_run.sh`).
`test.sh` liest diese Pfade aus `tests/env.local.sh`, falls die Datei vorhanden ist (nicht eingecheckt).

| Test | Aufruf | prüft |
|---|---|---|
| Kernlogik | `node tests/core.test.js` | Zufall, Speicher (Präfix `ggs-coding`), Migration, Profile, Export/Import, Rundenablauf, Stufen, Leitner, Protokoll, SCORM-Stand |
| Vorgaben, Baukasten, LearningView | `node tests/preset.test.js`, `baukasten.test.js`, `learningview.test.js` | Kursbaukasten-Vorgaben, ZIP und Link, LearningView-Protokoll |
| Aufgaben | `node apps/<app>/tasks.test.js` | 10 000 Aufgaben je Modus × Stufe × Lernweg, Lösbarkeit, Fehlercodes |
| Standards, Fehlercodes | `python3 tests/standards_test.py` | Kataloge gegen CODING_LERNAPPS.md 4.1/4.3, Build-Abbruch bei Kompetenz ohne Standard, unbekanntem Kürzel oder Fehlercode, Tabellen im Handbuch |
| Auslieferung | `python3 tests/check_dist.py` | Dateigröße, keine Netzwerkzugriffe, keine Mathe-Reste in `dist/` |
| Browser, App | `node tests/e2e_<app>.js [--shots] [--webkit]` | Durchspielen per `file://` mit blockiertem Netz, SCORM, Einbettung, Layout in 4 Formaten |
| Browser, Kern | `node tests/e2e_regal.js`, `e2e_index.js`, `e2e_baukasten.js`, `e2e_learningview.js`, `e2e_link.js` (je `[--webkit]`) | Regal, Übersicht, Kursbaukasten, LearningView-Fenster, Link und QR-Code – gegen das Test-Regal |
| QR-Encoder | `python3 tests/qr_vergleich.py` | `core/qr.js` Modul für Modul gegen die Python-Bibliothek `qrcode` |

**Test-Regal** (`tests/regal_fixture.js`): Die Kern-Tests bauen vier Abwandlungen von `k0_demo` (verschiedene Klassen und Bereiche,
eine Forscher-Übung, App-Einstellungen, eine Pflicht-Einstellung) mit `PIXEL_APPS`/`PIXEL_DIST` in einen temporären Ordner.
So hängen sie nicht davon ab, welche Apps es gerade gibt. Das echte `dist/` bleibt unberührt.

## Aufbau

- `core/` – Kernbibliothek (Namensraum `LA`): `base`, `rng`, `speech`, `storage`, `profiles`, `log`, `engine`, `feedback`, `numpad`, `inputs`, `embed`, `preset`, `scorm`, `learningview`, `hefte`, `teacher`, `lvui`, `qr`, `link`, `shell`, dazu `core.css`, `texts.json`, `template.html`, `index_template.html` (Regal), `baukasten/`.
  `core/components/`: `reasons` (Begründen mit Satzbausteinen), `cover` (Abdecktuch). Neue Komponenten (`interp`, `grid`, `blocks`, `buehne`) kommen mit den Aufträgen 2 bis 4 und 11.
- `apps/<app>/` – `manifest.json`, `texts.json`, `app.js`, optional `app.css`, `tasks.test.js`, `handbuch.md`, `README.md`.
- `assets/` – Schrift „Lernapps Schrift“ (Teilmenge von Andika New Basic, OFL), Eulen und Fuchs als Begleiter der Lernwege, Symbole der Bedienung.
- `handbuch/grundlagen.md` – allgemeine Kapitel des Lehrerhandbuchs (vorläufig, vollständig mit Auftrag 19).
- `dist/` – fertige Dateien (eingecheckt, für GitHub Pages). `tests/` – Tests.

So meldet sich eine App beim Kern: wie in den Mathe-Lernapps (`LA.app = { modes: { <id>: { generate, check, render, applyHint, praise, variant, example, label, resultText, input?, brief?, solve? } } }`).
`answerType: "number"` nutzt den Ziffernblock, `"choice"` Auswahlknöpfe mit Text, alles andere `mode.input` (eigene Eingabe, z. B. Befehlskarten).

## Regal und Kursbaukasten

`dist/index.html` ist das Regal: Kinderansicht nach Bereichen (Alltag · Wege · Fehler suchen · Wiederholen · Ereignisse · Entscheiden · Zählen · Studio),
Lehrkraftansicht (Zahnrad 3 Sekunden halten) mit Karten, Tabelle, Link-Generator und QR-Code, gegliedert nach den GI-Inhaltsbereichen.
Die Ansicht **Standards** zeigt alle Kürzel aus `core/standards.json` mit den Apps dazu (Adresse `#ansicht=standards`).
Die Suche findet Apps auch über Standard-Kürzel: `MKR-6.3` genau, `GI-I2` alle Standards, die so beginnen.
`dist/baukasten.html` erzeugt einzelne Übungen mit fester Vorgabe als HTML-Datei, SCORM-Paket oder Link. Beides wie im Kern der Mathe-Lernapps.

## Standards und Fehlercodes

- `core/standards.json` – Bezugsrahmen (GI, Lehrplan Sachunterricht, Medienkompetenzrahmen, Querbezüge) und alle Kürzel aus CODING_LERNAPPS.md 4.1.
- `core/errorcodes.json` – Fehlvorstellungen aus CODING_LERNAPPS.md 4.3.
- Manifest ab **Format 2** (`"format": 2`): Jede Kompetenz nennt `"standards": [Kürzel, …]`. `errorCodes` darf nur Codes aus dem Katalog nennen, der Text dort darf die Fehlvorstellung für die App genauer fassen.
  `build.py` bricht ab bei fehlendem Format, bei einer Kompetenz ohne Standard, bei unbekanntem Kürzel und bei unbekanntem Fehlercode.
- Das Handbuch erzeugt daraus die Kapitel „Standards“ und „Fehlercodes“ (am Ende der Grundlagen) und nennt bei jeder App ihre Standards.

## Veröffentlichen über GitHub Pages

Der Ordner `dist/` liegt im Repository. `.github/workflows/pages.yml` veröffentlicht ihn bei jedem Push auf `main`, der `dist/` ändert.
Einmalig einschalten: Repository → Settings → Pages → Source „GitHub Actions“. Die Seite steht dann unter `https://bingenberger.github.io/pixel/`.

## Festlegungen im Kern (wo CODING_LERNAPPS.md Spielraum lässt)

Übernommen aus den Mathe-Lernapps (gelten weiter):

- **Sterne:** Anteil „ohne Hilfe richtig“ ≥ 90 % → 3, ≥ 70 % → 2, ≥ 40 % → 1. Einmal „Schau noch einmal genau hin“ zählt noch als ohne Hilfe.
- **Wiederholungen** am Rundenende zählen nicht in die Sterne und nicht in die „letzten 10“ für den Stufenaufstieg.
- **Einstufung** (sicher / teilweise sicher / Förderbedarf) aus den letzten 20 Aufgaben je Kompetenz, unter 10 Aufgaben „noch zu wenig Daten“.
- **Hilfe-Knopf:** erstes Tippen Hilfestufe 1, zweites Tippen Lösung mit Weg (zählt als mit Hilfe).
- **Gast-Profil** ist immer vorhanden. Der Gast wählt den Lernweg (Kleine Schritte, Standard, Forscher). Mit `?profil=…` oder in der Einbettung entfällt die Wahl.
- **Lehrkraftbereich** mit 18 px Schrift (dichte Tabellen für Erwachsene). Alle Kinderansichten haben mindestens 20 px.
- **SCORM:** Anbindung nur im SCORM-Paket aktiv. `cmi.suspend_data` enthält Stufen, Sterne und Kompetenz-Zähler.
- Laufende Runden werden beim Neuladen nicht fortgesetzt (Profile, Stufen, Sterne und Protokoll bleiben erhalten).

Neu in Pixel (Auftrag 0):

- **Eigener Speicherbereich:** Präfix `ggs-coding:v1:`, Sicherungsdateien vom Typ `ggs-coding-export`, SCORM-Kennung `GGS-PIXEL-…`. Pixel und die Mathe-Apps teilen auf einem Gerät nichts.
- **Regal ohne Demo:** `k0_demo` steht wie die Mathe-Demo nicht im Regal. Bis `r1_wege` fertig ist, zeigt das Regal „Hier gibt es noch keine App.“
- **Spielfeld-Koordinaten:** Spalten und Reihen zählen ab 1 von links unten (wie die Bühne in 5.5), auch im kleinen Spielfeld von `k0_demo`.
- **Befehlskarten** sind eine eigene Eingabe (`mode.input`) mit Pfeilen als SVG, weil die eingebettete Schrift keine Pfeilzeichen enthält. Stufe 1 zeigt Pfeil und Wort, ab Stufe 2 nur Pfeilkarten (Vorlesetext und `aria-label` mit Worten).
- **Falsche Karten bleiben wählbar.** Sie werden orange gestrichelt markiert, aber nicht gesperrt, damit die Rückmeldestufen des Kerns (nochmal, Hilfe 1, Hilfe 2) gleich bleiben.
- **Pixel-Zeichnung:** `k0_demo` zeichnet einen vorläufigen Käfer. Die endgültige Figur in vier Richtungen und vier Zuständen kommt mit Auftrag 3 nach `assets/svg/`.
- **Hefte:** `core/hefte.json` ist leer. Format und Heftsuche im Regal werden mit Auftrag 9 an die Pixel-Hefte angepasst.
- **Handbuch:** `handbuch/grundlagen.md` ist eine vorläufige Kurzfassung. PDF/DOCX und Vorschaubilder kommen mit Auftrag 19.

Neu in Auftrag 1:

- **Manifest-Format 2:** Die Standards einer Kompetenz stehen im Manifest als Liste reiner Kürzel. Zusätze wie „GI-I2-K4 (testen)“ aus der Modulübersicht 4.5 stehen im Titel der Kompetenz, nicht im Kürzel. Migration von Format 1: `"format": 2` setzen und je Kompetenz `standards` ergänzen. Betroffen war nur `k0_demo`.
- **Standards von `k0_demo`:** GI-I2-K2, LP-M-WEG, MKR-6.2. Das Zuordnen von Pfeil und Weg ist ein Wegeplan, Befehle sind Grundbausteine.
- **Rahmen-Kürzel sind keine Standards:** Ein Manifest nennt immer ein Kürzel aus der Liste (z. B. `MKR-6.3`), nie nur den Rahmen (`MKR`).
- **Querbezug Mathematik:** „Lehrplan Mathematik NRW“ steht als Querbezug in den Standards. `check_dist.py` lässt genau diese Bezeichnung zu, jedes andere „Mathe“ in `dist/` bleibt ein Fehler.
- **Seitenzahlen des Lehrplans Sachunterricht** (S. 192, S. 185) sind aus der Spezifikation übernommen und in `core/standards.json` mit `"pruefen"` markiert. Sie sind noch am Original zu prüfen.
- **Fehlercodes in der Auswertung der App:** Die App zeigt weiter den Text aus ihrem Manifest. Der Katalog legt fest, welche Codes es gibt.
- **Regal:** Klasse und Bereich filtern in der Standards-Ansicht die Apps je Zeile, nicht die Zeilen. Ein Klick auf eine App führt zu ihrer Karte.

## Lizenz

Pixel, Quelltext, Texte und Zeichnungen sind gemeinfrei gewidmet nach **CC0 1.0 Universal** (Datei `LICENSE`).
Ausnahmen: Bilder von symbole.urff.app stehen unter **CC BY 4.0** (Namensnennung in jeder App, die sie nutzt).
Die eingebettete Schrift, eine Teilmenge von Andika New Basic (SIL International), steht unter der **SIL Open Font License 1.1** (`assets/fonts/OFL.txt`).
