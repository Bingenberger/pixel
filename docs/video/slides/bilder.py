"""Bildschirmfotos für die Instagram-Slides (scharf, doppelte Pixeldichte) nach remotion/public/slides/.

    uv run --project docs/video python docs/video/slides/bilder.py

Ausgeliefert wird das lokale dist/ unter der Pages-Adresse (wie bei der Aufnahme, aufnahme/werkzeug.py).
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

VIDEOS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(VIDEOS / "aufnahme"))
from video_pixel import KINDER, LERNSTAND  # noqa: E402
from werkzeug import BASIS, DIST, STIMME_JS, Aufnahme  # noqa: E402

ZIEL = VIDEOS / "remotion" / "public" / "slides"


def main() -> None:
    ZIEL.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--lang=de-DE", "--hide-scrollbars"])
        ctx = browser.new_context(viewport={"width": 900, "height": 760}, device_scale_factor=2, locale="de-DE")
        ctx.route(BASIS + "**", Aufnahme._dist)
        ctx.add_init_script(STIMME_JS)
        s = ctx.new_page()

        # Kinderansicht der Übersicht nach der Klassenwahl
        s.goto(BASIS + "index.html")
        s.locator("#k-pick-row button", has_text="3").click()
        s.wait_for_timeout(600)
        s.screenshot(path=ZIEL / "regal.png")

        # Programm mit Fehler, Hilfe 1 markiert den Befehl
        s.goto(BASIS + "r1_wege.html?profil=S&modus=legen&stufe=2&seed=5")
        s.locator(".profile-tile:has-text('Gast')").click()
        s.wait_for_timeout(800)
        loesung = s.evaluate("LA.shell.task.data.loesung.skripte[0].tue.map(b => b.r)")
        richtung = {"oben": 0, "rechts": 1, "unten": 2, "links": 3}
        anders = next(r for r in ["oben", "links", "unten", "rechts"] if r != loesung[-1])
        for r in loesung[:-1] + [anders]:
            s.locator(f'.r1 .bl-vorlage[data-v="{richtung[r]}"]').click()
            s.locator('.bl-skript[data-skript="0"] > .bl-liste > .bl-stelle:last-child').click()
        for _ in range(2):
            s.locator(".r1-start").click()
            s.wait_for_timeout(500)
            s.wait_for_function("() => !document.querySelector('.is-laeuft')", timeout=30000)
            s.wait_for_timeout(600)
        # Aufgabe samt Sprechblase der Eule (die liegt außerhalb von .stage)
        boxen = [s.locator(sel).first.bounding_box() for sel in (".stage", ".bubble")]
        x0, y0 = min(b["x"] for b in boxen) - 8, min(b["y"] for b in boxen) - 8
        x1, y1 = max(b["x"] + b["width"] for b in boxen) + 8, max(b["y"] + b["height"] for b in boxen) + 8
        s.screenshot(path=ZIEL / "fehler.png", clip={"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0})

        # Studio: Fang-Spiel (Stufe 4 vorab freigegeben)
        s.goto(BASIS + "s1_studio.html")
        s.evaluate("localStorage.clear(); LA.profiles.settings.app.freigabe = 6; LA.profiles.save()")
        s.goto(BASIS + "s1_studio.html")
        s.locator(".profile-tile").first.click()
        s.locator(".lp-tile, .btn-go").first.wait_for()
        if s.locator(".lp-tile").count():
            s.locator(".lp-tile", has_text="Standard").click()
        s.locator(".btn-go").click()
        s.locator(".st-karten-k").click()
        s.locator('.st-stufe-r[data-stufe="4"]').click()
        s.locator('.st-karte[data-karte="s4c"]').click()
        s.wait_for_timeout(800)
        s.locator(".st-start").click()
        for taste in ["ArrowRight", "ArrowUp", "ArrowRight", "ArrowUp"]:
            s.keyboard.press(taste)
            s.wait_for_timeout(450)
        s.screenshot(path=ZIEL / "studio.png")

        # Auswertung im Bereich für Lehrkräfte (ausgedachte Kinder)
        s.goto(BASIS + "r1_wege.html")
        s.evaluate("localStorage.clear()")
        s.goto(BASIS + "r1_wege.html")
        s.evaluate(LERNSTAND, {"kinder": KINDER})
        s.goto(BASIS + "r1_wege.html")
        g = s.locator(".gear").bounding_box()
        s.mouse.move(g["x"] + 10, g["y"] + 10)
        s.mouse.down()
        s.wait_for_timeout(3300)
        s.mouse.up()
        s.locator(".gate-input").fill(str(s.evaluate("LA.teacher.gateAnswer")))
        s.locator(".dialog .btn-primary").click()
        s.locator(".t-tab", has_text="Klasse").click()
        s.wait_for_timeout(600)
        box = s.locator(".t-panel").bounding_box()
        s.screenshot(path=ZIEL / "klasse.png", clip={"x": box["x"], "y": box["y"], "width": box["width"], "height": 470})

        # Link und QR-Code
        s.goto(BASIS + "index.html")
        g = s.locator("#k-teacher").bounding_box()
        s.mouse.move(g["x"] + 10, g["y"] + 10)
        s.mouse.down()
        s.wait_for_timeout(3300)
        s.mouse.up()
        s.locator("#gate-in").fill(str(s.evaluate("REGAL.gateAnswer")))
        s.locator("#gate-in").press("Enter")
        s.wait_for_timeout(600)
        s.locator("#r1 .link-open").click()
        s.locator("#lg-mode").select_option("legen")
        s.locator("#lg-level").select_option("2")
        s.wait_for_timeout(500)
        s.locator("dialog[open]").screenshot(path=ZIEL / "qr.png")
        browser.close()

    # Heftseite (Heft 1, S. 10, Roboterspiel): nur die obere Hälfte, dort steht der Inhalt
    stamm = ZIEL / "heft"
    subprocess.run(["pdftoppm", "-png", "-r", "150", "-f", "10", "-l", "10", "-singlefile",
                    "-x", "0", "-y", "60", "-W", "1240", "-H", "1060",
                    str(DIST / "hefte" / "heft1.pdf"), str(stamm)], check=True)
    print("Bilder in", ZIEL)


if __name__ == "__main__":
    main()
