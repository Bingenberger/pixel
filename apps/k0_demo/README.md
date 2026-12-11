# k0_demo – Befehle (Demo-App für den Kern)

Eine Übungsform „Tippe den Befehl an“, ohne Rasterwelt. Erscheint nicht im Regal (`"index": false`).

- **Spielfeld:** 5 × 5 Felder als Bild, Pixel (Figur aus `core/components/pixel.js`, Blick nach oben) und ein Stern. Spalten und Reihen zählen ab 1 von links unten.
- **Stufen:** 1 ein Befehl · 2 Programm aus zwei Befehlen · 3 Programm aus drei Befehlen. Befehle nur in Draufsicht (D8).
- **Lernwege:** Zahl der Karten F 2 · Standard 4/3/3 · Forscher 4. Genau eine Karte führt zum Stern.
- **Prüfung über das Ergebnis (D7):** `check` lässt das gewählte Programm auf dem Spielfeld laufen. Fehlercodes `LINKS_RECHTS` (gespiegelt führt es zum Ziel) und `ZAEHLEN±1` (ein Befehl mehr oder weniger führt zum Ziel).
- **Eingabe:** eigene Befehlskarten über `mode.input` (Pfeile als SVG, weil die eingebettete Schrift keine Pfeilzeichen hat).
- **Einstellung:** `richtungen` – Richtungswörter immer am Spielfeld zeigen.
- **Tests:** `node apps/k0_demo/tasks.test.js`, `node tests/e2e_k0_demo.js [--webkit]`.
