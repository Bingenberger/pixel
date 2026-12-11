# Pixel – Coding-Lernumgebung für die Grundschule (GGS Niederkassel)

Stand: 2026-12-08 (Entscheidungen vom selben Tag eingearbeitet) · Spezifikation für Claude Code · Arbeitsgrundlage für das neue Repository `pixel`

Markierungen in diesem Dokument:
`[ENTSCHEIDUNG]` = legt Florian fest, Vorschlag steht dabei. `[MANUELL]` = Schritt, den ein Mensch ausführt.
`[PRÜFEN]` = Angabe, die vor der Veröffentlichung am Original gegengelesen wird.

---

## 1 Wozu

Kinder der Grundschule sollen erste Erfahrungen im Programmieren machen: verstehen, dass ein Computer genau das tut,
was im Programm steht, und erleben, dass sie selbst kleine Programme und Apps bauen können.

Die Lernumgebung ist hybrid und besteht aus vier Teilen, die aufeinander verweisen:

1. **Arbeitshefte** (Papier, ohne Gerät): Konzepte handelnd und zeichnerisch erarbeiten.
2. **Lernapps**: Übungen mit Rückmeldung zu je einem Konzept.
3. **Studio**: visuelle Programmierumgebung, in der Kinder eigene kleine Apps bauen. Mehr als ScratchJr, weniger als Scratch.
4. **Material für Lehrkräfte**: Handbuch, Lösungen, Standards-Bezug, Unplugged-Material.

**Zielgruppe:** starke Zweitklässler (Module 1 bis 3), Klasse 3 und 4 (alle Module). Lesefähigkeit wird vorausgesetzt;
Vorlesen ist Hilfe, nicht Voraussetzung.

## 2 Ziele

- **Eine App ist eine Datei:** Jede Lernapp und das Studio werden zu je einer HTML-Datei gebaut, die offline per Doppelklick läuft.
- **Drei Auslieferungen aus einem Build:** Einzeldatei, SCORM-1.2-Paket (Moodle, Logineo LMS), LearningView (Embed API).
- **Unabhängig von Mathe:** Das Repository enthält einen eigenen Kern. Es braucht `mathe_lernapps` weder zum Bauen noch zum Laufen.
- **Fachdidaktisch begründet:** Jede Kompetenz, jede Übungsform und jede Heftseite ist einem Standard zugeordnet (Abschnitt 4). Der Build prüft das.
- **Diagnostisch nutzbar:** Fehler werden typischen Fehlvorstellungen zugeordnet (Fehlercodes), die Lehrkraft sieht sie in der Auswertung.
- **Ein roter Faden:** dieselbe Figur, dieselben Blöcke und dieselben Fachwörter in Heft, Lernapps und Studio.

## 3 Nicht-Ziele

- Keine Textprogrammierung, keine Listen, Klone, eigenen Blöcke mit Parametern, verschachtelten Rechenausdrücke.
- Keine Online-Galerie, keine Konten, kein Server-Code, keine Netzwerkzugriffe zur Laufzeit.
- Kein Hochladen eigener Bilder oder Tonaufnahmen im Studio (Datenschutz, Dateigröße). Version 1 nutzt eine eingebaute Bibliothek.
- Keine Robotik-Hardware (Bee-Bot, Calliope). Das Heft darf darauf verweisen, die Software steuert nichts an.
- Kein LTI, kein xAPI, kein SCORM 2004.
- Keine fremden Bibliotheken zur Laufzeit. Insbesondere **kein Blockly**: Es sprengt die Dateigröße (Ziel 400 KB, Grenze 800 KB je App), und der kleine Blockvorrat braucht keinen allgemeinen Editor.
- Inhaltsbereiche „Information und Daten" (Codierung, Geheimschrift) und „Informatiksysteme" sind als spätere Erweiterung vorgesehen (Kürzel `d…`), nicht Teil dieser Spezifikation.

## 4 Fachdidaktischer Rahmen

### 4.1 Bezugsrahmen

Alle vier Rahmen stehen maschinenlesbar in `core/standards.json` (Auftrag 1). Kürzel in Klammern.

**A. GI-Empfehlungen „Kompetenzen für informatische Bildung im Primarbereich" (2019)**

