# Herkunft des Kerns

Der Kern von Pixel ist **einmalig** übernommen aus
[github.com/Bingenberger/mathe_lernapps](https://github.com/Bingenberger/mathe_lernapps), Commit `d87fb1d`
(„E2E link: zweite Seite im eigenen Kontext“), Lizenz CC0 1.0. Seitdem entwickelt sich Pixel eigenständig.
Es gibt keine Abhängigkeit im Build oder zur Laufzeit.

Diese Datei hält fest, was übernommen wurde und was sich dabei geändert hat. So lassen sich Verbesserungen später
von Hand in beide Richtungen übertragen. Der Namensraum `LA` bleibt deshalb gleich (CODING_LERNAPPS.md 5.1).
Spätere Änderungen am Kern bitte hier unter „Abweichungen“ nachtragen.
Im Git-Verlauf enthält der erste Commit die übernommenen Dateien unverändert. `git diff <erster Commit> -- core/` zeigt also jede Abweichung.

## Übernommen (Stand `d87fb1d`)

| Bereich | Dateien |
|---|---|
| Build | `build.py`, `handbuch.py`, `test.sh`, `LICENSE` |
| Kern | `core/base.js`, `rng.js`, `speech.js`, `storage.js`, `profiles.js`, `log.js`, `engine.js`, `feedback.js`, `numpad.js`, `inputs.js`, `embed.js`, `scorm.js`, `teacher.js`, `shell.js`, `learningview.js`, `lvui.js`, `preset.js`, `link.js`, `qr.js`, `hefte.js`, `core.css`, `texts.json`, `template.html`, `index_template.html`, `core/baukasten/` |
| Komponenten | `core/components/reasons.*`, `core/components/cover.*` |
| Bilder, Schrift | `assets/fonts/` (Andika-Teilmenge, OFL), `assets/svg/` (Eulen, Fuchs, Symbole der Bedienung) |
| Werkzeuge | `tools/symbole_holen.py` |
| Tests | `tests/core.test.js`, `preset.test.js`, `baukasten.test.js`, `learningview.test.js`, `e2e_lib.js`, `e2e_regal.js`, `e2e_index.js`, `e2e_baukasten.js`, `e2e_learningview.js`, `e2e_link.js`, `qr_vergleich.py`, `check_dist.py` |
| Veröffentlichung | `.github/workflows/pages.yml` |

**Nicht übernommen:** alle Mathe-Apps (`apps/`), alle Mathe-Komponenten, `core/hefte.json` (neu angelegt, leer),
`core/recorder.js`, Mathe-Handbuchtexte (`handbuch/grundlagen.md` neu), `tests/fixtures/v1_0` und `tests/regression.js`,
`tests/e2e_kern11.js`, `tests/vorschau.js`, `tests/handbuch_bilder.js`, `tests/handbuch_grundlagen_bilder.js`,
`tests/handbuch_test.py`, `tests/lib/handschrift.js`, `tools/hefte_bauen.py`, `docs/`, die Symbolbilder in `assets/symbole/`.
Neu statt `z0_demo`: die Demo-App `apps/k0_demo` mit `tests/e2e_k0_demo.js` (abgeleitet aus `tests/e2e_z0_demo.js`).

## Abweichungen vom Original

### Daten und Kennungen (kein gemeinsamer Stand mit den Mathe-Apps auf einem Gerät)

- `core/storage.js`: Speicher-Präfix `ggs-lernapps:v1:` → `ggs-coding:v1:`.
- `core/index_template.html`: Schlüssel des Regals `ggs-lernapps:regal:*` → `ggs-coding:regal:*`.
- `core/profiles.js`: Typ der Sicherungsdatei `ggs-lernapps-export` → `ggs-coding-export`. Sicherungen der Mathe-Apps werden abgelehnt.
- `build.py`, `core/baukasten/lib.js`: SCORM-Kennung `GGS-LERNAPP-…` → `GGS-PIXEL-…`. Sonst kollidierten gleiche Kürzel (z. B. `a1`) in Moodle.
- Unverändert: `postMessage`-Typ `ggs-lernapp-result` (Einbettung), Schriftname „Lernapps Schrift“, Namensraum `LA`.

### Build und Regal

- `build.py`: `WEB` = `https://bingenberger.github.io/pixel/`. `recorder` fehlt in `CORE_MODULES`.
  `AREAS` = GI-Inhaltsbereiche (Manifest-Feld `leitidee`). `KID_AREAS` = Alltag · Wege · Fehler suchen · Wiederholen · Ereignisse · Entscheiden · Zählen · Studio.
  Zuordnung über das App-Kürzel (`KID_AREA_BY_ID`) statt über den Anfangsbuchstaben. Sammel-ZIPs heißen `pixel_html.zip` und `pixel_scorm.zip`.
- `build.py`: Umgebungsvariablen `PIXEL_APPS` und `PIXEL_DIST` ersetzen `apps/` und `dist/` (für das Test-Regal). Dazu kommt die Hilfsfunktion `rel()` für Pfade außerhalb des Repositorys.
- `handbuch.py`: Titel, Dateinamen (`pixel_lehrerhandbuch.*`), Adresse und Bereichsfarben. Pfadmeldungen über `B.rel()`.
- `core/index_template.html`: Titel „Pixel“, Bereichsfarben und -symbole, Suchhinweis, Spalte „Inhaltsbereich“ statt „Leitidee“.
- `core/baukasten/template.html`, `core/template.html`: Titel, Suchhinweis, `generator` = „GGS Pixel build.py“.

### Mathe-Reste entfernt

- `core/texts.json`: Texte der nicht übernommenen Komponenten (Präfixe `tf ab nl pv nh sb hc ol gr df mt pt sc mo ck cu pf nt gb mg tw rl bl tl gp ch cn cb`) entfernt.
- `core/core.css`: Stile der Sprachaufnahme (`.rec-btn`, `.t-rec-item`) und die Farbvariablen `--tok-*`, `--pv-*` entfernt.
- `core/teacher.js`: Aufruf `LA.recorder.teacherSection` entfernt.
- `assets/svg/icons/`: `mic.svg` und `calc.svg` entfernt.
- `tools/symbole_holen.py`: Begriffsliste geleert (sie füllt sich mit `a1_alltag`). User-Agent `pixel-build`.

### Tests

- `tests/core.test.js`: neuer Test für das Präfix `ggs-coding`. Die Tests für Mess-Modul und Taschenrechner (Q6, Q9) sind entfallen. Der Hefte-Test prüft nur noch, dass jede Angabe im Manifest in `core/hefte.json` steht.
- `tests/check_dist.py`: prüft zusätzlich alle Dateien in `dist/` auf das Wort „Mathe“, auf Mathe-Komponenten und auf das alte Präfix. Erlaubte Adresse ist `bingenberger.github.io/pixel/`. `PIXEL_DIST` wird beachtet.
- `tests/e2e_regal.js`, `e2e_index.js`, `e2e_baukasten.js`, `e2e_learningview.js`, `e2e_link.js` laufen gegen das **Test-Regal** (`tests/regal_fixture.js`): vier Abwandlungen von `k0_demo`, gebaut in einen temporären Ordner. Die Suche nach Heftnummern ist entfallen (kommt mit den Heften), ebenso die Prüfung von Vorschaubildern und Handbuch-PDF/DOCX (kommen mit Auftrag 19).
- `tests/preset.test.js`, `baukasten.test.js`, `learningview.test.js`: unverändert bis auf Präfix und SCORM-Kennung. Sie nutzen weiter ein eingebautes Beispiel-Manifest „b6“. Das ist Absicht: So bleiben die Tests mit dem Original vergleichbar.
- `tests/e2e_lib.js`: kein simuliertes Mikrofon mehr (Sprachaufnahme nicht übernommen), Ordnername `pixel-e2e-`. Die Layout-Prüfung meldet auch Inhalte, die aus einem Auswahlknopf (`.entry .choice`) ragen.
- `test.sh`: Standard-App `k0_demo`, `--kern` für die Kern-Tests, `set -o pipefail` (sonst würde `| tail -1` den Fehlercode eines Tests verschlucken).

### Nach der Übernahme (spätere Aufträge)

- Auftrag 1 (K5): `core/standards.json`, `core/errorcodes.json` neu. `build.py`: `MANIFEST_FORMAT = 2`, Prüfung von Standards und Fehlercodes in `check_manifest` (auch beim Bau des Regals), Standards je App in den Regal-Daten.
  `handbuch.py`: Kapitel „Standards“ und „Fehlercodes“ werden erzeugt, Standards je App. `core/index_template.html`: Ansicht „Standards“, Suche nach Kürzel, Spalte und Kartenzeile „Standards“.
  `tests/check_dist.py`: „Lehrplan Mathematik“ erlaubt. Neu: `tests/standards_test.py`.
- Auftrag 2: neue Komponenten `core/components/programm.js` und `interp.js`. `core/texts.json`: Schlüssel `ip.grenze`. Neu: `tests/interp.test.js`, `tests/lib/testwelt.js`.
- Auftrag 3: neue Komponenten `core/components/pixel.js`, `grid.js`, `grid.css`, Dateien `assets/svg/pixel/`, Werkzeug `tools/pixel_svg.js`. `core/texts.json`: Schlüssel `gr.*`. Neu: `tests/grid.test.js`, `tests/e2e_grid.js`.
- Auftrag 4: neue Komponente `core/components/blocks.js`, `blocks.css`. `core/texts.json`: Schlüssel `bl.*`. Neu: `tests/blocks.test.js`, `tests/e2e_blocks.js`.
- Auftrag 5: `grid.js`/`grid.css`: Ebenen `wahl` und `pfad`, `waehle`, `zeigeMarke`, `markiereFeld`, `zeigeWeg`. `blocks.js`/`blocks.css`: Option `karten`. `core/texts.json`: Schlüssel `gr.marke`. Neues Symbol `assets/svg/icons/step.svg`. `tests/e2e_lib.js`: Überstand-Prüfung beachtet Scrollbereiche. Neu: App `apps/r1_wege/`, `tests/e2e_r1_wege.js`.
- Auftrag 6: `tools/symbole_holen.py`: Begriffe für `a1_alltag` (Körperpflege, Küche, Garten, Post, Kleidung, Unterwegs, Geschenk). Neu: `assets/symbole/` (Bilder, `manifest.json`, `kontaktbogen.html`), App `apps/a1_alltag/`, `tests/e2e_a1_alltag.js`.
- Auftrag 6 (nach der Freigabe): `tools/symbole_holen.py`: leer gezeichnete SVG → PNG der Seite, pngquant (`--verdichten`), ein Eintrag für ein Bild mit mehreren Wörtern. `build.py`: SVG als Text eingebettet, Bildgrenze 200 KB je App.
- Auftrag 7: `blocks.js`/`blocks.css`: Optionen `zahlen` und `onTippe`, Methode `waehle`, Karten mit Zahl ohne Richtungswort. Neu: App `apps/r2_fehlersuche/`, `tests/e2e_r2_fehlersuche.js`.
- Auftrag 8: `grid.js`/`grid.css`: `vorlage` (vorgezeichnetes Bild, gestrichelt), Text `gr.vorlage`. `blocks.css`: Klammer in der Kartenansicht waagerecht; `blocks.js`: `passe` zählt nur Karten. Neu: App `apps/r3_wiederholung/`, `tests/e2e_r3_wiederholung.js`.
- Auftrag 9: `core/hefte.js`: eigene Heftnummer `nr` (Pixel: „Heft 1“) statt „K<klasse>-<heft>“. `build.py`: Themen `P<heft>.…` werden wie `K…` geprüft, `heft_labels` nutzt `nr`, die Apps bekommen die Hefteinträge ohne `seiten`; Schalter `--heftbilder`, `--hefte`, `--material`, Einstellung `ABGEN`. `core/hefte.json` schreibt `tools/heft/heft.js`. Neu: `heft/`, `tools/heft/`, `tests/heft.test.js` (in `test.sh --kern`).
- Auftrag 10: neue Datei `core/store.js` (K1 Projektspeicher, K2 Fertig-Meldung), in `CORE_MODULES` nach `learningview`. `profiles.js`: `freshData` mit `app: {}`. `learningview.js`: `unpack` ergänzt `app`. `scorm.js`: `MAX_SUSPEND` sichtbar, `done`, `probe`, `storedLength`. `embed.js`: `postDone` (Nachricht `ggs-lernapp-done`). `shell.js`: `ctx.store`, `ctx.done`, `store()`, `done()`, Hinweis „Projekte bleiben auf diesem Gerät“ für freie Modi mit `projekte` im SCORM-Paket. `teacher.js`: `reviews` (K3) in `childReport`, Fertig-Meldungen in `childSummary`, Speichertest unter „Daten“. `core/texts.json`: Schlüssel `store.*`. Neu: `tests/store.test.js`, `docs/echttest.md`.

- Auftrag 11: neue Komponente `core/components/buehne.js` mit `buehne.css`. `blocks.js`/`blocks.css`: Optionen `kategorien` (Palette mit Reitern nach Kategorie, Text `bl.kategorien`) und `ortWahl` („gehe zu“ ohne Ziffernblock); Marke überspringt ausgeblendete Vorlagen. `core/texts.json`: `bu.*`. Neu: App `apps/s1_studio/`, `tests/buehne.test.js`, `tests/e2e_s1_studio.js`; `test.sh` mit `buehne.test.js`; `tests/e2e_learningview.js` mit Studio-Abschnitt.
- Auftrag 12: `buehne.js`/`buehne.css`: Größe `b`/`h` (Welt, `simulate`, Ansicht, Hintergrund, Vorschau), Ereignisse nacheinander in `simulate` (`abschnitte`), `onFigur` mit großzügiger Tippfläche, `zeichen` (Buchstaben auf Feldern). `blocks.js`/`blocks.css`: Optionen `ereignisWahl` (Modell `setzeEreignis`) und `verdeckt`, Kurzform `ereignisKurz` (`.bl-tk`, sonst ausgeblendet). `core/texts.json`: `bl.ev.verdeckt`, `bl.ev.wahl`, `bl.evk.*`. Neu: App `apps/r4_ereignisse/`, `tests/e2e_r4_ereignisse.js`; Tests in `tests/buehne.test.js` und `tests/blocks.test.js` ergänzt.
- Auftrag 13: `blocks.js`: `bedVerdeckt` auch als Liste von Pfaden (`verdeckeBed`, `bedIstVerdeckt`, Vorlesen); in der Kartenansicht mit `zahlen` sind auch Bedingungsfelder gelegter Karten Knöpfe. `blocks.css`: `.is-verdeckt` für Bedingungen. `core/texts.json`: `bl.bd.verdeckt`. Neu: App `apps/r5_bedingungen/`, `tests/e2e_r5_bedingungen.js`; Test in `tests/blocks.test.js` ergänzt.
- Auftrag 14: `blocks.css`: In der Kartenansicht mit einer Karte in der Hand hat der Inhalt einer Klammer rechts 26 px Platz, damit die letzte Einfügestelle darin nicht unter der Stelle hinter der Klammer liegt. Neu: App `apps/r6_zaehler/`, `tests/e2e_r6_zaehler.js`; Prüfung in `tests/e2e_blocks.js` ergänzt.
- Auftrag 15: `programm.js`: Stufe 6 (`frage`, `setzetext`, Bedingung `antwort`, Feldart `textwert`). `interp.js`: `frage` hält das Skript an, bis `ip.antwort(text)` kommt (ohne Takt, solange alle warten), Antwort-Bedingung, `setzetext`, `zustand().antwort/fragt`. `buehne.js`/`buehne.css`: Figurenarten `knopf` und `textfeld` (`knopf`, `textfeld`, `breite`, `antippen`, `elementSvg`), Frage mit vorbereiteten Antworten in `simulate`, `onFrage` in `lauf`, Zähler in Welt und Ansicht (`onZaehler`), Berühren einer bestimmten Figur, `onFigur` darf `false` zurückgeben. `blocks.js`/`blocks.css`: `skriptNeu` (Modell `neuesSkript`, `entferneSkript`), `namen`, `werte`, `bedFelder`, `figurNamen`, gemeinsamer `feldDialog`, Kategorie `app`. `core/texts.json`: `bl.frage`, `bl.setzetext`, `bl.bd.antwort`, `bl.vorgabe.*`, `bl.kat.app`, `bl.w.figur`, `bl.f.*`, `bl.skript.*`, `bu.knopf*`, `bu.textfeld*`. Tests: `tests/interp.test.js`, `tests/buehne.test.js`, `tests/blocks.test.js`, `tests/e2e_blocks.js` ergänzt, `tests/lib/testwelt.js` mit `antworten`, `tests/e2e_lib.js` (rollbare Bereiche in der Layout-Prüfung).
- Auftrag 16: `teacher.js`: Klassenansicht der App (`LA.app.classView`) im Reiter „Klasse“, `childReport`/`reviews` reichen `opts.projekt` als `ctx.oeffne` an den Ansehen-Modus, `textSetting` (Text- und Datei-Einstellungen), gesperrte Einstellungen sperren auch Knöpfe. `lvui.js`: Klassenansicht der App in `class`, Text- und Datei-Einstellungen in `settings`. `scorm.js`: Nachweis der App (`LA.app.scormInfo`) als Feld `a` im Arbeitsstand, fällt bei Platzmangel zuerst weg. `preset.js`: Texte auf `settingsInfo.max` (sonst 200) gekürzt, zu lange Dateiinhalte verworfen. `link.js`: Text-Einstellungen im Link-Dialog, Dateien nicht. `baukasten/ui.js`, `baukasten.css`: Text- und Datei-Einstellungen, Hinweis bei Links über 8000 Zeichen. `core.css`: Text- und Dateifelder. Tests: `tests/core.test.js`, `tests/preset.test.js`, `tests/e2e_learningview.js`, `tests/e2e_baukasten.js`, `tests/regal_fixture.js` (x4 mit Text- und Datei-Einstellung) ergänzt.
- Auftrag 17: neue Komponente `components/spieler.js`/`spieler.css` (Spieler-Ansicht, Steuerkreuz, Antwortfeld, Zähleranzeige aus `apps/s1_studio/app.js` hierher, „Als App speichern“: `quellen`, `zerlege`, `datei`, `dateiName`, `app`). `core/texts.json`: `sp.steuer`, `sp.pfeil`, `sp.antwort`, `sp.antwort.ok`, `sp.zaehler` (vorher `st.*` im Studio), `sp.kaputt`. `build.py`: Kennzeile auch vor `core.css`.
- Auftrag 18: kein Kern-Code geändert. `core/hefte.json` bekommt die Themen `P2.m4` bis `P2.m7` (Heft 2, erzeugt von `build.py --hefte`). Die Heft-Werkzeuge (`tools/heft/`) laden zusätzlich `components/buehne.js`.
- Auftrag 19: `handbuch.py`: `md()` kann Zwischenüberschriften (`### `) und Tabellen (`| … |`, ohne Trennzeile Abbruch); Druck-CSS für `h4` und leere Tabellenzellen; Text der Titelseite. `core/index_template.html`: Pixel-Heftnummern in der Suche („Heft 2“ → Suchwort `heft2`, findet nur Apps mit Seiten in diesem Heft), CSS für `h4` und leere Tabellenzellen in den Grundlagen. `build.py`: Regal bietet Hefte, Lösungshefte und das Unplugged-Material (`pakete/pixel_material.zip`) zum Herunterladen an; `heft_labels` nennt bei Heften mit eigener Nummer die Seiten des Themas. `tests/vorschau.js`, `tests/handbuch_bilder.js` und `tests/regression.js` sind neu geschrieben (die gleichnamigen Mathe-Werkzeuge wurden nicht übernommen); die Lernstände in `tests/fixtures/v1_0/` stammen aus Pixel 1.0.
- Erklärvideo (nach Auftrag 19): `teacher.js`: Im Reiter „Einstellungen“ stand unter „Vorlesen und Ton“ das Wort „null“, sobald eine deutsche Stimme da war (`append` mit `null`). Behoben; Prüfung in `tests/e2e_k0_demo.js` (Einstellungen mit deutscher Stimme).
