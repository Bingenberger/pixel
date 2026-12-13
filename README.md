# Pixel – Coding-Lernumgebung für die Grundschule (GGS Niederkassel)

Arbeitsgrundlage ist `CODING_LERNAPPS.md` (Spezifikation mit allen Aufträgen). Der Kern stammt aus den Mathe-Lernapps,
Herkunft und Abweichungen stehen in [`KERN_HERKUNFT.md`](KERN_HERKUNFT.md).

Jede App wird zu **einer** HTML-Datei gebaut, die per Doppelklick offline läuft, dazu ein SCORM-1.2-Paket. Dieselbe Datei läuft in LearningView.

| App | Stand |
|---|---|
| `k0_demo` Befehle (Demo für den Kern, nicht im Regal) | fertig (Auftrag 0), Standards ergänzt (Auftrag 1), Figur Pixel (Auftrag 3), freier Modus „Mein Weg“ (Auftrag 10) |
| `a1_alltag` Abläufe im Alltag (Modul 0) | fertig (Auftrag 6), vier Übungsformen, vier Stufen, 45 Bilder von symbole.urff.app; Heft 1 Modul 0 (Auftrag 9) |
| `r1_wege` Wege programmieren (Modul 1) | fertig (Auftrag 5), sechs Übungsformen, vier Stufen; Heft 1 Modul 1 (Auftrag 9) |
| `r2_fehlersuche` Fehler suchen (Modul 2) | fertig (Auftrag 7), vier Übungsformen, vier Stufen; Heft 1 Modul 2 (Auftrag 9) |
| `r3_wiederholung` Wiederholung (Modul 3) | fertig (Auftrag 8), fünf Übungsformen mit Malspur, vier Stufen; Heft 1 Modul 3 (Auftrag 9) |
| `r4_ereignisse` Ereignisse (Modul 4) | fertig (Auftrag 12), fünf Übungsformen auf der Bühne (8 × 6), vier Stufen; Heft 2 Modul 4 folgt (Auftrag 18) |
| `r5_bedingungen` Bedingungen (Modul 5) | fertig (Auftrag 13), fünf Übungsformen (Weg lesen, Sortiermaschine, fehlende Bedingung, ein Programm für drei Welten, wiederhole bis), vier Stufen; Heft 2 Modul 5 folgt (Auftrag 18) |
| `r6_zaehler` Zähler (Modul 6) | fertig (Auftrag 14), vier Übungsformen (Zähler am Ende mit Zettel, setzen oder ändern, Punkte beim Einsammeln, Zählprogramm in drei Welten), vier Stufen; Heft 2 Modul 6 folgt (Auftrag 18) |
| `s1_studio` Studio | Version 1 (Auftrag 11): Projekte, Blockstufen 1 und 2, zwölf Auftragskarten, Export und Import, Ansehen-Modus. Version 2 (Auftrag 15): Blockstufen 3 bis 6 (Ereignisse, Nachrichten, Szenen, Knöpfe, Textfelder, Steuerkreuz, Entscheidungen, Zähler, Frage und Antwort), 36 Auftragskarten mit den Beispielprojekten Klick-Spiel, Fang-Spiel, Zähl-App, Würfel-App und Quiz. Auftrag 16: Bausteine-Nachweis (je Projekt, „gelaufen“), Klassenansicht im Lehrkraftbereich und in LearningView, Vorgaben (Blockstufe festhalten, Stufen vorab freigeben, Auftragskarte oder eigenes Startprojekt, Auftrag als Text, Höchstzahl der Figuren). Offen: „Als App speichern“ (Auftrag 17) |

| Hefte und Material | Stand |
|---|---|
| Heft 1 (Module 0–3, 30 Seiten) und Lösungsheft 1 (15 Seiten) | fertig (Auftrag 9): Quellen `heft/heft1/*.ablatt`, mit abgen gesetzt nach `dist/hefte/heft1.pdf` und `loesungsheft1.pdf` |
| Unplugged-Material | fertig (Auftrag 9): `dist/material/` Befehlskarten, Bodenraster, Rollenkarten, Tafelkarten, Wortspeicher-Plakat |

| Kern | Stand |
|---|---|
| Standards und Fehlercodes (K5) | fertig (Auftrag 1) |
| Projektspeicher (K1), Fertig-Meldung (K2), Ansehen-Modus (K3), SCORM und Projekte (K4) | fertig (Auftrag 10), an `k0_demo` erprobt; Echt-Tests in LearningView und Moodle offen (`docs/echttest.md`). Auftrag 16: Klassenansicht der App (`LA.app.classView`) im Lehrkraftbereich und in LearningView, Ansehen-Modus öffnet ein bestimmtes Projekt (`ctx.oeffne`), Nachweis der App im SCORM-Stand (`LA.app.scormInfo`) |
| Vorgaben (Kursbaukasten, LearningView-Einstellungen, Lehrkraftbereich, Link) | fertig (Auftrag 1 bis 10); Text- und Datei-Einstellungen (`settingsInfo.text`, `settingsInfo.datei`, Länge `max`) (Auftrag 16) |
| Programmformat (`programm`) und Interpreter (`interp`) | fertig (Auftrag 2), Blöcke der Stufen 1 bis 5; Stufe 6 (frage, Antwort-Bedingung, setze Text), Skript wartet auf die Antwort (Auftrag 15) |
| Figur Pixel (`pixel`) und Rasterwelt (`grid`) | fertig (Auftrag 3), vorgezeichnetes Bild `vorlage` (Auftrag 8) |
| Bühne (`buehne`) | Version 1 (Auftrag 11): Raster 16 × 12, Figuren aus der Bibliothek, Hintergründe, Sprechblasen, Welt für den Interpreter, Projektprüfung für den Import, Vorschaubild; kleinere Bühne (`b`, `h`), Ereignisse nacheinander in `simulate`, Figur antippen (`onFigur`), Buchstaben auf Feldern (`zeichen`) (Auftrag 12). Version 2 (Auftrag 15): Knöpfe und Textfelder, Frage und Antwort, Zähler in Welt und Ansicht, Berühren einer bestimmten Figur, Antippen eines Knopfs (`antippen`) |
| Blockeditor (`blocks`) | fertig (Auftrag 4), Layouts `streifen` und `stapel`; Kartenansicht (Auftrag 5); Zahlen auf Karten ändern, Befehl antippen (Auftrag 7); Wiederholung als waagerechte Klammer in der Kartenansicht (Auftrag 8); Palette nach Kategorie und „gehe zu“ durch Antippen der Bühne (Auftrag 11); Ereignis eines Programmteils wählen (`ereignisWahl`), Ereignisse verdecken (`verdeckt`), Kurzform „Wenn Knopf A“ (Auftrag 12); Bedingungen verdecken, auch einzeln (`bedVerdeckt`), Bedingung gelegter Karten antippen (Auftrag 13); letzte Stelle im Schleifeninhalt ganz antippbar (Auftrag 14); Programmteile anlegen und wegwerfen (`skriptNeu`), bekannte Namen (`namen`), Wert-Chips Zähler und Zufall (`werte`), Felder einer Bedingung einstellen (`bedFelder`), Namen der Figuren beim Berühren (`figurNamen`), Kategorie „App“ (Auftrag 15) |

## Bauen und testen

```bash
python3 build.py k0_demo --scorm     # dist/k0_demo.html, dist/scorm/k0_demo_scorm.zip, dist/texte/k0_demo_kindertexte.txt
python3 build.py --all --scorm       # alle Apps, Regal (dist/index.html), Kursbaukasten, Sammel-ZIPs
./test.sh k0_demo --webkit --kern    # bauen + alle Tests in Chromium und WebKit, mit den Kern-Tests
./test.sh r1_wege --webkit          # dasselbe für eine App
python3 build.py --heftbilder        # Heftaufgaben nachrechnen, Heftbilder aus dist/ zeichnen (heft/bilder/)
python3 build.py --hefte --material  # dazu .ablatt-Dateien, Heftverweise, Satz mit abgen (dist/hefte/), Material (dist/material/)
```

Die Hefte brauchen abgen (Ordner `~/abgen` oder Umgebungsvariable `ABGEN_PATH`, darin `apps/web/dist-html/abgen.html`) und Playwright.
Ändern sich dabei Heftverweise in den Manifesten, meldet der Build „Heftverweise neu“; dann die Apps neu bauen (`python3 build.py --all`).

Für die Browser-Tests (nur Entwicklung) werden Node.js und Playwright gebraucht:
`PW_PATH` = Pfad zum playwright-Modul, `CHROME_PATH` = Chromium, `WEBKIT_PATH` = WebKit-Startskript (`pw_run.sh`).
`test.sh` liest diese Pfade aus `tests/env.local.sh`, falls die Datei vorhanden ist (nicht eingecheckt).

