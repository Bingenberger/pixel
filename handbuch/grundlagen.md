<!-- Grundlagen-Kapitel des Lehrerhandbuchs (Auftrag 19, CODING_LERNAPPS.md 5.13). Je Kapitel eine Überschrift "## …",
     darin "### …" für Zwischenüberschriften, Listen mit "- ", Tabellen mit "| … |". Die Kapitel „Standards“ und
     „Fehlercodes“ erzeugt handbuch.py aus core/standards.json und core/errorcodes.json. -->

## Worum es geht

Pixel ist eine Lernumgebung für erste Erfahrungen mit dem Programmieren in den Klassen 2 bis 4. Die Kinder erleben, dass ein Computer genau das tut, was im Programm steht, und dass sie selbst kleine Programme bauen können. Zwei Arbeitshefte mit Lösungsheften, Unplugged-Material für den Raum, sieben Lernapps und das Studio greifen dieselbe Figur, dieselben Befehle und dieselben Fachwörter auf.

Die Leitfigur heißt Pixel und ist ein Käfer. Pixel ist kein Junge und kein Mädchen; in allen Texten heißt Pixel einfach „Pixel“. Kopf und Fühler zeigen immer, wohin Pixel schaut. Eule und Fuchs begleiten die Lernwege.

Jede App ist eine einzelne HTML-Datei. Sie läuft offline im Browser, auf dem iPad wie am Laptop, als Paket in Moodle und Logineo LMS (SCORM 1.2) und als Aufgabe in LearningView. Es gibt keine Konten und keinen Server. Alle Daten bleiben auf dem Gerät oder in der Lernplattform der Schule.

## Warum Programmieren in der Grundschule

Programme stecken in vielen Dingen, die Kinder täglich nutzen: in der Ampel, der Waschmaschine, der Kasse im Supermarkt, im Tablet. Wer einmal selbst ein Programm gebaut hat, weiß, dass diese Geräte nicht „denken“, sondern Schritt für Schritt Befehle ausführen, die Menschen geschrieben haben. Diese Einsicht gehört zur Medienbildung (Medienkompetenzrahmen NRW, Bereich 6 „Problemlösen und Modellieren“) und zum Sachunterricht (Lehrplan NRW 2021: eine Sequenz programmieren, das EVA-Prinzip an einem Beispiel beschreiben).

Programmieren ist dabei kein Selbstzweck. Die Kinder üben, ein Problem in kleine Schritte zu zerlegen, genau zu beschreiben, Vermutungen zu prüfen und Fehler als Teil der Arbeit zu sehen. Das sind Denkweisen, die auch in anderen Fächern tragen: beim Wegeplan und bei Mustern, beim strukturierten Vorgehen und beim Schreiben genauer Anleitungen.

Die Gesellschaft für Informatik empfiehlt für das Ende der Klasse 2, Abläufe aus der Lebenswelt auszuführen und mit Grundbausteinen zu beschreiben, und für das Ende der Klasse 4, eigene Algorithmen zu entwerfen, umzusetzen und zu testen. Pixel folgt dieser Stufung: Heft 1 mit den Modulen 0 bis 3 (Abläufe, Befehle, Fehler, Wiederholung) ab Klasse 2, Heft 2 mit den Modulen 4 bis 7 (Ereignisse, Bedingungen, Zähler, eigene App) in Klasse 3 und 4.

Wichtig ist der Grundsatz „Ich kann das!“: Alle Kinder, unabhängig von Geschlecht, Vorerfahrung und Lesefähigkeit, sollen erleben, dass sie einen Computer steuern können. Deshalb gibt es drei Lernwege, Vorlesen, Antippen statt Ziehen und keinen Zeitdruck als Voreinstellung.

## Fachwörter

Heft, Apps und Studio benutzen denselben Wortspeicher. Bitte im Unterricht dieselben Wörter verwenden, auch an der Tafel.

