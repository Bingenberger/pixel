# Echt-Tests: LearningView und Moodle/Logineo LMS (Auftrag 10)

Prüfprotokoll zum Abhaken. Getestet wird mit `k0_demo`, weil die Demo-App beides hat: eine normale Übung („Tippe den Befehl an“)
und einen freien Modus mit Projekt („Mein Weg“). Dateien: `dist/k0_demo.html` (LearningView, Einzeldatei) und
`dist/scorm/k0_demo_scorm.zip` (Moodle, Logineo LMS). Die automatischen Tests bilden beide Plattformen nach
(`tests/e2e_learningview.js`, SCORM-Attrappe in `tests/e2e_k0_demo.js`); hier geht es um das Verhalten der echten Plattformen.

Bitte bei jedem Punkt eintragen: ✅ wie erwartet · ⚠️ anders (was genau?) · ❌ geht nicht. Datum, Gerät und Browser oben eintragen.

| | |
|---|---|
| Datum | |
| Getestet von | |
| Geräte und Browser (z. B. iPad Safari, Windows Edge) | |
| LearningView-Kurs | |
| Moodle bzw. Logineo LMS (Version, Kurs) | |
| Pixel-Version (Lehrkraftbereich → Daten, unten) | |

## 1 LearningView

Vorbereitung: `k0_demo.html` in einem Kurs zweimal als Aufgabe hochladen, Abgabeform „keine“ (sonst wird nicht gespeichert).
Aufgabe A ohne Einstellungen, Aufgabe B mit Einstellungen (siehe 1.5). Ein Schüler- und ein Lehrerkonto.

### 1.1 Speichern, schließen, wieder öffnen (Schülerkonto)
- [ ] Aufgabe A öffnen: Lernweg wählen, eine Runde „Tippe den Befehl an“ spielen.
- [ ] Dialog schließen, Aufgabe wieder öffnen: Startbildschirm ohne Lernweg-Wahl, Sterne und Stufe sind noch da.
- [ ] „Mein Weg“ öffnen, vier Pfeile legen, schließen (ohne „Ich bin fertig“), wieder öffnen: Der Weg ist da.
- [ ] Auf einem zweiten Gerät mit demselben Konto öffnen: Stand und Weg sind da.
- [ ] Langsames Netz oder Offline kurz vor dem Schließen: Gibt es eine Meldung „Speichern fehlgeschlagen“? Was passiert beim nächsten Öffnen?

### 1.2 Fertig-Meldung (K2)
- [ ] Nach der Runde (1.1): Welches Ergebnis zeigt LearningView an? Gilt die Aufgabe als erledigt? (Erwartung: Ergebnis in Prozent; erledigt nur bei 100 %.)
- [ ] „Mein Weg“: Vor „Ich bin fertig“ steht kein Ergebnis in LearningView.
- [ ] „Ich bin fertig“ antippen: Die Aufgabe ist erledigt (100 %).
- [ ] Danach weiter üben: Ändert eine neue Runde das Ergebnis wieder (jede Meldung schließt die Aufgabe ab)? Ergebnis notieren:

### 1.3 Klassenansicht (Lehrerkonto)
- [ ] Klassenansicht öffnen: LearningView fragt nach der Freigabe; die App zeigt währenddessen „LearningView fragt nach …“.
- [ ] Freigabe erteilen: Tabelle mit Namen und Einstufung; Kinder ohne Stand: „noch nicht geübt“.
- [ ] Auf einen Namen tippen: Auswertung des Kindes mit Abschnitt „Mein Weg“ (Spielfeld mit Weg, „Fertig gemeldet am …“).
- [ ] Freigabe ablehnen: Die App erklärt die Ablehnung, keine leere Tabelle.

### 1.4 Ansehen-Modus (K3)
- [ ] Lehrerkonto, einzelne Schülerlösung öffnen (studentReview): Kompetenzen, Fehlertypen und der Weg des Kindes; nichts lässt sich ändern.
- [ ] Danach als Schüler öffnen: Der Stand ist unverändert (die Ansicht speichert nichts).

### 1.5 Einstellungen der Aufgabe
- [ ] Aufgabe B, Einstellungen: nur „Tippe den Befehl an“, Stufe 2 festhalten, Lernweg Standard, 4 Aufgaben. Speichern.
- [ ] Als Schüler Aufgabe B öffnen: Die Runde startet sofort mit Stufe 2 und 4 Aufgaben.