| Test | Aufruf | prüft |
|---|---|---|
| Kernlogik | `node tests/core.test.js` | Zufall, Speicher (Präfix `ggs-coding`), Migration, Profile, Export/Import, Rundenablauf, Stufen, Leitner, Protokoll, SCORM-Stand (auch mit Nachweis der App) |
| Projektspeicher, Fertig-Meldung | `node tests/store.test.js` | `ctx.store` (Kopien, Grenze 960 KiB, Warnung ab 800 KB, nur lesen), LearningView-Stand kürzt das Protokoll und nie Projekte, Export/Import mit Projekten, `done` (LearningView-Ergebnis, SCORM completed und Punkte, Nachricht ans Elternfenster), `suspend_data` ≤ 4000 ohne Projekte, Speichertest |
| Vorgaben, Baukasten, LearningView | `node tests/preset.test.js`, `baukasten.test.js`, `learningview.test.js` | Kursbaukasten-Vorgaben (auch Text- und Datei-Einstellungen mit Längengrenze), ZIP und Link, LearningView-Protokoll |
| Aufgaben | `node apps/<app>/tasks.test.js` | 10 000 Aufgaben je Modus × Stufe × Lernweg, Lösbarkeit, Fehlercodes |
| Standards, Fehlercodes | `python3 tests/standards_test.py` | Kataloge gegen CODING_LERNAPPS.md 4.1/4.3, Build-Abbruch bei Kompetenz ohne Standard, unbekanntem Kürzel oder Fehlercode, Tabellen im Handbuch |
| Programmformat, Interpreter | `node tests/interp.test.js` | jeder Block der Stufen 1–5 gegen eine Test-Welt (`tests/lib/testwelt.js`), Reihum mit zwei Skripten, Endlosschutz, unbekannte Blöcke, Wiederholbarkeit, 1000 Zufallsprogramme |
| Rasterwelt | `node tests/grid.test.js` | Welt als Daten, `simulate` (Wände, Rand, Ziele, Dinge, Malspur, Abfragen), `simulate` = Schritt-Lauf, Figur-Dateien aktuell |
| Blockeditor | `node tests/blocks.test.js` | Datenmodell (Einfügen, Verschieben, Entfernen, Felder, Rückgängig, Palette, Höchstzahl, feste Blöcke, Lückenprogramm, Einfügestellen, Ereignis wählen, Programmteile anlegen und wegwerfen), Blocktexte, Namen der Figuren, Text oder Zähler, Kurzform der Ereignisse und Vorlesen, verbotene Wörter |
| Browser, Blockeditor | `node tests/e2e_blocks.js [--webkit] [--shots]` | Aufgaben wie in `r1_wege` nur durch Antippen (Touch), nur durch Ziehen (Maus) und mit dem Finger (Touch-Ereignisse) gelöst, Tastatur, Rückgängig, Papierkorb mit Rückfrage, Lückenprogramm, jede Einfügestelle ganz antippbar (auch am Ende einer Klammer), Programmteile, bekannte Namen, Wert-Chips und Bedingungsfelder (Auftrag 15), Aufleuchten im Takt, Layout in vier Formaten (Ziele ≥ 44 px, Schrift ≥ 20 px) |
| Browser, Rasterwelt | `node tests/e2e_grid.js [--webkit] [--shots]` | animierter Lauf = `simulate`, Tempo, Bewegung reduzieren, Geisterfigur, Sicht-Pfeile, Layout in vier Formaten, Schrift ≥ 20 px |
| Aufgaben `r1_wege` | `node apps/r1_wege/tasks.test.js` | 10 000 Aufgaben je Übungsform × Stufe × Lernweg (gültige Welt, Lösung über `LA.Grid.simulate` nachgerechnet, Länge und Befehle der Stufe, keine Wand auf dem Weg, genau eine passende Karte, Fehlercodes der Ablenker), jeder Fehlercode durch einen eigenen Test, Abweichungsstelle für Hilfe 1, schnelle Ausführung = Rasterwelt (~1 min) |
| Browser, `r1_wege` | `node tests/e2e_r1_wege.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Antippen, Ziehen, Feld mit Pfeiltasten), Aufleuchten im Takt, Schritt, Tempo, Abbruch zählt nicht, volles Programm in einer Zeile ohne Rollen, Rückmeldestufen mit Abweichungsstelle, Beispiel im Lernweg F, Layout in vier Formaten mit vollem Programm (dazu Handy) |
| Aufgaben `a1_alltag` | `node apps/a1_alltag/tasks.test.js` | 10 000 Aufgaben je Übungsform × Stufe × Lernweg (Lösung angenommen, Reihenfolge unabhängig nachgerechnet, Karten nie schon richtig, höchstens zwei richtige Reihenfolgen, genau eine passende Karte, jede passende Stelle richtig, Legebild = Anleitung, Lösung aus den Bausteinen legbar), jeder Fehlercode durch einen eigenen Test, Hilfe-1-Stelle, Bilder im Manifest und in der Bibliothek |
| Aufgaben `r2_fehlersuche` | `node apps/r2_fehlersuche/tasks.test.js` | 10 000 Aufgaben je Übungsform × Stufe × Lernweg (gültige Welt, Lösung über `LA.Grid.simulate` nachgerechnet, Länge und Befehle der Stufe, fehlerhaftes Programm verfehlt das Ziel, eingebaute Fehlerart genau nachgeprüft, alle Antworten unabhängig nachgerechnet: Ausgänge, antippbare Befehle, bei „Zwei Fehler“ reicht kein einzelner Eingriff), jeder Fehlercode durch einen eigenen Test, Abweichungsstelle für Hilfe 1 (~1,5 min; `R2_N=500` für einen schnellen Lauf) |
| Browser, `r2_fehlersuche` | `node tests/e2e_r2_fehlersuche.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Antwort antippen, Befehl antippen und mit der Tastatur wählen, Befehl wegwerfen, Zahl ändern, neu legen), Rückmeldestufen mit Weg, markierter Stelle und Vorführung, Fehlercodes im Protokoll, Beispiel im Lernweg F, Layout in vier Formaten mit vollem Programm (dazu Handy) |
| Aufgaben `r3_wiederholung` | `node apps/r3_wiederholung/tasks.test.js` | 10 000 Aufgaben je Übungsform × Stufe × Lernweg (gültige Welt mit Malspur, Bild der Lösung über `LA.Grid.simulate` nachgerechnet, kein Strich doppelt, Befehle, Längen und Anzahlen der Stufe, keine zusammenfassbaren Nachbarn, Ablenker mit eigenem Bild und Fehlercode, langes Programm = ausgeschriebene Wiederholung, Ziel beim Kürzen, Höchstzahl beim Bauen lässt das Bild ohne Wiederholung nicht zu), jeder Fehlercode durch einen eigenen Test, Abweichungsstelle in der Wiederholung für Hilfe 1, schnelle Ausführung = Rasterwelt (~2 min; `R3_N=500` für einen schnellen Lauf) |
| Browser, `r3_wiederholung` | `node tests/e2e_r3_wiederholung.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Bild und kurzes Programm antippen, Papierkorb, Wiederholung und Wiederholung in der Wiederholung nur durch Antippen legen, Zahl über den Ziffernblock), Malspur und Vorlage, Rückmeldestufen (eine Runde vorführen, Muster leuchtet, Abweichungsstelle in der Wiederholung, Lösung), Fehlercodes im Protokoll, Beispiel im Lernweg F, Layout in vier Formaten mit vollem Programm (dazu Handy) |
| Browser, `a1_alltag` | `node tests/e2e_a1_alltag.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Antippen, Finger), Rückmeldestufen mit markierter Stelle, Fehlercodes im Protokoll, Pixel bleibt bei „daneben“ stehen, Rollenwechsel, Beispiel im Lernweg F, Drehen des Tablets, Layout in vier Formaten mit längster Anleitung (dazu Handy) |
| Bühne | `node tests/buehne.test.js` | Projektformat prüfen (kaputt, über 200 KB, über 200 Blöcke, Unbekanntes verwerfen, Werte zurechtrücken), zwei Figuren laufen gleichzeitig, Rand ist kein Fehler, Szenen und Berühren, 300 Zufallsprojekte wiederholbar, Vorschaubild, kleinere Bühne (Rand, Startlage), Ereignisse nacheinander (Abschnitte je Ereignis); Knöpfe und Textfelder (Namen, Breite, Grenze, Prüfung), setze Text, Zähler und Frage mit vorbereiteten Antworten, Berühren einer bestimmten Figur, Knopf drücken, Vorschaubild mit Aufschriften |
| Aufgaben `r4_ereignisse` | `node apps/r4_ereignisse/tasks.test.js` | 10 000 Aufgaben je Übungsform × Stufe × Lernweg (Figuren, Knöpfe, Längen der Stufe; Wirkung jeder Eingabe unabhängig über den Interpreter Takt für Takt nachgerechnet; Ablenker mit eigener Wirkung und Fehlercode; genau ein passendes Ereignis; „Wer ist wann wo?“ mit Takt und Feld des Nacheinander-Ablenkers; EVA-Karten je Quelle vollständig; beim Bauen Lösung angenommen, andere Lösungswege auch, Palette reicht), jeder Fehlercode durch einen eigenen Test, Kindertexte (~5 min; `R4_N=500` für einen schnellen Lauf) |
| Browser, `r4_ereignisse` | `node tests/e2e_r4_ereignisse.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Wirkung und Feld wählen, Figur auf der Bühne antippen, Knopf A und B, Karten in Kästen legen, Ereignis wählen und Blöcke nur durch Antippen legen, Zahl über den Ziffernblock), Rückmeldestufen (Befehle leuchten, Köpfe aufdecken, Lauf hält nach dem Takt an, Lösung), Fehlercodes im Protokoll, Beispiel im Lernweg F, Layout in vier Formaten: Bühne, Programm und Karten ganz zu sehen ohne Rollen (dazu Handy) |
| Aufgaben `r5_bedingungen` | `node apps/r5_bedingungen/tasks.test.js` | eigener Ausführer gegen den Interpreter (1000 Zufallsprogramme, mit falls, sonst, wiederhole, bis); Abwandlungen der Fehlvorstellungen; 10 000 Aufgaben je Übungsform × Stufe × Lernweg (Lösung führt in jeder Welt ohne Anstoßen zum Stern, beide Zweige jedes „falls“ kommen vor, genau eine richtige Antwort, Ablenker mit eigenem Weg und Fehlercode, Sortiermaschine eindeutig, Palette und Höchstzahl reichen für die Lösung); jeder Fehlercode durch einen eigenen Test, Kindertexte (~30 min in 14 Workern; `R5_N=200` für einen schnellen Lauf) |
| Browser, `r5_bedingungen` | `node tests/e2e_r5_bedingungen.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Weg wählen, Dinge in Kisten legen, Bedingung wählen, Programme nur durch Antippen legen, Bedingung über das Feld im Sechseck, Zahl über den Ziffernblock, Lauf in drei Welten), Rückmeldestufen (Lauf hält am „falls“ an, Welt mit Fehler nennen, Lösung), Fehlercodes im Protokoll, Beispiel im Lernweg F, gleiche Feldgröße in verschieden großen Welten, Layout in vier Formaten mit vollem Programm: Welten, Programm und Kisten ganz zu sehen ohne Rollen (dazu Handy) |
| Aufgaben `r6_zaehler` | `node apps/r6_zaehler/tasks.test.js` | eigener Ausführer gegen den Interpreter (1000 Zufallsprogramme mit setze, ändere, wiederhole, bis mit Zähler- und Rand-Bedingung, Dingen); „alter Wert“ und Abwandlungen nachgerechnet; 10 000 Aufgaben je Übungsform × Stufe × Lernweg (Blöcke der Stufe, Werte klein und nie unter 0, Zettel höchstens sechs Zeilen, genau eine richtige Antwort, Ablenker mit nachgerechnetem Wert und Fehlercode, beim Einsammeln Weg fest und Zählen erst am Ende nicht angenommen, beim Bauen eine feste Zahl reicht nicht für drei Welten, Palette und Höchstzahl reichen); jeder Fehlercode durch einen eigenen Test, Hilfe 1 findet die Stelle, Kindertexte (~20 s in Workern; `R6_N=200` für einen schnellen Lauf) |
| Browser, `r6_zaehler` | `node tests/e2e_r6_zaehler.js [--webkit] [--shots]` | jede Übungsform über die Oberfläche (Zahl wählen, Zettel mit Ziffernblock: schreiben, ändern, wegwerfen; Zähler-Karte für die Lücke wählen, Zähler-Karten zum festen Weg legen, Zählprogramm nur durch Antippen legen, Zahl über den Ziffernblock, Lauf in drei Welten mit Zähler), Zähler zeigt nach dem Lauf das Ergebnis, Zeile „Pixel“ des Zettels, Rückmeldestufen (Lauf hält nach der zweiten Zähler-Karte, vor der Lücke, an der ersten falschen Zahl; Soll und Ist nennen; Lösung), Fehlercodes im Protokoll, Beispiel im Lernweg F, gleiche Feldgröße, Layout in vier Formaten mit vollem Programm und vollem Zettel: Welten, Zähler, Zettel und Programm ganz zu sehen ohne Rollen, Antworten passen in ihre Knöpfe (dazu Handy) |
| Logik `s1_studio` | `node apps/s1_studio/tasks.test.js` | Auftragskarten der Stufen 1 bis 6 (je Stufe sechs, alle drei Arten, Texte vollständig, Projekte gültig und in ihrer Stufe), Vorhersagen = Lauf (auch mit Antippen, Knopf und Antwort), Aufträge am Anfang offen und mit Musterlösung geschafft, andere Lösungswege zählen, die fünf Beispielprojekte laufen, Zähler und Nachrichten im Projekt, Freischaltung Stufe für Stufe, Inhaltsverzeichnis, Dateiname, Kindertexte; Auftrag 16: Bausteine-Nachweis (jeder Baustein einzeln, Beispielprojekte), Nachweis je Projekt mit „gelaufen“, SCORM-Nachweis unter 1500 Zeichen, Vorgabe lesen (Grenzen, kaputtes Startprojekt, Karte vor Startprojekt, Kennung), Stufe festhalten und vorab freigeben, Manifest-Einstellungen passend zu Karten |
| Browser, `s1_studio` | `node tests/e2e_s1_studio.js [--webkit] [--shots]` | Geschichte mit zwei Figuren nur durch Antippen gebaut und abgespielt, „gehe zu“ durch Antippen der Bühne, Neuladen, Export und Import (kaputt, fremd, zu groß, zu viele Blöcke, Unbekanntes), Löschen mit Rückfrage, Karten (Stufenreiter, Vorhersage, automatische Haken, Selbst-Abhaken, Freischaltung der Stufe 2), Version 2: Klick-Spiel (Figur und Knopf antippen), Fang-Spiel (Steuerkreuz und Pfeiltasten), Zähl-App (Knöpfe, Zähleranzeige), Würfel-App (Textfeld), Quiz (Antwortfeld, Punkte), selbst gebaut: Knopf, neuer Programmteil, Szene mit Namen und Hintergrund; Schritt und Stopp, Ansehen-Modus im Lehrkraftbereich, SCORM (Hinweis, Projekt auf dem Gerät, `suspend_data` ohne Projekt, Punkte, Bausteine-Nachweis), Vorgabe per Link (Karte öffnet sich gleich, Auftrag, Stufe festgehalten, Höchstzahl der Figuren, kein zweites Projekt, nach Löschen neu), Lehrkraftbereich (Stufen freigeben, Auftrag, Startprojekt als Datei, kaputte Datei, Klassenansicht mit Nachweis, Antippen öffnet den Ansehen-Modus), Layout in vier Formaten |
| Auslieferung | `python3 tests/check_dist.py` | Dateigröße, keine Netzwerkzugriffe, keine Mathe-Reste in `dist/` |
| Browser, App | `node tests/e2e_<app>.js [--shots] [--webkit]` | Durchspielen per `file://` mit blockiertem Netz, SCORM, Einbettung, Layout in 4 Formaten |
| Browser, Kern | `node tests/e2e_regal.js`, `e2e_index.js`, `e2e_baukasten.js`, `e2e_learningview.js`, `e2e_link.js`, `e2e_grid.js`, `e2e_blocks.js` (je `[--webkit]`) | Regal, Übersicht, Kursbaukasten, LearningView-Fenster (dazu das Studio: Projekt im Stand, wieder öffnen, ansehen; Klassenansicht mit Nachweis, mit und ohne Freigabe; Einstellungen der Aufgabe mit Karte, Auftrag und Startprojekt), Text- und Datei-Einstellungen im Kursbaukasten, Link und QR-Code – gegen das Test-Regal |
| Hefte | `node tests/heft.test.js` | alle Lösungen aus `heft/aufgaben.json` nachgerechnet (und eine falsche erkannt), 30 Seiten ohne Layoutproblem, Heftbilder vollständig und mit Prüfsumme, Block- und Weltbilder = neu aus `dist/` gezeichnet, QR-Ziele (App, Modus, Adresse), `core/hefte.json` ↔ `seiten.js` ↔ Manifeste in beiden Richtungen, Standards bekannt, Kindertexte (verbotene Wörter, kein „er“/„sie“ für Pixel), `.ablatt` aktuell und von abgen angenommen, PDF in `dist/` |
| QR-Encoder | `python3 tests/qr_vergleich.py` | `core/qr.js` Modul für Modul gegen die Python-Bibliothek `qrcode` |

