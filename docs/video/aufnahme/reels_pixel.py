"""Aufnahme im Hochformat (4:5, wie ein Tablet hochkant) für die Instagram-Reels.

    uv run --project docs/video python docs/video/aufnahme/reels_pixel.py
    PROBE=1 …    # zusätzlich ein Standbild am Ende jeder Szene

Ergebnis: ausgabe/pixel-reels/ (aufnahme.mp4 1080×1350, szenen.json). Die Reel-Pläne in
reels/plaene/ wählen daraus Szenen (ohne Ausschnitt, die Aufnahme füllt die Karte).
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from video_pixel import (  # noqa: E402
    KINDER, LERNSTAND, gast_und_lernweg, lehrkraft_tor, regal_lehrkraft, tippe_block, warte_rueckmeldung,
)
from werkzeug import Aufnahme  # noqa: E402

NAME = "pixel-reels"


def main() -> None:
    with Aufnahme(NAME, geraet="hoch") as a:
        s = a.seite
        a.start()

        # ------------------------------------------------ Reel 1: Pixel will zum Stern
        a.szene("r1-aufgabe")
        a.schnitt_an()
        a.gehe("r1_wege.html?profil=S&modus=legen&stufe=1&seed=3")
        a.klick(".profile-tile:has-text('Gast')", nachher=1.0)
        a.schnitt_aus()
        a.pause(1.5)

        a.szene("r1-legen")
        loesung = s.evaluate("LA.shell.task.data.loesung.skripte[0].tue.map(b => b.r)")
        anders = next(r for r in ["oben", "links", "unten", "rechts"] if r != loesung[-1])
        for r in loesung[:-1] + [anders]:
            tippe_block(a, r)
        a.pause(0.5)

        a.szene("r1-fehler")
        a.klick(".r1-start", nachher=0.4)
        warte_rueckmeldung(a)
        a.pause(1.0)
        a.klick(".r1-start", nachher=0.4)
        warte_rueckmeldung(a)
        a.pause(1.5)

        a.szene("r1-geschafft")
        a.klick(".bl-rueck", nachher=0.4)
        tippe_block(a, loesung[-1])
        a.klick(".r1-start", nachher=0.4)
        warte_rueckmeldung(a)
        a.pause(2.0)

        a.szene("r3-kuerzer")
        a.schnitt_an()
        a.gehe("r3_wiederholung.html?profil=S&modus=kuerzer&stufe=2&seed=6")
        a.klick(".profile-tile:has-text('Gast')", nachher=1.0)
        a.schnitt_aus()
        a.pause(1.0)
        a.bewegen(*a.mitte(s.locator(".bl-vorlage").last), dauer=0.6)  # der Block „wiederhole“
        a.pause(2.5)

        # ------------------------------------------------ Reel 2: eigenes Spiel im Studio
        a.szene("s-karten")
        a.schnitt_an()
        a.gehe("s1_studio.html")
        gast_und_lernweg(a)
        a.schnitt_aus()
        a.klick(".st-karten-k", nachher=1.0)
        for i in [0, 2, 4]:
            a.bewegen(*a.mitte(s.locator(".st-karte").nth(i)), dauer=0.5)
            a.pause(0.6)

        a.szene("s-hallo")
        a.klick('.st-karte[data-karte="s1a"]', nachher=1.0)
        a.klick(".st-start", nachher=0.6)
        a.klick(s.locator(".st-antwort", has_text="nach rechts"), nachher=0.4)
        a.pause(4.0)

        a.szene("s-fang")
        a.schnitt_an()
        s.evaluate("LA.profiles.settings.app.freigabe = 6; LA.profiles.save()")
        a.gehe("s1_studio.html")
        gast_und_lernweg(a)
        s.locator(".st-karten-k").click()
        s.locator('.st-stufe-r[data-stufe="4"]').click()
        a.pause(0.4)
        a.schnitt_aus()
        a.klick('.st-karte[data-karte="s4c"]', nachher=1.0)
        a.klick(".st-start", nachher=0.6)
        for taste in ["ArrowRight", "ArrowRight", "ArrowUp", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowLeft", "ArrowUp", "ArrowRight"]:
            s.keyboard.press(taste)
            a.pause(0.5)
        a.pause(1.0)
        a.klick(".st-stopp", nachher=0.6)

        a.szene("s-app")
        a.klick(".st-zurueck", nachher=1.0)
        knopf = s.locator(".st-app").first
        a.bewegen(*a.mitte(knopf))
        a.pause(0.8)
        a.herunterladen(lambda: a.klick(knopf, nachher=0.8))
        a.pause(1.5)

        # ------------------------------------------------ Reel 3: für Lehrkräfte
        a.szene("l-auswertung")
        a.schnitt_an()
        a.gehe("r1_wege.html")
        s.evaluate("localStorage.clear()")
        a.gehe("r1_wege.html")
        s.evaluate(LERNSTAND, {"kinder": KINDER})
        a.gehe("r1_wege.html")
        lehrkraft_tor(a)
        a.schnitt_aus()
        a.klick(s.locator(".t-tab", has_text="Auswertung"), nachher=0.6)
        s.locator(".t-panel select").first.select_option(label="Tom")
        a.pause(1.0)
        a.scrollen_zu(s.get_by_text("Fehlertypen").first, oben=100, dauer=1.2)
        a.pause(2.5)

        a.szene("l-klasse")
        a.scrollen_zu(".t-tab >> nth=0", oben=0, dauer=0.5)
        a.klick(s.locator(".t-tab", has_text="Klasse"), nachher=0.6)
        a.pause(3.0)

        a.szene("l-material")
        a.schnitt_an()
        a.gehe("index.html")
        regal_lehrkraft(a)
        a.schnitt_aus()
        for t in ["Heft 1", "Heft 2", "Unplugged-Material", "Lehrerhandbuch PDF"]:
            a.bewegen(*a.mitte(s.locator("#bulk a", has_text=t).first), dauer=0.5)
            a.pause(0.7)

        a.szene("l-qr")
        a.scrollen_zu("#r1", oben=120, dauer=0.8)
        a.klick("#r1 .link-open", nachher=0.8)
        s.locator("#lg-mode").select_option("legen")
        s.locator("#lg-level").select_option("2")
        a.pause(3.0)


if __name__ == "__main__":
    main()
