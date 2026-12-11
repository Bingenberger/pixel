# a1_alltag – Abläufe im Alltag (Modul 0)

Vier Übungsformen nach D2, ohne Kern-Komponenten (eigene Karten, eigenes Brett, eigene Formen).

| Übungsform | Phase | Lernwege | Antwort |
|---|---|---|---|
| `ordnen` Bilder eines Ablaufs ordnen | 1 | alle | Karten der Reihe nach antippen, Fertig |
| `befolgen` Anleitung befolgen: ein Legebild | 1 | alle | Teil antippen, Feld antippen, Fertig |
| `fehlt` Welcher Schritt fehlt? | 2 | alle | Karte antippen (Stufe 3/4: dazu die Stelle) |
| `anleitung` Zu zweit: eine genaue Anleitung schreiben | 4 | alle (`partner: true`) | Sätze aus Bausteinen, Ausprobieren; Rollen wechseln je Aufgabe |

- **Abläufe als Daten** (`ABLAEUFE` in `app.js`): zwölf Abläufe mit 3 bis 6 Schritten, je Schritt ein Bild (Kennung aus `assets/symbole/`) und Bedingungen „a vor b“ (ohne Angabe: eine Kette). Texte in `texts.json` (`ab.<ablauf>.<schritt>`). Jede Reihenfolge, die alle Bedingungen erfüllt, ist richtig (D7).
- **Stufen:** `ordnen` 3/4/4–5/4–5 Karten, Stufe 1/2 genau eine richtige Reihenfolge, ab Stufe 3 höchstens zwei. `fehlt` 4–5 Schritte, Stufe 1/2 mit Lücke, Stufe 3/4 ohne (mindestens eine Stelle ist falsch). Brett Stufe 1: 3 × 1, sonst 3 × 3. Ortsangaben: Stufe 1/2 fest, Stufe 3 auch relativ zum letzten Teil, Stufe 4 beim Befolgen auch zu einem genannten Teil. Lernwege: F weniger, Forscher mehr Karten bzw. Teile (Tabellen in `tasks.test.js`).
- **Aufgaben aus der Lösung:** Schritte eines Ablaufs wählen und mischen (nie schon richtig); Legebild aus einer erzeugten Anleitung (jede Form höchstens einmal, D14: Farbe immer mit Form).
- **Wörtliche Ausführung** (`ausfuehren`): feste Orte, „rechts daneben/darüber …“ vom zuletzt gelegten Teil, „unter das blaue Quadrat“; ungenaue Bausteine („daneben“, „oben“) kann Pixel nicht ausführen.
- **Fehlercodes** aus abgewandelten Lösungen: `REIHENFOLGE` (ungültige Reihenfolge; richtige Karte an falscher Stelle; Brett = Anleitung mit zwei vertauschten Sätzen), `BEFEHL_FEHLT` (falsche Karte bei „fehlt“; Brett = Anleitung ohne einen Satz bzw. nur ein Teil davon; Anleitung legt nur einen Teil des Bildes), `COMPUTER_VERSTEHT` (Teil gelegt, das nicht in der Anleitung steht; Anleitung mit „daneben“ oder Bezug auf ein Teil, das noch nicht liegt).
- **Hilfe 1:** erste falsche Stelle markiert (Platz, Satz, Feld oder Lücke), beim Schreiben legt Pixel bis dorthin. **Hilfe 2:** Lösung gelegt bzw. vorgeführt.
- **Bilder:** 45 Bilder von symbole.urff.app (CC BY 4.0), alle freigegeben (`"symbole"` im Manifest, Freigabe in `assets/symbole/manifest.json`). Ein nicht freigegebenes Bild wird nicht eingebettet, die Karte zeigt dann den Text groß.
- **Tests:** `node apps/a1_alltag/tasks.test.js` (10 000 Aufgaben je Übungsform × Stufe × Lernweg, jeder Fehlercode, Hilfe-1-Stelle, Bilder und Texte), `node tests/e2e_a1_alltag.js [--webkit] [--shots]`.
