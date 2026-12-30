// Drives the real window on Windows: Google's real adb first, then the pretend TV. node window.js <exe> <folder of the fake adb>
const {chromium} = require('playwright-core'), {spawn, execSync} = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [exe, fake] = process.argv.slice(2).map(p => path.resolve(p));
const wait = ms => new Promise(f => setTimeout(f, ms));
const must = (ok, what) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) process.exitCode = 1; };
const key = path.join(os.homedir(), '.android', 'adbkey');
const shot = name => execSync(`powershell -NoProfile -Command "Add-Type -A System.Windows.Forms,System.Drawing;$s=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$b=New-Object Drawing.Bitmap $s.Width,$s.Height;[Drawing.Graphics]::FromImage($b).CopyFromScreen(0,0,0,0,$b.Size);$b.Save('${name}.png')"`);
(async () => {
  console.log('adb key before:', fs.existsSync(key));
  const app = spawn(exe, []);
  let closed = false; app.on('exit', c => { closed = true; console.log('closed with', c); }); app.on('error', e => console.log('did not start:', e.message));
  let b; for (let i = 0; i < 40 && !b; i++) { await wait(500); b = await chromium.connectOverCDP('http://127.0.0.1:9222').catch(() => null); }
  if (!b) {
    shot('no-window');
    console.log(execSync(`powershell -NoProfile -Command "Get-Process motekey*,msedgewebview2 -EA 0 | Format-Table Id,ProcessName,MainWindowTitle -Auto | Out-String -Width 200; Get-CimInstance Win32_Process -Filter \\"name='msedgewebview2.exe'\\" | Select -First 1 -Expand CommandLine; Get-NetTCPConnection -LocalPort 9222 -EA 0 | Out-String; Get-WinEvent -LogName Application -MaxEvents 8 | Format-List ProviderName,Message | Out-String -Width 300"`).toString());
    throw new Error('no window');
  }
  let p; for (let i = 0; i < 40 && !p; i++) { p = b.contexts().flatMap(c => c.pages()).find(p => p.url().includes('installer.motekey')); await wait(250); }
  if (!p) throw new Error('the window has no page');
  p.on('pageerror', e => must(false, 'page error: ' + e.message));
  const h1 = t => p.waitForFunction(t => document.querySelector('#t h1').textContent === t, t, {timeout: 60000});
  await h1('Put motekey on your TV'); await wait(2500); shot('1-start');
  console.log('window', await p.evaluate(() => innerWidth + 'x' + innerHeight + ' at ' + devicePixelRatio), '| needs', await p.evaluate(() => document.documentElement.scrollHeight));
  must(await p.evaluate(() => innerWidth >= 1036 && innerHeight >= 597), 'the window grows with the text size');
  must(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'no scroll bar at ' + await p.evaluate(() => devicePixelRatio * 100) + '%');
  must(await p.locator('#ver').textContent() === '1.1', 'installer version'); await p.waitForFunction(() => document.getElementById('app').textContent, null, {timeout: 20000}); console.log('motekey', await p.locator('#app').textContent());
  await p.click('#logo'); await p.click('#upd'); await p.waitForFunction(() => !['', 'Checking'].includes(document.getElementById('news').textContent));
  must(/motekey is \d|is here/.test(await p.locator('#news').textContent()), 'Updates: ' + await p.locator('#news').textContent());
  await p.locator('.ver').last().click(); await p.waitForSelector('#all article'); must(await p.locator('#all article').count() >= 3, 'the list of all versions'); await wait(700); shot('1b-versions');
  await p.click('#unlog'); await p.locator('.ver').first().click(); await p.waitForFunction(() => /Installer 1\.1/.test(document.getElementById('all').textContent)); must(true, "the installer's own list"); await wait(600); shot('1d-installer');
  await p.click('#unlog'); await p.click('#back'); await wait(500);
  await p.click('#logo'); await p.locator('.ver').last().click(); await p.getByRole('button', {name: 'Install 1.0', exact: true}).click(); await h1('Put motekey 1.0 on your TV'); must(true, 'an older version can be chosen'); await wait(600); shot('1c-older');
  await p.click('text=Use the newest instead'); await h1('Put motekey on your TV'); await wait(300);
  await p.click('text=Start'); await p.click('text=Done');
  await p.waitForFunction(() => /Looking/.test(document.getElementById('w').textContent) || document.querySelector('.tag'), null, {timeout: 60000});
  must(await p.locator('.tag').count() === 0, "Google's tools are here and their server runs"); shot('2-looking');
  const dir = path.join(os.tmpdir(), 'motekey-installer-' + app.pid), tools = path.join(dir, 'tv', 'platform-tools');
  console.log(execSync(`"${path.join(tools, 'adb.exe')}" version`).toString().split('\n')[1]); console.log('adb key while open:', fs.existsSync(key));
  await p.click('#nowd'); await h1('Use USB debugging instead'); must(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'no scroll bar on the USB debugging page');
  await p.fill('#ip', 'tv'); await p.click('text=Connect'); await p.waitForFunction(() => document.getElementById('no').textContent); must(true, 'a wrong address is refused there too'); shot('2a-usb'); await p.click('#prev'); await h1('Turn on Wireless debugging');
  await p.click('text=Type the address instead', {timeout: 60000}); await p.fill('#ip', 'tv'); await p.fill('#tvport', '1'); await p.click('text=Connect');
  await p.waitForFunction(() => document.getElementById('no').textContent); must(true, 'a wrong address is refused');
  execSync('taskkill /F /IM adb.exe'); await wait(1000); fs.cpSync(fake, tools, {recursive: true}); fs.writeFileSync(path.join(tools, 'scenario.txt'), 'two TVs');
  await p.fill('#ip', '192.168.0.24'); await p.fill('#tvport', '37045'); await p.click('text=Connect'); await h1('Type the code from your TV');
  must(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'no scroll bar on the code page');
  await p.click('#prev'); must(await p.inputValue('#ip') === '192.168.0.24', 'Back keeps the address'); await p.click('text=Connect'); await h1('Type the code from your TV');
  await p.fill('#pairport', '41235'); await p.click('#prev'); await p.click('#prev'); await p.click('text=Done');
  await p.waitForSelector('text=Found 2 TVs'); must(true, 'both TVs are found'); shot('2b-two'); await p.click('#a .go'); await h1('Type the code from your TV'); shot('3-code'); await p.fill('#pairing', '482913');
  await p.waitForSelector('text=Installing on 55C6K'); must(true, 'says which TV it installs on');
  let on = true; await h1('motekey is on your TV').catch(async () => { on = false; shot('stuck'); must(false, 'stopped at: ' + await p.locator('main').innerText()); }); must(on, 'installed on the pretend TV'); shot('4-installed');
  await p.click('text=Turn them off'); await h1('All done'); must(true, 'turned off'); await p.click('#a .go');
  for (let i = 0; i < 40 && !closed; i++) await wait(250);
  must(closed, 'the window closes'); const left = fs.existsSync(dir) ? fs.readdirSync(dir, {recursive: true}) : null; must(!left, 'its folder is gone' + (left ? ', but it holds ' + left.slice(0, 20) : '')); must(!fs.existsSync(path.dirname(key)) || fs.readdirSync(path.dirname(key)).length > 0 && !fs.existsSync(key), 'nothing of ours in .android: ' + (fs.existsSync(path.dirname(key)) ? fs.readdirSync(path.dirname(key)) : 'gone'));
  must(!/adb\.exe/.test(execSync('tasklist').toString()), 'no adb is left running'); process.exit();
})().catch(e => { console.log('FAIL ', e.message); try { shot('error'); } catch {} process.exit(1); });
