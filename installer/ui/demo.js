/* Only for the preview in a browser (preview.sh): pretends to be the window and the TV. Not part of the installer. */
{const wait=ms=>new Promise(f=>setTimeout(f,ms));let mode='ok';
const once=c=>{if(mode!==c)return null;mode='ok';document.getElementById('case').value='ok';return{code:c}};
window.demo=async(op,a)=>{switch(op){
 case'info':return{version:'1.0',pc:'Windows 11'};
 case'releases':await wait(700);return{all:JSON.stringify([
  {tag_name:'v1.1',prerelease:true,published_at:'2026-12-28T22:00:23Z',assets:[{name:'motekey.apk'}],body:'- Works with the RC833 remote too'},
  {tag_name:'v1.0.1',published_at:'2026-12-27T11:12:15Z',assets:mode==='new'||mode==='MK-81'?[{name:'motekey-installer.zip',label:'motekey installer 1.1',browser_download_url:'https://github.com/razandtim/motekey/releases/latest'}]:[],body:'A small update.\n\n- The logo now has seven start animations, a different one each time you open motekey\n\nHow to install: https://github.com/razandtim/motekey#install'},
  {tag_name:'v1.0',published_at:'2026-12-27T01:50:58Z',assets:[],body:"The first full version of motekey.\n\n- A new look, with your remote on screen that lights up as you press\n- A short tutorial the first time you open motekey\n- See each app's icon, and your remote's name from Bluetooth\n- Updates with release notes, right inside motekey"},
  {tag_name:'v0.0.1',published_at:'2026-12-26T22:44:38Z',assets:[],body:'First release. Remap the 6 app buttons on a TCL Google TV remote.'}])};
 case'history':await wait(500);return{all:window.history1};
 case'prepare':await wait(600);return{};
 case'find':await wait(2600);return once('MK-11')||{found:mode==='two'?2:1};
 case'pair':await wait(700);return once('MK-12')||{};
 case'step':{await wait(900);const n=mode==='MK-99'?1:mode==='MK-13'?0:mode==='MK-14'?0:mode>'MK-13'?+mode[3]-1:-1;return n===a.n&&once(mode)||(a.n===0?{tv:'TCL 55C6K, Android 14'}:{on:true})}
 case'off':await wait(1300);return once('MK-71')||{};
 case'update':await wait(1800);if(mode==='MK-81')return{code:'MK-81',said:'checksum does not match'};location.reload();return new Promise(()=>{});
 case'close':location.reload();return new Promise(()=>{})}return{}};
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=`#try{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;font-size:15px}
#try select{font:inherit;font-size:16px;color:#fff;min-height:44px;max-width:100%;padding:0 14px;border-radius:10px;border:2px solid #ffffff40;background:var(--navy)}
#try p{flex-basis:100%;text-align:center;margin:0;font-size:15px;color:#fff}`;document.head.append(s);
 document.body.insertAdjacentHTML('beforeend',`<div id="try"><p>This is a preview. Nothing gets installed.</p><label for="case">Try what happens when</label><select id="case"></select></div>`);const c=document.getElementById('case');
 c.innerHTML='<option value="ok">All goes well</option><option value="two">There are two TVs at home</option><option value="new">A new installer is out</option>'+window.errors.map(e=>`<option value="${e[0]}">${e[0]}: ${e[1]}</option>`).join('');
 c.onchange=()=>{mode=c.value;window.check();window.start(mode==='ok'||mode==='new'||mode==='two'||mode==='MK-81'?0:mode==='MK-11'?2:mode==='MK-12'?3:mode==='MK-71'?5:4)}})}