### 1.6 Ergebnis LearningView
- [ ] Größter gesehener Speicherstand (Lehrkraftbereich gibt es in LearningView nicht; ggf. Entwicklerwerkzeuge): ______ KB
- Folgen für Pixel (in README „Festlegungen“ übernehmen):

## 2 Moodle und Logineo LMS (SCORM 1.2)

Vorbereitung: `k0_demo_scorm.zip` als Lernpaket (SCORM) hochladen. Bewertung: höchste Bewertung; Abschluss: „Status: abgeschlossen“.
Ein Schüler- und ein Lehrerkonto. Beide Plattformen getrennt testen, Ergebnisse in je einer Spalte notieren.

| Prüfung | Moodle | Logineo LMS |
|---|---|---|
| 2.1 Paket lässt sich hochladen, startet im Kurs (eingebettet und im neuen Fenster) | | |
| 2.2 Name des Kindes erscheint oben (Vorname aus dem LMS), keine Profilwahl | | |
| 2.3 Eine Runde „Tippe den Befehl an“ (Stufe 3): Bewertung und Status „abgeschlossen“ im LMS | | |
| 2.4 Kurs schließen, wieder öffnen: Stufe und Sterne sind da (Fortsetzen) | | |
| 2.5 Anderes Gerät, gleiches Konto: Stufe und Sterne kommen aus dem LMS | | |
| 2.6 „Mein Weg“: Beim ersten Öffnen Hinweis „Deine Projekte bleiben auf diesem Gerät.“, danach nicht mehr | | |
| 2.7 „Mein Weg“: Weg legen, schließen, wieder öffnen (gleiches Gerät): Weg ist da | | |
| 2.8 „Mein Weg“ auf dem anderen Gerät: Weg fehlt (erwartet, K4) | | |
| 2.9 „Ich bin fertig“: Status „abgeschlossen“, Bewertung 100 | | |
| 2.10 Bericht der Lehrkraft im LMS: Interaktionen je Aufgabe sichtbar (Kennung K0_befehl_S…) | | |

### 2.11 Wie viel Zwischenstand nimmt die Plattform an? (entscheidet über `scormMax`)
Im Kurs als Schüler: Zahnrad lange drücken → Rechenaufgabe → „Daten“ → Abschnitt „Speichertest für die Lernplattform“.

| Schritt | Moodle | Logineo LMS |
|---|---|---|
| „3 000 Zeichen schreiben“: Meldung (geschrieben / abgelehnt, zurückgelesen …) | | |
| Kurs schließen, wieder öffnen, „Daten“: „Zurzeit … gespeichert: ___ Zeichen“ | | |
| „20 000 Zeichen schreiben“: Meldung | | |
| Kurs schließen, wieder öffnen, „Daten“: gespeicherte Länge | | |
| Bericht/Tracking im LMS zeigt einen Fehler? | | |

Auswertung: Kommen nach dem Wiederöffnen 20 000 Zeichen zurück, nimmt die Plattform deutlich mehr als die 4 096 Zeichen von SCORM 1.2 an.
Dann wird die Grenze je App über das Manifest einstellbar (`scormMax`) und das aktuelle Projekt im LMS mitgespeichert (CODING_LERNAPPS.md 5.10, K4).
Sonst bleibt es bei 4 000 Zeichen und Projekten nur im Gerätespeicher und im Datei-Export.
Nach dem Test eine normale Runde spielen: Sie schreibt wieder den normalen Lernstand.

- Ergebnis Moodle: ______ Zeichen · Ergebnis Logineo LMS: ______ Zeichen
- Entscheidung `scormMax`: ☐ bleibt 4000 ☐ einstellbar, Vorgabe ______
- Folgen für Pixel (in README „Festlegungen“ übernehmen):

## 3 Einzeldatei (ohne Plattform)
- [ ] `k0_demo.html` per Doppelklick (iPad: aus „Dateien“): „Mein Weg“ legen, Tab schließen, wieder öffnen: Weg ist da.
- [ ] Lehrkraftbereich → Daten → „Alles sichern (JSON)“, auf einem anderen Gerät „Import“: Profile, Stände und Wege sind da.
- [ ] Safari mit privatem Fenster: Der Lehrkraftbereich zeigt den Hinweis, dass nicht dauerhaft gespeichert wird.