**Test-Regal** (`tests/regal_fixture.js`): Die Kern-Tests bauen vier Abwandlungen von `k0_demo` (verschiedene Klassen und Bereiche,
eine Forscher-Übung, App-Einstellungen, eine Pflicht-Einstellung) mit `PIXEL_APPS`/`PIXEL_DIST` in einen temporären Ordner.
So hängen sie nicht davon ab, welche Apps es gerade gibt. Das echte `dist/` bleibt unberührt.

## Aufbau

- `core/` – Kernbibliothek (Namensraum `LA`): `base`, `rng`, `speech`, `storage`, `profiles`, `log`, `engine`, `feedback`, `numpad`, `inputs`, `embed`, `preset`, `scorm`, `learningview`, `hefte`, `teacher`, `lvui`, `qr`, `link`, `shell`, dazu `core.css`, `texts.json`, `template.html`, `index_template.html` (Regal), `baukasten/`.
  `core/components/`: `reasons` (Begründen mit Satzbausteinen), `cover` (Abdecktuch), `programm` (Programmformat und Blockvorrat), `interp` (Ausführung; braucht `programm`), `pixel` (die Figur), `grid` (Rasterwelt), `blocks` (Blockeditor; braucht `programm`; im Manifest `"components": ["programm", "interp", "pixel", "grid", "blocks"]`), `buehne` (Bühne des Studios; im Manifest `"components": ["programm", "interp", "pixel", "blocks", "buehne"]`).
- `apps/<app>/` – `manifest.json`, `texts.json`, `app.js`, optional `app.css`, `tasks.test.js`, `handbuch.md`, `README.md`.
- `assets/svg/pixel/` – Pixel als 16 SVG-Dateien (4 Zustände × 4 Richtungen) für Heft und Handbuch, erzeugt mit `node tools/pixel_svg.js` aus `core/components/pixel.js`.
- `assets/` – Schrift „Lernapps Schrift“ (Teilmenge von Andika New Basic, OFL), Eulen und Fuchs als Begleiter der Lernwege, Symbole der Bedienung.
- `handbuch/grundlagen.md` – allgemeine Kapitel des Lehrerhandbuchs (vorläufig, vollständig mit Auftrag 19).
- `heft/` – Hefte: `aufgaben.json` (Aufgaben mit Welt, Programm, Lösung), `bilder/` (erzeugt), `grafik/` (eigene Grafiken), `heft1/` (`seiten.js` Seitenbau, `texts.json` Kindertexte, erzeugte `.ablatt`-Dateien und `loesung/`), `material/texts.json`.
  `tools/heft/`: `pruefen.js` (Lösungen nachrechnen), `heft.js` (Bilder, `.ablatt`, Verweise, Satz mit abgen), `layout.js` (Seitenelemente im abgen-Format), `kern.js` (Kern in Node), `material.js`, `messen.js` (Hilfe: zu kleine Textfelder in abgen finden).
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

## Programme und Interpreter

Format nach CODING_LERNAPPS.md 5.4 (`{ "v": 1, "skripte": [{ "wenn": {…}, "tue": […] }] }`), beschrieben in `core/components/programm.js`.

| Stufe | Blöcke (`b`) und Felder |
|---|---|
| 1 | `gehe` n · `gehenach` r (oben/unten/links/rechts), n (ohne n: 1) · `drehe` r (links/rechts) · `gehezu` x, y · `sage` text · `ton` ton (c d e f g a h c2) · `warte` n (Sekunden) · `zeige` · `verstecke` |
| 2 | `wiederhole` n, tue · `immer` tue |
| 3 | `sende` name · `szene` name |
| 4 | `falls` bed, tue, sonst (sonst darf fehlen) · `bis` bed, tue |
| 5 | `setze` z, n · `aendere` z, n |
| 6 | `frage` text („frage … und merke die Antwort“) · `setzetext` feld, text (Text bis 40 Zeichen oder `{ "z": "Name" }`) |

Ereignisse (`wenn.typ`): `start` (1) · `angetippt`, `knopf` name, `taste` richtung, `nachricht` name, `szene` name (3).
Bedingungen (`bed.t`): `frei` wo (vorn/links/rechts), `beruehrt` was („rand“, „figur“ für irgendeine oder die id einer Figur), `muenze` (4) · `zaehler` z, op (= < >), n (5) · `antwort` text (6; ohne Groß/klein und Leerzeichen am Rand).
Werte: Zahl, `{ "z": "Name" }` oder `{ "zufall": [von, bis] }`, die beiden letzten ab Stufe 5.
`LA.Programm.pruefe(programm, { stufe })` prüft die Regeln aus 5.4 und 5.5 (für Heft-Lösungen, Aufgaben und Tests).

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
- **Pixel-Zeichnung:** `k0_demo` nutzt seit Auftrag 3 die Figur aus `core/components/pixel.js` (Komponente `pixel`, ohne Rasterwelt).
- **Hefte:** `core/hefte.json` ist leer. Format und Heftsuche im Regal werden mit Auftrag 9 an die Pixel-Hefte angepasst (erledigt, siehe Auftrag 9).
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

Neu in Auftrag 2:

- **Blocknamen** sind kurze deutsche Wörter (`gehe`, `gehenach`, `drehe`, `gehezu`, `sage`, `ton`, `warte`, `zeige`, `verstecke`, `wiederhole`, `immer`, `sende`, `szene`, `falls`, `bis`, `setze`, `aendere`), passend zum Beispiel in 5.4. „falls“ und „falls … sonst“ sind ein Block, „sonst“ darf fehlen.
- **Takt:** Jedes laufende Skript führt je Takt genau einen Block aus, die Skripte reihum in der Reihenfolge, in der sie gestartet wurden. Ein Befehl dauert so viele Takte, wie die Welt meldet (in der Rasterwelt: ein Feld je Takt). Solange er dauert, bleibt der Block hell.
- **Klammerblöcke leuchten sichtbar:** Der Kopf von `wiederhole`, `immer`, `bis` und `falls` braucht einen eigenen Takt, zu Beginn jedes Durchlaufs oder beim Prüfen der Bedingung (D4). Das Ende einer Wiederholung mit fester Anzahl kostet keinen Takt.
- **Anzahl der Wiederholungen** wird beim Eintritt einmal bestimmt. Ändert sich der Zähler danach, ändert das die Anzahl nicht (wie Scratch).
- **`warte`:** 1 Sekunde = 4 Takte (`takteProSekunde`); mit der Voreinstellung 250 ms je Takt läuft das in Echtzeit.
- **Nachrichten und Szenenwechsel** starten ihre Empfänger im nächsten Takt. Ein Empfänger, der gerade läuft, beginnt von vorn. „Start“ beendet vorher alles, was läuft. Zähler behalten ihren Wert bis zum nächsten neuen Interpreter (wichtig für ZAEHLER_ALT im Studio).
- **Bereiche zur Laufzeit:** Schritte 0 bis 99, Wiederholungen 0 bis 999, Warten 0 bis 60 Sekunden, Zähler −9999 bis 9999, Koordinaten ab 1. Ungültige Werte zählen als 0, Texte werden nach 40 Zeichen abgeschnitten. `pruefe` ist strenger (z. B. Schritte höchstens 99, Bühne 16 × 12).
- **Unbekanntes:** Unbekannte Blöcke und ungültige Auswahlwerte (z. B. `drehe` nach „oben“) werden ohne Takt übersprungen. Unbekannte Ereignisse starten nie, unbekannte Bedingungen gelten als „nein“. Beim Laden bleibt alles erhalten und wird mit Pfad gemeldet, so geht beim Speichern nichts verloren.
- **Mehrere Figuren:** `LA.Interp.create` nimmt auch `[{ figur, programm }, …]`. „Wenn ich angetippt werde“ startet nur die Skripte der angetippten Figur (Vorbereitung für die Bühne, Auftrag 11).
- **Endlosschutz:** Nach `maxSchritte` Takten (Voreinstellung 2000) endet der Lauf mit dem Kindertext `ip.grenze`. Das Studio setzt später `maxSchritte: Infinity`.

Neu in Auftrag 3:

- **Pixel** ist ein grüner Käfer in Draufsicht. Vorn sind ein dunkler Kopf mit Augen und zwei Fühler mit gelben Spitzen, so ist die Blickrichtung auch ohne Farbe eindeutig. Zustände: ruhig, läuft (Beine wechseln), freut sich (lachende Augen, Funken), stutzt (große Augen, geknickte Fühler). Die Zeichnung steht einmal in `core/components/pixel.js`, die Dateien in `assets/svg/pixel/` werden daraus erzeugt.
- **„gehe nach oben/unten/links/rechts“ dreht Pixel in Laufrichtung**, bevor Pixel geht. In Draufsicht zeigt so der Kopf immer, wohin es geht (D8: Blickrichtung immer sichtbar). Die Test-Welt des Interpreters dreht nicht, die Rasterwelt schon.
- **Sammeldinge** werden beim Betreten eines Feldes eingesammelt (kein eigener Block), jedes Ding einmal. Arten: Blatt, Beere, Münze (eigene Formen, nicht nur Farben). Ziele sind Sterne. Wände sind dicke braune Balken zwischen zwei Feldern, der Rand wirkt wie eine Wand.
- **Gegen Wand oder Rand:** Pixel bleibt im Feld davor, stutzt, und der Lauf endet (`ende.grund = "welt"`, `info = "wand"`). Die Stelle im Programm steht in `ende.pfad`.
- **Malspur** nur mit `malen: true`, je Schritt eine Strecke; Springen („gehe zu Feld“) malt nicht.
- **Ein Verlauf für beides:** Die Welt meldet Ereignisse (`schritt`, `drehe`, `stoss`, `sammle`, …). `simulate` sammelt sie, die Ansicht spielt genau diese ab. Der animierte Lauf zeigt deshalb immer, was `simulate` berechnet (Test in `e2e_grid.js`).
- **Tempo:** Ein Feld dauert einen Takt (Voreinstellung 250 ms), die Gehbewegung 90 % davon. Mit „Bewegung reduzieren“ (Systemeinstellung) springt Pixel von Feld zu Feld, ohne Gehbewegung und Beinanimation. Der Takt des Programms bleibt gleich, damit man dem Ablauf folgen kann.
- **Schrift im Spielfeld** (Sicht-Pfeile „vorn/links/rechts“, Sprechblase) ist bei jeder Größe mindestens 20 px groß. Bei kleinen Feldern ragt sie dafür über Nachbarfelder.
- **Pixel ist mindestens 32 px groß**, wenn das Spielfeld höchstens 10 Spalten hat (auch auf dem Handy). Das Studio mit 16 × 12 Feldern ist davon ausgenommen.
- **Größe:** Das Spielfeld nimmt die volle Breite und höchstens 70 % der Bildschirmhöhe ein.

Neu in Auftrag 4:

