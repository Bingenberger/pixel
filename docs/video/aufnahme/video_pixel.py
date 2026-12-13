"""Erklärvideo für Lehrkräfte: Pixel – Übersicht, Bedienung, Studio, Lehrkraftbereich, Wege in die Klasse.

    uv run --project docs/video python docs/video/aufnahme/video_pixel.py
    PROBE=1 …                    # zusätzlich ein Standbild am Ende jeder Szene (ausgabe/<name>/probe/)

Aufgenommen wird das gebaute dist/ (vorher python3 build.py --all --scorm --hefte --handbuch).
Szenen-IDs mit Kapitelpräfix (k1-…); die Texte stehen in sprecher/pixel-erklaervideo.json.
LearningView und Moodle zeigt Remotion als Grafik (keine Aufnahme einer fremden Plattform).
Die Kinder im Lehrkraftbereich (Ada, Ben, Lina, Tom) sind ausgedacht; ihre Runden spielt
lernstand.js vor der Szene im Browser durch, mit typischen Fehlern.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from werkzeug import DIST, Aufnahme  # noqa: E402

NAME = "pixel-erklaervideo"
HIER = Path(__file__).resolve().parent
LERNSTAND = (HIER / "lernstand.js").read_text(encoding="utf-8")
KINDER = [
    {"name": "Ada", "lp": "S", "klasse": 3, "runden": [["ankommen", 1, 0], ["ankommen", 2, 0], ["welches", 1, 0], ["legen", 1, 0], ["legen", 2, 0]]},
    {"name": "Ben", "lp": "F", "klasse": 2, "runden": [["ankommen", 1, 0.6], ["welches", 1, 0.8], ["legen", 1, 0], ["legen", 1, 0]]},
    {"name": "Lina", "lp": "Fuchs", "klasse": 4, "runden": [["ankommen", 3, 0.1], ["welches", 3, 0.2], ["legen", 3, 0], ["kurz", 3, 0]]},
    {"name": "Tom", "lp": "S", "klasse": 3, "runden": [["ankommen", 3, 0.7], ["welches", 3, 0.7], ["legen", 3, 0]]},
]
ENDE = '.bl-skript[data-skript="0"] > .bl-liste > .bl-stelle:last-child'
PFEIL = {"oben": 0, "rechts": 1, "unten": 2, "links": 3}


def tippe_block(a: Aufnahme, richtung: str) -> None:
    """Block antippen, dann die Stelle am Ende des Programms (wie ein Kind am Tablet)."""
    a.klick(f'.r1 .bl-vorlage[data-v="{PFEIL[richtung]}"]', nachher=0.25)
    a.klick(ENDE, nachher=0.35)


def warte_rueckmeldung(a: Aufnahme, max_s: float = 25) -> None:
    """Warten, bis Pixel fertig gelaufen ist (das Programm leuchtet nicht mehr) und die Eule etwas sagt."""
    a.pause(0.6)
    a.seite.wait_for_function("() => !document.querySelector('.is-laeuft')", timeout=int(max_s * 1000), polling=200)
    a.pause(1.0)


def zeige(a: Aufnahme, sel: str, warte: float = 1.6) -> None:
    """Maus zum ersten sichtbaren Treffer führen (ohne zu scrollen), damit der Blick folgt."""
    for el in a.seite.locator(sel).all():
        bb = el.bounding_box()
        if bb and bb["width"] > 4 and 0 <= bb["y"] < a.hoehe - 20:
            a.bewegen(bb["x"] + bb["width"] / 2, min(bb["y"] + bb["height"] / 2, a.hoehe - 30), dauer=0.8)
            a.pause(warte)
            return


def gast_und_lernweg(a: Aufnahme, lernweg: str = "Standard") -> None:
    a.klick(".profile-tile:has-text('Gast')", nachher=0.6)
    if a.seite.locator(".lp-tile").count():
        a.klick(a.seite.locator(".lp-tile", has_text=lernweg), nachher=0.8)
    if a.seite.locator(".btn-go").count():
        a.klick(".btn-go", nachher=1.0)


def lehrkraft_tor(a: Aufnahme) -> None:
    """Zahnrad drei Sekunden halten, Rechenaufgabe lösen (App)."""
    a.halten(".gear")
    a.seite.locator(".gate-input").wait_for()
    a.tippen(".gate-input", str(a.seite.evaluate("LA.teacher.gateAnswer")), tempo=160)
    a.klick(".dialog .btn-primary", nachher=0.8)


def regal_lehrkraft(a: Aufnahme) -> None:
    """Zahnrad der Übersichtsseite drei Sekunden halten, Rechenaufgabe lösen."""
    a.halten("#k-teacher")
    a.seite.locator("#gate-in").wait_for()
    a.tippen("#gate-in", str(a.seite.evaluate("REGAL.gateAnswer")), tempo=160)
    a.seite.keyboard.press("Enter")
    a.pause(1.0)


def heftseite(pdf: str, seite: int, ziel: Path) -> Path:
    """Eine Heftseite als PNG (für die Einblendung)."""
    stamm = ziel / f"{Path(pdf).stem}-s{seite}"
    subprocess.run(["pdftoppm", "-png", "-r", "110", "-f", str(seite), "-l", str(seite), "-singlefile",
                    str(DIST / "hefte" / pdf), str(stamm)], check=True)
    return stamm.with_suffix(".png")


def uebung(a: Aufnahme, datei: str, modus: str, stufe: int, seed: int) -> None:
    """App mit fester Übung öffnen (wie über einen Link) und als Gast starten."""
    a.gehe(f"{datei}?profil=S&modus={modus}&stufe={stufe}&seed={seed}")
    a.klick(".profile-tile:has-text('Gast')", nachher=1.2)


def main() -> None:
    with Aufnahme(NAME) as a:
        s = a.seite
        a.start()

        # ---------------------------------------------------------------- 1 Überblick
        a.szene("k1-regal")
        a.pause(1.2)
        a.klick(s.locator("#k-pick-row button", has_text="3").first, nachher=1.0)
        a.zoom_auf("#k-areas", rand=8)
        for bereich in ["Alltag", "Wege", "Fehler suchen", "Wiederholen", "Ereignisse", "Entscheiden", "Zählen", "Studio"]:
            a.bewegen(*a.mitte(s.locator(".k-area", has_text=bereich)), dauer=0.45)
            a.pause(0.35)
        a.zoom_aus()
        a.pause(0.6)
        a.bewegen(*a.mitte(s.locator("#k-grid .k-say").first))
        a.pause(1.5)

        # ---------------------------------------------------------------- 2 Eine App bedienen
        a.szene("k2-oeffnen")
        a.bewegen(*a.mitte(s.locator(".k-open", has_text="Wege programmieren")))
        a.pause(0.6)
        a.seite.mouse.click(*a.maus)
        s.locator(".profile-tile").first.wait_for()
        a.pause(1.5)
        a.zoom_auf(".profile-tile", rand=60)
        a.bewegen(*a.mitte(".profile-tile:has-text('Gast')"))
        a.pause(2.0)
        a.klick(".profile-tile:has-text('Gast')", nachher=0.8)

        a.szene("k2-lernweg")
        a.zoom_auf(".lp-tile", rand=30)
        for lw in ["Kleine Schritte", "Standard", "Forscher"]:
            a.bewegen(*a.mitte(s.locator(".lp-tile", has_text=lw)))
            a.pause(1.6)
        a.klick(s.locator(".lp-tile", has_text="Standard"), nachher=0.8)

        a.szene("k2-uebung")
        a.pause(0.6)
        for i in range(3):
            a.bewegen(*a.mitte(s.locator(".mode-tile").nth(i)), dauer=0.5)
            a.pause(0.8)
        a.klick(s.locator(".mode-tile", has_text="Programm legen"), nachher=0.6)
        a.klick(s.locator(".level-btn").nth(0), nachher=0.6)
        a.klick(".btn-go", nachher=1.2)

        a.szene("k2-legen")
        loesung = s.evaluate("LA.shell.task.data.loesung.skripte[0].tue.map(b => b.r)")
        anders = next(r for r in ["oben", "links", "unten", "rechts"] if r != loesung[-1])
        falsch = loesung[:-1] + [anders]
        a.zoom_auf(".r1", rand=10)
        for r in falsch:
            tippe_block(a, r)
        a.pause(0.8)
        a.zoom_aus()

        a.szene("k2-fehler")
        a.klick(".r1-start", nachher=0.5)
        warte_rueckmeldung(a)
        a.zoom_auf(".stage", rand=0)
        a.pause(3.0)

        a.szene("k2-hilfe")
        a.klick(".r1-start", nachher=0.5)
        warte_rueckmeldung(a)
        a.pause(4.0)

        a.szene("k2-geschafft")
        a.klick(".bl-rueck", nachher=0.5)
        tippe_block(a, loesung[-1])
        a.klick(".r1-start", nachher=0.5)
        warte_rueckmeldung(a)
        a.pause(1.0)
        a.bewegen(*a.mitte(".r1-schritt"))
        a.pause(1.2)
        a.bewegen(*a.mitte(".r1-tempo"))
        a.pause(2.0)

        # ---------------------------------------------------------------- 3 Die Lernapps
        for sid, datei, modus, stufe, seed in [
            ("k3-a1", "a1_alltag.html", "ordnen", 2, 4),
            ("k3-r2", "r2_fehlersuche.html", "zeigen", 2, 5),
            ("k3-r3", "r3_wiederholung.html", "kuerzer", 2, 6),
            ("k3-r4", "r4_ereignisse.html", "wasPassiert", 3, 7),
            ("k3-r5", "r5_bedingungen.html", "sortier", 2, 8),
            ("k3-r6", "r6_zaehler.html", "ende", 2, 9),
        ]:
            a.szene(sid)
            a.schnitt_an()
            uebung(a, datei, modus, stufe, seed)
            a.schnitt_aus()
            a.zoom_auf(".stage", rand=0)
            a.pause(2.0)
            # Maus über das Material führen, damit der Blick folgt
            for sel in [".prompt", ".stage svg", ".bl-skript, .choices, .stage button"]:
                zeige(a, sel)
            a.pause(2.0)

        # ---------------------------------------------------------------- 4 Das Studio
        a.szene("k4-karten")
        a.schnitt_an()
        a.gehe("s1_studio.html")
        gast_und_lernweg(a)
        a.schnitt_aus()
        a.pause(1.0)
        a.klick(".st-karten-k", nachher=1.0)
        a.zoom_auf(".st-karte", rand=24)
        for i in [0, 2, 4]:
            a.bewegen(*a.mitte(s.locator(".st-karte").nth(i)))
            a.pause(1.4)
        a.zoom_aus()
        a.bewegen(*a.mitte(".st-stufe-r >> nth=3"))
        a.pause(2.0)

        a.szene("k4-vorhersage")
        a.klick('.st-karte[data-karte="s1a"]', nachher=1.2)
        a.klick(".st-start", nachher=0.8)
        a.zoom_auf(".st-frage-dlg", rand=20)
        a.pause(1.5)
        a.klick(s.locator(".st-antwort", has_text="nach rechts"), nachher=0.5)
        a.zoom_aus()
        a.pause(5.0)

        a.szene("k4-bereiche")
        for sel in [".bl-skript", ".st-buehne, .bu-buehne, .st-ausgabe, canvas", ".st-start"]:
            zeige(a, sel, warte=2.2)

        a.szene("k4-fang")
        a.schnitt_an()
        s.evaluate("LA.profiles.settings.app.freigabe = 6; LA.profiles.save()")
        a.gehe("s1_studio.html")
        gast_und_lernweg(a)
        s.locator(".st-karten-k").click()
        s.locator('.st-stufe-r[data-stufe="4"]').click()
        a.pause(0.5)
        a.schnitt_aus()
        a.klick('.st-karte[data-karte="s4c"]', nachher=1.2)
        a.klick(".st-start", nachher=1.0)
        for taste in ["ArrowRight", "ArrowRight", "ArrowUp", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowLeft", "ArrowUp"]:
            s.keyboard.press(taste)
            a.pause(0.55)
        a.pause(2.0)
        a.klick(".st-stopp", nachher=1.0)

        a.szene("k4-als-app")
        a.klick(".st-zurueck", nachher=1.2)
        a.zoom_auf(s.locator(".st-projekt").first, rand=20)
        knopf = s.locator(".st-app").first
        a.bewegen(*a.mitte(knopf))
        a.pause(1.5)
        a.herunterladen(lambda: a.klick(knopf, nachher=1.0))
        a.pause(3.0)

        # ---------------------------------------------------------------- 5 Bereich für Lehrkräfte
        a.szene("k5-zugang")
        a.schnitt_an()
        a.gehe("r1_wege.html")
        s.evaluate("localStorage.clear()")
        a.gehe("r1_wege.html")
        s.evaluate(LERNSTAND, {"kinder": KINDER})
        a.gehe("r1_wege.html")
        a.schnitt_aus()
        a.pause(1.0)
        lehrkraft_tor(a)
        a.pause(1.0)

        a.szene("k5-kinder")
        a.zoom_auf(".t-panel", rand=0)
        a.tippen(".t-newname", "Mia", tempo=140)
        a.klick(".t-add .btn-primary", nachher=1.2)
        a.pause(2.5)

        a.szene("k5-auswertung")
        a.klick(s.locator(".t-tab", has_text="Auswertung"), nachher=0.8)
        a.seite.locator(".t-panel select").first.select_option(label="Tom")
        a.pause(1.5)
        a.scrollen_zu(s.get_by_text("Fehlertypen").first, oben=120, dauer=1.4)
        a.pause(5.0)

        a.szene("k5-klasse")
        a.klick(s.locator(".t-tab", has_text="Klasse"), nachher=1.0)
        a.pause(4.0)

        a.szene("k5-einstellungen")
        a.klick(s.locator(".t-tab", has_text="Einstellungen"), nachher=1.0)
        a.pause(2.0)
        a.scrollen_zu(s.locator(".t-panel h3", has_text="Übungen und Stufen"), oben=140, dauer=1.4)
        a.pause(3.0)

        a.szene("k5-daten")
        a.klick(s.locator(".t-tab", has_text="Daten"), nachher=1.0)
        a.pause(4.0)
        a.klick(s.locator(".t-head .btn"), nachher=0.8)

        # ---------------------------------------------------------------- 6 Pixel in der Klasse
        a.szene("k6-regal")
        a.schnitt_an()
        a.gehe("index.html")
        a.schnitt_aus()
        regal_lehrkraft(a)
        a.scrollen_zu("#r1", oben=200, dauer=1.2)
        a.zoom_auf("#r1", rand=20)
        for sel in ["#r1 .btn.go", "#r1 a[download] >> nth=0", "#r1 a[download] >> nth=1"]:
            a.bewegen(*a.mitte(sel))
            a.pause(1.6)
        a.pause(1.0)

        a.szene("k6-link")
        a.klick("#r1 .link-open", nachher=1.0)
        s.locator("#lg-mode").select_option("legen")
        a.pause(0.6)
        s.locator("#lg-level").select_option("2")
        a.pause(0.8)
        a.zoom_auf("dialog[open]", rand=10)
        a.pause(1.5)
        a.bewegen(*a.mitte("#lg-url"), dauer=0.8)
        a.pause(2.0)
        a.bewegen(*a.mitte("#lg-qr"), dauer=0.8)
        a.pause(6.0)  # Dialog bleibt bis zum Szenenende offen (der Text spricht über den QR-Code)

        a.szene("k6-baukasten")
        a.klick("#lg-close", nachher=0.6)
        a.scrollen_zu("body", oben=0, dauer=0.8)
        a.klick(s.locator(".chip", has_text="Kursbaukasten"), nachher=1.2)
        a.klick(s.locator("button", has_text="R1 Wege programmieren"), nachher=1.0)
        a.scrollen_zu("#modes", oben=200, dauer=1.0)
        for wert in ["legen", "sammeln"]:
            a.klick(f'#modes input[value="{wert}"]', nachher=0.5)
        a.pause(1.0)
        a.scrollen_zu(s.locator("button", has_text="Moodle-Lernpaket (SCORM)"), oben=420, dauer=1.4)
        for t in ["Moodle-Lernpaket (SCORM)", "HTML-Datei", "Link kopieren"]:
            a.bewegen(*a.mitte(s.locator("button", has_text=t).first))
            a.pause(1.3)

        a.szene("k6-material")
        a.schnitt_an()
        a.gehe("index.html")
        if s.evaluate("REGAL.view") != "teacher":
            regal_lehrkraft(a)
        a.schnitt_aus()
        a.zoom_auf("#bulk", rand=16)
        for t in ["Heft 1", "Lösungsheft 1", "Heft 2", "Unplugged-Material"]:
            a.bewegen(*a.mitte(s.locator("#bulk a", has_text=t).first), dauer=0.6)
            a.pause(1.0)
        a.blatt(heftseite("heft1.pdf", 10, a.ziel.parent))
        a.pause(6.0)

        a.szene("k6-handbuch")
        a.bewegen(*a.mitte(s.locator("#bulk a", has_text="Lehrerhandbuch PDF")))
        a.pause(1.5)
        a.klick("#hb-basics", nachher=1.2)
        a.pause(1.5)
        ziel = s.locator(".hb-body h3", has_text="Reihenplanung je Modul")
        s.evaluate("el => el.scrollIntoView({behavior: 'smooth'})", ziel.element_handle())
        a.pause(5.0)


if __name__ == "__main__":
    main()