| Wort für die Kinder | Bedeutung | Fachwort der Informatik |
|---|---|---|
| Befehl | eine einzelne Anweisung an Pixel („gehe 1 Schritt“) | Anweisung |
| Programm | Befehle in einer festen Reihenfolge | Algorithmus, Programm |
| Reihenfolge | welcher Befehl zuerst kommt | Sequenz |
| Schritt, Start, Ziel | Pixel geht ein Feld; wo es losgeht; wo Pixel hin soll | |
| testen, Fehler suchen | ausprobieren, ob das Programm tut, was es soll; den Fehler finden und reparieren | Testen, Debugging |
| Wiederholung (ab Klasse 3 auch Schleife) | Befehle mehrmals ausführen | Schleife |
| Ereignis („Wenn …“) | etwas passiert, und ein Programmteil startet | Ereignis, Event |
| Bedingung („Falls … sonst …“) | Pixel prüft etwas und entscheidet | Verzweigung, Bedingung |
| Zähler | eine Zahl, die sich das Programm merkt | Variable |
| Figur, Bühne | wer etwas tut; wo es zu sehen ist | Sprite, Stage (in Scratch) |
| Block | ein Baustein im Programm | Block |
| Programmteil | ein Stück Programm, das mit einem „Wenn …“ beginnt | Skript |

Die englischen Wörter Code, Bug, Sprite, Loop und Script kommen in den Kindertexten nicht vor. Kinder, die Scratch kennen, bringen sie manchmal mit; dann lohnt es sich, die Wörter nebeneinanderzustellen.

## Didaktische Prinzipien

Vierzehn Prinzipien gelten für Hefte, Apps und Studio gleichermaßen.

| Nr. | Prinzip | So setzt Pixel es um |
|---|---|---|
| D1 | Erst ohne Gerät, dann am Gerät | Jedes Modul beginnt im Raum und im Heft (Roboterspiel, Befehlskarten, Wenn-dann-Spiel, Sortierspiel, Punktezettel). Die App greift genau diese Darstellung auf. |
| D2 | Lesen vor Schreiben | Die Übungsformen jeder App folgen der Reihe Vorhersagen, Untersuchen, Verändern, Bauen (PRIMM). Im Handbuch steht bei jeder Spielvariante ihre Phase. |
| D3 | Benutzen, Verändern, Erfinden | Die Auftragskarten im Studio gibt es in drei Arten: Ausprobieren, Verändern, Erfinden. |
| D4 | Sichtbare Ausführung | Beim Lauf leuchtet der aktuelle Block, Pixel bewegt sich im selben Takt. Schritt-Knopf und Tempo gibt es überall. |
| D5 | Fehler sind Lerngegenstand | Ein eigenes Modul zur Fehlersuche. Rückmeldungen sind nie rot und sagen nie „falsch“, sondern „Schau noch einmal genau hin“. |
| D6 | Fehlvorstellungen aufdecken | Ablenker sind auf bekannte Fehlvorstellungen gebaut; die Auswertung nennt sie (Kapitel „Fehlvorstellungen erkennen“). |
| D7 | Mehrere Lösungen sind richtig | Geprüft wird, was das Programm bewirkt, nicht der Wortlaut. Kürzere Lösungen sind eine Forscheraufgabe, kein Fehler. |
| D8 | Vom Absoluten zum Relativen | Erst Pfeile in der Draufsicht (nach oben, rechts …), ab Stufe 3 Befehle aus Sicht von Pixel (vor, links drehen, rechts drehen). |
| D9 | Niedrige Schwelle, hohe Decke, breite Wände | Drei Lernwege; im Studio eine gestufte Blockpalette; Themen von Geschichte über Spiel bis Quiz. |
| D10 | Fachsprache aufbauen | Ein fester Wortspeicher in Heft, App und Handbuch; Begründen mit antippbaren Satzbausteinen. |
| D11 | Zusammen programmieren | Partnerformen: Ein Kind sagt an, eines legt; nach jeder Aufgabe wird getauscht. |
| D12 | Lebensweltbezug und Reflexion | Abläufe im Alltag (Zähneputzen, Brot schmieren); in Heft 2 die Seiten „Wo stecken Programme?“. |
| D13 | Eingabe, Verarbeitung, Ausgabe sichtbar machen | In Studio und Ereignis-App sind Eingabe, Programm und Bühne räumlich getrennt und so beschriftet. |
| D14 | Zugang für alle | Antippen statt Ziehen, Vorlesen, große Knöpfe, kein Zeitdruck, Farbe nie allein bedeutungstragend, eine Figur ohne Geschlecht. |

