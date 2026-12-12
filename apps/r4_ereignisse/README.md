# r4_ereignisse – Ereignisse (Modul 4)

Fünf Übungsformen nach D2 auf der Bühne des Studios (`buehne`, verkleinert auf 8 × 6 Felder) mit dem Blockeditor (`blocks`, Layout `streifen` mit Karten: je Programmteil eine Zeile, vorn der Kopf „Wenn …“ in Worten). Layout `side`: Bühne, Eingabe und Programm links, Auftrag und Antworten rechts.

| Übungsform | Phase | Lernwege | Antwort |
|---|---|---|---|
| `wasPassiert` Was passiert, wenn …? | 1 | alle | eine von drei (Forscher: vier) Beschreibungen |
| `welches` Welches Ereignis startet das? | 2 | alle | Ereignis wählen (ausprobieren erlaubt) |
| `eva` Eingabe, Verarbeitung, Ausgabe zuordnen | 2 | alle | Karten in drei Kästen legen, Fertig |
| `gleichzeitig` Zwei Figuren, zwei Programme: Wer ist wann wo? | 1 | alle | ein Feld (Buchstabe auf der Bühne) |
| `baue` Baue: Pixel reagiert auf Antippen und Knopf | 4 | alle | Programm bauen, Fertig |

- **Stufen** (`STUFE` in `app.js`): 1 Pixel allein, Start und Antippen, je ein Befehl · 2 Knöpfe A und B, bis zwei Befehle, zwei bis drei Programmteile · 3 Pixel und ein Tier, Ereignisse beim Bauen selbst wählen · 4 zwei Programmteile einer Figur dürfen auf dasselbe Ereignis hören (der zweite bewegt nicht, sonst höben sich Bewegungen auf), beim Bauen drei Aufträge. Antworten: F und S drei, Forscher vier (Stufe 1 höchstens drei, mehr Eingaben gibt es dort nicht).
- **Eingabe (D13):** Start, Antippen einer Figur auf der Bühne (Tippfläche mindestens 48 px, auch auf der kleinen Bühne), Knopf A und B als runde Knöpfe neben der Bühne. Die Knöpfe gehören nicht auf die Bühne: Knöpfe auf der Bühne kommen mit dem Studio, Stufe 3 bis 6 (Auftrag 15). „Zurück auf Anfang“ stellt alle Figuren zurück; jede weitere Eingabe läuft im aktuellen Zustand weiter, Start beginnt von vorn.
- **Wirkung eines Ereignisses:** Lauf vom Anfang aus nur mit diesem Ereignis (`LA.Buehne.simulate` mit `ereignisse`), je Figur Feld, Sprechblase, sichtbar, Zahl der Töne, Anstoßen, bewegt. Daraus die Texte („Pixel geht 2 Schritte nach oben und sagt „Hallo!““) und die Prüfung.
- **Aufgaben aus der Lösung:** Befehlsfolgen ohne gleiche Nachbarn und ohne Hin und Zurück; keine Figur stößt an, jede Figur, die hört, tut etwas, verschiedene Eingaben haben verschiedene Wirkungen (sonst wäre „Welches Ereignis?“ mehrdeutig).
- **Ablenker und Fehlercodes:** `wasPassiert`: Wirkung einer anderen Eingabe oder nur einer Figur (`EREIGNIS_FALSCH`), „Es passiert nichts“ (ohne Code). `welches`: jedes andere Ereignis (`EREIGNIS_FALSCH`). `gleichzeitig`: das Feld, wenn die Programme nacheinander liefen (`GLEICHZEITIG`, immer dabei), Start- und Endfeld, Felder auf dem Weg. `baue`: Wirkung kommt von der falschen Eingabe oder schon beim Start (`EREIGNIS_FALSCH`); eine Eingabe, die etwas tun soll, tut nichts, der Rest stimmt (`COMPUTER_VERSTEHT`).
- **Prüfung über das Ergebnis (D7):** Beim Bauen die Wirkung jeder Eingabe wie bei der Lösung; Reihenfolge der Programmteile, Tonhöhe und „gehe 2“ gegen „gehe 1, gehe 1“ sind egal. Höchstzahl der Blöcke: Lösung + 3 (F), + 2 (S), + 1 (Forscher).
- **EVA:** Karten aus `texts.json` (`eva.<quelle>.<e|v|a>`), Quellen sechs Alltagsgeräte und Pixel (mit Knopf, mit Antippen). Stufe 1 ein Gerät, 2 zwei Geräte, 3 Pixel und ein Gerät, 4 Pixel mit Knopf und Pixel mit Antippen; F eine Quelle weniger. Höchstens sechs Karten: neun passten auf dem Tablet nicht ohne Rollen.
- **Hilfen:** `wasPassiert` Karten unter dem passenden Kopf leuchten, dann vorführen. `welches` ausprobieren, dann Köpfe aufdecken und vorführen. `gleichzeitig` bis zum Takt laufen und anhalten, Feld markieren. `eva` Erklärungen hervorheben, dann Lösung. `baue` erste Eingabe mit falscher Wirkung nennen und vorführen, dann Lösung legen.
- **Darstellung:** Befehlskarten wie in Modul 1 bis 3; der Kopf zeigt die Kurzform des Ereignisses („Wenn Knopf A“, Kern `LA.Blocks.ereignisKurz`), der volle Wortlaut steht in `aria-label`. Beim Lesen sind die Zeilen niedriger (dort wird nicht getippt). Die Bühne bekommt die Höhe, die das Programm übrig lässt (gemessen, `--prog`), mindestens 8,5 rem breit. In der Palette beim Bauen haben Pfeile keine Zahl (sie lässt sich nach dem Legen ändern), Sätze keine Sprechblase (die Anführungszeichen genügen).
- **Kein „Schritt“-Knopf:** Programme mit Ereignissen laufen erst, wenn eine Eingabe kommt; statt Schritt gibt es „Tempo“ (langsam, mittel, schnell).
- **Einstellungen:** keine.
- **Tests:** `node apps/r4_ereignisse/tasks.test.js` (10 000 Aufgaben je Übungsform × Stufe × Lernweg; Wirkungen unabhängig über den Interpreter Takt für Takt nachgerechnet; mit `R4_N=500` schneller), `node tests/e2e_r4_ereignisse.js [--webkit] [--shots]`.
