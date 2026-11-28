// Tira prints fixos do jogo para comparar o visual (menu e largada).
// Uso: node testes/visual/prints.js <qualidade 0-3> <pasta-saida> [ceu]
const { chromium } = require('playwright');
const path = require('path');
const [q = '2', saida = 'prints', ceu = 'tarde'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.addInitScript(([q, ceu]) => {
    localStorage.setItem('tracado-v1', JSON.stringify({ opt: { quality: +q, sky: ceu, blur: false } }));
  }, [q, ceu]);
  await p.goto('file://' + path.resolve(__dirname, '../../index.html'));
  await p.waitForTimeout(7000);
  require('fs').mkdirSync(saida, { recursive: true });
  await p.screenshot({ path: `${saida}/menu.png` });
  const clica = async t => {
    const ok = await p.evaluate(t => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && (b.innerText || '').trim().startsWith(t)); if (b) b.click(); return !!b; }, t);
    if (!ok) erros.push('botao nao achado: ' + t);
    await p.waitForTimeout(2000);
  };
  await clica('Corrida rápida'); await clica('Corrida'); await clica('Largar');
  await p.waitForTimeout(9000);
  await p.screenshot({ path: `${saida}/largada.png` });
  console.log(erros.length ? 'ERROS:\n' + erros.join('\n') : 'sem erros');
  await b.close();
})();
