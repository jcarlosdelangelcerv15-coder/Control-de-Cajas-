/* Lee los datos de una fianza a partir de una foto. Todo corre en este aparato: la foto no se manda a ningún servicio.
   Regla: un dato solo se entrega si se leyó igual en dos lecturas distintas (o si viene del código de barras). Si no, queda vacío. */
window.leerFoto = (() => {
  const RUTA = 'lib/ocr/';
  let motor = null;

  const script = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('no se pudo abrir el lector de fotos; revisa tu internet'));
    document.head.appendChild(s);
  });

  function preparar() {
    return motor = motor || (async () => {
      await Promise.all([script(RUTA + 'tesseract.min.js'), script(RUTA + 'zxing-reader.js')]);
      const base = new URL(RUTA, location.href).href;
      ZXingWASM.prepareZXingModule({ overrides: { locateFile: f => base + f } });
      const w = await Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false });
      await w.setParameters({ tessedit_pageseg_mode: '11', user_defined_dpi: '200' });
      return w;
    })().catch(e => { motor = null; throw e; });
  }

  function lienzo(img, lado, giro) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = lado / Math.max(iw, ih);
    const w = Math.round(iw * k), h = Math.round(ih * k), c = document.createElement('canvas'), a = giro % 180 !== 0;
    c.width = a ? h : w; c.height = a ? w : h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.translate(c.width / 2, c.height / 2); x.rotate(giro * Math.PI / 180); x.drawImage(img, -w / 2, -h / 2, w, h);
    return c;
  }

  /* gris y luz pareja: divide cada punto entre el brillo del papel a su alrededor, para quitar sombras y reflejos */
  function parejo(c) {
    const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), p = im.data;
    const B = 24, bw = Math.ceil(w / B), bh = Math.ceil(h / B), f = new Float32Array(bw * bh), g = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const v = [];
      for (let yy = by * B; yy < Math.min(h, by * B + B); yy += 2) for (let xx = bx * B; xx < Math.min(w, bx * B + B); xx += 2) v.push(g[yy * w + xx]);
      v.sort((a, b) => a - b); f[by * bw + bx] = v[Math.floor(v.length * .8)] || 1;
    }
    const s = new Float32Array(f.length);
    for (let y = 0; y < bh; y++) for (let q = 0; q < bw; q++) {
      let t = 0, n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const yy = y + a, xx = q + b; if (yy >= 0 && xx >= 0 && yy < bh && xx < bw) { t += f[yy * bw + xx]; n++; } }
      s[y * bw + q] = t / n;
    }
    for (let y = 0, j = 0; y < h; y++) {
      const fy = Math.min(bh - 1, Math.max(0, y / B - .5)), y0 = Math.floor(fy), y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
      for (let q = 0; q < w; q++, j++) {
        const fx = Math.min(bw - 1, Math.max(0, q / B - .5)), x0 = Math.floor(fx), x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
        const l = (s[y0 * bw + x0] * (1 - tx) + s[y0 * bw + x1] * tx) * (1 - ty) + (s[y1 * bw + x0] * (1 - tx) + s[y1 * bw + x1] * tx) * ty;
        const o = Math.min(255, Math.max(0, (g[j] / l - .35) / .6 * 255)); p[j * 4] = p[j * 4 + 1] = p[j * 4 + 2] = o; p[j * 4 + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    return c;
  }

  /* el dato que sale en al menos dos lecturas; si dos datos distintos compiten parejo, ninguno */
  function acuerdo(P) {
    const n = {}, tot = {};
    P.forEach(L => { new Set(L).forEach(x => n[x] = (n[x] || 0) + 1); L.forEach(x => tot[x] = (tot[x] || 0) + 1); });
    const c = Object.keys(n).filter(x => n[x] >= 2).sort((a, b) => tot[b] - tot[a]);
    return !c.length || (c[1] && tot[c[0]] < 2 * tot[c[1]]) ? '' : c[0];
  }
  const fechaOk = s => { const [d, m, y] = s.split('/').map(Number), t = new Date(y, m - 1, d); return t.getDate() === d && t.getMonth() === m - 1 && y > 2015 && t <= Date.now() + 864e5 ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : ''; };
  /* reconoce cada dato por su forma impresa en el pedimento */
  function campos(texto) {
    const t = texto.replace(/[|\[\]{}]/g, ' '), todos = r => [...t.matchAll(r)].map(m => m[1]);
    const caja = todos(/(?<![\w.\/:,-])(\d{5,6})(?![\w.\/:,-])/g).filter(x => x !== '189866' && !/^01?240$/.test(x));
    const ped = todos(/(?<!\d)(\d{2} ?\d{3} ?\d{7})(?!\d)/g).map(x => x.replace(/ /g, '').replace(/^(\d\d)(\d{3})/, '$1 $2 '));
    return {
      caja, ped,
      fecha: todos(/(?<!\d)(\d{2}\/\d{2}\/20\d{2})(?!\d)/g).concat(todos(/(?<!\d)(20\d{2}-\d{2}-\d{2})(?!\d)/g).map(x => x.split('-').reverse().join('/'))).map(fechaOk).filter(Boolean),
      placas: todos(/(?<![\w(])(\d{6}[S5$]T|E\d{6})(?!\w)/g).map(x => x.replace(/[5$]T$/, 'ST'))
    };
  }

  async function codigo(img) {
    for (const [lado, luz] of [[2400, 0], [2400, 1], [3200, 0], [1700, 1]]) {
      const c = lienzo(img, lado, 0); if (luz) parejo(c);
      const r = await ZXingWASM.readBarcodes(c.getContext('2d').getImageData(0, 0, c.width, c.height), { formats: ['PDF417'], tryHarder: true, tryRotate: true, maxNumberOfSymbols: 1 });
      const m = r.length && /^(\d{2})\D(\d{3})\D(\d{7})\b/.exec(r[0].text);
      if (m) return `${m[1]} ${m[2]} ${m[3]}`;
    }
    return '';
  }

  const PALABRAS = /PEDIMENTO|REMOLQUES|TRANSPORT|Placas|Denominaci|Fracci|Domicilio/gi;
  async function leer(img) {
    const w = await preparar(), barras = await codigo(img).catch(() => '');
    const pasa = async (lado, giro, luz) => { const c = lienzo(img, lado, giro); if (luz) parejo(c); return (await w.recognize(c, { rotateAuto: true })).data.text; };
    let giro = 0, uno = '', mejor = 0;
    for (const g of [0, 90, 270, 180]) {
      const t = await pasa(2400, g, true), n = (t.match(PALABRAS) || []).length;
      if (n > mejor) { mejor = n; uno = t; giro = g; }
      if (n >= 3) break;
    }
    const T = [uno], out = {};
    if (mejor) for (const [lado, luz] of [[3000, true], [2000, false]]) T.push(await pasa(lado, giro, luz));
    const L = T.map(campos);
    for (const k of ['caja', 'ped', 'fecha', 'placas']) out[k] = acuerdo(L.map(x => x[k]));
    const impreso = out.ped;
    if (barras) out.ped = barras;
    return { ...out, barras, difiere: !!(barras && impreso && impreso !== barras), textos: T };
  }
  /* texto de cualquier hoja (factura, confirmación, BOL, AVC): dos lecturas distintas para comparar */
  async function textos(img) {
    const w = await preparar(), T = [];
    for (const [lado, luz] of [[2400, true], [3000, false]]) { const c = lienzo(img, lado, 0); if (luz) parejo(c); T.push((await w.recognize(c, { rotateAuto: true })).data.text); }
    return T;
  }
  return { leer, campos, textos, acuerdo };
})();