- **Blockeditor** `LA.Blocks.editor(host, programm, opts)`. Das Datenmodell (`LA.Blocks.modell`) ist ohne DOM in Node testbar, die Ansicht baut darauf auf. Ein Format für beide Layouts: `streifen` (Befehlskarten wie die Karten im Heft, Module 0 bis 2) und `stapel` (Klammerblöcke). Im breiten `stapel` steht die Palette links vom Programm, sonst darüber.
- **Kategorie = Farbe + Symbol + Form:**

  | Kategorie | Farbe | Form |
  |---|---|---|
  | Bewegung | blau | Kante |
  | Aussehen und Klang | lila | Pille |
  | Wiederholung | orange | Klammer |
  | Ereignis | gelb | Hut |
  | Bühne | magenta | Fahne |
  | Entscheidung | türkis | Spitze an beiden Enden |
  | Zähler | braun | abgeschrägte Ecken |

  Jeder Block hat ein eigenes Symbol, Pfeile zeigen ihre Richtung. Unbekannte Blöcke sind grau gestrichelt.
- **Paletten-Einträge** sind Blocknamen oder Vorlagen mit festen Werten (z. B. vier Pfeilkarten `{ b: "gehenach", r: "oben" }`). So lassen sich die Aufgaben der Module 0 bis 2 ganz ohne Felder lösen. `"falls_sonst"` ist „falls … sonst“.
- **Antippen:** Block antippen, dann Einfügestelle antippen. Wer erneut tippt, legt den Block zurück. Tippen auf die Palette, während ein Programmblock in der Hand ist, wirft ihn weg.
- **Ziehen:** Ab 8 px Bewegung wird gezogen, die nächste Einfügestelle leuchtet als Einrast-Vorschau. Ablegen auf Palette oder Papierkorb wirft weg, Ablegen im Leeren ändert nichts. Blöcke haben `touch-action: none`, das Programm rollt man über freie Flächen.
- **Tastatur:** Pfeiltasten bewegen eine Marke durch Palette und Programm in Lesereihenfolge (Blöcke, Felder, bei Block in der Hand auch Einfügestellen). Die Eingabetaste nimmt auf und setzt ab. Ein Block aus der Palette springt dabei ans Ende des Programms bzw. zur ersten Lücke. Entf wirft weg, Escape legt zurück, Strg+Z/Strg+Y.
- **Felder:**
  - Zahlen über den Ziffernblock des Kerns im Dialog (auch mit den Zifferntasten).
  - Auswahlen als große Knöpfe mit Symbol.
  - Text (≤ 40 Zeichen) und Namen (≤ 20) über die Gerätetastatur.
  - Bedingungen als Ganzes aus großen Knöpfen (`opts.bedingungen`; Voreinstellung: Feld vorn/links/rechts frei, Rand berührt, Münze).
  - Wert-Chips (Zähler, Zufall) und Zähler-Bedingungen werden angezeigt. Bearbeiten kommt mit Auftrag 10, neue Skripte mit Ereignisblöcken mit dem Studio (Auftrag 11).
- **Papierkorb:** Der Knopf wirft den Block in der Hand weg, sonst das ganze Programm außer festen Blöcken. Ab drei Blöcken kommt eine Rückfrage („3 Blöcke wegwerfen?“), darunter nicht. Rückgängig geht bis zu 50 Schritte zurück.
- **Vorlesen:** Der Lautsprecher-Knopf liest den Block in der Hand vor (auch aus der Palette), sonst das ganze Programm („Wenn Start gedrückt: gehe 2 Schritte. …“).
- **Feste Blöcke** (`fest`) lassen sich nicht verschieben oder löschen und tragen ein Schloss, ihre Werte bleiben änderbar.
- **Lückenprogramm** (`luecken`): Die Blöcke an diesen Pfaden werden zu Lücken. Alles andere ist fest, auch die Werte. Eine gefüllte Lücke lässt sich mit einem anderen Block aus der Palette tauschen. `programm()` lässt offene Lücken weg, `offen()` zählt sie (die App startet erst, wenn alle gefüllt sind).
- **Höchstzahl** (`maxBloecke`): Anzeige „3 von 8 Blöcken“. Bei voller Zahl wird die Palette grau, und beim Antippen erscheint „Mehr Blöcke passen nicht.“
- **Aufleuchten:** `aktiv(pfade)` nimmt die Pfade aus `onSchritt` des Interpreters, `markiere(pfad)` zeigt die Stelle für Hilfe 1.

Neu in Auftrag 5 (`r1_wege`, Einzelheiten in `apps/r1_wege/README.md`):

- **Kartenansicht im Blockeditor** (`karten: true`, nur `streifen`): Befehlskarten wie im Heft – Symbol und Wert („↑ oben“, „↰ links“, „↥ 1“), ohne die Wörter „gehe nach“ / „drehe dich nach“. Der Wortlaut bleibt in `aria-label`, `title` und beim Vorlesen. Werte gelegter Karten sind fest: Wer eine andere Richtung will, legt eine andere Karte. Schrift (≥ 20 px) und Tippflächen (≥ 48 px) bleiben groß.
- **Eine Kartenzeile, die sich einpasst** (Rückmeldung nach Auftrag 5: umbrochene Karten sind verwirrend, Rollen ist umständlich): Beim Programmieren liegen die Karten in einer Zeile, von links nach rechts gelesen. Wird das Programm länger, werden die Karten schmaler, bis alles in die Zeile passt. Schmale Karten zeigen nur das Symbol (↑ → ↰ ↱ ↥, wie die Pfeilkarten im Heft), bleiben aber mindestens 48 px breit. Erst wenn auch das nicht reicht, rollt die Zeile (Handy; im Hochformat ab etwa elf Karten, die Lösungen haben höchstens zehn Befehle). Dann rollen eine neu gelegte Karte, der leuchtende Befehl und die Stelle von Hilfe 1 von selbst ins Bild. Während ein Block in der Hand ist, ändert sich die Kartengröße nicht.
- **Anordnung beim Bauen:** Spielfeld links, daneben Werkzeugleiste und Palette, darunter über die volle Breite die Programmzeile. Auf flachen, breiten Bildschirmen (Laptop, Tafel) steht die Programmzeile rechts unter der Palette, damit das Spielfeld die ganze Höhe nutzt. Im Hochformat steht alles untereinander. Das Spielfeld richtet sich nach dem Platz (Container-Einheiten).
- **Ziehen mit dem Finger (iPad):** Safari kennt `touch-action` nur teilweise und beginnt sonst zu rollen, was das Ziehen abbricht. Liegt ein Finger auf einem Block, verhindert der Editor deshalb das Rollen (`touchmove` mit `preventDefault`, nicht passiv). Gelegte Karten lassen sich auch waagerecht ziehen, langes Drücken öffnet kein Menü. Getestet mit echten Touch-Ereignissen (Chromium), auch mit nachgeahmtem Safari-Verhalten.
- **Nur zum Lesen** („Wo kommt Pixel an?“) steht das ganze Programm auf einen Blick, umbrochen wie Textzeilen: Startkarte vorn, jede Zeile beginnt links.
- **Rasterwelt:** `waehle(fn)` (Feld antippen oder mit Pfeiltasten und Eingabetaste wählen), `markiereFeld(x, y, art)`, `zeigeWeg(weg, { nummern })` (eingezeichneter Weg mit Pfeilen, für Hilfe 1 nummeriert). Text `gr.marke`.
- **Befehle der Stufen:** Stufe 1/2 Pfeilkarten (`gehenach` oben/rechts/unten/links, je ein Feld), Stufe 3/4 Sicht von Pixel (`gehe 1`, `drehe links/rechts`).
- **Fehlercodes aus abgewandelten Programmen** (in dieser Reihenfolge geprüft): `PERSPEKTIVE` = Drehungen gespiegelt, solange Pixel nach unten schaut (das Kind dreht aus eigener Sicht); `LINKS_RECHTS` = links/rechts vertauscht; `DREHEN_ALS_GEHEN` = jede Drehung bringt Pixel ein Feld weiter; `ZAEHLEN±1` = ein Schritt mehr oder weniger (bei „Wo kommt Pixel an?“: ein Feld vor oder hinter dem Ziel in Blickrichtung); `REIHENFOLGE` = zwei Befehle vertauscht.
- **Prüfung über das Ergebnis (D7):** Jedes Programm, das zum Stern führt (bzw. alles einsammelt), ist richtig, auch mit Umweg. Ausnahme „Kürzester Weg“ (Forscher): Dort zählt erst die kleinste Zahl Blöcke; ein längeres Programm, das ankommt, bekommt „Das geht noch kürzer.“ Höchstzahl dort: kleinste Zahl + 2. „Welches Programm passt?“ prüft, ob Pixel genau den eingezeichneten Weg geht.
- **Hilfe 1 = Abweichungsstelle:** Abstände zum Ziel per Breitensuche (Feld und Blickrichtung). Abweichung ist die Wand, an die Pixel stößt, oder der Befehl, nach dem Pixel dem Ziel nie wieder näher kommt als vorher. Hilfe 1 lässt das Programm im Schritt-Lauf bis dorthin laufen und markiert den Befehl.
- **Bedienleiste:** Start, Schritt (ein Befehl je Tippen; am Ende wird geprüft), Tempo (langsam/mittel/schnell), Zurück auf Anfang. Ein abgebrochener Lauf zählt nicht als Antwort. Neues Symbol `step` (Schritt).
- **Zu zweit:** Die Rollen „sagt an“ und „legt“ wechseln mit jeder Aufgabe.
- **Größe:** `r1_wege.html` ist mit fünf Komponenten 431 KB groß (Ziel 400 KB, Grenze 800 KB). Den größten Teil machen Schrift, Figuren und die Kern-Komponenten aus. So abgenommen (Rückmeldung nach Auftrag 5).
- **Prüfung „ragt aus der Karte“** (`tests/e2e_lib.js`) berücksichtigt jetzt Scrollbereiche: Was in einem scrollenden Streifen außer Sicht liegt, ragt nicht heraus.

Neu in Auftrag 6 (`a1_alltag`, Einzelheiten in `apps/a1_alltag/README.md`):

- **Bilder von symbole.urff.app** für 45 Schritte (`tools/symbole_holen.py`, Begriffe nach Themen). Abgelegt in `assets/symbole/` mit `manifest.json` und `kontaktbogen.html`. **Freigabe von Hand** (`[MANUELL]`, `approved: true` im Manifest): Nach dem Kontaktbogen sind alle Bilder freigegeben außer „Erde“ (ein Globus; der Ablauf „Blume säen“ braucht kein Erde-Bild). Nicht freigegebene Bilder baut der Build nicht ein, die Karte zeigt dann den Text des Schritts groß. Für „Geschenkpapier“ gab es kein Bild. Dasselbe Bild für zwei Wörter (Brief, Briefumschlag) bleibt ein Eintrag (`woerter`), die Freigabe bleibt erhalten.
- **Bilder kleiner:** Große SVGs zeichnet `symbole_holen.py` als PNG (128 px). Ist das Ergebnis leer (bei ImageMagick passiert das manchmal, so bei der Schere), nimmt es das PNG der Seite. PNGs bekommen mit pngquant eine Farbpalette (gleiches Aussehen, etwa ein Fünftel der Größe; als Änderung im Manifest und im Bildnachweis vermerkt). Runden der SVG-Zahlen wurde verworfen: Die Pfade nutzen relative Koordinaten, die Fehler summieren sich sichtbar.
- **Einbetten:** SVGs stehen als Text in der App (`data:image/svg+xml;charset=utf-8,…`, Sonderzeichen und Klammern maskiert), das ist ein Drittel kleiner als Base64. Höchstens 200 KB Bilder je App (vorher 150 KB), damit die App sicher unter der Grenze von 800 KB bleibt.
- **Abläufe als Daten:** Schritte mit Bild und Bedingungen „a vor b“. Jede Reihenfolge, die alle Bedingungen erfüllt, ist richtig (D7), z. B. Socken vor oder nach der Hose. Beim Ordnen gibt es höchstens zwei richtige Reihenfolgen (Stufe 1/2: genau eine).
- **Legebild statt Raster-Figur:** Das Befolgen und Schreiben von Anleitungen geschieht mit sechs Formen in sechs Farben auf einem Brett (3 × 1, ab Stufe 2 3 × 3). Jede Form kommt höchstens einmal vor, Farbe und Form werden immer zusammen genannt (D14). So bleibt Modul 0 ohne Blöcke, wie im Heft.
- **Ortsangaben:** fest („oben links“), relativ zum zuletzt gelegten Teil („rechts daneben“, „darüber“; ab Stufe 3), zu einem genannten Teil („unter das blaue Quadrat“; Stufe 4, nur beim Befolgen). Ungenaue Bausteine („daneben“, „oben“) stehen beim Schreiben bewusst zur Wahl. Pixel bleibt dort stehen und sagt unter dem eigenen Brett, warum („Wohin genau? Bei „daneben“ passen mehrere Felder.“). Das ist `COMPUTER_VERSTEHT`.
- **Anleitung schreiben:** Teil antippen, dann Ortsangabe. Ein Satz steht kurz da („Lege [Form] oben links.“), vorgelesen und für Bildschirmleser als ganzer Satz. Es gibt höchstens einen Satz mehr, als nötig ist. „Letzten Satz löschen“ und „Ausprobieren“ stehen unten. Rollen: „Kind 1 schreibt, Kind 2 prüft“, Wechsel je Aufgabe.
- **Fehlercodes aus abgewandelten Lösungen:** Weggelassener Satz → `BEFEHL_FEHLT`, zwei vertauschte Sätze → `REIHENFOLGE`, Teil außerhalb der Anleitung bzw. ungenaue Angabe → `COMPUTER_VERSTEHT`. Bei „Welcher Schritt fehlt?“: falsche Karte → `BEFEHL_FEHLT`, richtige Karte an falscher Stelle → `REIHENFOLGE`.
- **Drehen des iPads:** WebKit rechnet Größen mit Container-Einheiten in tiefer liegenden Elementen nach einer Größenänderung nicht neu (das Brett behielt die Größe aus dem Hochformat). Die App hängt deshalb den Arbeitsbereich nach jeder Größenänderung einmal aus und wieder ein. Ein eigener Test prüft das in WebKit.
- **Größe:** `a1_alltag.html` ist mit 45 Bildern (175 KB) 526 KB groß, über dem Ziel von 400 KB, unter der Grenze von 800 KB. Ohne Bilder wären es 328 KB.

