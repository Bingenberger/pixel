/* speech.js – Vorlesen (Web Speech API, de-DE) und Zahlwörter.
   Ist keine deutsche Stimme vorhanden, werden die Vorlese-Knöpfe ausgeblendet (body.no-speech). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn',
    'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

  /** 1–99; "ein" statt "eins" in Zusammensetzungen (einundzwanzig, eintausend). */
  function below100(n, compound) {
    if (n < 20) return n === 1 && compound ? 'ein' : ONES[n];
    const e = n % 10, z = TENS[Math.floor(n / 10)];
    return e === 0 ? z : (e === 1 ? 'ein' : ONES[e]) + 'und' + z;
  }
  /** 1–999; lead=true: am Wortanfang "hundert" statt "einhundert". */
  function below1000(n, lead, compound) {
    const h = Math.floor(n / 100), r = n % 100;
    let s = '';
    if (h > 0) s = (h === 1 ? (lead ? '' : 'ein') : ONES[h]) + 'hundert';
    if (r > 0) s += below100(r, compound);
    return s;
  }
  /** Zahlwort für 0 … 1 000 000 (100 → "hundert", 21 → "einundzwanzig", 1000 → "tausend"). */
  function zahlwort(n) {
    n = Math.round(Number(n));
    if (!(n >= 0 && n <= 1000000)) return String(n);
    if (n === 1000000) return 'eine Million';
    if (n === 0) return 'null';
    const t = Math.floor(n / 1000), r = n % 1000;
    let s = '';
    if (t > 0) s = (t === 1 ? '' : below1000(t, true, true)) + 'tausend';
    if (r > 0) s += below1000(r, t === 0, false);
    return s;
  }

  /** Q1: große Zahl in natürlichen Gruppen mit kurzer Pause vorlesen: 743 209 → „siebenhundertdreiundvierzigtausend, zweihundertneun“. */
  function sayNumber(n) {
    n = Math.round(Number(n));
    if (!(n >= 10000 && n < 1000000) || n % 1000 === 0) return zahlwort(n);
    const t = Math.floor(n / 1000), r = n % 1000;
    return below1000(t, true, true) + 'tausend, ' + below1000(r, false, false);
  }

  /** Rechenzeichen und Lücken so umschreiben, dass die Sprachausgabe sie sinnvoll spricht. */
  function sayable(text) {
    return String(text)
      .replace(/(\d)[\u202F\u00A0](?=\d{3}(?!\d))/g, '$1')            // gruppierte Zahlen (40 000) zusammenziehen
      .replace(/(^|[^\d,])(\d{5,7})(?![\d,])/g, (m, a, n) => a + sayNumber(n))   // ab fünf Stellen: Zahlwort in Gruppen
      .replace(/_{2,}/g, ' Lücke ')
      .replace(/\s*[·×]\s*/g, ' mal ')
      .replace(/(\d)\s*:\s*(\d)/g, '$1 geteilt durch $2')
      .replace(/\s*[−–]\s*(?=\d)/g, ' minus ')
      .replace(/(\d)\s*-\s*(\d)/g, '$1 minus $2')
      .replace(/\s*\+\s*/g, ' plus ')
      .replace(/\s*=\s*/g, ' gleich ')
      .replace(/\s*<\s*/g, ' ist kleiner als ')
      .replace(/\s*>\s*/g, ' ist größer als ')
      .replace(/\s+/g, ' ').trim();
  }

  const synth = g.speechSynthesis;
  const speech = {
    zahlwort, sayable, sayNumber,
    supported: !!(synth && g.SpeechSynthesisUtterance),
    available: false,       // true, sobald eine deutsche Stimme gefunden ist
    enabled: true,          // Einstellung der Lehrkraft
    voice: null,
    last: '',

    init() {
      if (!speech.supported) return speech._apply();
      const find = () => {
        const voices = synth.getVoices() || [];
        const de = voices.filter(v => /^de([-_]|$)/i.test(v.lang));
        speech.voice = de.find(v => /de[-_]DE/i.test(v.lang) && v.localService) || de.find(v => /de[-_]DE/i.test(v.lang)) || de[0] || null;
        speech.available = !!speech.voice;
        speech._apply();
      };
      find();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', find);
      else synth.onvoiceschanged = find;
    },
    _apply() {
      if (g.document && document.body) document.body.classList.toggle('no-speech', !(speech.available && speech.enabled));
    },
    setEnabled(on) { speech.enabled = !!on; if (!on) speech.stop(); speech._apply(); },
    speak(text) {
      if (!(speech.available && speech.enabled) || !text) return false;
      try {
        synth.cancel();
        const u = new g.SpeechSynthesisUtterance(sayable(text));
        u.lang = 'de-DE'; u.voice = speech.voice; u.rate = 0.9;
        speech.last = u.text;
        synth.speak(u);
        return true;
      } catch (e) { return false; }
    },
    stop() { try { if (synth) synth.cancel(); } catch (e) { /* egal */ } },
    /** Vorlese-Knopf; source ist Text oder Funktion, die den aktuellen Text liefert. */
    button(source, label) {
      return LA.iconBtn('speaker', label || 'Vorlesen', () => speech.speak(typeof source === 'function' ? source() : source), 'speak');
    }
  };
  LA.speech = speech;
})(typeof globalThis !== 'undefined' ? globalThis : this);
