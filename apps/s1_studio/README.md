# s1_studio – Studio (Version 1)

Freier Modus `studio` (`"free": true`, `"projekte": true`) nach CODING_LERNAPPS.md 5.9, Auftrag 11. Bühne aus `core/components/buehne.js`, Blockeditor im Layout `stapel` mit Palette nach Kategorie.

- **Ansichten:** Projektliste (Neues Projekt, Auftragskarten, Projekt laden; je Projekt Vorschaubild, „Speichern als Datei“, Löschen mit Rückfrage) · Auftragskarten nach Stufe · Arbeitsplatz (Programm, Ausgabe: Bühne, Eingabe, Figurenleiste).
- **Blockstufen:** 1 Befehle (gehen, gehe nach, drehen, gehe zu Feld, sagen, Ton, warten, zeigen, verstecken) · 2 dazu `wiederhole n-mal`, `wiederhole immer`. Stufe 2 schaltet sich frei, wenn alle Karten der Stufe 1 geschafft sind.
- **Auftragskarten:** `KARTEN` in `app.js` (Projekt, Vorhersage oder Aufträge mit Prüfung), Texte in `texts.json` unter `karte.<id>.*`. Stufe 1: Hallo, Pixel! · Zwei Freunde · Weiter gehen · Tonleiter · Unsere Geschichte · Verstecken. Stufe 2: Viermal dasselbe · Immer weiter · Trommel · Treppe · Tanz in der Nacht · Runde im Park.
- **Speicher:** `ctx.store` mit `studio` (Inhaltsverzeichnis) und `p:<nummer>` (Projekt), höchstens 12 Projekte. Export `<Titel>.codingprojekt` (JSON), Import mit `LA.Buehne.pruefe`.
- **Fertig-Meldung:** Anteil der geschafften Karten über `ctx.done`. **Ansehen-Modus:** `review` zeigt Projekte mit Vorschaubild und spielt sie ab (nur lesen).
- **Tests:** `node apps/s1_studio/tasks.test.js`, `node tests/e2e_s1_studio.js [--webkit] [--shots]`, LearningView-Abschnitt in `tests/e2e_learningview.js`, Bühne in `tests/buehne.test.js`.
