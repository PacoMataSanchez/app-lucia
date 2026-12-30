// Prueba la versión compilada en un navegador real: pintar, deshacer, guardar, dedos, perfiles, tamaños y sin conexión.
// Uso: npm run build && npm run e2e. Con ENGINE=webkit prueba solo el iPhone 13, con el motor de Safari.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
import { preview } from 'vite';

const out = 'e2e/salida'; mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'error' }), url = 'http://localhost:4199/';
const safari = process.env.ENGINE === 'webkit', browser = await (safari ? webkit : chromium).launch({ executablePath: (!safari && process.env.CHROME_PATH) || undefined });
const errors = [];
const page = async o => { const c = await browser.newContext({ viewport: { width: 1180, height: 820 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); return [c, p]; };
const painted = p => p.evaluate(() => { const d = document.querySelector('#paint').getContext('2d').getImageData(0, 0, 1400, 1050).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
const print = p => p.evaluate(() => { const d = document.querySelector('#paint').getContext('2d').getImageData(0, 0, 1400, 1050).data; let h = 7; for (const v of d) h = (h * 31 + v) | 0; return h; });
// Píxeles ya multiplicados por su transparencia: lo que se ve. Al guardar en PNG, los bordes suaves pueden variar en un nivel de redondeo.
const pixels = async p => Buffer.from(await p.evaluate(() => { const d = document.querySelector('#paint').getContext('2d').getImageData(0, 0, 1400, 1050).data, o = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) o[i + k] = Math.round(d[i + k] * d[i + 3] / 255); o[i + 3] = d[i + 3]; } let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(s); }), 'base64');
const at = async (p, x, y) => { const r = await p.locator('#paper').boundingBox(); return [r.x + x * r.width / 1400, r.y + y * r.height / 1050]; };
const drag = async (p, a, b) => { await p.mouse.move(...await at(p, ...a)); await p.mouse.down(); await p.mouse.move(...await at(p, ...b), { steps: 12 }); await p.mouse.up(); };
const enter = async (p, name, age) => { await p.fill('#nm', name); await p.click(`.ages [data-n="${age}"]`); await p.click('text=A pintar'); };
const openSheet = async (p, s) => { await p.click(`.sheet[data-s="${s}"]:not([data-w])`); await p.waitForSelector('#edit'); await p.waitForFunction(() => { const d = document.querySelector('#lines').getContext('2d').getImageData(0, 0, 1400, 1050).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; }); };

const tests = {
  async 'pinta, deshace, guarda y sigue sin conexión'() {
    const [c, p] = await page(); await enter(p, 'Luna', 8); await openSheet(p, 'gato');
    await p.click('[data-t=cubo]'); await p.click('#pal [data-c="#7a5cff"]'); await p.mouse.click(...await at(p, 60, 60)); assert(await painted(p) > 200000, 'el relleno pinta el fondo');
    for (const t of ['lapiz', 'cera', 'rotulador', 'pincel', 'spray', 'brillo', 'neon', 'arcoiris', 'patron']) {
      await p.click(`[data-t=${t}]`); await p.click('#pal [data-c="#ff8a3d"]'); const n = await print(p); await drag(p, [520, 340], [860, 360]); assert.notEqual(await print(p), n, `${t} pinta`);
      await p.click('#undo'); assert.equal(await print(p), n, `${t} se deshace`); await p.click('#redo');
    }
    const n = await painted(p); await p.click('[data-t=goma]'); await drag(p, [520, 340], [860, 360]); assert(await painted(p) < n, 'la goma borra');
    await p.click('#undo'); await p.click('[data-t=gota]'); await p.mouse.click(...await at(p, 60, 60)); assert.equal(await p.getAttribute('#pal [data-c="#7a5cff"]', 'aria-pressed'), 'true', 'copia el color');
    await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/tablet.png` }); const before = await painted(p);
    await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.reload(); await p.click('.kid'); await p.click('.sheet[data-w]');
    await p.waitForFunction(k => { const d = document.querySelector('#paint')?.getContext('2d').getImageData(0, 0, 1400, 1050).data; let m = 0; if (d) for (let i = 3; i < d.length; i += 4) if (d[i]) m++; return m === k; }, before);
    await drag(p, [100, 700], [180, 760]); await p.click('#back'); assert.equal(await p.locator('.sheet[data-w]').count(), 1, 'sigue el mismo dibujo'); await p.screenshot({ path: `${out}/inicio.png` }); await c.close();
  },
  async 'el pellizco hace zoom y no pinta'() {
    const [c, p] = await page({ hasTouch: true }); await enter(p, 'Sol', 8); await openSheet(p, 'gato'); const cdp = await c.newCDPSession(p);
    const t = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) }), tr = () => p.evaluate(() => document.querySelector('#paper').style.transform), a = await tr();
    await t('touchStart', [[400, 400]]); await t('touchMove', [[406, 402]]); await t('touchStart', [[400, 400], [500, 400]]); await t('touchMove', [[340, 400], [570, 410]]); await t('touchEnd', []);
    assert.notEqual(await tr(), a); assert.equal(await painted(p), 0); await t('touchStart', [[400, 400], [600, 400]]); await t('touchMove', [[490, 400], [510, 400]]); await t('touchEnd', []); assert.equal(await tr(), a, 'al alejar vuelve a encajar'); assert.equal(await p.locator('#zoom').count(), 0); await t('touchStart', [[300, 400]]); await t('touchMove', [[420, 470]]); await t('touchEnd', []); assert(await painted(p) > 0, 'un dedo pinta'); await c.close();
  },
  async 'la edad ajusta la app sin quitar nada'() {
    const [c, p] = await page(); await enter(p, 'Pau', 4); assert.equal(await p.locator('.sheet').count(), 55); await openSheet(p, 'dino'); assert.equal(await p.locator('#tray button').count(), 8);
    await p.click('[data-t=mas]'); assert.equal(await p.locator('#tray button').count(), 13); await p.click('#back'); await p.click('#toWho'); await p.click('#adult');
    const [a, b] = (await p.textContent('#gate label')).match(/\d+/g); await p.fill('#gateA', '1'); await p.click('#gate .btn:not(.alt)'); assert(await p.isVisible('text=No es correcto'));
    await p.fill('#gateA', String(a * b)); await p.click('#gate .btn:not(.alt)'); await p.selectOption('#adList select', '11'); await p.click('#adX'); assert.match(await p.textContent('.kid'), /11 años/); await c.close();
  },
  async 'cabe en móvil y tablet'() {
    for (const [w, h] of [[360, 740], [844, 390], [820, 1180]]) { const [c, p] = await page({ viewport: { width: w, height: h } }); await enter(p, 'Mar', 8); await openSheet(p, 'hada'); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); const r = await p.locator('#paper').boundingBox(); assert(r.width > 250, `papel de ${Math.round(r.width)} px a ${w}x${h}`); await p.screenshot({ path: `${out}/${w}x${h}.png` }); await c.close(); }
  }
  ,
  async 'la pantalla no se amplía'() {
    const { defaultBrowserType: _, ...phone } = devices['iPhone 13'], [c, p] = await page(phone);
    // Safari no respeta el límite de la etiqueta viewport: se quita aquí para comprobar que basta con el CSS.
    await p.route('**/', async r => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/,maximum-scale=1|,user-scalable=no/g, '') }); }); await p.evaluate(async () => { for (const s of await navigator.serviceWorker.getRegistrations()) await s.unregister(); }); await p.reload(); assert(!(await p.getAttribute('meta[name=viewport]', 'content')).includes('maximum'));
    const cdp = await c.newCDPSession(p), scale = () => p.evaluate(() => visualViewport.scale);
    const touch = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l }), two = g => [{ x: 190 - g, y: 300, id: 0 }, { x: 190 + g, y: 300, id: 1 }];
    const pinch = async where => { await touch('touchStart', two(30)); for (let k = 1; k <= 12; k++) { await touch('touchMove', two(30 + k * 10)); await p.waitForTimeout(16); } await touch('touchEnd', []); await p.waitForTimeout(200); assert.equal(await scale(), 1, `pellizco en ${where}`); };
    await pinch('perfiles'); await enter(p, 'Noa', 8); await p.waitForSelector('.sheet'); await pinch('inicio'); const y = () => p.evaluate(() => document.querySelector('#list').scrollTop);
    await touch('touchStart', [{ x: 190, y: 500 }]); for (let k = 1; k <= 10; k++) { await touch('touchMove', [{ x: 190, y: 500 - k * 25 }]); await p.waitForTimeout(16); } await touch('touchEnd', []); await p.waitForTimeout(300); assert(await y() > 50, `la lista se desplaza (${await y()})`); await p.evaluate(() => { document.querySelector('#list').scrollTop = 0; });
    await openSheet(p, 'gato'); await pinch('el dibujo'); await c.close();
  },
  async 'iPhone 13: pinta con el dedo, guarda y cabe girado'() {
    const { defaultBrowserType: _, ...phone } = devices['iPhone 13'], [c, p] = await page(phone); await enter(p, 'Iris', 8); await openSheet(p, 'gato');
    const tap = async (x, y) => p.touchscreen.tap(...await at(p, x, y));
    await p.tap('[data-t=cubo]'); await tap(60, 60); assert(await painted(p) > 200000, 'el relleno pinta el fondo'); await p.tap('[data-t=rotulador]');
    const n = await print(p); await drag(p, [520, 340], [860, 360]); assert.notEqual(await print(p), n, 'el rotulador pinta'); await p.waitForTimeout(1500); const before = await pixels(p);
    assert(await p.evaluate(() => { const l = [...document.querySelectorAll('#side .sw button')].map(b => b.getBoundingClientRect()); return l.every((r, i) => !i || r.left >= l[i - 1].right - 1); }), 'los colores no se tapan');
    await p.screenshot({ path: `${out}/iphone.png` }); await p.reload(); await p.tap('.kid'); await p.tap('.sheet[data-w]'); await p.waitForSelector('#edit'); await p.waitForTimeout(800); const after = await pixels(p); let max = 0, count = 0; for (let i = 0; i < before.length; i++) { const d = Math.abs(before[i] - after[i]); if (d) count++; if (d > max) max = d; } assert(max <= 2, `el dibujo guardado cambia: ${count} valores, hasta ${max} niveles`); console.log(`  guardado: ${count} valores distintos, máximo ${max}`);
    for (const [w, h, min] of [[750, 342, 290], [844, 390, 330], [667, 331, 230]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const r = await p.locator('#paper').boundingBox(); assert(r.height > min && r.y >= 0 && r.y + r.height <= h, `papel de ${Math.round(r.height)} px de alto a ${w}x${h}`);
      for (const sel of ['#back', '#undo', '#clear', '#save', '#sz', '#now']) { const q = await p.locator(sel).boundingBox(); assert(q && q.x >= 0 && q.y >= 0 && q.x + q.width <= w + 1 && q.y + q.height <= h + 1, `${sel} a la vista a ${w}x${h}`); }
    }
    const turned = await pixels(p); assert(turned.every((v, i) => Math.abs(v - before[i]) <= 2), 'girar no cambia el dibujo');
    const m = await print(p); await drag(p, [300, 800], [420, 860]); assert.notEqual(await print(p), m, 'girado también pinta');
    await p.tap('[data-t=copiar], [data-t=gota]'); assert.equal(await p.getAttribute('[data-t=gota]', 'aria-pressed'), 'true', 'la última herramienta se alcanza'); await p.tap('[data-t=rotulador]');
    await p.tap('#now'); assert(await p.evaluate(() => { const d = document.querySelector('dialog'); return d.scrollHeight <= d.clientHeight + 1; }), 'el selector de color cabe sin desplazar'); await p.tap('text=Usar este color'); await p.setViewportSize({ width: 750, height: 342 }); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.screenshot({ path: `${out}/iphone-girado.png` }); await c.close();
  }
};
let failed = 0;
await Promise.all(Object.entries(tests).filter(([n]) => (!process.env.SOLO || n.includes(process.env.SOLO)) && (!safari || n.startsWith('iPhone'))).map(async ([n, f]) => { try { await f(); console.log('✓', n); } catch (e) { failed++; console.error('✗', n, '\n ', e.message); } }));
if (errors.length) { failed++; console.error('Errores en la página:', errors); }
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
