# r1_wege – Wege programmieren (Modul 1)

Sechs Übungsformen nach D2 in der Rasterwelt (`grid`) mit dem Blockeditor (`blocks`, Layout `streifen`).

| Übungsform | Phase | Lernwege | Antwort |
|---|---|---|---|
| `ankommen` Wo kommt Pixel an? | 1 | alle | Feld antippen (auch mit Pfeiltasten und Eingabetaste) |
| `welches` Welches Programm passt zum Weg? | 2 | alle | Karte antippen (F 2, Standard 3, Forscher 4 Karten) |
| `legen` Programm legen | 4 | alle | Programm legen, Start |
| `sammeln` Sammle alles ein | 4 | alle | Programm legen, Start |
| `kurz` Kürzester Weg | 4 | Forscher | Programm mit höchstens so vielen Blöcken wie nötig |
| `partner` Zu zweit: ansagen und legen | 4 | alle (`partner: true`) | Programm legen, Start; Rollen wechseln je Aufgabe |

- **Stufen:** 1 Pfeile, 5 × 5, bis 4 Befehle · 2 Pfeile, 6 × 6, bis 8 Befehle, 2 bis 4 Wände · 3 vor/drehen, 5 × 5, bis 6 Befehle, Pixel schaut nach oben · 4 vor/drehen, 6 × 6, bis 10 Befehle, Pixel schaut in jede Richtung. Lernwege: F kürzere, Forscher längere Wege (Tabelle in `tasks.test.js`).
- **Aufgaben aus der Lösung:** erst ein Weg ohne doppelte Felder, daraus das Lösungsprogramm (in Stufe 3/4 mit Drehungen), dann die Welt: Stern am Ende, Dinge auf dem Weg (das letzte Feld immer), Wände neben dem Weg (nie quer darüber). „Kürzester Weg“: Zufallswände, Lösung über eine Breitensuche (Feld und Blickrichtung, jeder Block zählt 1).
- **Prüfung über das Ergebnis (D7):** Pixel am Stern bzw. alles eingesammelt; „Welches Programm“: genau derselbe Weg. Eine schnelle Ausführung flacher Programme (`fahre`) ist gegen `LA.Grid.simulate` getestet; andere Blöcke prüft die Rasterwelt selbst.
- **Fehlercodes** aus abgewandelten Programmen, in dieser Reihenfolge: `PERSPEKTIVE` (Drehungen gespiegelt, solange Pixel nach unten schaut), `LINKS_RECHTS` (links/rechts vertauscht), `DREHEN_ALS_GEHEN` (Drehen bringt ein Feld weiter), `ZAEHLEN±1` (ein Schritt mehr oder weniger), `REIHENFOLGE` (zwei Befehle vertauscht).
- **Hilfe 1 beim Bauen:** Schritt-Lauf bis zur Abweichungsstelle, der Befehl wird markiert. Abweichung: Wand, oder ein Befehl, nach dem Pixel dem Ziel nie wieder näher kommt als vorher (ein Umweg, der doch ankommt, ist kein Fehler); bei „Kürzester Weg“ jeder Umweg. Leeres Programm: der erste Befehl als Geisterfigur. **Hilfe 2:** Lösung legen und vorführen.
- **Bedienleiste:** Start, Schritt (ein Takt je Tippen; am Ende wird geprüft), Tempo (langsam, mittel, schnell), Zurück auf Anfang. Ein abgebrochener Lauf zählt nicht als Antwort.
- **Einstellung** `sichtHilfe`: Pfeile „vorn, links, rechts“ aus Sicht von Pixel in Stufe 3/4 immer zeigen (im Lernweg F immer an).
- **Tests:** `node apps/r1_wege/tasks.test.js` (10 000 Aufgaben je Übungsform × Stufe × Lernweg, Fehlercodes, Abweichungsstelle), `node tests/e2e_r1_wege.js [--webkit] [--shots]`.