## Module im Überblick

| Modul | Konzept | Klasse | Heft | App | Studio-Stufe |
|---|---|---|---|---|---|
| 0 | Algorithmen im Alltag | 2–4 | Heft 1, S. 4–9 | A1 Abläufe im Alltag | – |
| 1 | Befehl und Reihenfolge | 2–4 | Heft 1, S. 10–16 | R1 Wege programmieren | 1 |
| 2 | Fehler suchen | 2–4 | Heft 1, S. 17–22 | R2 Fehler suchen | 1 (Schritt-Lauf) |
| 3 | Wiederholung | 2–4 | Heft 1, S. 23–29 | R3 Wiederholung | 2 |
| 4 | Ereignisse | 3–4 | Heft 2, S. 4–10 | R4 Ereignisse | 3 |
| 5 | Bedingungen | 3–4 | Heft 2, S. 11–17 | R5 Bedingungen | 4 |
| 6 | Zähler | 3–4 | Heft 2, S. 18–24 | R6 Zähler | 5 |
| 7 | Eigene App | 3–4 | Heft 2, S. 25–30 | S1 Studio | 6, freies Projekt |

Heft 1 beginnt mit „So arbeitest du mit dem Heft“ (S. 2) und „Pixel und die Befehle“ (S. 3) und endet mit dem Wortspeicher (S. 30). Heft 2 beginnt mit „So arbeitest du mit dem Heft“ (S. 2) und „Pixel auf der Bühne“ (S. 3) und endet mit dem Rückblick auf das ganze Heft (S. 31) und dem Wortspeicher (S. 32). Jede Heftseite trägt oben das Modul und einen „Ich kann …“-Satz. Die „Am Tablet“-Seiten haben QR-Codes, die direkt in die passende Übung führen.

Das Unplugged-Material (Befehlskarten, Bodenraster, Rollenkarten Roboter, Programmierer und Prüfer, Blockkarten für die Tafel, Wortspeicher-Plakat) gibt es oben in der Übersicht als PDF zum Herunterladen, ebenso die Hefte und Lösungshefte.

## Reihenplanung je Modul

Jedes Modul folgt derselben Stundenfolge: erst im Raum und im Heft, dann in der App, zum Schluss im Studio. Die Zeiten sind Richtwerte für Unterrichtsstunden von 45 Minuten; die Übungsseiten und die App lassen sich gut in Freiarbeit oder Lernzeit legen.

### Modul 0: Abläufe im Alltag (3 Stunden, ab Klasse 2)

- Stunde 1, im Raum: Roboter-Frühstück (Heft 1, S. 4). Ein Kind ist der Roboter und macht nur genau das, was das andere Kind sagt: „Nimm den Teller.“ Gespräch: Wann hat es nicht geklappt? Was muss eine gute Anleitung haben?
- Stunde 2, im Heft: In der richtigen Reihenfolge (S. 5) und Üben (S. 6), zum Beispiel Zähneputzen und Schlafengehen. Was kommt zuerst? Was fehlt?
- Stunde 3, App A1 (S. 7): „Bilder eines Ablaufs ordnen“, „Welcher Schritt fehlt?“, „Anleitung befolgen“ und zu zweit „eine genaue Anleitung schreiben“. Knobelseite (S. 8) für schnelle Kinder, Rückblick (S. 9) zum Abschluss.

### Modul 1: Befehl und Reihenfolge (4 bis 5 Stunden)

- Stunde 1, im Raum: Roboterspiel auf dem Bodenraster mit Befehlskarten und Rollenkarten (Heft 1, S. 10). Ein Kind ist Roboter, eines programmiert, eines prüft.
- Stunde 2, im Heft: Wo kommt Pixel an? (S. 11) und Aus Sicht von Pixel (S. 12).
- Stunde 3, im Heft und in der App R1: Programme schreiben (S. 13), dann „Wo kommt Pixel an?“ und „Welches Programm passt zum Weg?“.
- Stunde 4, App R1 (S. 14): „Programm legen“, „Sammle alles ein“, „Zu zweit: ansagen und legen“, für Forscher „Kürzester Weg“. Knobelseite (S. 15).
- Stunde 5, Studio Stufe 1: die Auftragskarten „Ausprobieren“ und „Verändern“ der Stufe 1. Rückblick (S. 16).