Neu in Auftrag 7 (`r2_fehlersuche`, Einzelheiten in `apps/r2_fehlersuche/README.md`):

- **Stufen** (in 5.8 nur Vorschlag): 1 Pfeile, bis 5 Befehle · 2 Pfeile mit Zahlen („→ 3“), bis 6 Befehle · 3 gehe/drehe aus Sicht von Pixel, bis 6 Befehle · 4 dasselbe, bis 8 Befehle, Start in jeder Blickrichtung. Zahlen von 1 bis 5, damit „falsche Zahl“ als Fehlerart ab Stufe 2 vorkommt.
- **Wände schon in Stufe 1:** Vertauschte Pfeile ändern auf freiem Feld das Ziel nicht (die Schritte addieren sich gleich). Eine oder zwei Wände machen die Fehlerart „vertauschte Reihenfolge“ sichtbar.
- **Gültig nur, wenn Pixel das Ziel verfehlt** (Auftrag 7). Anstoßen an Wand oder Rand gilt als verfehlt, auch wenn Pixel dabei auf dem Stern steht.
- **Begründung ohne Schreiben:** „Läuft das Programm zum Ziel?“ hat vier Antworten, die Ja/Nein und den Grund zusammen nennen („Nein, Pixel stößt an eine Wand oder an den Rand.“, „… geht über den Stern hinaus.“, „… kommt gar nicht zum Stern.“). Stimmen zwei Gründe, zählt jeder. Etwa jedes dritte Programm ist richtig.
- **Zeigen nach dem Ergebnis (D7):** Richtig ist jeder Befehl, an dem ein einzelner Eingriff (löschen, ersetzen, mit einem anderen tauschen) Pixel zum Stern bringt. Aufgaben, bei denen das für jeden Befehl gilt, werden verworfen. Ein fehlender Befehl kommt beim Zeigen nicht vor. Hilfe 1 zeigt hier den richtigen Weg gestrichelt und lässt das fehlerhafte Programm laufen, ohne die Stelle zu markieren (sonst wäre Hilfe 1 schon die Lösung). Hilfe 2 markiert und nennt die Fehlerart.
- **Fehlercodes:** Übersehener Fehler (Ja bei fehlerhaftem Programm, falscher Befehl beim Zeigen) → Code der eingebauten Art. Beim Reparieren aus dem Vergleich mit abgewandelten Programmen: Zahl um eins, löschen, tauschen, ersetzen, zuletzt einfügen. „Zwei Fehler“ ohne einzelnen Code.
- **Blockeditor:** Option `zahlen` (Zahlen gelegter Karten bleiben antippbar, 48 px; Richtungen fest), Option `onTippe` (nur lesen: Befehl antippen) und Methode `waehle`. Karten mit Zahl zeigen Pfeil und Zahl ohne Richtungswort.
- **Drehen des iPads:** derselbe Ausweg wie in `a1_alltag` (Arbeitsbereich nach einer Größenänderung aus- und wieder einhängen); ohne ihn war der Arbeitsbereich in WebKit nach dem Drehen zu groß. Nachgetragen auch in `r1_wege`: Dort schlug der WebKit-Layouttest aus demselben Grund fehl (sieben Prüfungen, Laptop und Tafel nach dem Hochformat).
- **Größe:** `r2_fehlersuche.html` ist 434 KB groß (wie `r1_wege`, über dem Ziel, unter der Grenze).

Neu in Auftrag 8 (`r3_wiederholung`, Einzelheiten in `apps/r3_wiederholung/README.md`):

- **Karten statt Stapel (Abweichung von 5.6):** 5.6 sieht für Klammerblöcke das Layout `stapel` vor. Auf dem Tablet im Querformat bleiben neben Aufgabe, Spielfeld und Antworten nur etwa 250 px Höhe. Ein Programm mit acht Befehlen untereinander passte nicht und hätte gerollt werden müssen (Rückmeldung nach Auftrag 5: Rollen vermeiden). Deshalb nutzt Modul 3 die Befehlskarten aus Modul 1 und 2, die Wiederholung liegt als waagerechte Klammer in der Kartenzeile: Kopfkarte „⟳ 3“ (Zahl antippbar), dahinter die Karten im orangen Rahmen. Das Studio nutzt weiter `stapel`.
- **Malspur als Ergebnis (D7):** Geprüft wird die Menge der gemalten Striche (ohne Richtung), ohne Anstoßen. Jedes Programm, das genau das Bild malt, ist richtig, auch ohne Wiederholung. Die Länge begrenzen die Höchstzahl der Blöcke („Baue“) bzw. das Ziel „höchstens … Blöcke“ („Mach es kürzer“).
- **Muster ohne Doppeldeutigkeit:** Ausgeschrieben lassen sich keine zwei Nachbarn zusammenfassen, kein Strich wird zweimal gemalt (sonst sähe man die Anzahl der Runden nicht). Aus Sicht von Pixel wechseln sich gehen und drehen ab.
- **Ablenker aus Fehlvorstellungen:** Anzahl ± 1, nur der letzte Befehl in der Wiederholung, ein Befehl in statt vor/nach der Wiederholung (und umgekehrt), je mit Fehlercode, jedes Bild verschieden. „1-mal“ kommt nicht vor.
- **„Wiederholung in der Wiederholung“:** Höchstzahl so knapp, dass die naheliegende Lösung mit nur einer Wiederholung nicht passt; 7 × 7 Felder, kleine Zahlen.
- **Hilfe 1 in Wiederholungen:** `verfolge` ordnet jedem Ereignis der Rasterwelt Takt und Pfad des Blocks zu. Hilfe 1 lässt das Programm bis zum ersten falschen Strich (oder zum Anstoßen) laufen und markiert die Karte in der Klammer. Ist das Bild richtig, aber zu lang, sagt Hilfe 1 „Es geht kürzer“ (Protokoll: „sonst“).
- **Rasterwelt:** `vorlage` (vorgezeichnete Striche, grau gestrichelt und breiter als die blaue Malspur). **Blockeditor:** Klammer in der Kartenansicht waagerecht; `passe` zählt nur Karten.
- **Größe:** `r3_wiederholung.html` ist 445 KB groß (wie `r1_wege` und `r2_fehlersuche` über dem Ziel, unter der Grenze); SCORM-Paket 145 KB.

Neu in Auftrag 9 (Heft 1, Lösungsheft 1, Unplugged-Material):

- **Seitenplan** wie freigegeben: DIN A4 hoch, 30 Seiten, Grundschrift, Rahmen mit Name/Datum, Kopf mit Modul und „Ich kann …“. Vorspann (Deckblatt, So arbeitest du, Pixel und die Befehle), je Modul Einstieg im Raum, Entdecken, Üben in drei Niveaus (lila Eule, graue Eule, Fuchs), Am Tablet, Knobelseite, Rückblick; Wortspeicher auf S. 30.
- **Quelle ist `heft/heft1/seiten.js`, nicht die `.ablatt`-Datei.** Die `.ablatt`-Dateien (eine je Modul, eine für Vorspann und Wortspeicher) werden daraus erzeugt und mit abgen geprüft (`parseIncomingDocument`). Wer eine Seite in abgen von Hand ändert, trägt die Änderung in `seiten.js` nach, sonst geht sie beim nächsten Build verloren. `tests/heft.test.js` meldet abweichende `.ablatt`-Dateien.
- **Lösungsheft als eigene Fassung:** abgen kennt Lösungsfelder (`solutionText`), aber keine Bilder nur für die Lösung. Darum gibt es eine zweite `.ablatt`-Fassung (`heft/heft1/loesung/`) mit Lösungsbildern (Weg nach dem Lauf, gemaltes Bild, Lösungsprogramm), gedruckt mit „Nur Lösungsblatt“. Ins Lösungsheft kommen nur Seiten mit etwas zum Eintragen (15 von 30).
- **Satz durch den Build:** `build.py --hefte` steuert die HTML-Fassung von abgen in Chromium (Datei einlesen, Drucken, „Nur Arbeitsblatt“ bzw. „Nur Lösungsblatt“) und schreibt jedes Heft in eine PDF. Meldet abgen vor dem Druck „Inhalt wird möglicherweise abgeschnitten“, bricht der Build ab. Die Höhe der Textfelder schätzt `layout.js` aus der Textlänge (an abgen gemessen).
- **Bilder:** Rasterwelten und QR-Codes als SVG, Blockbilder als PNG (vierfache Auflösung), alle gezeichnet von der gebauten App `dist/r3_wiederholung.html`. So sehen Heft und App gleich aus. Die Wiederholungsklammer zum Ausfüllen zeichnet das Heft selbst (Formen in abgen) mit dem Schleifensymbol aus dem Blockeditor.
- **Lösungen nachgerechnet:** `tools/heft/pruefen.js` rechnet jede Aufgabe mit `LA.Grid.simulate` nach (Wege, Malspur, Anstoßen, kürzester Weg), Abläufe mit den Daten von `a1_alltag`. Außerdem prüft es, dass nur Befehle des Moduls vorkommen. Bei einem Fehler bricht `--heftbilder` ab.
- **Lösungsfelder:** Rahmen `underline` bzw. `box` (die Formatbeschreibung nennt `line`, abgen erwartet `underline`). Leere Ankreuzkästchen sind Formen, nur das richtige ist ein Lösungsfeld.
- **„Auch richtig“:** Wo eine andere Reihenfolge ebenso stimmt (Zähneputzen), nennt das Lösungsheft sie. Bei Wegen steht „Andere Wege sind auch richtig, wenn Pixel ans Ziel kommt.“
- **QR-Codes** kommen aus dem Link-Generator des Kerns mit `WEB` aus `build.py`. Tablet-Aufgaben für den Fuchs öffnen die App mit `profil=Fuchs`.
- **Heftverweise:** Themen `P1.m0` bis `P1.m3` in `core/hefte.json` (Reihe „Pixel“, Nummer „Heft 1“, je Seite Typ, „Ich kann …“, Standards, Apps). Die Manifeste nennen sie als `"standard": ["P1.m1 S. 11", …]` bei der Kompetenz, zu der der Modus gehört. `build.py --hefte` schreibt sie, der Test vergleicht beide Richtungen. Die Apps bekommen nur Titel und Nummer, keine Seitendetails.
- **Kindertexte** stehen in `heft/heft1/texts.json` und `heft/material/texts.json`. Statt „Code“ (verbotenes Wort) heißt es „QR-Bild“. Die Rollen heißen wie im Heft Programmier-Kind, Roboter-Kind, Prüf-Kind.
- **Unplugged-Material** entsteht über Chromium aus denselben Kartenbildern wie im Heft: Befehlskarten (Start, Pfeile, vor, drehen, Stern, Pixel), Zahlkarten und Klammern zum Hineinlegen, Bodenraster 5 × 5 mit Schild „oben“, Rollenkarten, Tafelkarten (A4 quer), Wortspeicher-Plakat (A3).
- **Gegenlesen:** `heft/heft1/texts.json` (Heft und Lösungsheft) und `heft/material/texts.json` (Material). Die Ablauftexte im Heft kommen aus `apps/a1_alltag/texts.json`.

