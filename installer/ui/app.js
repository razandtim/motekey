{
const C=['#ff6b6b','#ffd166','#06d6a0','#4cc9f0','#b388ff','#ff9f43'],$=i=>document.getElementById(i);
/* code, what goes wrong, title, fix, what to show if the TV said nothing. First digit = the circle that failed.
   The same list is in INSTALLER-ERRORS.md. */
const ERR=[["MK-11", "The TV was not found", "We can't find your TV", "Check that the TV and this PC are on the same Wi-Fi and that Wireless debugging is still on.", "adb: no device found"],
["MK-12", "The code is wrong", "That code did not work", "Check the TV: it shows a new code each time you open that page.", "adb: Failed: Wrong password or connection was dropped"],
["MK-13", "The connection is lost", "We lost the TV", "Check that the TV is on and that Wireless debugging or USB debugging is still on, then try again.", "adb: device offline"],
["MK-14", "The TV does not let this PC in", "The TV did not let us in", 'Try again and look at the TV. When it asks "Allow USB debugging?", choose Allow. If it does not ask, turn USB debugging off and on.', "adb: device unauthorized"],
["MK-21", "Google's tools do not download", "Google's tools did not download", "Check that this PC is online. A work network, VPN or antivirus can also block the download.", "HTTP error 403"],
["MK-22", "motekey does not download", "motekey did not download", "Check that this PC is online and that you can open github.com, then try again.", "HTTP error 503"],
["MK-23", "The download is damaged", "The download is damaged", "The file does not match the original, so it was not installed. Try again to download it once more.", "checksum does not match"],
["MK-31", "The TV is full", "Your TV is out of space", "Uninstall an app you no longer use on the TV, then try again.", "INSTALL_FAILED_INSUFFICIENT_STORAGE"],
["MK-32", "The TV refuses the install", "The TV blocked motekey", "Try again and look at the TV. If it says Unsafe app blocked, press More details, then Install anyway. Do not turn off Play Protect. If there is no Install anyway, send us the details.", "INSTALL_FAILED_VERIFICATION_FAILURE"],
["MK-33", "Another motekey is on the TV", "Another motekey is in the way", "The TV has a motekey from a different source. Uninstall it on the TV, then try again. Your button choices will be lost.", "INSTALL_FAILED_UPDATE_INCOMPATIBLE"],
["MK-39", "The install fails another way", "The TV did not install motekey", "Restart the TV, turn debugging on again and try once more.", "INSTALL_FAILED_INTERNAL_ERROR"],
["MK-41", "The TV blocks auto-start", "motekey can't start by itself", "motekey is installed, but the TV did not let it start by itself, so your buttons won't change yet. Restart the TV and try again.", "AUTO_START: ignore"],
["MK-51", "motekey does not turn on", "motekey did not turn on", "It is installed. On the TV, open motekey, press OK on \"motekey is off\" and turn it on there.", "service not bound"],
["MK-61", "motekey does not open", "motekey is on, but did not open", "Your install is fine. Open motekey from the apps on your TV.", "am start: error"],
["MK-71", "Developer options stay on", "The TV kept them on", "motekey is installed and works. On the TV, open Settings, System, Developer options and turn off the switch at the top. That turns off debugging too.", "settings: permission denied"],
["MK-81", "The installer does not update", "The installer did not update", "Nothing was changed. Try again, or download the new installer from GitHub.", "checksum does not match"],
["MK-99", "Something unexpected", "Something unexpected happened", "Close the installer, open it again and try once more. If it comes back, send us the details.", "unexpected error"]];
const err=c=>ERR.find(e=>e[0]===c);
const STEPS=['Connect to the TV','Get motekey','Install it','Let it start by itself','Turn it on','Open it'];
/* The window in Program.cs does the work. host('step',{n:0}) answers {code,said} when something failed. In the preview, demo.js answers. */
const waiting={};let calls=0;
const host=window.demo||((op,args={})=>new Promise(done=>{const id=++calls;waiting[id]=done;chrome.webview.postMessage({id,op,...args})}));
if(!window.demo){document.documentElement.className='app';chrome.webview.addEventListener('message',e=>{waiting[e.data.id](e.data);delete waiting[e.data.id]})}
let info={version:'',app:'',tv:'',pc:''},said='',step=0,run=0,timers=[],code='',from=0,off='',byHand=false,usb=false,old='';
const after=(ms,f)=>timers.push(setTimeout(f,ms)),every=(ms,f)=>timers.push(setInterval(f,ms));
const tv=h=>`<div class="tv">${h}</div><div class="stand"></div>`;
const set=(path,name,rows)=>tv(`<div class="set"><div><small>${path}</small>${name}</div><div>${rows}</div></div>`);
const row=(t,s,on,x='')=>`<div class="r${on?' on':''}"><span>${t}${s?`<em>${s}</em>`:''}${x}</span></div>`;
const swr=(t,on,y)=>`<div class="r${on?' on':''}"><span>${t}</span><span class="sw${y?' y':''}"></span></div>`;
const checks=()=>`<div class="dots">${STEPS.map((s,i)=>`<div style="--c:${C[i]}"><i><svg viewBox="0 0 34 34"><path d="M7 18l7 7 13-15"/></svg></i>${s}</div>`).join('')}</div>`;
const wait=t=>`<div class="wait" id="w">${[0,1,2].map(i=>`<i style="--c:${C[i+3]};--d:${i*.2}s"></i>`).join('')}${t}</div>`;
const looking='Keep the code open on the TV while you type.';
const S=[
{t:`<h1>Put motekey on your TV</h1><p>This installs motekey and turns it on. You only follow a few steps on the TV.</p><p>Your TV and this PC need to be on the <b>same Wi-Fi</b>.</p><p class="small">It also downloads <b>adb</b>, Google's Android tool. If Windows asks about it, choose <b>Allow</b>. By continuing you accept <a style="color:#fff" target="_blank" rel="noopener" href="https://developer.android.com/tools/releases/platform-tools">Google's terms</a>.</p>`,
 a:[['Start',()=>{host('prepare');go(1)}]],p:()=>tv(`<div class="home"><img src="logo.svg" alt=""></div>`),
 on(){offer();if(!old)return;$('t').querySelector('h1').textContent=`Put motekey ${named(old)} on your TV`;$('t').querySelector('p').outerHTML=info.app&&newer(old,info.app)?'<p>This is a <b>beta version</b>, for testing before everyone gets it.</p>':'<p>This is an older version. If your TV has a newer one, it is removed first, <b>together with your button choices</b>.</p>';
  acts([['Start',()=>{host('prepare');go(1)}],['Use the newest instead',()=>use('')]])}},
{t:`<h1>Unlock the developer menu</h1><ol><li><span>On the TV, open <b>Settings</b>, then <b>System</b>, then <b>About</b>.</span></li><li><span>Go down to <b>Android TV OS build</b> and press <b>OK 7 times</b>.</span></li></ol>`,
 a:[['Done',()=>go(2)],['It is already unlocked',()=>go(2)]],
 p:()=>set('System','About',row('Device name','Living room TV')+row('Restart')+row('Android TV OS build','',1,`<span class="cnt">${'<i></i>'.repeat(7)}</span>`)),
 on(){let n=0;every(450,()=>{n=(n+1)%11;document.querySelectorAll('.cnt i').forEach((e,i)=>e.classList.toggle('y',i<n))})}},
{t:`<h1>Turn on Wireless debugging</h1><ol><li><span>Go back to <b>System</b> and open <b>Developer options</b>.</span></li><li><span>Turn on <b>Wireless debugging</b>. If the TV asks, choose <b>Allow</b>.</span></li></ol><p class="small"><button class="link" id="nowd" style="padding:0;text-decoration:underline;text-underline-offset:3px">My TV has no Wireless debugging</button></p>`,
 a:[],p:()=>set('System','Developer options',swr('Stay awake')+swr('USB debugging')+swr('Wireless debugging',1)),
 async on(mine){byHand=usb=false;$('nowd').onclick=()=>viaUsb();$('t').insertAdjacentHTML('beforeend',wait("Getting Google's tools"));
  after(1500,()=>document.querySelector('.on .sw').classList.add('y'));
  let r=await host('prepare');if(mine!==run)return;if(r.code)return fail(r);
  $('w').lastChild.textContent='Looking for your TV';after(12000,()=>acts([['Type the address instead',()=>lost()]]));
  r=await host('find');if(mine!==run)return;if(r.code==='MK-11')return lost(r);if(r.code)return fail(r);
  // it may be another TV in the house, so nobody is moved on before theirs is ready
  $('w').innerHTML='<i class="ok"></i><span></span>';$('w').lastChild.textContent=`Found ${r.found>1?r.found+' TVs':'a TV'}. Continue once yours has Wireless debugging on.`;
  acts([['Continue',()=>go(3)],['Type the address instead',()=>lost()]])}},
{t:`<h1>Type the code from your TV</h1><ol><li><span>On the TV you want, open <b>Wireless debugging</b>.</span></li><li><span>Choose <b>Pair device with pairing code</b>.</span></li></ol><div class="code" id="c">${C.map(c=>`<b style="--c:${c}"></b>`).join('')}<input id="pairing" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Six digit code from the TV"></div><p class="small" id="m">${looking}</p>`,
 a:[],p:()=>set('Wireless debugging','Pair with device',`<div class="r"><span>Wi-Fi pairing code<div class="big">482 913</div><em>IP address and port</em>192.168.0.24:41235</span></div>`),
 on(mine){code='';paint();const i=$('pairing');let busy=false;
  const tell=(t,warn)=>{$('m').className='small'+(warn?' warn':'');$('m').textContent=t};
  const pair=async()=>{const p=$('pairport')&&$('pairport').value.trim();if(busy||code.length<6)return;if(byHand&&!p)return $('pairport').focus();
   busy=i.disabled=true;tell('Pairing with your TV');const r=await host('pair',{code,port:p||''});if(mine!==run)return;busy=i.disabled=false;
   if(!r.code)return go(4);if(r.code==='MK-11')return lost(r);if(r.code!=='MK-12')return fail(r);
   i.value=code='';paint();tell(`${err('MK-12')[2]}. ${err('MK-12')[3]} (MK-12)`,1);i.focus()};
  if(byHand){$('c').insertAdjacentHTML('afterend','<div class="f"><label>Port under the code<input id="pairport" inputmode="numeric" placeholder="41235" autocomplete="off" maxlength="5"></label></div>');acts([['Pair',pair]])}
  i.focus({preventScroll:true});i.oninput=()=>{i.value=code=i.value.replace(/\D/g,'').slice(0,6);if(code)tell(looking);paint();if(code.length===6&&!byHand)pair()}}},
{t:`<h1>Installing motekey</h1><p id="s">Look at your TV now, it may ask you something.</p><p>If the TV says <b>Unsafe app blocked</b>, press <b>More details</b>, then <b>Install anyway</b>.</p><p class="small">For any other question, choose <b>Allow</b>.</p>`,a:[],p:checks,
 async on(mine){const d=[...document.querySelectorAll('.dots div')],first=from;from=0;if(usb&&!first)$('s').innerHTML='The TV now asks <b>Allow USB debugging?</b> Choose <b>Allow</b>.';
  for(let i=first;i<=6;i++){d.forEach((e,k)=>{e.classList.toggle('y',k<i);e.classList.toggle('now',k===i)});if(i===6)break;
   const[r]=await Promise.all([host('step',{n:i}),new Promise(f=>setTimeout(f,500))]);if(mine!==run)return;
   if(r.app)about({app:r.app});if(r.tv){info.tv=r.tv;$('s').textContent=`Installing on ${r.tv}. Look at that TV now, it may ask you something.`}
   if(r.code){d[i].className='bad';return fail(r)}
   if(i===5&&r.on===false&&!off)off='MK-51'}
  after(900,()=>go(5))}},
{t:`<h1>motekey is on your TV</h1><p>Pick up the remote and choose what your buttons open.</p><p><b>One last thing:</b> motekey does not need <b>Wireless debugging</b> or <b>Developer options</b> any more. Your TV is safer with them off.</p>`,
 a:[['Turn them off',async()=>{const mine=run;acts([]);$('t').insertAdjacentHTML('beforeend',wait('Turning them off'));const r=await host('off');if(mine!==run)return;r.code?fail({code:'MK-71',said:r.said}):allset()}],['Keep them on',()=>allset(1)]],
 p:()=>tv(`<div class="home"><img src="logo.svg" alt=""><div class="on2"><i></i>motekey is on</div></div>`),
 on(){if(usb)$('t').querySelectorAll('p')[1].querySelectorAll('b')[1].textContent='USB debugging';if(!off)return;$('t').querySelector('h1').textContent='motekey is installed';$('t').insertAdjacentHTML('beforeend',note());document.querySelector('.on2').remove()}}];
// the white frame shows where the keyboard is, so it stays away while a mouse is used
addEventListener('pointerdown',()=>document.body.classList.add('mouse'),true);addEventListener('keydown',()=>document.body.classList.remove('mouse'),true);
const L=$('logo'),M=document.querySelector('main'),DOT=[...L.querySelectorAll('path')].slice(0,6);
/* Dot animations, one after another. Dots sit 18.75 apart sideways and 19.5 down, in the logo's own units. */
const X=i=>(i%3)*18.75,Y=i=>(i>2)*19.5,RING=[0,1,2,5,4,3],at=(x,y,s=1)=>`translate(${x}px,${y}px) scale(${s})`,E='ease-in-out';
const PLAY=[
i=>[[{fill:'#2b3860',transform:at(0,0,.72),easing:'cubic-bezier(.16,1,.3,1)'},{transform:at(0,0,1.14),offset:.55,easing:'cubic-bezier(.16,1,.3,1)'},{transform:at(0,0)}],420,250+i*140,'linear'], // light up one by one, as when motekey starts on the TV
i=>[[{transform:at(0,0)},{transform:at(0,0,0),offset:.4},{transform:at(0,0,0),offset:.55},{transform:at(0,0,1.18),offset:.8},{transform:at(0,0)}],750,i*80], // vanish one by one
i=>[[{transform:at(0,0)},{transform:at(0,-11),offset:.35},{transform:at(0,3),offset:.7},{transform:at(0,0)}],600,(i%3)*110+(i>2)*55], // wave
i=>{const n=RING.indexOf(i);return[[0,1,2,3,4,5,6].map(k=>{const p=RING[(n+k)%6];return{transform:at(X(p)-X(i),Y(p)-Y(i))}}),1300,0]}, // run around in a ring
i=>[[{transform:at(0,0)},{transform:at(18.75-X(i),9.75-Y(i),.7),offset:.35},{transform:at(18.75-X(i),9.75-Y(i),.7),offset:.5},{transform:at((X(i)-18.75)*.25,(Y(i)-9.75)*.25),offset:.75},{transform:at(0,0)}],950,0], // gather and burst
i=>[[{transform:at(0,0),opacity:1},{transform:at(0,26,.6),opacity:0,offset:.3},{transform:at(0,-34),opacity:0,offset:.31},{transform:at(0,3),opacity:1,offset:.75},{transform:at(0,0)}],850,[0,2,4,1,3,5][i]*60], // fall and rain back in
i=>[[{transform:at(0,0)},{transform:at(0,0,.45),offset:.3},{transform:at(0,0,1.25),offset:.65},{transform:at(0,0)}],420,[0,4,2,3,1,5][i]*130]]; // pressed like buttons
let turn=0,busy=false;
function dance(){if(busy||matchMedia('(prefers-reduced-motion:reduce)').matches)return;busy=true;const f=PLAY[turn++%PLAY.length];
 Promise.allSettled(DOT.map((d,i)=>{const[k,duration,delay,easing=E]=f(i);return d.animate(k,{duration,delay,easing,fill:'backwards'}).finished})).then(()=>busy=false)}
/* The logo itself flies to the middle and grows */
function place(){if(!M.classList.contains('made'))return L.style.transform='';const m=M.getBoundingClientRect(),t=$('spot').getBoundingClientRect(),w=L.firstElementChild.clientWidth||L.offsetWidth;let x=0,y=0;for(let e=L;e&&e!==M;e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop}
 if(M.classList.contains('logs'))return L.style.transform=`translateY(${parseFloat(getComputedStyle(M).paddingTop)-7-y}px)`; // the corner, also where the picture stands above the text
 L.style.transform=`translate(${t.left-m.left-x}px,${t.top-m.top-y-7}px) scale(${t.width/w})`}
new ResizeObserver(place).observe(M);
function flip(on){const was=M.classList.contains('made');M.classList.remove('logs');$('log').inert=true;$('news').textContent='';M.classList.toggle('made',on);$('about').inert=!on;for(const e of[$('t'),$('a'),$('prev'),document.querySelector('.right')])e.inert=on;L.setAttribute('aria-expanded',on);place();if(on)dance();if(on)$('back').focus({preventScroll:true});else if(was)L.focus({preventScroll:true})}
$('back').onclick=()=>flip(false);addEventListener('keydown',e=>{if(e.key==='Escape')M.classList.contains('logs')?unlog():flip(false)});
dance(); // the installer opens with the first one
L.onpointerenter=e=>{if(e.pointerType==='mouse')dance()};
L.onclick=()=>M.classList.contains('logs')?unlog():flip(!M.classList.contains('made'));
/* Behind the logo: Updates, and what is new in every version. The texts are the releases on GitHub. */
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
// a trial like 1.1-beta.4 comes before 1.1 itself, and is shown as 1.1 beta 4. 1.1-beta.6.1 is a small change to beta 6
const newer=(a,b)=>{const[x,y]=[a,b].map(v=>{const[n,t]=v.split('-beta.'),p=n.split('.').map(Number),q=t?t.split('.').map(Number):[Infinity];return[p[0]||0,p[1]||0,p[2]||0,q[0],q[1]||0]});for(let i=0;i<5;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
const named=v=>v.replace(/-beta\.([\d.]+)$/,' beta $1');
// asks GitHub what is out, and turns the dots and Updates yellow when that includes a newer installer
// a release GitHub calls a pre-release is a trial version: it is in the list, but never the newest
let found=null,shown=0,opener=null;
const newest=all=>all.find(r=>!r.prerelease)||all[0];
async function releases(){const r=await host('releases');let all;try{all=r.code?null:JSON.parse(r.all)}catch{}if(!all||!all.length)return null;
 // the installer's own version is the label of its file, such as "motekey installer 1.1"
 found=all.filter(r=>!r.prerelease).flatMap(r=>r.assets).filter(a=>a.name==='motekey-installer.zip').map(a=>({url:a.browser_download_url,digest:a.digest||'',v:(/[\d.]+$/.exec(a.label||'')||[''])[0]})).find(a=>a.v&&newer(a.v,info.version))||null;
 M.classList.toggle('new',!!found);L.title=found?`Installer ${found.v} is here`:'';about({app:newest(all).tag_name.replace(/^v/,'')});offer();return all}
// a newer installer is also on the first page, where everyone sees it
function offer(){if(!found||step||old||$('newer'))return;const b=el('button','Update the installer');b.id='newer';b.className='alt';b.onclick=()=>{flip(true);update()};$('a').append(b)}
const offline='GitHub did not answer. Check that this PC is online, then try again.';
$('upd').onclick=async()=>{const n=$('news'),b=$('upd');if(b.disabled)return;b.disabled=true;n.textContent='Checking';dance();const all=await releases();b.disabled=false;
 if(!all)return n.textContent=offline;
 if(!found){n.textContent=`You have the newest installer. The newest motekey is ${info.app}.`;
  const t=all.filter(r=>r.prerelease&&r.assets.some(a=>a.name==='motekey.apk')&&newer(r.tag_name.replace(/^v/,''),info.app)).sort((a,b)=>a.published_at<b.published_at?1:-1)[0]; // by date: betas 1 to 3 were called 1.1, 1.2 and 1.2.1
  if(t){const v=t.tag_name.replace(/^v/,''),l=el('button','Try '+named(v));l.className='link';l.onclick=()=>use(v);n.append(` A beta version is out too. `,l)}return}
 const l=el('button','Update now');l.className='link';l.onclick=update;n.replaceChildren(`Installer ${found.v} is here. `,l)};
/* Gets the newer installer, which takes the place of this one and opens by itself */
let updating=false;
async function update(){if(updating)return;const n=$('news');if(step===4&&M.classList.contains('busy'))return n.textContent='Your TV is being set up. Update when that is done.';
 updating=$('upd').disabled=true;n.innerHTML=wait('Updating. The installer opens again by itself');const r=await host('update',{url:found.url,digest:found.digest});if(!r.code)return; // this window is closing
 updating=$('upd').disabled=false;const e=err(r.code)||err('MK-99'),l=el('a','Download it');l.href='https://github.com/razandtim/motekey/releases/latest';l.target='_blank';l.rel='noopener';
 const again=el('button','Try again');again.className='link';again.onclick=update;n.replaceChildren(`The installer did not update (${e[0]}). `,again,' or ',l)}
// CHANGELOG.md in the same shape as the releases
async function history(){const r=await host('history');return r.code?null:r.all.split(/^## /m).slice(1).map(t=>{const[,v,when,body]=/^([\d.]+), (\S+)([^]*)/.exec(t)||[];return{tag_name:v||'',published_at:when,body,own:true}}).filter(r=>r.tag_name)}
function notes(r,first){const a=el('article',''),h=el('h2',(r.own?'Installer ':'motekey ')+named(r.tag_name.replace(/^v/,''))),when=new Date(r.published_at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});let list=null,n=0;
 h.append(el('small',when+(first?', newest':r.prerelease?', beta version':'')));a.append(h);
 for(let line of(r.body||'').split(/\r?\n/)){line=line.trim().replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*\*|`/g,'');if(!line||/^How to install/.test(line))continue;
  const b=/^[-*]\s+(.*)/.exec(line),t=/^#+\s+(.*)/.exec(line);
  if(b){if(!list)a.append(list=el('ul',''));const i=el('li','');i.append(el('span',b[1]));i.style.setProperty('--c',C[n++%6]);list.append(i)}else{list=null;a.append(t?el('h3',t[1]):el('p',line))}}

 if(!first&&!r.own){const b=el('button',(r.prerelease?'Try ':'Install ')+named(r.tag_name.replace(/^v/,'')));b.className='pick';b.onclick=()=>use(r.tag_name.replace(/^v/,''));a.append(b)}
 return a}
/* An older version, for when a new one has a bug. Starts from the first screen, which says what that means. */
async function use(v){await host('forget');const r=await host('use',{version:v});if(r.code)return;old=v;info.tv='';flip(false);go(0)}
async function log(own,from){opener=from;M.classList.add('logs');$('about').inert=true;$('log').inert=false;place();$('unlog').focus({preventScroll:true});const mine=++shown;
 $('all').innerHTML=wait('Getting the list');const all=await(own?history():releases());if(mine!==shown)return;$('all').replaceChildren(...all?all.map(r=>notes(r,r===newest(all))):[el('p',offline)])}
function unlog(){M.classList.remove('logs');$('about').inert=false;$('log').inert=true;place();opener.focus({preventScroll:true})}
document.querySelectorAll('.ver').forEach((b,i)=>b.onclick=()=>log(!i,b));$('unlog').onclick=unlog;
function about(x){Object.assign(info,x);$('ver').textContent=info.version;$('app').textContent=info.app}
function paint(){document.querySelectorAll('.code b').forEach((b,i)=>{b.textContent=code[i]||'';b.classList.toggle('y',i<code.length);b.classList.toggle('at',i===code.length)})}
function acts(a){$('a').replaceChildren(...a.map(([t,f],i)=>{const b=document.createElement('button');b.className=i?'alt':'go';b.textContent=t;b.onclick=f;return b}))}
function say(h,b,a){$('t').innerHTML=`<h1>${h}</h1>${b}`;acts(a)}
const details=c=>`motekey installer ${info.version}\nError: ${c}, ${err(c)[2]}\nSaid: ${said}\nmotekey: ${old||info.app||'not downloaded'}\nTV: ${info.tv||'not connected'}\nPC: ${info.pc}`;
/* A failed step. Try again goes back to the circle that failed; the ones that do not stop motekey can be passed. */
function fail(r){stop();if(step>3)back();M.classList.remove('busy');const c=err(r.code)?r.code:'MK-99',e=err(c),at=step;said=r.said||e[4];
 say(e[2],`<p>${e[3]}</p>`,{
  'MK-71':[['Close',()=>host('close')]],
  'MK-61':[['Continue',()=>go(5)]],
  'MK-51':[['Continue',()=>resume(5)],['Try again',()=>resume(4)]],
  'MK-41':[['Continue',()=>{off='MK-41';resume(4)}],['Try again',()=>resume(3)]],
  'MK-13':[['Try again',()=>usb?viaUsb():go(2)]],'MK-14':[['Try again',()=>go(4)]]}[c]||[['Try again',()=>go(at)]]);more(c)}
function more(c){const n=document.createElement('div');n.className='tag';const t=document.createElement('b'),m=document.createElement('span');t.textContent=c;m.textContent=said.replace('INSTALL_FAILED_','');m.title=said;n.append(t,m);
 const b=document.createElement('button');b.className='alt';b.textContent='Copy details';b.onclick=async()=>{try{await navigator.clipboard.writeText(details(c));b.textContent='Copied'}catch{b.textContent='Could not copy'}};
 const l=document.createElement('a');l.className='alt';l.textContent='Report on GitHub';l.target='_blank';l.rel='noopener';l.href='https://github.com/razandtim/motekey/issues/new?title='+encodeURIComponent(c+': '+err(c)[2])+'&body='+encodeURIComponent('What happened?\n\n\n'+details(c));$('h').replaceChildren(n,b,l)}
const resume=n=>{from=n;go(4)}; // goes on from circle n, without repeating the ones before
const note=()=>off?`<p class="small warn">${off==='MK-41'?'motekey may not start by itself. If your buttons do not change, restart the TV and run the installer again.':'motekey is still off. On the TV, open it, press OK on "motekey is off" and turn it on there.'} (${off})</p>`:'';
function allset(on){say('All done',`<p>Pick up the remote and choose what your buttons open.</p><p>${on?'<b>Developer options</b> are still on. You can turn them off on the TV, in <b>Settings</b>, then <b>System</b>.':`<b>${usb?'USB':'Wireless'} debugging</b> and <b>Developer options</b> are off.`}</p>`+note(),[['Close',()=>host('close')],['Install on another TV',async()=>{await host('forget');info.tv='';typed={ip:'',port:''};go(1)}]])}
/* Back, on every page until the install starts. The step that looks for the TV moves on by itself, so Back skips it. */
const back=f=>{$('prev').hidden=!f;$('prev').onclick=f};
const restart=async()=>{stop();const mine=run;await host('forget');if(mine===run)go(1)};
let typed={ip:'',port:''}; // so that Back finds the address again. Never leaves this page's memory
/* Without r, the person chose to type the address. */
function lost(r){stop();back(restart);const e=err('MK-11');said=r&&r.said||e[4];
 say(r?e[2]:"Type your TV's address",(r?`<p>Check that the TV and this PC are on the <b>same Wi-Fi</b> and that <b>Wireless debugging</b> is still on. If Windows asks about <b>adb</b>, choose <b>Allow</b>.</p><p>Or type the address shown on the TV's Wireless debugging page:</p>`:`<p>Open <b>Wireless debugging</b> on the TV. The address is on that page.</p>`)+`<div class="f"><label>IP address<input id="ip" inputmode="decimal" placeholder="192.168.0.24" autocomplete="off"></label><label>Port<input id="tvport" inputmode="numeric" placeholder="41235" autocomplete="off"></label></div><p class="small warn" id="no" role="alert"></p>`,
 [['Connect',async()=>{const ip=$('ip').value.trim(),port=$('tvport').value.trim();if(!ip||!port)return(ip?$('tvport'):$('ip')).focus();
  const x=await host('address',{ip,port});if(x.code){$('no').textContent='That does not look like an address. Copy both numbers from the TV.';return}typed={ip,port};byHand=true;go(3)}],['Look again',async()=>{await host('forget');go(2)}]]);
 $('p').innerHTML=set('Developer options','Wireless debugging',swr('Use wireless debugging',0,1)+row('IP address and port','192.168.0.24:37045',1)+row('Pair device with pairing code'));$('ip').value=typed.ip;$('tvport').value=typed.port;if(r)more('MK-11')}
/* A TV without Wireless debugging, such as a TCL with Android 12. USB debugging works over the network too: no code, the TV asks. */
function viaUsb(){stop();step=2;$('h').replaceChildren();back(async()=>{await host('forget');go(2)});
 say('Use USB debugging instead',`<ol><li><span>In <b>Developer options</b>, turn on <b>USB debugging</b>. You don't need a cable.</span></li><li><span>In <b>Settings</b>, open <b>Network & Internet</b>, then your network. Type its <b>IP address</b> here.</span></li></ol><div class="f"><label>IP address<input id="ip" inputmode="decimal" placeholder="192.168.0.24" autocomplete="off"></label></div><p class="small warn" id="no" role="alert"></p>`,
 [['Connect',async()=>{const ip=$('ip').value.trim();if(!ip)return $('ip').focus();const x=await host('usb',{ip});if(x.code){$('no').textContent='That does not look like an address. It has four numbers with dots, such as 192.168.0.24.';return}typed={ip,port:''};usb=true;go(4)}]]);
 $('p').innerHTML=set('System','Developer options',swr('Stay awake')+swr('USB debugging',1,1)+row('Revoke USB debugging authorizations'));$('ip').value=typed.ip}
function stop(){timers.forEach(clearTimeout);timers=[];run++}
function go(n){stop();step=n;M.classList.toggle('busy',n===4);$('h').replaceChildren();const s=S[n];$('t').innerHTML=s.t;acts(s.a);$('p').innerHTML=s.p();if(n<4)off='';back([null,()=>go(0),restart,byHand?()=>lost():restart][n]);if(s.on)s.on(run)}
if(window.demo){window.errors=ERR;window.start=go;window.check=releases}
go(0);host('info').then(x=>{about(x);if(x.updated){flip(true);$('news').textContent=`Updated. You now have installer ${x.version}.`}releases()});
}