### Modul 2: Fehler suchen (3 bis 4 Stunden)

- Stunde 1, im Raum: Prüfer-Spiel (Heft 1, S. 17). Ein Programm zum Stern hat eine falsche Karte; das Roboter-Kind geht es ab, das Prüf-Kind findet die Stelle, dann wird getauscht und noch einmal getestet.
- Stunde 2, im Heft: Kommt Pixel zum Stern? (S. 18) und Fehler suchen (S. 19).
- Stunde 3, App R2 (S. 20): „Läuft das Programm zum Ziel?“, „Zeige den Befehl, der nicht stimmt“, „Repariere das Programm“; der Schritt-Lauf zeigt, wo Pixel vom Weg abkommt.
- Stunde 4, Knobelseite mit zwei Fehlern (S. 21) und für Forscher „Zwei Fehler“ in der App; im Studio eigene Programme mit „Schritt“ prüfen. Rückblick (S. 22).

### Modul 3: Wiederholung (4 Stunden)

- Stunde 1, im Raum: Muster-Tanz (Heft 1, S. 23). Alle machen ein Muster dreimal: klatschen, stampfen. Das ist eine Wiederholung.
- Stunde 2, im Heft: Was malt Pixel? (S. 24), Finde das Muster (S. 25), Baue mit Wiederholung (S. 26).
- Stunde 3, App R3 (S. 27): „Was malt Pixel?“, „Finde das Muster im langen Programm“, „Mach es kürzer“, „Baue mit Wiederholung“.
- Stunde 4, Studio Stufe 2 mit Wiederholung; Knobelseite und für Forscher „Wiederholung in der Wiederholung“ (S. 28), Rückblick (S. 29).

### Modul 4: Ereignisse (4 Stunden, ab Klasse 3)

- Stunde 1, im Raum: Wenn-dann-Spiel (Heft 2, S. 4). Ein Kind sagt eine Regel an: „Wenn ich klatsche, dann steht ihr auf.“ Alle warten, bis das Ereignis passiert.
- Stunde 2, im Heft: Pixel auf der Bühne (S. 3), Wer tut etwas? (S. 5), Was passiert, wenn …? (S. 6).
- Stunde 3, im Heft und App R4: Eingabe, Verarbeitung, Ausgabe an Klingel, Ampel und Toaster (S. 7), in der App die passende Übung „Eingabe, Verarbeitung, Ausgabe zuordnen“; dann die übrigen Übungen der App (S. 8).
- Stunde 4, Studio Stufe 3 (Klick-Spiel): Figuren antippen, Knöpfe, Nachrichten. Knobelseite (S. 9), Rückblick (S. 10).

### Modul 5: Bedingungen (4 Stunden)

- Stunde 1, im Raum: Sortierspiel (Heft 2, S. 11). Ein Kind sagt eine Regel mit „falls“ und „sonst“ an, alle prüfen für sich und gehen in die richtige Ecke.
- Stunde 2, im Heft: Die Sortiermaschine mit Entscheidungsbaum (S. 12) und Welchen Weg nimmt Pixel? (S. 13).
- Stunde 3, im Heft und App R5: Bedingungen in Geräten (S. 14), dann in der App „Welchen Weg nimmt Pixel?“, „Sortiermaschine“, „Welche Bedingung fehlt?“, „Ein Programm für drei Welten“, „Wiederhole bis …“ (S. 15).
- Stunde 4, Studio Stufe 4 (Fang-Spiel); Knobelseite (S. 16), Rückblick (S. 17).

### Modul 6: Zähler (4 Stunden)

