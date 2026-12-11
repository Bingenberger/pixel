/* lib.js – Kursbaukasten (dist/baukasten.html): Vorgabe prüfen, Titel und Dateinamen bilden, Vorgabe in eine App-Datei
   einsetzen, SCORM-1.2-Manifest und ZIP (unkomprimiert) im Browser bauen. In Node: require('core/baukasten/lib.js'). */
(function (g) {
  'use strict';
  const LPS = ['F', 'S', 'Fuchs'];
  const IMSMANIFEST = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<manifest identifier=\"{ident}\" version=\"1.0\"\n  xmlns=\"http://www.imsproject.org/xsd/imscp_rootv1p1p2\"\n  xmlns:adlcp=\"http://www.adlnet.org/xsd/adlcp_rootv1p2\"\n  xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n  xsi:schemaLocation=\"http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd\">\n  <metadata>\n    <schema>ADL SCORM</schema>\n    <schemaversion>1.2</schemaversion>\n  </metadata>\n  <organizations default=\"ORG-{ident}\">\n    <organization identifier=\"ORG-{ident}\">\n      <title>{title}</title>\n      <item identifier=\"ITEM-{ident}\" identifierref=\"RES-{ident}\" isvisible=\"true\">\n        <title>{title}</title>\n      </item>\n    </organization>\n  </organizations>\n  <resources>\n    <resource identifier=\"RES-{ident}\" type=\"webcontent\" adlcp:scormtype=\"sco\" href=\"index.html\">\n      <file href=\"index.html\"/>\n    </resource>\n  </resources>\n</manifest>\n";           // gleich wie build.py IMSMANIFEST (Test: tests/baukasten.test.js)

  const modesOf = (app, modi) => app.modes.filter(m => (modi || []).includes(m.id));
  const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ascii = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const utf8 = s => new TextEncoder().encode(s);
  function b64u(s) {
    const bytes = utf8(s);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b = typeof g.btoa === 'function' ? g.btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
    return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  let CRC_TABLE = null;
  function crc32(bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0; }
    }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  const BK = {
    IMSMANIFEST,
    commonLevels(app, modi) {
      const ms = modesOf(app, modi);
      if (!ms.length) return [];
      return ms[0].levels.filter(l => ms.every(m => m.levels.some(x => x.id === l.id)));
    },
    commonProfiles(app, modi, appSettings) {
      const ms = modesOf(app, modi), as = appSettings || {};
      if (!ms.length) return [];
      return LPS.filter(p => ms.every(m => (m.unlock && as[m.unlock] === true) || (m.profiles || LPS).includes(p)));
    },
    problems(app, preset) {
      const out = [], as = preset.app_settings || {};
      if (!(preset.modi || []).length) out.push('Bitte mindestens eine Übung wählen.');
      for (const k of app.requiredSettings || []) {
        if (as[k] == null || as[k] === '') out.push('Bitte die Einstellung „' + ((app.settingsInfo || {})[k] || {}).label + '“ wählen – ohne sie kann kein Kind üben.');
      }
      if ((preset.modi || []).length && !BK.commonProfiles(app, preset.modi, as).length) out.push('Für diese Übungen gibt es keinen gemeinsamen Lernweg. Bitte weniger Übungen zusammen wählen.');
      return out;
    },
    title(app, preset) {
      const ms = modesOf(app, preset.modi);
      let t = (app.code ? app.code + ' ' : '') + app.title;
      if (ms.length) t += ' – ' + (ms.length > 3 ? ms.length + ' Übungen' : ms.map(m => m.title).join(', '));
      if (preset.stufe != null) t += preset.stufeFest ? ' (Stufe ' + preset.stufe + ')' : ' (ab Stufe ' + preset.stufe + ')';
      return t;
    },
    fileStem(app, preset) {
      let s = ascii(app.file.replace(/\.html$/, ''));
      const ms = (preset.modi || []).map(ascii);
      if (ms.length) s += '_' + ms.join('_');
      if (preset.stufe != null) s += '_s' + preset.stufe;
      return s.slice(0, 80).replace(/_+$/, '');
    },
    inject(html, preset, scorm) {
      const at = html.indexOf('var LA_DATA =');
      if (at < 0) throw new Error('Keine Lernapp-Datei (LA_DATA fehlt).');
      const end = html.indexOf('<\/script>', at);
      if (end < 0) throw new Error('Keine Lernapp-Datei (Skriptende fehlt).');
      const pos = end + '<\/script>'.length;
      const json = JSON.stringify(preset).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
      const block = '\n<script>\nvar LA_PRESET = ' + json + ';\n' + (scorm ? 'LA_DATA.build.scorm = true;\n' : '') + '<\/script>';
      return html.slice(0, pos) + block + html.slice(pos);
    },
    imsmanifest(ident, title) { return IMSMANIFEST.replace(/\{ident\}/g, xml(ident)).replace(/\{title\}/g, xml(title)); },
    crc32,
    zip(files) {
      const parts = [], central = [];
      let offset = 0;
      const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
      for (const f of files) {
        const name = utf8(f.name), data = f.data, crc = crc32(data);
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
        lh.setUint16(10, DOS_TIME, true); lh.setUint16(12, DOS_DATE, true); lh.setUint32(14, crc, true);
        lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
        parts.push(new Uint8Array(lh.buffer), name, data);
        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 0x0314, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
        ch.setUint16(12, DOS_TIME, true); ch.setUint16(14, DOS_DATE, true); ch.setUint32(16, crc, true);
        ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
        ch.setUint32(38, (0o100644 << 16) >>> 0, true); ch.setUint32(42, offset, true);
        central.push(new Uint8Array(ch.buffer), name);
        offset += 30 + name.length + data.length;
      }
      const cdSize = central.reduce((a, b) => a + b.length, 0);
      const eo = new DataView(new ArrayBuffer(22));
      eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true);
      eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
      const all = parts.concat(central, [new Uint8Array(eo.buffer)]);
      const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
      let p = 0;
      for (const a of all) { out.set(a, p); p += a.length; }
      return out;
    },
    link(base, app, preset) { return base + app.file + '?vorgabe=' + b64u(JSON.stringify(preset)); },
    b64u,
    /** SCORM-Paket für eine App-Datei und eine Vorgabe */
    scormZip(html, app, preset, key) {
      const ident = 'GGS-LERNAPP-' + String(app.id).replace(/[^A-Za-z0-9]/g, '').toUpperCase() + '-' + key;
      return BK.zip([{ name: 'imsmanifest.xml', data: utf8(BK.imsmanifest(ident, preset.titel || BK.title(app, preset))) },
        { name: 'index.html', data: utf8(BK.inject(html, preset, true)) }]);
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = BK;
  else g.BK = BK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
