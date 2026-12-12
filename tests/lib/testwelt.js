/* Test-Welt für den Interpreter (tests/interp.test.js): ein Raster b × h, gezählt ab 1 von links unten, mit Wänden
   zwischen Feldern und einer oder mehreren Figuren. Erfüllt die Welt-Schnittstelle von core/components/interp.js:
     tue(name, args, ctx)  → undefined | { takte, stopp }      (Befehle der Figur)
     frage(t, args, ctx)   → true/false                       (Abfragen in Bedingungen)
   opts.antworten: Antworten auf „frage“ der Reihe nach (sonst wartet das Skript auf ip.antwort)
   Jede Aktion steht in welt.log, damit Tests den Ablauf genau vergleichen können. */
'use strict';

const RICHTUNG = ['oben', 'rechts', 'unten', 'links'];               // im Uhrzeigersinn
const DELTA = { oben: [0, 1], rechts: [1, 0], unten: [0, -1], links: [-1, 0] };

function create(opts) {
  const o = Object.assign({ b: 8, h: 8, waende: [], figuren: { pixel: { x: 1, y: 1, r: 'oben' } } }, opts);
  const figuren = {};
  for (const [id, f] of Object.entries(o.figuren)) figuren[id] = Object.assign({ sichtbar: true, sagt: '', toene: [] }, f);
  const wand = new Set(o.waende.map(w => w.join(',')));            // Wand zwischen [x1,y1,x2,y2] (beide Richtungen)
  const log = [];
  const fig = ctx => figuren[ctx && ctx.figur != null ? ctx.figur : Object.keys(figuren)[0]];
  const drauf = (x, y) => x >= 1 && y >= 1 && x <= o.b && y <= o.h;
  const offen = (x, y, nx, ny) => drauf(nx, ny) && !wand.has([x, y, nx, ny].join(',')) && !wand.has([nx, ny, x, y].join(','));
  const relativ = (r, wo) => RICHTUNG[(RICHTUNG.indexOf(r) + { vorn: 0, rechts: 1, links: 3 }[wo]) % 4];
  const schritt = (f, r, n) => {
    for (let i = 0; i < n; i++) {
      const [dx, dy] = DELTA[r];
      if (!offen(f.x, f.y, f.x + dx, f.y + dy)) return { takte: Math.max(1, i + 1), stopp: 'wand' };
      f.x += dx; f.y += dy;
    }
    return { takte: Math.max(1, n) };
  };

  const welt = {
    figuren, log, szene: '',
    tue(name, args, ctx) {
      const f = fig(ctx);
      log.push([ctx && ctx.figur, name, args]);
      switch (name) {
        case 'gehe': return schritt(f, f.r, args.n);
        case 'gehenach': return schritt(f, args.r, args.n);
        case 'drehe': f.r = RICHTUNG[(RICHTUNG.indexOf(f.r) + (args.r === 'rechts' ? 1 : 3)) % 4]; return;
        case 'gehezu': f.x = Math.min(o.b, args.x); f.y = Math.min(o.h, args.y); return;
        case 'sage': f.sagt = args.text; return;
        case 'ton': f.toene.push(args.ton); return { takte: 2 };
        case 'zeige': f.sichtbar = true; return;
        case 'verstecke': f.sichtbar = false; return;
        case 'szene': welt.szene = args.name; return;
        case 'frage': return o.antworten && o.antworten.length ? { antwort: o.antworten.shift() } : { frage: true };   // ohne Antworten: warten
        case 'setzetext': return;
        default: throw new Error('Test-Welt kennt ' + name + ' nicht');
      }
    },
    frage(t, args, ctx) {
      const f = fig(ctx);
      if (t === 'frei') { const r = relativ(f.r, args.wo), [dx, dy] = DELTA[r]; return offen(f.x, f.y, f.x + dx, f.y + dy); }
      if (t === 'beruehrt') {
        if (args.was === 'rand') return f.x === 1 || f.y === 1 || f.x === o.b || f.y === o.h;
        const g = figuren[args.was];
        return !!g && g !== f && g.x === f.x && g.y === f.y;
      }
      throw new Error('Test-Welt kennt die Abfrage ' + t + ' nicht');
    },
    zaehler(name, wert, ctx) { log.push([ctx && ctx.figur, 'zaehler', { name, wert }]); }
  };
  return welt;
}

module.exports = { create, RICHTUNG };