- Stunde 1, im Raum: Der Punktezettel (Heft 2, S. 18). Die Kinder werfen einen Ball in den Eimer, ein Kind setzt die Punkte am Anfang auf 0 und ändert sie bei jedem Treffer um 1.
- Stunde 2, im Heft: Setzen und ändern mit Wertetabelle (S. 19), Was zeigt der Zähler? (S. 20).
- Stunde 3, im Heft und App R6: Zähler in Geräten (S. 21), in der App „Was zeigt der Zähler am Ende?“, „Setzen oder ändern?“, „Punkte zählen beim Einsammeln“, „Baue ein Zählprogramm“ (S. 22).
- Stunde 4, Studio Stufe 5 (Zähl-App); Knobelseite (S. 23), Rückblick (S. 24).

### Modul 7: Eigene App (6 bis 8 Stunden)

- Stunde 1: Meine eigene App (Heft 2, S. 25), Beispielprojekte im Studio ansehen (Auftragskarten der Stufe 6: Würfel-App, Quiz).
- Stunde 2: Planungsbogen 1 und 2 (S. 26–27): Idee, Figuren, Was passiert wann? Am besten zu zweit.
- Stunden 3 bis 5: im Studio bauen. Nach jeder größeren Änderung testen und das Testprotokoll (S. 28) führen.
- Stunde 6: Partnerkinder probieren die Apps gegenseitig aus und füllen den Rückmeldebogen (S. 29) aus; danach wird überarbeitet.
- Stunden 7 bis 8: Vorstellen mit der Vorstellkarte (S. 30). „Als App“ speichert ein Projekt als eigene kleine Datei, die die Kinder mit nach Hause nehmen. Rückblick Heft 2 (S. 31).

## Fehlvorstellungen erkennen

Viele Fehler beim Programmieren sind keine Flüchtigkeitsfehler, sondern folgen einer Vorstellung, die für das Kind schlüssig ist. Die Apps erkennen typische Fehlvorstellungen an der gewählten Antwort: Jeder Ablenker ist so gebaut, dass er genau zu einer Fehlvorstellung passt. In der Auswertung eines Kindes steht dann, welche Fehlvorstellung wie oft vorkam. Das Kapitel „Fehlercodes“ am Ende der Grundlagen listet alle mit den Apps, die sie erkennen.

Eine einzelne Nennung sagt wenig. Erst wenn dieselbe Fehlvorstellung mehrmals auftaucht, lohnt sich ein Gespräch: Lass das Kind das Programm laut vorlesen und mit dem Finger oder einer Figur nachgehen.

### Richtung und Zählen (Module 1 bis 3)

- **Perspektive:** Das Kind verwechselt links und rechts, wenn Pixel nach unten schaut, also zum Kind hin. Hilfe: Das Heft drehen oder sich selbst in Blickrichtung von Pixel stellen.
- **Drehrichtung vertauscht** und **Drehen als Gehen:** Das Kind denkt, „drehe dich nach links“ bewegt Pixel auch ein Feld. Hilfe: im Raum vormachen, Drehen geschieht auf der Stelle.
- **Ein Schritt zu viel oder zu wenig:** Das Startfeld wird mitgezählt. Hilfe: Schritte als Sprünge über die Grenze zum nächsten Feld zählen.
- **Reihenfolge:** Die richtigen Befehle stehen in der falschen Reihenfolge. Hilfe: das Programm Befehl für Befehl im Schritt-Lauf verfolgen.

### Fehlersuche (Modul 2)

- **Befehl fehlt, zu viel, falsch:** Die Auswertung zeigt, welche Art von Fehler das Kind übersieht. Kinder, die fehlende Befehle nicht finden, vergleichen oft nur, was da ist, nicht, was fehlt.
- **Der Computer versteht schon, was ich meine:** Das Programm hört zu früh auf, weil das Kind erwartet, dass Pixel den Rest „errät“. Hilfe: im Roboterspiel genau das tun, was angesagt wird, und nichts mehr.

### Wiederholung (Modul 3)

- **Wiederholungszahl um eins daneben:** oft beim Zählen der Ecken oder Stufen.
- **Nur der letzte Befehl wird wiederholt:** Das Kind sieht die Klammer nicht als Ganzes. Hilfe: die Klammer mit dem Finger umfahren und alles darin laut lesen.
- **Befehl in oder außerhalb der Wiederholung:** Ein Befehl gehört nur einmal ans Ende, steht aber in der Klammer, oder umgekehrt.

### Ereignisse (Modul 4)

