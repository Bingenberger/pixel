# r2_fehlersuche – Fehler suchen (Modul 2)

Vier Übungsformen nach D2 in der Rasterwelt (`grid`) mit dem Blockeditor (`blocks`, Layout `streifen`, Karten).

| Übungsform | Phase | Lernwege | Antwort |
|---|---|---|---|
| `laeuft` Läuft das Programm zum Ziel? | 1 | alle | eine von vier Antworten: Ja / Nein mit Begründung (anstoßen, über den Stern hinaus, gar nicht zum Stern) |
| `zeigen` Zeige den Befehl, der nicht stimmt | 2 | alle | Befehl im Programm antippen (auch mit Pfeiltasten und Eingabetaste) |
| `reparieren` Repariere das Programm | 3 | alle | Programm ändern, Start |
| `zwei` Zwei Fehler | 3 | Forscher | Programm ändern, Start |

- **Stufen:** 1 Pfeile, 5 × 5, bis 5 Befehle, 1–2 Wände · 2 Pfeile mit Zahlen, 6 × 6, bis 6 Befehle, 2–4 Wände · 3 gehe/drehe aus Sicht von Pixel, 5 × 5, bis 6 Befehle, Pixel schaut nach oben · 4 gehe/drehe, 6 × 6, bis 8 Befehle, 1–3 Wände, Pixel schaut in jede Richtung. Zahlen von 1 bis 5. Lernwege: F kürzere, Forscher längere Programme (Tabelle in `tasks.test.js`).
- **Aufgaben aus der Lösung:** erst das Lösungsprogramm (Weg ohne doppelte Felder, gleiche Schritte zu einem Block mit Zahl zusammengefasst), dann die Welt (Stern am Ende, Wände neben dem Weg), dann der eingebaute Fehler. Die Fehlerart wird zuerst gewählt und bleibt fest, bis eine gültige Aufgabe entsteht; sonst kämen seltene Arten zu kurz. **Gültig nur, wenn das fehlerhafte Programm das Ziel verfehlt** (Auftrag 7); Anstoßen zählt als verfehlt, auch auf dem Stern.
- **Fehlerarten:** `fehlt` (ein Befehl entfernt), `zuviel` (ein kurzer Befehl eingefügt), `falsch` (andere Richtung oder andere Art, Zahl bleibt), `reihenfolge` (zwei verschiedene Befehle getauscht, meist Nachbarn), `zahl` (Zahl um eins daneben, ab Stufe 2). „Zeige“ ohne `fehlt`.
- **Prüfung über das Ergebnis (D7):** „Läuft“: jede zutreffende Antwort. „Zeige“: jeder Befehl, an dem ein einzelner Eingriff (löschen, durch einen Befehl der Stufe ersetzen, mit einem anderen tauschen) Pixel zum Stern bringt; Aufgaben, in denen das für jeden Befehl gilt, werden verworfen. „Reparieren“: Pixel kommt ohne Anstoßen an. „Zwei Fehler“: Der Generator verlangt, dass kein einzelner Eingriff reicht.
- **Fehlercodes:** „Läuft“: Ja bei einem fehlerhaften Programm → Code der eingebauten Fehlerart. „Zeige“: falscher Befehl → Code der eingebauten Art. „Reparieren“: aus dem Vergleich mit abgewandelten Programmen, in dieser Reihenfolge: Zahl um eins (`ZAEHLEN±1`), einen Befehl löschen (`BEFEHL_ZUVIEL`), zwei tauschen (`REIHENFOLGE`), einen ersetzen (`BEFEHL_FALSCH`), einen einfügen (`BEFEHL_FEHLT`; zuletzt, weil Einfügen oft irgendwie passt).
- **Hilfen:** „Läuft“: erste Hälfte vorführen, dann ganzes Programm. „Zeige“: richtigen Weg gestrichelt zeigen und das fehlerhafte Programm laufen lassen (ohne Markierung), dann Befehl markieren, Fehlerart nennen, richtigen Weg vorführen. „Reparieren“: Schritt-Lauf bis zur Abweichungsstelle mit Markierung (wie r1_wege), dann Lösung legen und vorführen.
- **Blockeditor (Kern, Auftrag 7):** Option `zahlen` (Karten: Zahlen gelegter Karten bleiben änderbar, Karten werden nicht schmal), Option `onTippe` (nur lesen: Block antippen meldet den Pfad), Methode `waehle(pfad)`. Karten mit Zahl zeigen Pfeil und Zahl, ohne das Richtungswort.
- **Einstellung** `sichtHilfe` wie in r1_wege.
- **Tests:** `node apps/r2_fehlersuche/tasks.test.js` (10 000 Aufgaben je Übungsform × Stufe × Lernweg, alle Antworten unabhängig nachgerechnet, Fehlercodes, Abweichungsstelle; mit `R2_N=500` schneller), `node tests/e2e_r2_fehlersuche.js [--webkit] [--shots]`.