- Inhaltsbereiche: Information und Daten (`GI-I1`), Algorithmen (`GI-I2`), Sprachen und Automaten (`GI-I3`), Informatiksysteme (`GI-I4`), Informatik, Mensch und Gesellschaft (`GI-I5`).
- Prozessbereiche: Modellieren und Implementieren (`GI-P1`), Begründen und Bewerten (`GI-P2`), Strukturieren und Vernetzen (`GI-P3`), Kommunizieren und Kooperieren (`GI-P4`), Darstellen und Interpretieren (`GI-P5`).
- Algorithmen, Ende Klasse 2 (`GI-I2-K2`): Algorithmen der Lebenswelt ausführen; Grundbausteine verwenden; Algorithmen alltagssprachlich beschreiben.
- Algorithmen, Ende Klasse 4 (`GI-I2-K4`): Algorithmen mit Grundbausteinen entwerfen, realisieren und testen; in verschiedenen formalen Darstellungen darstellen; mit Fachsprache vergleichen; ein Informatiksystem programmieren.
- Grundbausteine: Anweisung, Sequenz, Wiederholung, Verzweigung.
- Sprachen und Automaten, Ende Klasse 4 (`GI-I3-K4`): Zustände und Übergänge beschreiben; Automaten auch durch Programmieren steuern; Notwendigkeit einer formalen Sprache erläutern.
- Grundsätze: von Phänomenen der Lebenswelt ausgehen; Selbstwirksamkeit unabhängig vom Geschlecht („Ich kann das!"); Chancengleichheit und Inklusion.

**B. Lehrplan Sachunterricht NRW (2021), Bereich „Technik, digitale Technologien und Arbeit"** `[PRÜFEN: Seitenzahl und Spalte am Original]`

- „eine Sequenz programmieren" (`LP-SU-SEQ`, Ende Klasse 4, S. 192).
- EVA-Prinzip (Eingabe, Verarbeitung, Ausgabe) an einem Beispiel simulieren und beschreiben (`LP-SU-EVA`, S. 192).
- Bereich „Demokratie und Gesellschaft": Codierung und Verschlüsselung unterscheiden (`LP-SU-COD`, S. 185; nur für die spätere Erweiterung).

**C. Medienkompetenzrahmen NRW, Bereich 6 „Problemlösen und Modellieren"**

- 6.1 Prinzipien der digitalen Welt (`MKR-6.1`)
- 6.2 Algorithmen erkennen (`MKR-6.2`)
- 6.3 Modellieren und Programmieren (`MKR-6.3`): Probleme formalisiert beschreiben, eine algorithmische Sequenz planen, durch Programmieren umsetzen, die Lösung beurteilen.
- 6.4 Bedeutung von Algorithmen (`MKR-6.4`)

**D. Querbezüge**

- Lehrplan Mathematik NRW: nach einem Wegeplan im Raum orientieren (MKR 6.2/6.3); strukturiert, auch algorithmisch vorgehen (MKR 6.3) (`LP-M-WEG`, `LP-M-ALG`).
- KMK-Strategie „Bildung in der digitalen Welt", 5.5 Algorithmen erkennen und formulieren (`KMK-5.5`).

### 4.2 Didaktische Prinzipien (verbindlich für Apps, Studio und Heft)

| Nr. | Prinzip | Umsetzung |
|---|---|---|
| D1 | **Erst ohne Gerät, dann am Gerät** (Unplugged) | Jedes Modul beginnt im Heft und im Raum (Roboterspiel, Befehlskarten). Die App greift genau diese Darstellung auf. |
| D2 | **Lesen vor Schreiben** (PRIMM: Vorhersagen, Ausführen, Untersuchen, Verändern, Bauen) | Jede Lernapp hat Übungsformen in dieser Reihenfolge. `phase` im Manifest: 1 Vorhersagen, 2 Untersuchen, 3 Verändern, 4 Bauen. |
| D3 | **Benutzen, Verändern, Erfinden** (Use–Modify–Create) | Studio-Auftragskarten in drei Arten: Ausprobieren, Verändern, Erfinden. |
| D4 | **Sichtbare Ausführung** (Notional Machine) | Beim Lauf leuchtet der aktuelle Block, die Figur bewegt sich im selben Takt. Schritt-Knopf und Tempo-Regler überall. Nichts passiert „unsichtbar". |
| D5 | **Fehler sind Lerngegenstand** | Eigenes Modul Fehlersuche. Rückmeldung nie in Rot, nie „falsch", sondern „Schau, was die Figur tut" mit Schritt-Lauf bis zur Abweichung. |
| D6 | **Fehlvorstellungen gezielt aufdecken** | Aufgaben und Distraktoren sind auf bekannte Fehlvorstellungen gebaut (Abschnitt 4.3), jede hat einen Fehlercode. |
| D7 | **Mehrere Lösungen sind richtig** | Geprüft wird das Ergebnis des Programms, nicht der Wortlaut. Kürzere Lösungen sind Forscher-Aufgabe, kein Fehler. |
| D8 | **Vom Absoluten zum Relativen** | Erst Pfeile in Draufsicht (hoch, runter, links, rechts), dann Befehle aus Sicht der Figur (vor, links drehen, rechts drehen). Blickrichtung ist immer deutlich sichtbar. |
| D9 | **Niedrige Schwelle, hohe Decke, breite Wände** | Drei Lernwege (Kleine Schritte, Standard, Forscher). Im Studio gestufte Blockpalette. Themen breit: Geschichten, Muster malen, Musik, Quiz, Spiele. |
| D10 | **Fachsprache aufbauen** | Fester Wortspeicher (Abschnitt 4.4), in Heft, App und Handbuch identisch. Begründen über antippbare Satzbausteine (`reasons`). |
| D11 | **Zusammen programmieren** | Partnerformen (eine Person steuert, eine navigiert; Rollenwechsel nach jeder Aufgabe). Manifest `partner: true`. |
| D12 | **Lebensweltbezug und Reflexion** | Algorithmen im Alltag (Rezept, Zähneputzen, Ampel). Heftseiten „Wo stecken Programme?" zu MKR 6.4 und GI-I5. |
| D13 | **EVA sichtbar machen** | Im Studio sind Ereignisblöcke (Eingabe), Programm (Verarbeitung) und Bühne (Ausgabe) räumlich getrennt und so benannt. |
| D14 | **Zugang für alle** | Antippen statt Ziehen als gleichwertiger Weg, Vorlesen, große Ziele (≥ 44 px), kein Zeitdruck als Voreinstellung, Farbe nie alleiniger Bedeutungsträger, geschlechtsneutrale Figur und Themen. |

### 4.3 Fehlvorstellungen und Fehlercodes (gemeinsamer Katalog in `core/errorcodes.json`)

| Code | Fehlvorstellung |
|---|---|
| `PERSPEKTIVE` | Links und rechts aus eigener Sicht statt aus Sicht der Figur |
| `LINKS_RECHTS` | Drehrichtung vertauscht |
| `DREHEN_ALS_GEHEN` | Drehen wird als Schritt in die neue Richtung gedeutet |
| `ZAEHLEN±1` | ein Schritt zu viel oder zu wenig (Startfeld mitgezählt) |
| `REIHENFOLGE` | richtige Befehle, falsche Reihenfolge |
| `BEFEHL_FEHLT`, `BEFEHL_ZUVIEL`, `BEFEHL_FALSCH` | Arten von Programmfehlern in der Fehlersuche |
| `SCHLEIFE_ANZAHL±1` | Wiederholungszahl um eins daneben |
| `SCHLEIFE_NUR_LETZTER` | meint, nur der letzte Befehl werde wiederholt |
| `SCHLEIFE_KOERPER` | Befehl steht fälschlich in oder außerhalb der Schleife |
| `EREIGNIS_FALSCH` | falsches Ereignis gewählt; meint, Programme laufen „von selbst" |
| `GLEICHZEITIG` | meint, zwei Skripte liefen nacheinander statt nebeneinander |
| `BEDINGUNG_UMGEKEHRT` | Falls- und Sonst-Zweig vertauscht |
| `BEDINGUNG_EINMAL` | meint, „falls" prüfe dauerhaft; prüft aber nur im Moment der Ausführung |
| `ZAEHLER_SETZEN_AENDERN` | „setze auf" und „ändere um" verwechselt |
| `ZAEHLER_ALT` | rechnet mit dem alten Wert weiter |
| `COMPUTER_VERSTEHT` | erwartet, dass der Computer die Absicht errät (unvollständiges Programm) |

### 4.4 Wortspeicher (verbindliche Begriffe)

Befehl · Programm · Reihenfolge · Schritt · Start · Ziel · testen · Fehler suchen · Wiederholung (ab Klasse 3 zusätzlich „Schleife") ·
Ereignis („Wenn …") · Bedingung („Falls … sonst …") · Zähler (im Handbuch: Variable) · Figur · Bühne · Block.
Nicht verwenden: Code, Bug, Sprite, Loop, Script (im Handbuch als Fachwort erklärt, in Kindertexten nie).

### 4.5 Modulübersicht mit Standards

| Modul | Konzept | Klasse | Standards | Heft | Lernapp | Studio-Stufe |
|---|---|---|---|---|---|---|
| 0 | Algorithmen im Alltag | 2–4 | GI-I2-K2, MKR-6.2, GI-P5 | Abläufe ordnen, Anleitungen schreiben | `a1_alltag` | – |
| 1 | Befehl und Reihenfolge | 2–4 | GI-I2-K2, LP-SU-SEQ, MKR-6.3, LP-M-WEG | Roboterspiel, Wege im Raster | `r1_wege` | 1 |
| 2 | Fehler suchen | 2–4 | GI-I2-K4 (testen), GI-P2, MKR-6.3 | Wege prüfen und reparieren | `r2_fehlersuche` | 1 (Schritt-Lauf) |
| 3 | Wiederholung | 2–4 | GI-I2-K4, MKR-6.2 | Muster finden und verkürzen | `r3_wiederholung` | 2 |
| 4 | Ereignisse | 3–4 | GI-I3-K4, LP-SU-EVA, MKR-6.1 | Wenn-dann-Spiele, EVA an Alltagsgeräten | `r4_ereignisse` | 3 |
| 5 | Bedingungen | 3–4 | GI-I2-K4 (Verzweigung), MKR-6.3 | Entscheidungsbäume, Sortiermaschine | `r5_bedingungen` | 4 |
| 6 | Zähler | 3–4 | GI-I1 (Daten), GI-I2-K4 | Punktezettel führen, Werte verfolgen | `r6_zaehler` | 5 |
| 7 | Eigene App | 3–4 | GI-P1, GI-P4, MKR-6.3, MKR-6.4 | Planungsbogen, Testprotokoll, Vorstellen | – | 6, freies Projekt |

## 5 Rahmen und Technik

### 5.1 Herkunft des Kerns

Der Kern wird **einmalig** aus `github.com/Bingenberger/mathe_lernapps` (Commit `d87fb1d`, Lizenz CC0) übernommen und danach eigenständig weiterentwickelt.
Es gibt keine Abhängigkeit zur Laufzeit oder im Build. `KERN_HERKUNFT.md` hält Commit, übernommene Dateien und alle Abweichungen fest, damit Verbesserungen später von Hand in beide Richtungen übertragen werden können.

**Übernehmen:** `build.py`, `handbuch.py`, `test.sh`, `core/` (`base`, `rng`, `speech`, `storage`, `profiles`, `log`, `engine`, `feedback`, `numpad`, `inputs`, `embed`, `scorm`, `teacher`, `shell`, `learningview`, `lvui`, `preset`, `link`, `qr`, `hefte`, `baukasten/`, `core.css`, `texts.json`, `template.html`, `index_template.html`), Komponenten `reasons` und `cover`, `assets/fonts`, `assets/svg`, `tools/symbole_holen.py`, `tests/` (Kern-, Baukasten-, LearningView-, Regal-Tests, `e2e_lib.js`, `check_dist.py`), `.github/workflows/pages.yml`.

**Nicht übernehmen:** alle Mathe-Apps, alle Mathe-Komponenten, `core/hefte.json` (wird neu angelegt), `recorder.js`, Mathe-Handbuchtexte, Regressionsdaten `tests/fixtures/v1_0`.

**Ändern bei der Übernahme:**

- Speicher-Präfix `ggs-lernapps:v1:` → `ggs-coding:v1:` (kein gemeinsamer Stand mit Mathe auf demselben Gerät).
- Namensraum `LA` bleibt (erleichtert das Übertragen von Kern-Verbesserungen).
- Manifest-Feld `leitidee` bleibt als Schlüssel, enthält aber den GI-Inhaltsbereich („Algorithmen").
- Regal-Bereiche: Alltag · Wege · Fehler suchen · Wiederholen · Ereignisse · Entscheiden · Zählen · Studio.
- Titel, Texte, Vorschaubilder ohne Mathe-Bezug.

Wo diese Spezifikation nichts festlegt, gilt das Verhalten des übernommenen Kerns (Sterne, Stufenaufstieg, Lernwege F/S/Fuchs, Hilfe-Knopf, Lehrkraftbereich, Kursbaukasten, Vorgaben, Nichtleser-Modus).

### 5.2 Feste Regeln

- Reines HTML, CSS, JavaScript ohne Framework und ohne Laufzeit-Abhängigkeit. Build mit Python 3, Tests mit Node und Playwright (Chromium und WebKit).
- Keine Netzwerkzugriffe im ausgelieferten Code (`tests/check_dist.py` prüft das).
- Dateigröße je App: Ziel 400 KB, Obergrenze 800 KB. Für das Studio gilt nur die Obergrenze.
- Bedienung mit Finger zuerst (iPad, Hoch- und Querformat), zusätzlich Maus und Tastatur.
- Kinderansichten ≥ 20 px Schrift, Bedienziele ≥ 44 px, kein Rot in Rückmeldungen.
- Alle Kindertexte in `texts.json`, kurze Sätze, Du-Form, Wortspeicher aus 4.4. Der Build schreibt Gegenlese-Listen nach `dist/texte/`.
- Keine Personendaten in Projekten, Vorgaben oder Einstellungen. Namen aus LearningView nur als Text ausgeben (`textContent`).
- Kein `localStorage`, wenn LearningView aktiv ist (macht der Kern bereits so).
- Bilder nur aus `assets/symbole/` (symbole.urff.app, CC BY 4.0, freigegeben im Manifest) oder selbst gezeichnete SVG. Töne nur per WebAudio erzeugt, keine Audiodateien.
- Lizenz des Repositorys: CC0 1.0 (wie Mathe). Übernommene Schrift und Bilder behalten ihre Lizenzen (OFL, CC BY 4.0) und ihre Hinweise.
- Veröffentlichung über GitHub Pages unter `https://bingenberger.github.io/pixel/`. Das Repository heißt deshalb `pixel`.

### 5.3 Die Figur

Die Leitfigur heißt **Pixel** und ist ein Käfer. Pixel führt durch Heft, Apps und Studio, ist geschlechtsneutral (in Texten nie „er" oder „sie", immer „Pixel") und gibt dem Projekt den Namen.
Anforderungen: Blickrichtung in Draufsicht eindeutig (Fühler oder Nase vorn), als SVG in vier Richtungen und vier Zuständen (ruhig, läuft, freut sich, stutzt), gut erkennbar bei 32 px.
Eule und Fuchs bleiben die Begleiter der Lernwege wie im Kern.

### 5.4 Programmformat (ein Format für alles)

Lernapps, Studio, Heft-Lösungen und Tests benutzen dasselbe JSON-Format. Ein Programm ist eine Liste von Skripten, ein Skript beginnt mit einem Ereignis.

```json
{
  "v": 1,
  "skripte": [
    { "wenn": { "typ": "start" },
      "tue": [
        { "b": "gehe", "n": 2 },
        { "b": "wiederhole", "n": 4, "tue": [
          { "b": "gehe", "n": 1 },
          { "b": "drehe", "r": "rechts" }
        ]},
        { "b": "falls", "bed": { "t": "frei", "wo": "vorn" },
          "tue":  [ { "b": "gehe", "n": 1 } ],
          "sonst": [ { "b": "drehe", "r": "links" } ] }
      ] }
  ]
}
```

Regeln:

- Werte in Feldern sind entweder eine Zahl, `{ "z": "<Zählername>" }` oder `{ "zufall": [von, bis] }`. Keine Verschachtelung darüber hinaus.
- Bedingungen sind genau ein Vergleich oder eine Abfrage, keine Verknüpfung mit „und"/„oder" in Version 1.
- Unbekannte Blöcke beim Laden: Programm öffnet trotzdem, der Block erscheint grau als „unbekannter Block" und wird übersprungen.
- Formatänderungen laufen über Versionsnummer und Migration wie in `core/storage.js`.

### 5.5 Blockvorrat

Jeder Block hat Kategorie (Farbe **und** Symbol **und** Form), Kindertext und Vorlesetext. Die Stufe bestimmt, ab wann er in der Palette steht.

| Stufe | Kategorie | Blöcke |
|---|---|---|
| 1 | Ereignis | Wenn Start gedrückt |
| 1 | Bewegung | gehe `n` Schritte · gehe nach `oben/unten/links/rechts` · drehe `links/rechts` · gehe zu Feld (auf der Bühne antippen) |
| 1 | Aussehen und Klang | sage `Text` · spiele Ton `Ton` · warte `n` Sekunden · zeige dich · verstecke dich |
| 2 | Wiederholung | wiederhole `n`-mal · wiederhole immer |
| 3 | Ereignis | Wenn ich angetippt werde · Wenn Knopf `Name` gedrückt · Wenn Pfeiltaste `Richtung` (Bildschirm-Steuerkreuz auf Tablets) · sende Nachricht `Name` · Wenn ich Nachricht `Name` empfange |
| 3 | Bühne | wechsle zu Szene `Name` · Wenn Szene `Name` beginnt |
| 4 | Entscheidung | falls `Bedingung` · falls `Bedingung` sonst · wiederhole bis `Bedingung` |
| 4 | Bedingungen | berühre ich `Figur/Rand`? · ist das Feld `vorn/links/rechts` frei? · Zufall: Münze zeigt Kopf? |
| 5 | Zähler | setze `Zähler` auf `n` · ändere `Zähler` um `n` · Bedingung: `Zähler` `= < >` `n` · Wert-Chips Zähler und Zufall in Zahlenfeldern |
| 6 | App-Bausteine | frage `Text` und merke die Antwort · Bedingung: Antwort ist `Text` · setze Text von `Textfeld` auf `Text/Zähler` |

Grenzen je Projekt: 8 Figuren (einschließlich Knöpfe und Textfelder), 4 Szenen, 3 Zähler, 200 Blöcke, Projektdatei ≤ 200 KB.
Koordinaten: Die Bühne ist ein Raster aus 16 × 12 Feldern, gezählt ab 1 von links unten. Keine negativen Zahlen, keine Winkel außer Vierteldrehungen.

### 5.6 Neue Komponenten (in `core/components/`)

**`interp` – Ausführung (reine Logik, in Node testbar)**

- Führt ein Programm schrittweise gegen eine „Welt" aus (Rasterwelt oder Bühne). Die Welt stellt Befehle und Abfragen bereit.
- Schnittstelle: `LA.Interp.create(programm, welt, { maxSchritte, onSchritt, onEnde, onFehler })` → `{ start(ereignis), schritt(), pause(), stopp(), zustand() }`.
- Jeder Schritt meldet den Pfad des aktiven Blocks (für das Aufleuchten, D4).
- Mehrere Skripte laufen im Wechsel, ein Block je Takt und Skript (einfaches Reihum-Verfahren, deterministisch).
- Endlosschutz: `wiederhole immer` gibt nach jedem Durchlauf den Takt ab; `maxSchritte` (Voreinstellung 2000 in Lernapps) beendet mit freundlichem Hinweis.
- Kein `eval`, keine Funktionserzeugung aus Text. Laufzeitfehler (gegen die Wand) sind Ereignisse der Welt, kein Absturz.
- Zufall nur über `LA.rng` mit festem Startwert, damit Läufe wiederholbar sind.

**`grid` – Rasterwelt für die Lernapps**

- Felder, Wände, Start mit Blickrichtung, Ziele, Sammeldinge, optional Malspur (für Muster).
- Zustand als reine Daten (`{ b, h, waende, figur:{x,y,r}, dinge, spur }`), Darstellung als SVG, Bewegung animiert, Tempo einstellbar, „Bewegung reduzieren" beachten.
- `LA.Grid.simulate(welt, programm)` liefert Endzustand und Verlauf ohne Darstellung (für Aufgabenprüfung und Tests).
- Hilfen: Geisterfigur zeigt den geplanten Weg; Sicht-der-Figur-Pfeile für `PERSPEKTIVE`.

**`blocks` – Blockeditor**

- Zwei Layouts mit gleichem Datenformat: `streifen` (waagerechte Befehlskarten, Module 0 bis 2) und `stapel` (senkrechte Blöcke mit Klammerblöcken für Wiederholung und Entscheidung).
- Zwei gleichwertige Bedienwege: Ziehen (Pointer Events, mit Einrast-Vorschau) und Antippen (Block antippen, dann Einfügestelle antippen).
- Zahlenfelder über den Ziffernblock des Kerns, Auswahlfelder als große Auswahlknöpfe, Textfelder über die Gerätetastatur (höchstens 40 Zeichen).
- Optionen: `palette` (erlaubte Blöcke), `maxBloecke`, `fest` (vorgegebene, nicht löschbare Blöcke), `luecken` (Lückenprogramm), `readonly`, `aktiv(pfad)` (Aufleuchten).
- Rückgängig und Wiederholen, Papierkorb mit Rückfrage erst ab drei Blöcken, Vorlesen jedes Blocks über den Lautsprecher-Knopf.
- Tastatur: Pfeiltasten bewegen die Marke, Eingabetaste nimmt auf und setzt ab.

**`buehne` – Bühne für das Studio**

- Raster 16 × 12, Figuren (Bild aus der Bibliothek, Knopf, Textfeld), Szenen mit Hintergrund aus der Bibliothek, Sprechblasen, Bildschirm-Steuerkreuz.
- Setzt Figuren beim Start auf ihre Ausgangslage zurück (sichtbarer „Zurück auf Anfang"-Knopf).
- Stellt dem Interpreter die Welt-Schnittstelle bereit; Ereignisse der Bühne starten Skripte.

### 5.7 Aufbau einer Lernapp

Wie im Kern: `apps/<app>/manifest.json`, `texts.json`, `app.js`, `tasks.test.js`, `handbuch.md`, `README.md`; Anmeldung über `LA.app = { modes: { … } }` mit `generate`, `check`, `render`, `applyHint`, `praise`, `variant`, `example`, `label`, `resultText`.

Zusätze für Coding:

- **Aufgaben aus der Lösung erzeugen:** `generate` baut zuerst ein Lösungsprogramm und daraus die Welt. So ist jede Aufgabe lösbar. `tasks.test.js` prüft 10 000 Aufgaben je Modus × Stufe × Lernweg auf Lösbarkeit, Mindest- und Höchstlänge und Eindeutigkeit, wo die Übungsform sie verlangt.
- **Prüfen über das Ergebnis:** `check` lässt das Kinderprogramm mit `LA.Grid.simulate` laufen und vergleicht den Endzustand (D7). Fehlercodes entstehen aus dem Vergleich mit gezielt abgewandelten Programmen (z. B. Lösung mit vertauschter Drehrichtung ergibt denselben Endzustand → `LINKS_RECHTS`).
- **Hilfe 1:** Schritt-Lauf bis zu der Stelle, an der die Figur vom Ziel abweicht; die Stelle im Programm wird markiert. **Hilfe 2:** Lösung mit Vorführung.
- **Übungsformen** folgen D2. Jede App nennt im Manifest je Übungsform `phase` (1–4) und im Handbuch die didaktische Funktion.
- **Manifest-Zusatz je Kompetenz:** `"standards": ["GI-I2-K2", "MKR-6.3"]` (Pflicht, mindestens einer; Build bricht sonst ab) und `"hefte"` wie im Kern.

### 5.8 Die Lernapps

Kürzel: `a` Alltag, `r` Rasterwelt, `s` Studio, `k0` Kern-Demo. Stufen sind Vorschläge; die Feinplanung steht im jeweiligen Auftrag.

**`a1_alltag` – Abläufe im Alltag (Modul 0)**
Übungsformen: Bilder eines Ablaufs ordnen (1) · fehlenden Schritt finden (2) · Anleitung für ein Legebild befolgen (1) · Anleitung so schreiben, dass sie eindeutig ist, aus Satzbausteinen (4, Partner).
Fehlercodes: `REIHENFOLGE`, `BEFEHL_FEHLT`, `COMPUTER_VERSTEHT`.

**`r1_wege` – Wege programmieren (Modul 1)**
Übungsformen: Wo kommt die Figur an? (1) · Welches Programm passt zum Weg? (2) · Programm legen (4) · Sammle alles ein (4) · Kürzester Weg (4, Forscher) · Partner: ansagen und legen (4, Partner).
Stufen: 1 Pfeile in Draufsicht, bis 4 Befehle · 2 Pfeile, bis 8 Befehle, Hindernisse · 3 Sicht der Figur (vor, drehen), bis 6 Befehle · 4 Sicht der Figur, bis 10 Befehle, Start in beliebiger Blickrichtung.
Fehlercodes: `PERSPEKTIVE`, `LINKS_RECHTS`, `DREHEN_ALS_GEHEN`, `ZAEHLEN±1`, `REIHENFOLGE`.

**`r2_fehlersuche` – Fehler suchen (Modul 2)**
Übungsformen: Läuft das Programm zum Ziel? ja/nein mit Begründung (1) · Zeige den Befehl, der nicht stimmt (2) · Repariere das Programm (3) · Zwei Fehler (3, Forscher).
Eingebaute Fehlerarten: fehlender, überzähliger, falscher Befehl, vertauschte Reihenfolge, falsche Zahl.
Fehlercodes: `BEFEHL_FEHLT`, `BEFEHL_ZUVIEL`, `BEFEHL_FALSCH`, `REIHENFOLGE`, `ZAEHLEN±1`.

**`r3_wiederholung` – Wiederholung (Modul 3)**
Übungsformen: Was malt die Figur? (1, Malspur) · Finde das Muster im langen Programm (2) · Mach es kürzer (3) · Baue mit Wiederholung (4) · Wiederholung in der Wiederholung (4, Forscher).
Fehlercodes: `SCHLEIFE_ANZAHL±1`, `SCHLEIFE_NUR_LETZTER`, `SCHLEIFE_KOERPER`.

**`r4_ereignisse` – Ereignisse (Modul 4)**
Übungsformen: Was passiert, wenn …? (1) · Welches Ereignis startet das? (2) · Eingabe, Verarbeitung, Ausgabe zuordnen (2, EVA) · Zwei Figuren, zwei Skripte: Wer ist wann wo? (1) · Baue: Die Figur reagiert auf Antippen und Knopf (4).
Fehlercodes: `EREIGNIS_FALSCH`, `GLEICHZEITIG`, `COMPUTER_VERSTEHT`.

**`r5_bedingungen` – Bedingungen (Modul 5)**
Übungsformen: Welchen Weg nimmt die Figur? (1) · Sortiermaschine: Was kommt in welche Kiste? (1) · Welche Bedingung fehlt? (2) · Ein Programm für drei Welten (4) · Wiederhole bis … (4).
Fehlercodes: `BEDINGUNG_UMGEKEHRT`, `BEDINGUNG_EINMAL`, `SCHLEIFE_KOERPER`.

**`r6_zaehler` – Zähler (Modul 6)**
Übungsformen: Was zeigt der Zähler am Ende? (1, Wertetabelle zum Mitschreiben) · Setzen oder ändern? (2) · Punkte zählen beim Einsammeln (3) · Baue ein Zählprogramm (4).
Fehlercodes: `ZAEHLER_SETZEN_AENDERN`, `ZAEHLER_ALT`, `SCHLEIFE_ANZAHL±1`.

### 5.9 Das Studio (`s1_studio`)

Eine App mit einem freien Modus (`"free": true`).

**Bildschirm:** links Palette (nach Kategorie), Mitte Programm der gewählten Figur, rechts Bühne mit Start, Stopp, Schritt, Tempo, „Zurück auf Anfang". Unter der Bühne die Figurenleiste und die Szenen. Im Hochformat liegt die Bühne oben. Die drei Bereiche tragen die Überschriften Eingabe (Ereignisse), Programm, Ausgabe (Bühne) (D13).

**Blockstufen 1 bis 6** nach Abschnitt 5.5. Die Stufe kommt aus der Vorgabe der Lehrkraft (Einstellung `blockStufe`), sonst wählt das Kind aus den freigeschalteten Stufen. Eine Stufe gilt als freigeschaltet, wenn die Lehrkraft sie freigibt oder das Kind die Auftragskarten der vorigen Stufe abgeschlossen hat. Die automatische Freischaltung ist fest eingebaut; die Lehrkraft kann zusätzlich Stufen vorab freigeben oder über die Vorgabe eine Stufe festhalten.

**Auftragskarten** (D3), je Stufe mindestens sechs, im Paket enthalten:

- *Ausprobieren:* fertiges Projekt, Vorhersage-Frage vor dem Start, dann laufen lassen.
- *Verändern:* fertiges Projekt mit zwei bis drei Aufträgen („Lass die Figur doppelt so weit gehen").
- *Erfinden:* leeres oder halb leeres Projekt mit Ziel („Baue ein Quiz mit drei Fragen") und Verweis auf den Planungsbogen im Heft.

Themen bewusst breit (D9): Geschichte mit zwei Figuren, Muster malen, Tonfolge, Klick-Spiel, Fang-Spiel, Quiz, Würfel-App, Zähl-App.
Karten vom Typ Verändern prüfen ihre Aufträge automatisch am Programm oder am Lauf, soweit das eindeutig geht; sonst hakt das Kind selbst ab.

**Projekte:**

- Format: `{ v, titel, stufe, szenen, figuren:[{ id, art, bild, start:{x,y,r}, programm }], zaehler, karte? }`.
- Mehrere Projekte je Kind (höchstens 12), Liste mit Vorschaubild (SVG aus dem Ausgangszustand, kein Bildschirmfoto).
- Datei-Export und -Import (`<titel>.codingprojekt`, JSON). Import prüft Format, Größe und Grenzen und verwirft alles Unbekannte.
- **Als App speichern:** erzeugt im Browser eine eigenständige HTML-Datei, die nur das Projekt abspielt (Spieler-Ansicht ohne Editor). So nimmt das Kind seine App mit nach Hause.

**Für die Lehrkraft:**

- *Bausteine-Nachweis:* Das Studio liest aus jedem Projekt ab, welche Grundbausteine vorkommen (Reihenfolge, Wiederholung, Ereignisse, Entscheidung, Zähler) und ob das Projekt gelaufen ist. Anzeige in der Auswertung des Kindes und in der Klassenansicht. Das ist eine Beobachtungshilfe, keine Bewertung.
- *Nur ansehen:* Projekt läuft, Blöcke sind sichtbar, nichts ist änderbar (LearningView `studentReview`, Lehrkraftbereich).
- *Vorgabe:* `blockStufe`, `karte` oder eigenes `startprojekt`, `auftrag` (Text), `maxFiguren`. Über Kursbaukasten und LearningView-Einstellungen setzbar.

### 5.10 Erweiterungen am Kern

| Nr. | Erweiterung | Inhalt |
|---|---|---|
| K1 | **Projektspeicher** | `ctx.store.get(key)`, `ctx.store.set(key, wert)`, `ctx.store.size()`. Liegt je Profil in `pdata.app`. Fließt in LearningView in den Speicherstand ein (Format `{version, app, lp, pdata}` bleibt, Grenze 1 MiB; wird es eng, kürzt der Kern zuerst das Protokoll, nie Projekte, und warnt ab 800 KB). Einzeldatei: Gerätespeicher. |
| K2 | **Fertig-Meldung** | `ctx.done({ anteil })`. LearningView: Ergebnis erst jetzt melden (jede Meldung schließt die Aufgabe ab, nur 100 % gilt als erledigt). SCORM: `completed` und Punkte. Im Studio löst der Knopf „Ich bin fertig" die Meldung aus, bei Karten vom Typ Verändern erst nach erfüllten Aufträgen. |
| K3 | **Ansehen-Modus** | `mode.review(box, daten, ctx)` für freie Modi; genutzt von `lvui` (studentReview), Klassenansicht und Lehrkraftbereich. |
| K4 | **SCORM und Projekte** | `cmi.suspend_data` bleibt bei höchstens 4000 Zeichen (Stufen, Sterne, Zähler, Bausteine-Nachweis). Projekte liegen im SCORM-Paket im Gerätespeicher und im Datei-Export; das Studio weist beim Start einmal darauf hin. Ergibt der Moodle-Test in Auftrag 10, dass Moodle deutlich mehr annimmt, wird die Grenze je App über das Manifest einstellbar (`scormMax`) und das aktuelle Projekt mitgespeichert. |
| K5 | **Standards** | `core/standards.json`, `core/errorcodes.json`, Prüfung im Build, Tabellen im Handbuch und in der Lehrkraftansicht des Regals (Suche nach Standard-Kürzel). |

### 5.11 Anbindungen (Verhalten wie im übernommenen Kern, hier nur die Besonderheiten)

**LearningView:** Hochladen als einzelne HTML-Datei. Speichern verlangt die Abgabeform „keine", je Aufgabe ein speichernder Inhalt: jede Lernapp und jedes Studio-Projekt ist eine eigene LearningView-Aufgabe. Klassenansicht des Studios: Tabelle mit Projektname, Stufe, Bausteine-Nachweis, „gelaufen"; Antippen öffnet den Ansehen-Modus. Abgelehnte Freigabe der Klassendaten wird erklärt, nicht als leere Klasse gezeigt.

**SCORM 1.2 (Moodle, Logineo LMS):** wie im Kern; Abschluss nach `abschluss` Runden bzw. nach `ctx.done`.

**Einzeldatei:** Profile und Lehrkraftbereich wie im Kern.

### 5.12 Arbeitshefte und Unplugged-Material

Die Hefte werden mit **abgen** im Format `.ablatt` gesetzt, wie die übrigen Hefte der Schule. Dieses Repository liefert dafür Inhalte, Bilder und Prüfungen, aber keinen eigenen Heft-Satz.
`[PLATZHALTER: Ort von abgen und der Formatbeschreibung für .ablatt]` Ohne diese Angabe beginnt Auftrag 9 nicht; Code liest die Formatbeschreibung zuerst und rät das Format nicht.

- **Heft 1** (Module 0 bis 3, ab Klasse 2), **Heft 2** (Module 4 bis 7, Klasse 3/4), dazu je ein **Lösungsheft**. Format und Umfang nach den Möglichkeiten von abgen `[ENTSCHEIDUNG: DIN A4 hoch, 24 bis 32 Seiten als Vorschlag]`.
- Quellen in `heft/<heft>/` als `.ablatt`-Dateien. Die fertigen PDF liegen in `dist/hefte/`; ob Code abgen selbst aufruft oder Florian setzt, richtet sich nach der Formatbeschreibung.
- **Bilder für das Heft erzeugt dieses Repository:** `python3 build.py --heftbilder` schreibt Blockbilder, Rasterwelten, Befehlskarten, Wertetabellen und QR-Codes als SVG (und PNG, falls abgen das braucht) nach `heft/bilder/`. Grundlage ist `heft/aufgaben.json`: je Aufgabe Welt, Programm und Lösung im Programmformat aus 5.4. So sehen Heft und App gleich aus.
- **Lösungen werden nachgerechnet:** `LA.Grid.simulate` prüft jede Lösung aus `heft/aufgaben.json`; der Build bricht ab, wenn eine nicht stimmt. Die Bilder für das Lösungsheft entstehen aus denselben Daten.
- Weitere Bilder aus der Symbol-Bibliothek (symbole.urff.app), wie in den anderen Heften.
- Jede Seite trägt im Kopf Modul und „Ich kann …"-Satz. `core/hefte.json` hält je Seite die Standard-Kürzel und verbindet Heftseiten und Apps in beide Richtungen.
- QR-Codes führen zur passenden Übungsform (Link-Generator des Kerns, lokal erzeugt). Basisadresse: `https://bingenberger.github.io/pixel/` (als Build-Einstellung, damit sie sich ändern lässt).
- Seitentypen je Modul: Einstieg im Raum (Spielanleitung) · Entdecken · Üben in drei Niveaus (Symbole der Lernwege) · „Am Tablet" (QR) · Knobelseite · Rückblick („Das kann ich jetzt", Selbsteinschätzung) · in Heft 2 zusätzlich „Wo stecken Programme?" (MKR 6.4).
- Modul 7 im Heft: Planungsbogen (Idee, Figuren, Was passiert wann?), Testprotokoll (Was sollte passieren? Was ist passiert?), Rückmeldebogen für ein Partnerkind, Vorstellkarte.
- **Unplugged-Material** (`dist/material/`, PDF): Befehlskarten zum Ausschneiden (identische Symbole wie in der App), Bodenraster-Plan, Rollenkarten Roboter/Programmierer/Prüfer, Blockkarten für die Tafel, Wortspeicher-Plakat.

### 5.13 Handbuch und Regal

- Handbuch wie im Kern aus `apps/<app>/handbuch.md` und `handbuch/grundlagen.md`, als PDF, DOCX und im Regal.
- Grundlagen-Kapitel neu: Warum Programmieren in der Grundschule · Standards-Übersicht (Tabelle aus `standards.json`) · die 14 Prinzipien · Fehlvorstellungen erkennen · Reihenplanung je Modul (Stundenfolge Heft → App → Studio) · Einsatz in LearningView und Moodle · Beobachtungsbogen zum Bausteine-Nachweis.
- Regal: Kinderansicht nach Bereichen, Lehrkraftansicht mit Standards-Spalte, Heftbezug und Suche.

## 6 Arbeitsweise für Claude Code

- **Ein Auftrag je Sitzung.** Vor Beginn diese Datei und `README.md` lesen. Nichts aus späteren Aufträgen vorziehen.
- **Zuerst Tests, dann Code.** Ein Auftrag ist fertig, wenn seine Abnahmepunkte erfüllt sind, `./test.sh` für alle betroffenen Apps in Chromium und WebKit grün ist und `tests/check_dist.py` keine Überschreitung meldet.
- **README pflegen:** Tabelle „App | Stand", neue Festlegungen unter „Festlegungen im Kern".
- **Spielraum:** Wo diese Datei nichts festlegt, entscheidet Code im Sinn der Prinzipien D1 bis D14, hält die Entscheidung im README fest und fragt nur bei `[ENTSCHEIDUNG]`-Punkten nach.
- **Texte:** neue Kindertexte immer in `texts.json`; nach jedem Auftrag die Gegenlese-Liste nennen.
- **Keine stillen Formatänderungen:** Programmformat, Manifest, Speicherstand nur mit Versionsnummer, Migration und Test.
- **Commits** klein und beschreibend, `dist/` mit einchecken (GitHub Pages).

## 7 Aufträge

### Auftrag 0 – Repository und Kern

Repository `pixel` anlegen, Kern nach 5.1 übernehmen und anpassen, `KERN_HERKUNFT.md` schreiben, Demo-App `k0_demo` (eine Übungsform „Tippe den Befehl an", ohne Rasterwelt), Regal, Kursbaukasten, GitHub-Pages-Workflow.
**Abnahme:** Kern-, Baukasten-, LearningView- und Regal-Tests grün; kein Wort „Mathe" und keine Mathe-Komponente in `dist/`; Speicher-Präfix geändert und getestet; `k0_demo` läuft als Einzeldatei, SCORM-Paket und im nachgebauten LearningView-Fenster.

### Auftrag 1 – Standards und Fehlercodes (K5)

`core/standards.json` und `core/errorcodes.json` nach Abschnitt 4 anlegen; Manifest-Prüfung im Build; Standards-Tabelle im Handbuch und im Regal.
**Abnahme:** Build bricht bei Kompetenz ohne Standard und bei unbekanntem Kürzel ab; Test dafür vorhanden; Tabelle erscheint im Regal.

### Auftrag 2 – Programmformat und Interpreter

Format nach 5.4, `interp` nach 5.6, alle Blöcke der Stufen 1 bis 5 gegen eine Test-Welt.
**Abnahme:** Node-Tests für jeden Block, für das Reihum-Verfahren mit zwei Skripten, Endlosschutz, unbekannte Blöcke, Wiederholbarkeit bei gleichem Startwert; 1000 zufällige Programme laufen ohne Ausnahme durch.

### Auftrag 3 – Rasterwelt

`grid` nach 5.6 mit Pixel als SVG nach 5.3, Wänden, Zielen, Sammeldingen, Malspur, Geisterfigur.
**Abnahme:** `simulate` stimmt mit dem animierten Lauf überein (Test); Layout in vier Formaten; Bewegung reduzierbar.

### Auftrag 4 – Blockeditor

`blocks` nach 5.6 mit beiden Layouts und beiden Bedienwegen.
**Abnahme:** Jede Aufgabe aus Auftrag 5 lässt sich in WebKit nur durch Antippen und nur durch Ziehen lösen (Browser-Test); Tastaturbedienung; Rückgängig; Lückenprogramm; Aufleuchten im Takt des Interpreters.

### Auftrag 5 – `r1_wege`

Nach 5.8, mit Handbuchtext und Heftbezug.
**Abnahme:** 10 000 Aufgaben je Modus × Stufe × Lernweg lösbar; jeder Fehlercode durch einen Test ausgelöst; Hilfe 1 zeigt die Abweichungsstelle.

### Auftrag 6 – `a1_alltag`

Nach 5.8. Bilder aus der Symbol-Bibliothek, Freigabe-Kontaktbogen erzeugen `[MANUELL: Bilder freigeben]`.

### Auftrag 7 – `r2_fehlersuche`

Nach 5.8. Fehler werden beim Erzeugen gezielt in ein Lösungsprogramm eingebaut; die Aufgabe ist nur gültig, wenn das fehlerhafte Programm das Ziel verfehlt.

### Auftrag 8 – `r3_wiederholung`

Nach 5.8, mit Malspur-Aufgaben.

### Auftrag 9 – Heft 1, Lösungsheft 1, Unplugged-Material

Nach 5.12, Module 0 bis 3. Reihenfolge: Formatbeschreibung von abgen lesen → Seitenplan als Tabelle vorlegen und freigeben lassen `[ENTSCHEIDUNG: Seitenplan]` → `heft/aufgaben.json` und Heftbilder → `.ablatt`-Dateien. Das Unplugged-Material entsteht wie die Heftbilder aus dem Repository (PDF über Chromium).
**Abnahme:** `.ablatt`-Dateien werden von abgen ohne Fehler gesetzt `[MANUELL, falls Code abgen nicht aufrufen kann]`; alle Lösungen vom Build nachgerechnet; alle QR-Ziele existieren; Blockbilder gleichen der App.

### Auftrag 10 – Kern-Erweiterungen K1 bis K4 und Echt-Tests

K1 bis K4 nach 5.10 an `k0_demo` mit einem kleinen freien Modus erproben. Prüfprotokoll `docs/echttest.md` als Liste zum Abhaken anlegen.
`[MANUELL]` LearningView mit Schüler- und Lehrerkonto: speichern, schließen, wieder öffnen; Fertig-Meldung; Klassenansicht mit und ohne Freigabe; Ansehen-Modus.
`[MANUELL]` Moodle/Logineo LMS: Paket hochladen, Abschluss, Fortsetzen; Zwischenstand mit 3 000 und mit 20 000 Zeichen (entscheidet über `scormMax`).
**Abnahme:** automatische Tests grün; Ergebnisse der Echt-Tests im Protokoll eingetragen; Folgen daraus als Festlegung im README.

### Auftrag 11 – Bühne und Studio, Version 1

`buehne`, `s1_studio` mit Blockstufen 1 und 2, Projekten (K1), Export und Import, Auftragskarten der Stufen 1 und 2, Ansehen-Modus.
**Abnahme:** Projekt übersteht Neuladen in allen drei Auslieferungen (SCORM nach K4); Import weist kaputte und zu große Dateien freundlich ab; ein Kind kann mit zwei Figuren eine kleine Geschichte bauen (Browser-Test spielt das durch).

### Aufträge 12 bis 14 – `r4_ereignisse`, `r5_bedingungen`, `r6_zaehler`

Je ein Auftrag nach 5.8.

### Auftrag 15 – Studio, Version 2

Blockstufen 3 bis 6: Ereignisse, Nachrichten, Szenen, Knöpfe, Textfelder, Steuerkreuz, Entscheidungen, Zähler, Frage und Antwort; Auftragskarten dazu.
**Abnahme:** Beispielprojekte Quiz, Klick-Spiel, Fang-Spiel, Würfel-App und Zähl-App liegen als Karten vor und laufen in WebKit.

### Auftrag 16 – Bausteine-Nachweis, Klassenansicht, Vorgaben

Nach 5.9 „Für die Lehrkraft" und 5.11.

### Auftrag 17 – „Als App speichern"

Spieler-Ansicht und Export nach 5.9.
**Abnahme:** exportierte Datei läuft offline per Doppelklick, enthält keinen Editor, bleibt unter 800 KB.

### Auftrag 18 – Heft 2, Lösungsheft 2

Module 4 bis 7 nach 5.12, wieder mit freizugebendem Seitenplan.

### Auftrag 19 – Handbuch, Regal, Abschluss

Handbuch nach 5.13, Vorschaubilder, Sammel-ZIPs, Regressionstest über alle Apps, Durchsicht aller Kindertexte gegen den Wortspeicher (Test: verbotene Wörter kommen in keiner `texts.json` vor).

### Danach – Erprobung `[MANUELL]`

Module 0 bis 3 in einer zweiten und einer dritten Klasse, Module 4 bis 7 in einer vierten Klasse. Beobachtungen als Issues; Überarbeitung als eigene Aufträge.

## 8 Entscheidungen

**Getroffen (2026-12-08):** Leitfigur Pixel (Käfer) · Lizenz CC0 · Hefte mit abgen im Format `.ablatt` · Blockstufen schalten sich automatisch frei · Adresse `bingenberger.github.io/pixel`, Repository `pixel` · eigener Blockeditor statt Blockly · Kern einmalig aus `mathe_lernapps` übernommen.

**Offen:**

1. Ort von abgen und der Formatbeschreibung für `.ablatt` (5.12, vor Auftrag 9).
2. Format und Umfang der Hefte (5.12).
3. Seitenpläne der Hefte (Aufträge 9 und 18).

## 9 Quellen

- Gesellschaft für Informatik (2019): Kompetenzen für informatische Bildung im Primarbereich. https://dl.gi.de/handle/20.500.12116/20121
- Ministerium für Schule und Bildung NRW (2021): Lehrplan Sachunterricht Primarstufe. https://lehrplannavigator.nrw.de/system/files/media/document/file/ps_lp_su_einzeldatei_2021_08_02.pdf
- Medienkompetenzrahmen NRW. https://www.schulministerium.nrw/sites/default/files/documents/Medienkompetenzrahmen_NRW.pdf
- Integration des MKR in den Lehrplan Mathematik Primarstufe. https://schulentwicklung.nrw.de/materialdatenbank/material/download/11333
- KMK (2017): Strategie „Bildung in der digitalen Welt".
- LearningView Embed API. https://learningview.org/embed-api.php
- Kern-Herkunft: https://github.com/Bingenberger/mathe_lernapps (Commit `d87fb1d`)
- Zu den Prinzipien D2, D3, D4 (ohne Link, im Handbuch auszuführen): PRIMM (Sentance u. a.), Use–Modify–Create (Lee u. a.), Notional Machine (du Boulay; Sorva), CS Unplugged (Bell u. a.).