- **Falsches Ereignis, Programme laufen von selbst:** Das Kind erwartet, dass ein Programmteil ohne sein Ereignis startet. Hilfe: im Wenn-dann-Spiel nur auf das eigene Zeichen reagieren.
- **Gleichzeitig:** Das Kind meint, zwei Programmteile laufen nacheinander. In Pixel laufen sie im Wechsel, Block für Block, also gleichzeitig.

### Bedingungen (Modul 5)

- **Falls und sonst vertauscht.** Hilfe: Die Bedingung als Frage lesen, „ja“ führt zu „dann“, „nein“ zu „sonst“.
- **Falls prüft immer:** Das Kind meint, „falls“ passt dauerhaft auf. Es prüft aber nur in dem Moment, in dem es an der Reihe ist. Hilfe: Schritt-Lauf, auf den Moment achten, in dem der Falls-Block leuchtet.

### Zähler (Modul 6)

- **„setze auf“ und „ändere um“ verwechselt:** Das ist die häufigste Schwierigkeit mit Zählern. Hilfe: im Punktezettel unterscheiden, ob die alte Zahl durchgestrichen und eine neue hingeschrieben wird (setze) oder dazugezählt wird (ändere).
- **Mit dem alten Wert weitergerechnet:** Das Kind übersieht, dass der Zähler sich schon geändert hat. Hilfe: Wertetabelle führen, nach jeder Karte eine Zeile.

## Lernwege

Jede App kennt drei Lernwege: Kleine Schritte (lila Eule, mit gelöstem Beispiel und weniger Auswahl), Standard (graue Eule) und Forscher (Fuchs). Die Lehrkraft legt den Lernweg je Kind fest; ein Gast wählt selbst. Im Heft stehen dieselben Symbole bei den drei Niveaus der Übungsseiten.

Innerhalb eines Lernwegs gibt es Stufen. Wer eine Stufe sicher kann, steigt auf; wer mehrmals Hilfe braucht, bleibt länger. Einige Übungsformen gibt es nur für Forscher, zum Beispiel „Kürzester Weg“ in R1.

## Rückmeldung und Hilfe

Nach einer falschen Antwort heißt es zuerst „Schau noch einmal genau hin.“, beim zweiten Mal kommt Hilfe 1 am Material, beim dritten Mal Hilfe 2 mit der Lösung und ihrem Weg. Rückmeldungen sind nie rot. Geprüft wird das Ergebnis eines Programms, nicht sein Wortlaut.

Hilfe 1 zeigt meist den Lauf bis zu der Stelle, an der etwas schiefgeht, und markiert den Block dort. Hilfe 2 führt eine Lösung vor. Alle Texte lassen sich vorlesen (Lautsprecher-Knopf); die Stimme ist die deutsche Stimme des Geräts.

## Bereich für Lehrkräfte

Das Zahnrad drei Sekunden halten, dann eine kleine Rechenaufgabe lösen. Dort legt die Lehrkraft Kinder an (Vorname oder Spitzname genügt), sieht die Auswertung mit Fehlvorstellungen, stellt die App ein und sichert die Daten. In der Einzeldatei bleiben alle Daten im Browser des Geräts. Bitte regelmäßig im Reiter „Daten“ exportieren, besonders vor dem Löschen des Browserverlaufs. Dort lässt sich eine Sicherung auch wieder einspielen.

Die Einstellungen (Stufe festhalten, Übungsformen auswählen, Anzahl der Aufgaben, im Studio die Blockstufe und eine Auftragskarte zum Start) gelten für alle Kinder auf diesem Gerät. Mit dem Kursbaukasten in der Übersicht lassen sich dieselben Einstellungen fest in eine Datei, ein SCORM-Paket oder einen Link schreiben.

## Einsatz in LearningView und Moodle

### LearningView