Neu in Auftrag 10 (Kern-Erweiterungen K1 bis K4, erprobt an `k0_demo`):

- **Projektspeicher (K1)** in `core/store.js`: `ctx.store.get(key)`, `set(key, wert)`, `size()`, `keys()`. Die Daten liegen je Profil in `pdata.app` (neues Feld in `freshData`, ältere Stände bekommen ein leeres Objekt). Werte sind reines JSON und werden beim Lesen und Schreiben kopiert. `set` gibt `{ ok, size, warn }` zurück bzw. `{ ok: false, grund }` (`voll`, `wert`, `schluessel`, `nurLesen`).
- **Grenzen:** Projekte zusammen höchstens 960 KiB. Das lässt im LearningView-Stand (1 MiB) Platz für Stufen, Zähler und ein gekürztes Protokoll. Ab 800 KB warnt die App das Kind einmal je Sitzung („Dein Speicher ist fast voll …“). Über der Grenze wird nicht gespeichert, und das Kind bekommt einen Hinweis. Der LearningView-Stand kürzt wie bisher das Protokoll, Projekte nie.
- **Fertig-Meldung (K2):** `ctx.done({ anteil })` (0 bis 1, ohne Angabe 1) schreibt `pdata.fertig[modus] = { anteil, t }`. LearningView bekommt das Ergebnis erst jetzt; im SCORM-Paket geht der Status auf `completed`, die Punktzahl auf `anteil × 100`. Ans Elternfenster geht die neue Nachricht `{ type: 'ggs-lernapp-done', version: 1, app, mode, anteil }` (neben `ggs-lernapp-result` am Rundenende). Runden-Übungen melden ihr Ergebnis unverändert am Rundenende.
- **Ansehen-Modus (K3):** `mode.review(box, daten, ctx)` bekommt eine Kopie von `pdata.app` und ein `ctx` mit `readonly: true`, einem Speicher nur zum Lesen und `fertig` (Datum und Anteil der Fertig-Meldung). Die Auswertung eines Kindes zeigt dafür je freiem Modus einen Abschnitt; das gilt im Lehrkraftbereich, in LearningView (studentReview) und in der Klassenübersicht beim Antippen eines Namens. Die Kurzzeile der Auswertung nennt Fertig-Meldungen.
- **SCORM und Projekte (K4):** `cmi.suspend_data` bleibt unverändert bei höchstens 4000 Zeichen, ohne Projekte. Projekte liegen im SCORM-Paket im Gerätespeicher und im Datei-Export. Freie Modi mit `"projekte": true` im Manifest weisen im SCORM-Paket einmal darauf hin („Deine Projekte bleiben auf diesem Gerät …“). Über `scormMax` wird erst nach dem Moodle-Test entschieden (`docs/echttest.md`, Abschnitt 2.11).
- **Speichertest für die Lernplattform:** Im SCORM-Paket mit verbundener Lernplattform zeigt der Lehrkraftbereich unter „Daten“, wie viel Zwischenstand gespeichert ist. Zwei Knöpfe schreiben eine Probe mit 3 000 bzw. 20 000 Zeichen (Teil des Prüfprotokolls). Die Probe wird nicht als Lernstand übernommen; die nächste Runde schreibt wieder den normalen Stand.
- **Freie Modi ohne Kompetenz:** „Mein Weg“ gehört zu keiner Kompetenz und schreibt nichts ins Protokoll, weil es ohne Runde nichts einzustufen gibt. Klassenübersicht und CSV bleiben deshalb unverändert. Der Generator-Test überspringt freie Modi.
- **Test-Regal:** `tests/regal_fixture.js` lässt im kopierten Handbuch die Abschnitte zu Übungsformen weg, die eine Test-App nicht hat.
- **Echt-Tests:** `docs/echttest.md` ist die Liste zum Abhaken (LearningView mit Schüler- und Lehrerkonto, Moodle und Logineo LMS). Die Ergebnisse und ihre Folgen kommen nach dem Test hierher.
- **Gegenlesen:** neue Kindertexte `store.*` in `core/texts.json`, `weg.*` in `apps/k0_demo/texts.json`.

Neu in Auftrag 11 (Bühne und Studio, Version 1):

- **Bühne** `core/components/buehne.js` (+ `buehne.css`): Raster 16 × 12 ab 1 von links unten, Figuren mit Startlage `{ x, y, r }`, eine Szene mit Hintergrund. Jede Figur hat ihr eigenes Programm; alle starten gleichzeitig mit „Wenn Start gedrückt“ und laufen im Reihum-Takt des Interpreters (D4). Am Rand bleibt eine Figur stehen und der Lauf geht weiter, denn auf der Bühne ist der Rand kein Fehler (anders als die Wand in der Rasterwelt). „Zurück auf Anfang“ stellt die Startlage wieder her, jeder Start auch.
- **Bibliothek:** Pixel (dreht sich mit), die acht Tiere der Profilwahl, Eule und Fuchs, dazu Ball, Stern, Blume und Haus. Figuren, die sich nicht mitdrehen, zeigen ihre Richtung mit einem kleinen Pfeil. Sechs Hintergründe (Leer, Wiese, Nacht, Wasser, Zimmer, Wald). Alles eigene Zeichnungen im Code (CC0), Namen für Kinder in `core/texts.json` (`bu.*`).
- **Projektformat** wie 5.9: `{ v: 1, titel, stufe, szenen, figuren: [{ id, art: "bild", bild, start, programm }], zaehler, karte? }`. `LA.Buehne.pruefe` prüft beim Laden und beim Import Größe (200 KB), Format und Grenzen (8 Figuren, 4 Szenen, 200 Blöcke, 3 Zähler) und verwirft Unbekanntes: fremde Felder, Figuren mit unbekanntem Bild, eine Kartenangabe zu einer Karte, die es nicht gibt. Unbekannte Blöcke bleiben (grau, werden übersprungen, 5.4).
- **Speicherort:** Das Studio legt im Projektspeicher (K1) ein Inhaltsverzeichnis `studio` (`liste`, geschaffte `karten`, nächste Nummer `n`) und je Projekt einen Eintrag `p:<nummer>` ab. Gespeichert wird bei jeder Änderung. Höchstens 12 Projekte je Kind; Kartenprojekte zählen mit. Eine Karte, zu der es schon ein Projekt gibt, öffnet dieses Projekt wieder.
- **Bildschirm (D13):** links *Programm* (Palette und Programm der gewählten Figur), rechts *Ausgabe: Bühne*, darunter *Eingabe* (Start, Stopp, Schritt, Tempo, Zurück auf Anfang) und die Figurenleiste. Festlegung: „Eingabe“ benennt die Knöpfe, die ein Ereignis auslösen; in Stufe 1 und 2 gibt es nur „Wenn Start gedrückt“, ab Stufe 3 kommen Knöpfe auf der Bühne und das Steuerkreuz dazu (Auftrag 15). Im Hochformat liegt die Bühne oben, Eingabe und Figuren daneben. Die ganze Seite passt ohne Rollen auf 1024 × 768; nur lange Programme rollen in ihrem Kasten.
- **Palette nach Kategorie** (5.9, neue Option `kategorien` im Blockeditor): Reiter mit Farbe, Symbol und Form (D14), darunter nur die Blöcke dieser Kategorie. So bleibt die Palette niedrig genug für das Tablet.
- **„gehe zu“** (neue Option `ortWahl` im Blockeditor): Das Kind tippt das Zielfeld auf der Bühne an statt zwei Zahlen einzugeben. Ohne Bühne (Lernapps) bleibt es beim Ziffernblock.
- **Figuren stellen:** Antippen der Bühne setzt die gewählte Figur auf ihren Startplatz; „Drehen“ dreht ihre Startrichtung, „Entfernen“ fragt ab drei Blöcken nach.
- **Blockzahl:** Die Grenze von 200 Blöcken gilt für das ganze Projekt. Die Zahl „… von … Blöcken“ erscheint erst, wenn weniger als 40 übrig sind; sonst verwirrt sie mehr, als sie hilft.
- **Auftragskarten (D3):** je Stufe sechs, zwei je Art. *Ausprobieren:* Vor dem ersten Start kommt die Vorhersage-Frage. Nach dem Lauf zeigt die App, wie es war, ohne „falsch“ (D5). Die richtige Antwort steht nicht immer an derselben Stelle. *Verändern* und *Erfinden:* Aufträge, die sich eindeutig prüfen lassen, hakt das Studio selbst ab. Geprüft wird am Lauf (ohne Darstellung, `LA.Buehne.simulate`, höchstens 600 Takte) oder am Programm, also das Ergebnis und nicht der Wortlaut (D7). Die übrigen Aufträge hakt das Kind selbst ab. Einmal geschaffte Aufträge bleiben abgehakt. Erfinden-Karten verweisen auf den Planungsbogen im Heft; der Bogen selbst kommt mit Heft 2 (Auftrag 18). Ist eine Karte geschafft, klappt sie sich ein und lässt sich wieder aufklappen.
- **Freischaltung:** Stufe 2 ist frei, wenn alle sechs Karten der Stufe 1 geschafft sind (automatisch, 5.9). Freigabe durch die Lehrkraft und die Vorgabe `blockStufe` folgen mit Auftrag 16. Neue Projekte fragen nach der Stufe, sobald mehr als eine frei ist; im Kopf eines Projekts lässt sie sich umschalten.
- **Fertig-Meldung (K2):** Mit jeder geschafften Karte meldet das Studio den Anteil der geschafften Karten (1 von 12 = 0,08). LearningView zählt erst 100 % als fertig; im SCORM-Paket stehen die Punkte entsprechend.
- **Ansehen-Modus (K3):** In der Auswertung eines Kindes (Lehrkraftbereich, LearningView-Einzelansicht, Klassenübersicht) stehen die Zahl der Projekte und geschafften Karten und alle Projekte mit Vorschaubild. Ein angetipptes Projekt läuft auf der Bühne (ohne Ton), die Blöcke jeder Figur sind sichtbar, ändern lässt sich nichts.
- **Kompetenz:** „Eigene Programme mit Figuren, Start-Ereignis und Wiederholung gestalten und testen“ (GI-I2-K4, LP-SU-SEQ, LP-SU-EVA, MKR-6.3), damit das Studio in Regal und Standards-Ansicht richtig zugeordnet ist. Ins Protokoll schreibt das Studio nichts; was die Klassenübersicht dazu zeigt, kommt mit dem Bausteine-Nachweis (Auftrag 16).
- **Größe:** `dist/s1_studio.html` 460 KB, über dem Ziel von 400 KB wie `r1` bis `r3`, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte in `apps/s1_studio/texts.json` (`st.*`, `karte.*`, `art.*`, `k.*`), in `core/texts.json` `bu.*` (Figuren, Hintergründe, Bühne) und `bl.kategorien`.

Neu in Auftrag 12 (`r4_ereignisse`, Einzelheiten in `apps/r4_ereignisse/README.md`):

