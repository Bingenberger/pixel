# s1_studio – Studio (Version 2)

Freier Modus `studio` (`"free": true`, `"projekte": true`) nach CODING_LERNAPPS.md 5.9: Version 1 aus Auftrag 11, Version 2 aus Auftrag 15, Bausteine-Nachweis, Klassenansicht und Vorgaben aus Auftrag 16. Bühne aus `core/components/buehne.js`, Blockeditor im Layout `stapel` mit Palette nach Kategorie.

- **Ansichten:** Projektliste (Neues Projekt, Auftragskarten, Projekt laden; je Projekt Vorschaubild, „Speichern als Datei“, Löschen mit Rückfrage) · Auftragskarten mit Reitern je Stufe · Arbeitsplatz (Programm, Ausgabe: Bühne mit Antwortfeld und Zähleranzeige, Eingabe mit Steuerkreuz, Figurenleiste).
- **Blockstufen:** 1 Befehle (gehen, gehe nach, drehen, gehe zu Feld, sagen, Ton, warten, zeigen, verstecken) · 2 `wiederhole n-mal`, `wiederhole immer` · 3 Ereignisse (Wenn ich angetippt werde, Wenn Knopf … gedrückt, Wenn Pfeiltaste … gedrückt, Nachrichten senden und empfangen, Szene wechseln, Wenn Szene … beginnt), Knöpfe, Szenen · 4 `falls`, `falls … sonst`, `wiederhole bis` mit „berühre ich …“, „Feld vorn frei“, „Münze zeigt Kopf“ · 5 Zähler (setze, ändere, Bedingung, Chips Zähler und Zufall) · 6 `frage … und merke die Antwort`, „die Antwort … ist“, `setze Text von … auf …`, Textfelder. Jede Stufe schaltet sich frei, wenn alle Karten der vorigen geschafft sind; im Projekt wählt der Knopf „Stufe n“ unter den freigeschalteten.
- **Programmteile (ab Stufe 3):** „+ Neuer Programmteil“ mit Ereignis aus einer Liste, die zum Projekt passt (Knöpfe, Pfeile, Nachrichten, Szenen); Kopf antippen ändert das Ereignis; Papierkorb am Ende jedes Teils (mit Blöcken nach Rückfrage); höchstens 8 Teile je Figur.
- **Laufendes Projekt:** Projekte mit Programmteilen für Antippen, Knöpfe oder Pfeile warten nach dem Start auf Eingaben, bis Stopp. Figur antippen, Knopf drücken, Steuerkreuz und Pfeiltasten starten dann ihre Teile. Fragt eine Figur, erscheint unter der Bühne ein Antwortfeld.
- **Auftragskarten:** `KARTEN` in `app.js` (Projekt, Vorhersage oder Aufträge mit Prüfung am Programm, am Lauf oder an einem Lauf mit Eingaben), Texte in `texts.json` unter `karte.<id>.*`.
  - Stufe 1: Hallo, Pixel! · Zwei Freunde · Weiter gehen · Tonleiter · Unsere Geschichte · Verstecken.
  - Stufe 2: Viermal dasselbe · Immer weiter · Trommel · Treppe · Tanz in der Nacht · Runde im Park.
  - Stufe 3: Tipp mich an! · Eine Nachricht für den Hund · **Klick-Spiel** · Steuerkreuz · Geschichte in zwei Szenen · Meine Knopf-App.
  - Stufe 4: Kopf oder Zahl? · Ball am Rand · **Fang-Spiel** · Bis zum Rand · Mein Fang-Spiel · Glück oder Pech?
  - Stufe 5: Schritte zählen · Drei Treffer · **Zähl-App** · Punkte sammeln · Meine Zähl-App · Mein Punkte-Spiel.
  - Stufe 6: Wie heißt du? · Ein Textfeld · **Quiz** · **Würfel-App** · Mein Quiz · Meine App.
  - Die fünf Beispielprojekte (fett, `beispiel` in `KARTEN`) sind Verändern-Karten: Sie laufen sofort und werden dann verändert.
- **Speicher:** `ctx.store` mit `studio` (Inhaltsverzeichnis) und `p:<nummer>` (Projekt), höchstens 12 Projekte. Export `<Titel>.codingprojekt` (JSON), Import mit `LA.Buehne.pruefe`. Projektformat `v: 1`, ab Version 2 mit Knöpfen (`art: "knopf"`, `name`) und Textfeldern (`art: "textfeld"`, `name`, `text`) und bis zu 4 Szenen; ältere Dateien bleiben gültig.
- **Für die Lehrkraft (Auftrag 16):**
  - **Bausteine-Nachweis** je Projekt (`bausteine`, `nachweis`): Reihenfolge, Wiederholung, Ereignisse, Entscheidung, Zähler, dazu „gelaufen“ (`studio.gelaufen`). Er steht in der Auswertung des Kindes, in der Klassenansicht (`classView`, Lehrkraftbereich und LearningView, Antippen öffnet den Ansehen-Modus mit diesem Projekt) und kurz im SCORM-Stand (`scormInfo`).
  - **Vorgaben** (App-Einstellungen, `vorgabe`): `blockStufe` (Stufe festhalten), `freigabe` (Stufen vorab frei), `karte` oder `startprojekt` (öffnet sich beim Start, `studio.vorgabe` merkt das Projekt), `auftrag` (Text über dem Projekt bzw. in der Liste), `maxFiguren`.
- **Grenzen (5.5):** 8 Figuren einschließlich Knöpfen und Textfeldern, 4 Szenen, 3 Zähler je Projekt (ein vierter wird mit Hinweis zurückgenommen), 200 Blöcke, 200 KB.
- **Fertig-Meldung:** Anteil der geschafften Karten (36) über `ctx.done`. **Ansehen-Modus:** `review` zeigt Projekte mit Vorschaubild und spielt sie ab, auch mit Antippen, Steuerkreuz und Antwortfeld (Blöcke nur lesen).
- **Tests:** `node apps/s1_studio/tasks.test.js`, `node tests/e2e_s1_studio.js [--webkit] [--shots]`, LearningView-Abschnitt in `tests/e2e_learningview.js`, Bühne in `tests/buehne.test.js`, Stufe 6 im Interpreter in `tests/interp.test.js`.
