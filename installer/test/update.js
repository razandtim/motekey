// Lets an old installer update itself to the one just built, on Windows. node update.js <folder of 0.9> <folder of the new one>
const {chromium} = require('playwright-core'), {spawn, execSync} = require('child_process'), fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
const [old, give] = process.argv.slice(2).map(p => path.resolve(p));
const wait = ms => new Promise(f => setTimeout(f, ms));
const must = (ok, what) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) process.exitCode = 1; };
const zip = path.resolve('motekey-installer.zip');
execSync(`powershell -NoProfile -Command "Compress-Archive '${give}/*' '${zip}' -Force"`);
let digest = '0'.repeat(64);
http.createServer((q, a) => q.url === '/releases' ? a.end(JSON.stringify([{tag_name: 'v1.1', published_at: '2026-12-29T00:00:00Z', prerelease: false, body: '', assets: [{name: 'motekey-installer.zip', label: 'motekey installer 1.1', browser_download_url: 'http://127.0.0.1:8099/motekey-installer.zip', digest: 'sha256:' + digest}]}])) : a.end(fs.readFileSync(zip))).listen(8099, '127.0.0.1');
const page = async version => {
  for (let i = 0; i < 60; i++, await wait(500)) {
    const b = await chromium.connectOverCDP('http://127.0.0.1:9222').catch(() => null); if (!b) continue;
    const p = b.contexts().flatMap(c => c.pages()).find(p => p.url().includes('installer.motekey'));
    if (p && await p.waitForFunction(v => document.getElementById('ver').textContent === v, version, {timeout: 5000}).then(() => true, () => false)) return p;
    await b.close().catch(() => {});
  }
  throw new Error('no window with installer ' + version);
};
const names = () => fs.readdirSync(old).sort().join(' '), before = names();
const same = () => fs.readdirSync(give).every(f => fs.readFileSync(path.join(give, f)).equals(fs.readFileSync(path.join(old, f))));
(async () => {
  spawn(path.join(old, 'motekey-installer.exe'), []);
  let p = await page('0.9');
  await p.click('text=Update the installer', {timeout: 20000}); await p.waitForFunction(() => /MK-81/.test(document.getElementById('news').textContent), null, {timeout: 20000});
  must(names() === before && !same(), 'a download that is not the one GitHub describes changes nothing');
  digest = crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex');
  await p.click('#upd'); await p.click('text=Update now'); const t = Date.now();
  p = await page('1.1'); must(true, 'the new installer opened by itself after ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
  must(await p.locator('#news').textContent() === 'Updated. You now have installer 1.1.', 'it says so'); must(same(), 'every file is the new one');
  for (let i = 0; i < 20 && names() !== before; i++) await wait(500); must(names() === before, 'nothing of the old one is left: ' + names());
  must(execSync('tasklist').toString().split('motekey-installer').length === 2, 'only one installer is open');
  await p.evaluate(() => chrome.webview.postMessage({id: 0, op: 'close'})); await wait(4000);
  must(!/motekey-installer/.test(execSync('tasklist').toString()), 'and it closes'); process.exit();
})().catch(e => { console.log('FAIL ', e.message); process.exit(1); });