- **Bühne statt Rasterwelt:** Modul 4 braucht mehrere Figuren, Antippen und Knöpfe. Deshalb nutzt `r4_ereignisse` die Bühne des Studios, verkleinert auf 8 × 6 Felder (neue Optionen `b` und `h` in `welt`, `simulate`, `ansicht` und `vorschau`; Rand, „gehe zu“ und Startlage richten sich danach). Das Projektformat bleibt unverändert: Die Größe ist eine Einstellung der Ansicht, kein Feld im Projekt. Das Studio spielt weiter auf 16 × 12.
- **Ereignisse in `simulate`:** `LA.Buehne.simulate(projekt, { ereignisse: [...] })` lässt Ereignisse nacheinander auf denselben Zustand wirken und liefert je Ereignis einen Abschnitt (`abschnitte`: Verlauf, Zustand, Takte). Ohne Angabe läuft wie bisher nur Start. Die Wirkung eines Ereignisses in der App ist der Lauf vom Anfang aus mit nur diesem Ereignis.
- **Figur antippen:** Die Ansicht der Bühne meldet das Antippen einer Figur (`onFigur`) vor dem Antippen eines Feldes. Die Tippfläche ist mindestens 48 px groß (bis 26 px neben der Mitte), damit auch Figuren auf der kleinen Bühne gut zu treffen sind. Neu ist außerdem `zeichen`: Buchstaben auf Feldern, gestrichelt umrandet, für Antworten wie „Wo ist der Hund?“.
- **Knöpfe A und B neben der Bühne:** In r4 sind sie Teil der Eingabe (runde Knöpfe, D13). Knöpfe auf der Bühne selbst gibt es erst im Studio ab Stufe 3 (Auftrag 15).
- **Blockeditor:** `ereignisWahl` (Liste von Ereignissen): Der Kopf eines Programmteils wird zum Knopf „Wenn … ▾“ und öffnet eine Auswahl; die Änderung lässt sich rückgängig machen. `verdeckt` zeigt alle Köpfe als „Wenn … ?“ (für „Welches Ereignis startet das?“). In der Kartenansicht zeigt der Kopf eine Kurzform (`LA.Blocks.ereignisKurz`, „Wenn Knopf A“); Apps blenden sie ein, der volle Wortlaut bleibt Vorlesetext.
- **Wörter statt „Skript“:** In Kindertexten heißt ein Skript „Programmteil“ („Skript“ steht auf der Liste der verbotenen Wörter wie „Script“).
- **Bildschirm:** Layout `side`. Links Bühne (*Ausgabe*), daneben *Eingabe* (Start, Knopf A, Knopf B, Zurück auf Anfang, Tempo), darunter *Programm (Verarbeitung)*; rechts Auftrag und Antworten. Die Bühne bekommt die Höhe, die das Programm übrig lässt (gemessen), so ist das ganze Programm in allen vier Formaten ohne Rollen zu sehen. Programme werden nur gelesen, darum sind ihre Zeilen niedriger als die Tippziele. Im Hochformat stehen die Antworten zweispaltig.
- **Kein Schritt-Knopf:** Mit Ereignissen läuft nichts, bevor eine Eingabe kommt. Statt „Schritt“ gibt es „Tempo“; Hilfe 2 bei „Wer ist wann wo?“ hält den Lauf am entscheidenden Takt an.
- **EVA mit höchstens sechs Karten:** Neun Karten (drei Quellen) passten auf dem Tablet nicht ohne Rollen. Stufe 4 vergleicht deshalb Pixel mit Knopf und Pixel mit Antippen (leicht zu verwechseln) statt drei Quellen.
- **Fehlercodes:** `EREIGNIS_FALSCH` (Wirkung einer anderen Eingabe oder nur einer Figur gewählt; beim Bauen Ereignisse vertauscht oder schon beim Start), `GLEICHZEITIG` (Feld, auf dem die Figur stünde, wenn die Programme nacheinander liefen), `COMPUTER_VERSTEHT` (beim Bauen tut eine Eingabe nichts, die etwas tun soll). „Es passiert nichts“ als falsche Antwort hat keinen Code.
- **Größe:** `dist/r4_ereignisse.html` 477 KB, über dem Ziel von 400 KB wie `r1` bis `r3` und das Studio, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte in `apps/r4_ereignisse/texts.json` (Aufträge `p.*`, `b.auftrag`, Hilfen `h1.*`/`h2.*`, Lob `ok.*`, Befehlsformen `w.*`/`i.*`, Eingaben `e.*`/`e2.*`, Tiere `fig.*`, Sätze `sag.*`, Bedienung `k.*`, EVA-Karten und Kästen `eva.*`), in `core/texts.json` `bl.ev.verdeckt`, `bl.ev.wahl` und die Kurzformen `bl.evk.*`.

Neu in Auftrag 13 (`r5_bedingungen`, Einzelheiten in `apps/r5_bedingungen/README.md`):

- **Bedingungen:** immer genau eine Abfrage (das Feld vorn, links oder rechts ist frei; ich berühre den Rand), wie in der Spec. Die Sortiermaschine fragt nach Farbe, Form und Größe, je Frage ja oder nein.
- **Eigener Ausführer:** Für 10 000 Aufgaben je Kombination ist der Interpreter zu langsam. `fuehre` in `app.js` rechnet Weg, Anstoßen und den Wert jeder Bedingung bei jeder Prüfung; die Fehlvorstellungen sind Abwandlungen davon (Zweige vertauscht, Bedingung nur einmal geprüft). Ein Test vergleicht ihn über 1000 Zufallsprogramme mit `LA.Interp`.
- **Prüfung über das Ergebnis (D7):** Beim Bauen zählt nur, dass Pixel in allen drei Welten ohne Anstoßen zum Stern kommt. Bei „Welche Bedingung fehlt?“ ist die umgekehrte Bedingung nur dann Ablenker mit `BEDINGUNG_UMGEKEHRT`, wenn es einen sonst-Teil gibt und sie bei jeder Prüfung das Gegenteil ergibt.
- **Fehlercodes beim Bauen in fester Reihenfolge:** erst vertauschte Zweige (`BEDINGUNG_UMGEKEHRT`), dann ein „falls“, das in die Wiederholung gehört oder umgekehrt (`SCHLEIFE_KOERPER`), dann ein „falls“, das allein steht, wo eine Wiederholung nötig wäre (`BEDINGUNG_EINMAL`). Ein Programm mit leerer Wiederholung und „falls“ danach ist damit `SCHLEIFE_KOERPER`.
- **Blockeditor:** `bedVerdeckt` nimmt außer `true` eine Liste von Pfaden: Bei „Welche Bedingung fehlt?“ ist nur das gesuchte „falls“ verdeckt, die Bedingung von „wiederhole bis“ bleibt lesbar. In der Kartenansicht mit `zahlen` lässt sich auch die Bedingung gelegter Karten antippen und ändern (vorher nur Zahlen). Das betrifft `r1` bis `r4` nicht: Dort gibt es keine Bedingungen.
- **Bildschirm:** Layout `side` mit schmalerer Seitenspalte (13 statt 16 rem), denn eine Klammer „falls … sonst …“ in einer Wiederholung braucht auf dem Tablet quer die Breite. Der Sechseckkopf ist 6,5 rem breit, die Bedingung steht darin in Worten. Die Werkzeugleiste des Editors (Rückgängig, Vorlesen, Papierkorb, Zahl der Blöcke) steht beim Bauen in der Seitenspalte unter Start und Tempo. So haben Welten, Palette und Programm die ganze Breite. Im Hochformat und auf dem Tablet quer stehen die drei Welten oben, Palette und Programm darunter; das Programm bricht nur zwischen ganzen Karten und Klammern um, nie in einer Klammer. Nur sehr breite Bildschirme stellen die Palette neben die Welten.
- **Palette:** ohne Bedingungstext und mit nur einem falls-Block (Stufe 1 „falls“, ab Stufe 2 „falls … sonst …“): Die Bedingung wählt das Kind nach dem Legen. So passt die Palette in eine Reihe.
- **Welten gleich groß gerechnet:** Alle drei Welten haben dieselbe Feldgröße, auch wenn sie verschieden groß sind (Stufe 1 und 2 bei „wiederhole bis“), damit „bis zum Rand“ vergleichbar bleibt. Die Pfeile vorn/links/rechts stehen nur in Welt 1 und nur ab 44 px Feldgröße.
- **Sortiermaschine:** Kisten sind `div role="button"`, die Dinge darin Knöpfe (keine Knöpfe in Knöpfen). Ein Ding antippen, dann die Kiste; liegt schon eines in der Hand, legt das Antippen eines Dings in einer Kiste das gehaltene dorthin.
- **WebKit:** Nach einer Größenänderung hängt die App den Arbeitsbereich neu ein (wie `r3`) und misst zwei Bilder später noch einmal. Der Browser-Test wartet, bis die Feldgröße ruhig ist.
- **Größe:** `dist/r5_bedingungen.html` 488 KB, über dem Ziel von 400 KB wie `r1` bis `r4`, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte in `apps/r5_bedingungen/texts.json` (Aufträge `p.*`, Hilfen `h1.*`/`h2.*`, Lob `ok.*`, Ergebnisse `res.*`, Bedienung `k.*`, Fragen der Sortiermaschine `f.*`, Dinge `ding.*`/`g.*`, Farben und Formen `fa.*`), in `core/texts.json` `bl.bd.verdeckt`.

Neu in Auftrag 14 (`r6_zaehler`, Einzelheiten in `apps/r6_zaehler/README.md`):

- **Ein Zähler je Aufgabe:** „Punkte“ (Lesen, Einsammeln, Bauen Stufe 4) oder „Schritte“ (Bauen Stufe 1–3). Werte klein und nie unter 0 (höchstens 12 / 20 / 30 je Lernweg), damit es um setzen und ändern geht, nicht ums Rechnen. Zwei Zähler zugleich und die Wertchips „Zähler“/„Zufall“ der Blockstufe 5 kommen erst im Studio (Auftrag 15).
- **Zähler-Karten mit Wörtern:** Die Symbole „#“ (setze) und „±“ (ändere) sehen sich auf den Karten zu ähnlich. In `r6` stehen deshalb die Wörter auf der Karte, zweizeilig wie die anderen Karten mit Zahl („setze / auf 3“, „ändere / um 2“). Den Namen des Zählers zeigt die Karte nicht; er steht über der Welt, im Auftrag und im Vorlesetext (aria-label). Das ist App-CSS, der Kern bleibt unverändert.
- **Zettel zum Mitschreiben (Spec: Wertetabelle):** zwei Zeilen, „Pixel“ (füllt der Lauf bei Hilfe und nach der Antwort) und „Du“ (das Kind schreibt über den Ziffernblock, kann ändern und wegwerfen). Was das Kind schreibt, wird nicht gewertet und nicht gespeichert.
- **Einsammeln:** Der Weg liegt fest (Karten mit Schloss), das Kind legt nur Zähler-Karten dazu. Geprüft wird nach D7 das Ergebnis, aber zu jedem Zeitpunkt: Vor jedem „gehe“ und am Ende muss der Zähler die Punkte zeigen. Erst am Ende „ändere um 3“ reicht nicht, denn die Spec verlangt „Punkte zählen beim Einsammeln“.
- **Bauen in drei Welten (Stufe 3–4):** verschieden groß, gleicher Start, „wiederhole bis Rand“. So ist eine feste Zahl in keiner Lösung richtig; der Zähler muss mitzählen. Stufe 4 mit Anfangswert und mehreren Punkten je Schritt.
- **Fehlercodes:** `ZAEHLER_SETZEN_AENDERN` (Verb an einer Stelle getauscht), `ZAEHLER_ALT` (ändere rechnet vom Wert beim letzten setze), `SCHLEIFE_ANZAHL±1` (eine Runde mehr oder weniger, bei „bis“ als feste Rundenzahl gerechnet). Ablenker nur aus Abwandlungen, die ohne Anstoßen zu Ende laufen. Beim Bauen in dieser Reihenfolge geprüft, sonst kein Code.
- **Blockeditor (Kern):** In der Kartenansicht lag die Einfügestelle am Ende eines Schleifeninhalts größtenteils unter der Stelle hinter der Klammer; ein Antippen dort legte die Karte hinter die Wiederholung. Mit einer Karte in der Hand hat der Schleifeninhalt jetzt rechts 26 px Platz, die Stelle liegt ganz in der Klammer. Betrifft alle Apps mit Kartenklammern (`r3`, `r5`); deren Browser-Tests laufen unverändert.
- **Bildschirm:** wie `r5` (Layout `side`, Seitenspalte 13 rem, Werkzeugleiste bei Start und Tempo). Bei drei Welten steht der Zähler schmal links neben jeder Welt mit der Nummer der Welt (statt einer Titelzeile), denn im Hochformat ist die Höhe knapp, die Breite nicht. Bei einer Welt bleibt die Palette auch im Hochformat neben der Welt. Die Antworten bei „Setzen oder ändern?“ zeigen die Karte ohne Buchstaben (Buchstabe im aria-label), wie die Zahlen bei „Was zeigt der Zähler?“.
- **Größe:** `dist/r6_zaehler.html` 485 KB, über dem Ziel von 400 KB wie `r1` bis `r5`, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte in `apps/r6_zaehler/texts.json` (Zählernamen `z.*`, Aufträge `p.*`, Hilfen `h1.*`/`h2.*`, Lob `ok.*`, Ergebnisse `res.*`, Bedienung und Zettel `k.*`).

Neu in Auftrag 15 (Studio, Version 2; Einzelheiten in `apps/s1_studio/README.md`):

