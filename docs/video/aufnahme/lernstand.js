// Lernstand für die Aufnahme: Kinder anlegen und Runden im Browser spielen (wie ein Kind, mit Lösung oder
// zuerst mit einem typischen Fehler). Wird von video_pixel.py vor dem Aufnahmestart in die Seite gegeben.
// Aufruf in der Seite: await lernstand([{ name, lp, klasse, runden: [[modus, stufe, fehler], …] }, …])
async ({ kinder }) => {
  const S = LA.shell, sleep = ms => new Promise(r => setTimeout(r, ms));
  for (const k of kinder) {
    const p = LA.profiles.add({ name: k.name, lp: k.lp, klasse: k.klasse });
    for (const [modus, stufe, fehler] of k.runden) {
      S.selectProfile(p);
      S.startRound(modus, stufe);
      for (let i = 0; i < 60 && S.screen === 'round'; i++) {
        const r = S.round;
        if (S.stage && S.stage.classList.contains('is-example') && r && !r.task) { S.nextTask(); await sleep(30); continue; }
        if (!r || !r.task || S.busy) { const b = document.querySelector('.confirm-box .btn'); if (b) b.click(); await sleep(40); continue; }
        const t = r.task;
        const falsch = fehler && (t.choices || []).find(c => c.code && Math.random() < fehler);
        // zweimal daneben: danach gilt die Aufgabe als „mit Hilfe“ gelöst, wie bei einem Kind, das Hilfe 1 braucht
        if (falsch) for (let n = 0; n < 2 && r.task === t && !r.st.closed; n++) { S.react(r.submit(falsch.value != null ? falsch.value : falsch)); await sleep(20); }
        if (r.task === t && !r.st.closed) S.react(r.submit(t.solution));
        for (let n = 0; n < 40 && !document.querySelector('.confirm-box .btn'); n++) await sleep(15);
        const b = document.querySelector('.confirm-box .btn'); if (b) b.click();
        await sleep(30);
      }
    }
  }
  S.showProfiles();
}