- Jede App als einzelne HTML-Datei hochladen (Download in der Übersicht oder Kursbaukasten). Bei der Aufgabe die Abgabeform „keine“ wählen, sonst speichert LearningView den Stand nicht.
- Jede Lernapp und jedes Studio-Projekt ist eine eigene Aufgabe. Für ein Studio-Projekt die Aufgabe im Kursbaukasten mit einer Auftragskarte oder einem eigenen Startprojekt anlegen.
- Lernweg, Stufe und Übungsformen stellt die Lehrkraft in den Einstellungen der Aufgabe ein. Einen Bereich für Lehrkräfte gibt es in LearningView nicht.
- Ein Ergebnis meldet die App erst, wenn eine Runde geschafft ist; im Studio erst nach „Ich bin fertig“. LearningView wertet jede Meldung als Abschluss; nur 100 % gilt als erledigt.
- Die Klassenübersicht der Aufgabe zeigt die Einstufung jedes Kindes, im Studio je Projekt den Bausteine-Nachweis. LearningView fragt vorher nach der Freigabe der Klassendaten.
- Ein Tipp auf ein Kind öffnet seine Auswertung zum Ansehen; dabei wird nichts geändert.

### Moodle und Logineo LMS

- Das SCORM-Paket (ZIP) als Lernpaket hochladen. Bewertung „höchste Bewertung“, Abschluss „Status: abgeschlossen“.
- Gespeichert werden Stufen, Sterne, Fehlvorstellungen und der Bausteine-Nachweis (höchstens 4000 Zeichen, so verlangt es SCORM 1.2).
- Projekte im Studio bleiben auf dem Gerät. Die Kinder sehen beim ersten Öffnen einen Hinweis; sie sollten am selben Gerät weiterarbeiten oder ihre Projekte mit „Speichern als Datei“ sichern.

### Einzeldatei und Regal

- Die Übersicht (`index.html`) zeigt allen Kindern die Apps nach Bereichen. Die Lehrkraftansicht (Zahnrad) hat Karten, Tabelle, Standards, Heftbezug, Suche und den Link-Generator mit QR-Code.
- Oben in der Übersicht stehen die Downloads: alle Apps als HTML-Dateien oder als SCORM-Pakete (je ein ZIP), Heft 1 und 2 mit Lösungsheften, das Unplugged-Material und dieses Handbuch als PDF und als bearbeitbare DOCX-Datei.

## Beobachtungsbogen zum Bausteine-Nachweis

Das Studio liest aus jedem Projekt ab, welche Grundbausteine darin vorkommen, und ob das Kind das Projekt laufen ließ. Der Nachweis steht in der Auswertung des Kindes und in der Klassenansicht (Lehrkraftbereich, Reiter „Klasse“; in LearningView die Klassenübersicht der Aufgabe).

| Baustein | Wann das Studio ihn anzeigt |
|---|---|
| Reihenfolge | mindestens zwei Blöcke nacheinander, auch in einer Klammer |
| Wiederholung | „wiederhole … mal“, „wiederhole immer“ oder „wiederhole bis“ |
| Ereignisse | ein Programmteil mit Blöcken, der nicht mit „Wenn Start gedrückt“ beginnt |
| Entscheidung | „falls“, „falls … sonst“ oder „wiederhole bis“ |
| Zähler | „setze“ oder „ändere“, oder ein Zähler in einer Bedingung oder als Wert |
| gelaufen | das Projekt wurde mindestens einmal gestartet |

Der Nachweis ist eine Beobachtungshilfe, keine Bewertung. Ein Häkchen sagt nur, dass ein Baustein vorkommt, nicht, dass er sinnvoll eingesetzt ist. Was das Kind verstanden hat, zeigt sich im Gespräch: Lass dir das Projekt vorführen und frage nach. Der folgende Bogen hilft, diese Beobachtungen festzuhalten. Je Kind und Projekt eine Zeile; ✓ für „im Projekt“, ✓✓ für „kann erklären, was der Baustein hier tut“.

| Kind | Projekt | Reihen­folge | Wieder­holung | Ereig­nisse | Entschei­dung | Zähler | getestet | Beobachtung im Gespräch |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |

Mögliche Fragen im Gespräch:

- Was passiert, wenn du auf Start drückst? Zeig mir den Block, der das macht.
- Warum steht dieser Block in der Wiederholung und nicht davor?
- Was prüft Pixel hier? Was passiert, wenn das nicht stimmt?
- Welche Zahl steht am Ende im Zähler? Woher weißt du das?
- Was hat beim Testen nicht geklappt, und wie hast du es repariert?