- **Format bleibt `v: 1`:** Stufe 6 ergänzt das Programmformat nur (`frage`, `setzetext`, Bedingung `antwort`, Feldart `textwert` für „Text oder Zähler“), das Projektformat nur um die Figurenarten `knopf` (`name`) und `textfeld` (`name`, `text`). Jede bisherige Datei bleibt gültig und wird unverändert gelesen; eine Migration gibt es deshalb nicht. Ältere Fassungen der Apps lesen neue Dateien ohne Absturz (unbekannte Blöcke werden übersprungen, unbekannte Figurenarten mit Hinweis weggelassen). Geprüft in `tests/interp.test.js` und `tests/buehne.test.js` (geprüftes Projekt bleibt gleich).
- **Frage und Antwort:** „frage …“ hält nur den eigenen Programmteil an, andere laufen weiter. Solange alle nur warten, läuft kein Takt; das zählt nicht gegen die Höchstzahl der Takte. Die Bühne zeigt die Frage in der Sprechblase und darunter ein Antwortfeld. Verglichen wird ohne Groß- und Kleinschreibung und ohne Leerzeichen am Rand („ 7 “ = „7“, „pixel“ = „Pixel“). In Prüfläufen (`simulate`) kommen vorbereitete Antworten der Reihe nach, sonst eine leere.
- **„setze Text von … auf …“:** ein Text oder ein Zähler. Zufall geht über einen Zähler („setze Würfel auf Zufall 1 bis 6“), damit derselbe Wert danach auch in Bedingungen steht.
- **Knöpfe und Textfelder** sind Figuren (zählen zu den 8), liegen ab ihrem Startfeld 3 bzw. 5 Felder breit nach rechts und haben eigene Programme. Ein Knopf startet beim Antippen „Wenn ich angetippt werde“ (eigene Programmteile) und „Wenn Knopf … gedrückt“ (alle Figuren). Berühren kann man sie nicht; „berühre ich eine Figur?“ meint nur Bildfiguren. Umbenennen nimmt „Wenn Knopf … gedrückt“ und „setze Text von …“ mit, Umbenennen einer Szene „wechsle zu Szene“ und „Wenn Szene … beginnt“. Knöpfe ab Stufe 3, Textfelder ab Stufe 6, beide im Dialog „+ Figur“.
- **Laufendes Projekt wartet auf Eingaben:** Hat ein Projekt Programmteile für Antippen, Knöpfe oder Pfeile, endet der Lauf nach den Start-Teilen nicht, sondern wartet, bis Stopp gedrückt wird („Das Projekt wartet …“). Solange es läuft, starten Antippen einer Figur, ein Knopf, das Steuerkreuz und die Pfeiltasten der Tastatur ihre Programmteile. Ohne Lauf versetzt Antippen weiterhin die gewählte Figur.
- **Platz auf dem Bildschirm:** Das Steuerkreuz (vier Pfeile in einer Reihe) erscheint nur, während das Projekt läuft und Pfeil-Programmteile hat; dafür sind die Figurenwerkzeuge (+ Figur, Drehen, Entfernen, Szenen) im Lauf ausgeblendet. Die Stufe wählt ein Knopf „Stufe 4“ mit Auswahl, die Kartenliste hat Reiter je Stufe (sechs Karten passen ohne Rollen). Der Papierkorb eines Programmteils steht am Ende des Teils, weil die Programmspalte im Querformat für Kopf und Papierkorb nebeneinander zu schmal ist.
- **Zähler:** höchstens 3 je Projekt (5.5); ein vierter wird mit Hinweis zurückgenommen. Die Zähleranzeige unter der Bühne zeigt jeden Zähler mit Wert. Ab Stufe 5 stehen in Zahlenfeldern die Chips der Zähler und „Zufall 1 bis 6/10“ zur Wahl, in Namensfeldern die bekannten Namen (Zähler, Nachrichten, Szenen, Textfelder) und ein neuer.
- **Zufall im Studio:** Jeder Start hat einen neuen Startwert (Münze und Würfel fallen verschieden), Prüfläufe der Karten und Tests einen festen (wiederholbar).
- **Karten prüfen mit Eingaben:** Prüfungen bekommen einen Lauf mit Eingaben nacheinander (Start, dann z. B. zwölfmal „+1“ oder die Antworten des Quiz). Das Fang-Spiel wird am Programm geprüft (Ton und Szenenwechsel im „falls berühre ich …“, „gehe 2“ im Ball), denn Pfeiltasten während eines laufenden „wiederhole immer“ lassen sich nicht als Folge von Eingaben nachspielen. Ausprobieren-Karten, bei denen erst eine Eingabe etwas zeigt (Antippen, Knopf), werten die Vermutung erst nach der ersten Eingabe.
- **Blockeditor (Kern):** Optionen `skriptNeu`, `namen`, `werte`, `bedFelder`, `LA.Blocks.figurNamen`, Feldart `textwert`, Kategorie „App“ (Form „tafel“, schiefergrau). Feld-Dialoge laufen über eine gemeinsame Funktion (`feldDialog`); die Bedienung der bisherigen Felder bleibt gleich.
- **Layout-Prüfung (Tests):** `tests/e2e_lib.js` wertet Knöpfe in einem rollbaren Bereich, der selbst ganz zu sehen ist, nicht mehr als „abgeschnitten“, und Überlappungen nur im sichtbaren Teil. Im Studio rollen lange Programme in sich (5.9); für alle anderen Apps ändert sich nichts, ihre Tests laufen unverändert.
- **Noch nicht:** Lehrkraft legt die Blockstufe fest oder schaltet vorab frei (`blockStufe`, mit den Vorgaben in Auftrag 16), Bausteine-Nachweis (Auftrag 16), „Als App speichern“ (Auftrag 17).
- **Größe:** `dist/s1_studio.html` 531 KB, über dem Ziel von 400 KB wie die anderen Apps mit Blockeditor, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte in `apps/s1_studio/texts.json` (24 Karten `karte.s3a` bis `karte.s6f`, Stufen `st.stufe.3` bis `.6`, Knopf, Textfeld, Szenen, Steuerkreuz, Antwort, Zähler, „Das Projekt wartet …“), in `core/texts.json` `bl.frage`, `bl.setzetext`, `bl.bd.antwort`, `bl.vorgabe.*`, `bl.kat.app`, `bl.w.figur`, `bl.f.*`, `bl.skript.*`, `bu.knopf*`, `bu.textfeld*`.

Neu in Auftrag 16 (Bausteine-Nachweis, Klassenansicht, Vorgaben; Einzelheiten in `apps/s1_studio/README.md`):

- **Bausteine-Nachweis:** Reihenfolge (zwei Blöcke nacheinander, auch in einer Klammer), Wiederholung (`wiederhole`, `immer`, `bis`), Ereignisse (ein Programmteil mit Blöcken, der nicht mit Start beginnt; ein leerer zählt nicht), Entscheidung (`falls`, `bis`), Zähler (`setze`, `ändere`, Zähler in einer Bedingung oder als Wert). „wiederhole bis“ zählt zu Wiederholung und Entscheidung, weil es beides ist. „Frage und Antwort“ ist kein eigener Grundbaustein (5.9 nennt fünf). „Gelaufen“ heißt: Das Kind hat das Projekt mindestens einmal gestartet (Start oder Schritt); Ändern danach setzt es nicht zurück. Ein importiertes Projekt gilt als nicht gelaufen. Der Nachweis wird aus dem Projekt abgelesen, gespeichert wird nur „gelaufen“.
- **Speicherstand ohne neue Version:** Das Inhaltsverzeichnis `studio` bekommt die optionalen Felder `gelaufen` (`{ id: 1 }`) und `vorgabe` (`{ k, id }`); `leseIndex` liest Stände ohne sie wie bisher und verwirft kaputte Werte. Eine ältere Fassung des Studios lässt die Felder beim nächsten Speichern weg, mehr nicht. Das Projektformat bleibt unverändert, Export und Import tragen kein „gelaufen“. Der SCORM-Stand (`v: 1`) bekommt das optionale Feld `a` mit dem Nachweis (`{ karten, projekte: [{ t, s, b: "Re Wi Er En Zä", g }] }`). Wiederhergestellt wird `a` nicht (die Projekte liegen ja nur auf dem Gerät), es dient der Lehrkraft in den Versuchsdaten der Lernplattform. Passt der Stand nicht in 4000 Zeichen, fällt `a` zuerst weg. Geprüft in `tasks.test.js` und `core.test.js`.
- **Klassenansicht:** Eine App kann mit `LA.app.classView(box, kinder)` die Klassenübersicht ersetzen. Das Studio zeigt je Projekt eine Zeile mit Kind, Projekt, Stufe, den fünf Bausteinen (✓/–) und „gelaufen“, dazu die Zahl der geschafften Karten. Antippen öffnet die Auswertung des Kindes mit diesem Projekt im Ansehen-Modus (`ctx.oeffne`). Gleich im Lehrkraftbereich (Reiter „Klasse“) und in LearningView (`class`). Die abgelehnte Freigabe erklärt der Kern wie bisher. Kompetenz-Ampeln gibt es im Studio nicht (keine protokollierten Aufgaben), deshalb ersetzt die Tabelle sie. Auch die Auswertung des Kindes zeigt den Nachweis je Projekt, mit dem Hinweis „Beobachtungshilfe, keine Bewertung“.
- **Vorgaben als App-Einstellungen:** `blockStufe` (0 frei, 1–6 festhalten), `freigabe` (Stufen 1 bis n vorab frei), `karte`, `startprojekt`, `auftrag`, `maxFiguren` stehen im Manifest. Damit gehen sie ohne Sonderweg durch Kursbaukasten, LearningView-Einstellungen, Lehrkraftbereich und Link (5.9). Die Bezeichnungen der Karten im Manifest prüft `tasks.test.js` gegen die Kindertexte.
  - **Stufe festhalten:** Die festgehaltene Stufe ist die einzige; neue Projekte beginnen in ihr, die Stufenwahl entfällt, andere Kartenreiter sind gesperrt („Für dich ist Stufe 3 eingestellt.“).
  - **Vorab freigeben:** Freigegebene Stufen sind sofort offen. Danach geht die automatische Freischaltung weiter.
  - **Karte oder Startprojekt:** Das Studio öffnet beim Start gleich dieses Projekt: beim ersten Mal als Kopie, danach dieselbe Kopie, nach dem Löschen wieder eine neue. Die Karte hat Vorrang vor dem Startprojekt. Das Startprojekt wird wie ein Import geprüft, eine Karte darin fällt weg.
  - **Auftrag:** Text bis 200 Zeichen, mit Vorlese-Knopf. Mit Karte oder Startprojekt steht er über diesem Projekt, sonst in der Projektliste und über jedem Projekt.
  - **Höchstzahl der Figuren:** Sie sperrt nur „+ Figur“. Größere vorhandene oder importierte Projekte bleiben ganz.
- **Text- und Datei-Einstellungen (Kern):** `settingsInfo` kennt `text: true` (Eingabefeld) und `datei: '.endung'` (Datei wählen, Inhalt muss JSON sein, wird ohne Einrückung gespeichert, „Entfernen“), beide mit `max` Zeichen (sonst 200). `preset.parse` kürzt Texte auf `max`, Dateiinhalte darüber verwirft es (abgeschnittenes JSON wäre kaputt). Lehrkraftbereich und LearningView-Einstellungen teilen sich `LA.teacher.textSetting`, der Kursbaukasten hat eine eigene Fassung. Der Link/QR-Dialog bietet nur Texte an, keine Dateien (zu lang für einen QR-Code). Der Kursbaukasten warnt ab 8000 Zeichen Linklänge. Das Startprojekt ist auf 20 000 Zeichen begrenzt (ein Kartenprojekt hat 1–3 KB).
- **Noch nicht:** „Als App speichern“ (Auftrag 17); Beobachtungsbogen zum Bausteine-Nachweis im Handbuch (mit dem Grundlagen-Kapitel).
- **Größe:** `dist/s1_studio.html` 552 KB, unter der Grenze von 800 KB.
- **Gegenlesen:** neue Kindertexte `st.lk` („Auftrag:“) und `st.gesperrt.fest` („Für dich ist Stufe {s} eingestellt.“) in `apps/s1_studio/texts.json`. Für die Lehrkraft: Bezeichnungen der Einstellungen im Manifest (`settingsInfo`), Texte der Klassenansicht und des Nachweises in `apps/s1_studio/app.js` (`LK`, `HINWEIS`), Text- und Dateifelder in `core/teacher.js` und `core/baukasten/ui.js`.
