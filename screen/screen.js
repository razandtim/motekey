'use strict';
{
let spun=0,landing;
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'); // app and remote names come from the TV
const $=i=>document.getElementById(i), still=matchMedia('(prefers-reduced-motion: reduce)');
const NAMES=['Netflix','Prime Video','YouTube','Media Player','TCL Channel','Disney+','TCL Home','Web','Xiaomi TV+','Apps']; // in the order of Buttons.CODES
const HUE=['#ff6b6b','#ffd166','#06d6a0','#4cc9f0','#b388ff','#ff9f43'];
const mix=(c,p,on=[20,33,61])=>'rgb('+[1,3,5].map((at,i)=>Math.round(parseInt(c.slice(at,at+2),16)*p+on[i]*(1-p)))+')'; // over the navy
const hues=i=>`--c:${HUE[i]};--c14:${mix(HUE[i],.14)};--c42:${mix(HUE[i],.42)};--c50:${mix(HUE[i],.5)};--p45:${mix(HUE[i],.45,PALE)};--p55:${mix(HUE[i],.55,PALE)}`;
const PALE=[219,225,238]; // an app button of a white remote, while motekey is off
const ci=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const round=([x,y])=>`M${x-24} ${y}a24 24 0 1 1 48 0a24 24 0 1 1 -48 0z`;
const disc=([x,y],i,g=0,r=29.5+g)=>`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0z`;
const half=([x,y],i,g=0)=>{const a=x-38-g,b=x+38+g,t=y-20-g,z=y+20+g,k=20+g;return i%2?`M${a} ${t}H${b-k}A${k} ${k} 0 0 1 ${b-k} ${z}H${a}Z`:`M${b} ${t}H${a+k}A${k} ${k} 0 0 0 ${a+k} ${z}H${b}Z`}; // half a pill, g wider all around
const pill=([x,y],i,g=0)=>{const w=21.5,h=16.5+g;return`M${x-w} ${y-h}h${2*w}a${h} ${h} 0 0 1 0 ${2*h}h${-2*w}a${h} ${h} 0 0 1 0 ${-2*h}z`}; // a whole pill
/* Every remote motekey knows, drawn on a 200x1000 body. To add one: its app buttons, six, five, four or two, as positions in NAMES, and its drawing.
   look: how its app buttons are shaped, which is also how they look on the screen until the person picks another design.
   goal: the button the tutorial practises on. art: the whole drawing, where dots, bars and colours are not enough. ink and key: what presses and app buttons look like on a white remote.
   box and wide: where the drawing is, how round its corners are, and its width in "Choose your remote". zoom: where the buttons are when it is shown up close.
   dots: [x,y,r] keys. pad: the middle of the arrows. at: where the app buttons sit. shape: the outline of app button i. */
const REMOTES={
  RC833:{title:'TCL RC833',box:[0,0,200,1000,32],wide:148,keys:[0,1,2,4,6,7],look:'pills',rx:32,pad:488,back:[42,606,23],home:[100,606,23],bars:[[19,137],643,46,106],colours:[318,8],r:20,
    dots:[[42,58,24],[100,58,3],[160,58,24],...[120,171,222,272].flatMap(y=>[[42,y,20],[100,y,20],[160,y,20]]),...[37,79,121,163].map(x=>[x,318,17]),...[42,100,160].flatMap(x=>[[x,368,23],[x,606,23]]),[100,666,22],[100,726,22],[100,488,80]],
    at:[782,828,874].flatMap(y=>[[60,y],[140,y]]),shape:half},
  RC833A:{title:'TCL RC833A',box:[0,0,200,1000,14],wide:148,keys:[0,1,2,3,4,5],look:'dots',looks:['dots','pills','zoom'],zoom:{y:-2922,tag:[100,812],size:()=>[40,40]},marks:'<path d="M49.5 464H34.5m6-6-6 6 6 6" fill="none" stroke="#c3cde4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',rx:14,pad:368,back:[42,464,21],home:[158,464,21],bars:[[21,137],548,42,96],colours:[271,7],r:24,
    dots:[[40,42,21],[100,42,3],[160,42,21],...[93,138,183,228].flatMap(y=>[[40,y,18],[100,y,18],[160,y,18]]),...[37,79,121,163].map(x=>[x,271,15]),[42,464,21],[158,464,21],[100,490,24],[42,517,21],[158,517,21],[100,570,21],[100,622,21],[100,368,76]],
    at:[[40,680],[100,680],[160,680],[40,740],[100,740],[160,740]],shape:round},
  // Measured from a photo of the remote that comes with the Xiaomi TV Stick 4K (2nd Gen): 200 wide, 889 high
  Xiaomi:{box:[0,55,200,889,27],wide:160,keys:[0,1,2,9,8],look:'pills',looks:['pills','dots','zoom'],zoom:{y:-1768,lift:9,tag:[39,570],size:i=>i<4?[76,33]:[46,46]},title:'Xiaomi Remote',pad:289,ring:84,back:[100,416,23],home:[161,416,23],r:16.5,key:'#fff',at:[[54.5,473.5],[145.5,473.5],[54.5,523.5],[145.5,523.5],[39,416]],shape:(p,i,g)=>i<4?pill(p,i,g):disc(p,i,g,23+(g||0)), // the fifth is the round TV+
    // volume, one bar with two ends: each half lights up by itself, sign included
    more:Object.fromEntries([['louder',585,'M78 607V576a22 22 0 0 1 44 0V607z','M100 571v12M94 577h12'],['quieter',631,'M78 609V640a22 22 0 0 0 44 0V609z','M94 639h12']].map(([k,y,half,sign])=>[k,[100,y,22,`<g><path d="${half}"/><path d="${sign}" fill="none" stroke="#18223d" stroke-width="3" stroke-linecap="round"/></g>`]])),
    warn:3, // Apps, the way to all apps: motekey never lets that get lost (see moves)
    art:`<rect y="55" width="200" height="889" rx="27" fill="#53648f"/><g class="lift">${[[100,97.5,24],[100,161,24],[100,289,84],[100,416,23],[161,416,23]].map(d=>ci(...d,'#18223d')).join('')}${ci(100,289,37,'#2b3860')}</g><rect x="78" y="554" width="44" height="108" rx="22" fill="#18223d"/>
      <g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path stroke="#ff9f43" d="M100 87v9M94 90.5a9 9 0 1 0 12 0"/><path stroke="#c3cde4" d="M100 571v12M94 577h12M94 639h12"/></g>
      <rect x="96.5" y="149" width="7" height="14" rx="3.5" fill="#4cc9f0"/><path fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-linecap="round" d="M91.5 160a8.5 8.5 0 0 0 17 0M100 169v4"/>
      <path class="lift" fill="none" stroke="#c3cde4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M108 416H92m6-6-6 6 6 6"/><path class="lift" fill="#c3cde4" d="M161 406l-9 7.5v12h6v-6.5h6v6.5h6v-12z"/>`},
  // Drawn to the proportions of Google's own diagram: 200 wide, 630 high, everything measured from it
  Chromecast:{box:[0,62,200,626,98],wide:160,keys:[2,0],look:'zoom',looks:['zoom','dots','pills'],title:'Chromecast Voice Remote',goal:1,pad:161,ring:85,back:[51.3,288.3,29.5],home:[51.3,368.9,29.5],r:29.5,ink:'#14213d',key:'#fff',at:[[51.3,450.3],[148.7,450.3]],shape:disc,
    // the buttons that motekey does not use, only to light up. Volume sits on the side, as two buttons
    more:{assist:[148.7,288.3,29.5],mute:[148.7,368.9,29.5],power:[51.3,532.4,16.5],input:[148.7,532.4,16.5],...Object.fromEntries([['louder',162],['quieter',227]].map(([k,y])=>[k,[204,y+30,20,`<rect x="200" y="${y}" width="9" height="60" rx="4"/>`,'#fff']]))},
    art:`<g fill="#a9b5cf"><rect data-side="louder" x="180" y="162" width="29" height="60" rx="6"/><rect data-side="quieter" x="180" y="227" width="29" height="60" rx="6"/></g>
      <rect x="2" y="62" width="196" height="626" rx="98" fill="#e3e8f3" stroke="#a9b5cf" stroke-width="4"/>
      <g class="rest"><g fill="#fff" stroke="#bcc6dc" stroke-width="2"><circle cx="100" cy="161" r="86"/><circle cx="100" cy="161" r="32"/><circle cx="51.3" cy="288.3" r="28.5"/><circle cx="51.3" cy="368.9" r="28.5"/><circle cx="148.7" cy="368.9" r="28.5"/><rect x="28" y="509" width="144" height="47" rx="23.5" fill="#eef1f8"/><circle cx="51.3" cy="532.4" r="16"/><circle cx="148.7" cy="532.4" r="16"/><circle cx="100" cy="605" r="7"/></g>
      ${ci(148.7,288.3,29.5,'#14213d')}${ci(142.5,283,7.4,'#fff')}${ci(154.2,286.6,4,'#fff')}${ci(160,282.4,2,'#fff')}${ci(154.4,295.2,4.6,'#fff')}
      <g fill="#14213d"><path d="M51.3 359.6l-8.2 6.6v11.6h5.5v-6.6h5.4v6.6h5.5v-11.6z"/><path d="M139.6 364.6h5l7.4-6.4v21.4l-7.4-6.4h-5z"/><rect x="94.5" y="530.4" width="11" height="4" rx="2" fill="#7f8cad"/></g>
      <path d="M141.6 358.6l17 17.4" stroke="#fff" stroke-width="3"/>
      <g fill="none" stroke="#14213d" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M60 288.3H43.4m7-7-7 7 7 7"/><path d="M139.8 360l17 17.4"/><g stroke-width="2.2" transform="translate(0 6)"><path d="M51.3 519v7M47 521.8a6.6 6.6 0 1 0 8.6 0"/><path d="M142.4 523v-3.2h13v13.2h-13v-3.2M140.6 526.4h9.4m-3.4-3.4 3.4 3.4-3.4 3.4"/></g></g></g>`}};
let R,KEYS,N,GOAL,MANY; // the remote on screen, the names of its app buttons, how many, the tutorial's one, and how many in a word
const BY=$('by').innerHTML;
const svg=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={all:svg([5,12,19].flatMap(y=>[5,12,19].map(x=>`<circle cx="${x}" cy="${y}" r="2.1" fill="currentColor" stroke="none"/>`)).join('')),to:svg('<path d="M4 12h15M13 6l6 6-6 6"/>',2.4),prev:svg('<path d="M14.5 6l-6 6 6 6"/>',2.6),next:svg('<path d="M9.5 6l6 6-6 6"/>',2.6),look:svg('<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><rect x="4" y="14" width="16" height="6" rx="3"/><path d="M12 14v6"/>'),tv:svg('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>'),check:svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>',2.6),alert:svg('<path d="M12 7v6.5M12 17.4v.1"/>',3),
 power:svg('<path d="M12 4v8M7 7a7 7 0 1 0 10 0"/>'),down:svg('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),play:svg('<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>'),menu:svg('<path d="M5 7h14M5 12h14M5 17h14"/>'),info:svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>'),two:svg('<rect x="3.5" y="2.5" width="7.5" height="19" rx="3"/><rect x="14" y="6.5" width="6.5" height="15" rx="3"/><path d="M7.25 7v.1M17.25 10.5v.1"/>'),rem:svg('<rect x="7" y="2.5" width="10" height="19" rx="4"/><circle cx="12" cy="8" r="2"/><path d="M10.5 14.5h.01M13.5 14.5h.01M10.5 17.5h.01M13.5 17.5h.01"/>'),back:svg('<path d="M19 12H5m6-6-6 6 6 6"/>'),house:svg('<path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z"/>'),
 u:svg('<path d="m6 15 6-6 6 6"/>'),d:svg('<path d="m6 9 6 6 6-6"/>'),l:svg('<path d="m15 6-6 6 6 6"/>'),r:svg('<path d="m9 6 6 6-6 6"/>')};
const start=JSON.parse(Native.start()); // {first, remote, turn, model, looks, version}
// all: the package per button in NAMES, map: the same for the six on this remote.
// b: 0 the menu row, 1 Update, 2 Release notes. map: the package each button opens. job: what the updater is busy with.
const S={scene:'',ready:0,tour:0,b:0,notes:false,f:0,m:0,remote:start.remote,known:false,all:Array(NAMES.length).fill(null),map:Array(6).fill(null),look:'',row:0,power:'on',upd:'idle',job:null,prog:0,have:start.version,next:'',news:[],mine:[],mineOf:'',who:null,list:[],apps:[],label:{},stamp:{}};
const rest=()=>{S.b=0;S.notes=false;return S.job||(S.known?'found':'idle')};
const ALL='motekey:all-apps'; // chosen like an app: the TV's own list of all apps. The same word is in Buttons.java
const missing=a=>a&&(a===ALL?!S.hub:!S.apps.includes(a)), nm=a=>esc(S.label[a]||a);
const letters=new Set(); // apps whose icon could not be read show their first letter
const letter=a=>`<span class="app">${esc((S.label[a]||a)[0])}</span>`;
const badge=a=>a===ALL?`<span class="app grid">${I.all}</span>`:!a?`<span class="app">${I.tv}</span>`:letters.has(a)?letter(a):`<img class="app" src="icon/${esc(a)}?${S.stamp[a]}" data-a="${esc(a)}" alt="">`;
document.addEventListener('error',e=>{const a=e.target.dataset&&e.target.dataset.a;if(a){letters.add(a);e.target.outerHTML=letter(a)}},true);
const ok=t=>`<div class="hint"><span class="cap">OK</span>${t}</div>`;

// What lights up on the drawn remote for each press
const wedge=d=>{const p=(r,t)=>{const a=(d+t)*Math.PI/180;return `${(100+r*Math.cos(a)).toFixed(1)} ${(R.pad+r*Math.sin(a)).toFixed(1)}`};const o=R.ring||76;return `<path d="M${p(o,-43)}A${o} ${o} 0 0 1 ${p(o,43)}L${p(40,40)}A40 40 0 0 0 ${p(40,-40)}Z"/>`};
let SPOT;
const spots=()=>Object.entries(SPOT).map(([k,[x,y,r,d,c]])=>`<g class="hit${R.zoom&&R.zoom.lift&&y<440?' lift':''}" data-hit="${k}" style="--c:${c||R.ink||'#fff'}">${d||`<circle cx="${x}" cy="${y}" r="${r}"/>`}<circle class="wave" cx="${x}" cy="${y}" r="${r}"/></g>`).join('');
function tap(k){ // the button dips and glows, and a ring spreads from it
  const g=$('mine').querySelector(`[data-hit="${k}"]`),[lit,wave]=g.children,side=$('mine').querySelector(`[data-side="${k}"]`);
  for(const e of[lit,wave])e.getAnimations().forEach(a=>a.cancel());
  const key=Z()&&$('dots').children[k-1];if(key&&!still.matches)key.firstChild.animate([{transform:'scale(.9)'},{}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});
  const dip=still.matches?{}:{transform:side?'translateX(-6px)':'scale(.86)'}; // a button on the side goes in
  if(side&&!still.matches){side.getAnimations().forEach(a=>a.cancel());side.animate([dip,{transform:'none',offset:.35},{transform:'none'}],{duration:620,easing:'ease-out'})}
  lit.animate([{opacity:1,...dip},{opacity:1,transform:'none',offset:.35},{opacity:0,transform:'none'}],{duration:620,easing:'ease-out'});
  if(!still.matches)wave.animate([{opacity:.9,transform:'scale(1)'},{opacity:0,transform:`scale(${SPOT[k][2]>70?1.3:2.1})`}],{duration:620,easing:'cubic-bezier(.16,1,.3,1)'});
}
// A press that motekey only shows. Zoomed in, the drawing slides to the buttons above for a moment.
let peeking;
function peek(on){clearTimeout(peeking);$('stage').classList.toggle('peek',on);if(on)peeking=setTimeout(()=>peek(false),1300)}
function light(k){
  if(!R||!R.more||!SPOT[k]||!S.scene)return; // only for a remote drawn with this button
  if(!Z()||S.scene!=='home'||S.tour)return tap(k);
  const sy=150+ZY()+SPOT[k][1]*4.6;if(N===2?SPOT[k][1]>340:sy>60&&sy<1020)return tap(k);
  $('stage').style.setProperty('--peek',(N===2?920:540-sy)+'px');
  const there=$('stage').classList.contains('peek');peek(true);
  there||still.matches?tap(k):setTimeout(()=>tap(k),260); // once it is in view
}
function picture(R,more=''){ // a remote, drawn
  const[bx,by,bw,bh]=R.bars||[],o=R.pad;
  return`<svg viewBox="0 0 200 1000" aria-hidden="true">${R.art||`<rect width="200" height="1000" rx="${R.rx}" fill="#53648f"/>${R.dots.map(d=>ci(...d,'#18223d')).join('')}${ci(100,o,33,'#2b3860')}${bx.map(x=>`<rect x="${x}" y="${by}" width="${bw}" height="${bh}" rx="${bw/2}" fill="#18223d"/>`).join('')}${['#ff5d5d','#62c65b','#ffc94d','#5b8dff'].map((c,i)=>ci(37+i*42,...R.colours,c)).join('')}${R.marks||''}`}${R.at.map((p,i)=>{const d=R.shape(p,i);const up=R.zoom&&R.zoom.lift&&p[1]<440?" lift":"";return`<path class="under${up}" d="${d}" fill="${R.key||'#18223d'}"/><g class="a${up}"><path d="${d}" fill="${HUE[i]}"/><path class="halo" d="${R.shape(p,i,2)}"/></g>`}).join('')}${more}</svg>`;
}
function setRemote(model){
  if(R===REMOTES[model])return;
  const mid=S.scene==='pick';if(mid)closePick(false); // its button may not exist on the other remote
  R=REMOTES[model];KEYS=R.keys.map(k=>NAMES[k]);N=KEYS.length;GOAL=R.goal||2;MANY={2:'two',4:'four',5:'five',6:'six'}[N];const o=R.pad,g=R.ring||76;
  if(S.f<6&&S.f>=N)S.f=0;if(S.tour>1&&S.tour<5){S.tour=1;S.f=0} // the tutorial starts over on the other remote
  SPOT={up:[100,o,g,wedge(-90)],right:[100,o,g,wedge(0)],down:[100,o,g,wedge(90)],left:[100,o,g,wedge(180)],ok:[100,o,33],back:R.back,home:R.home,...R.more,...Object.fromEntries(R.at.map((p,i)=>[i+1,[...p,R.r,`<path d="${R.shape(p,i)}"/>`,HUE[i]]]))};
  const name=$('rname')?$('rname').textContent:'';
  $('mine').innerHTML=`${picture(R,spots())}<span class="tag"${name?'':' hidden'}>${svg('<path d="m7 7.5 10 9-5 4.5V3l5 4.5-10 9"/>')}<b id="rname">${esc(name)}</b></span>`;
  N===2?$('home').before($('mine')):$('menu').after($('mine')); // zoomed in, the dots lie on the drawing
  S.look=looks().some(([v])=>v===start.look)?start.look:R.look;$('dots').innerHTML='';spread();
}
// Zoomed in: near() is true for a remote with more than two app buttons, whose dots are laid on the drawing one by one
const near=()=>Z()&&N>2, ZY=()=>R.zoom?R.zoom.y:-1781.4, NEAR=(dy=0)=>`translate(-684px,${ZY()+dy}px) scale(4.6)`;
const lay=(X,Y,u)=>{const l=N>2?940:1040.5,t=N>2?0:304.5;return`translate(${X+(l-940)/4.6*u-l}px,${Y+(t-150-ZY())/4.6*u-t}px) scale(${u/4.6})`}; // the dots, for the remote drawn at X,Y and u times its size
const spread=()=>{const map=R.keys.map(k=>S.all[k]);if(kept)kept=map;else S.map=map}; // the saved choices, onto this remote's buttons
const P=()=>S.look==='pills';
const C2=()=>P()||N===4||near()&&N===5; // two columns
// Five as pills lie as on the Xiaomi remote: Xiaomi TV+ on top, then two by two. Where each arrow goes from button f
const FIVE=[{left:0,right:1,up:4,down:2},{left:0,right:1,up:4,down:3},{left:2,right:3,up:0},{left:2,right:3,up:1},{left:4,right:4,up:4,down:0}];
const C5=()=>N===5&&(P()||near());
const Z=()=>S.look==='zoom'&&(S.remote||S.tour>0)&&!['menu','remotes','intro','splash'].includes(S.scene); // the drawing fills the right side, and the dots lie on its app buttons
function fly(from){ // the remote's app buttons, or the big logo's dots, become the six on the screen
  if(still.matches||!from&&!S.remote&&!Z())return;
  $('panel').animate([{opacity:0},{opacity:0,offset:.55},{opacity:1}],620); // the dots pass here first
  if(Z()&&!from)return; // they come with the remote
  const wide=P()&&!from&&R.look==='pills',W0=P()?(N===4||N===5?203:208.5):Z()?135.5:N===2?180:116,H0=P()?104:W0;from=from||R.at.map(([x,y])=>[1624+x,150+y,R.r]);
  $('dots').classList.add('flying');clearTimeout(landing);landing=setTimeout(()=>$('dots').classList.remove('flying'),300);
  [...$('dots').children].forEach((k,i)=>{const W=near()?k.firstChild.offsetWidth/2:W0,H=near()?k.firstChild.offsetHeight/2:H0,cx=$('dots').offsetLeft+k.offsetLeft+W,cy=$('dots').offsetTop+k.offsetTop+H;
    k.firstChild.animate([{transform:`translate(${from[i][0]-cx}px,${from[i][1]-cy}px) scale(${from[i][2]/(wide?H:W)},${from[i][2]/H})`,backgroundColor:HUE[i]},{}],{duration:680,delay:i*28,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'})});
}
// Big names shrink until they fit; only the longest get cut with …
function fit(h){
  if(!h)return;h.style.fontSize='';h.classList.remove('cut');const full=parseFloat(getComputedStyle(h).fontSize);
  for(const[k,lines]of[[1,2],[.8,2],[.64,3],[.5,3]]){h.style.fontSize=full*k+'px';if(h.scrollWidth<=h.clientWidth+1&&h.offsetHeight<=full*k*1.1*lines)return}
  h.classList.add('cut');
}
// A selected name that is too long rolls past, waits at the start, then goes again
function roll(el,text,on){
  const key=on+text;if(el.dataset.roll===key)return;
  if(el.edge)el.edge.cancel();el.textContent=text;el.classList.remove('roll');delete el.dataset.roll;
  if(!el.clientWidth)return; // hidden, so measure it next time
  el.dataset.roll=key;
  if(!on||still.matches||el.scrollWidth<=el.clientWidth+1)return;
  el.classList.add('roll');el.innerHTML='<span class="run"></span>';
  const run=el.firstChild;run.textContent=run.dataset.t=text;
  const far=run.offsetWidth+72,ms=1300+far/90*1000,at=1300/ms,t={duration:ms,iterations:Infinity};
  run.animate([{transform:'none'},{transform:'none',offset:at},{transform:`translateX(${-far}px)`}],t);
  el.edge=el.animate([{'--edge':1},{'--edge':1,offset:at},{'--edge':0,offset:Math.min(at+.04,.9)},{'--edge':0,offset:.97},{'--edge':1}],t);
}
const dress=()=>{for(const[c,on]of[['pills',P()],['zoom',Z()],['duo',N===2],['quad',N===4],['five',N===5],['near',near()],['cam',N>2&&S.look==='zoom']])$('stage').classList.toggle(c,on);
  const under=N===2||S.look==='zoom',el=$('mine');if(under!==(el.compareDocumentPosition($('home'))===4))under?$('home').before(el):$('menu').after(el);
  $('stage').style.setProperty('--zy',ZY()+'px');if(R.zoom){$('stage').style.setProperty('--tagx',R.zoom.tag[0]+'px');$('stage').style.setProperty('--tagy',R.zoom.tag[1]+'px')}
  if(Z()||S.scene==='home')$('home').classList.toggle('zoom',Z())}; // on the way out it keeps its look until it is gone
/* Zoomed in, the dots are part of the drawn remote: whenever it moves, they move with it.
   It grows from the small remote when that is on the screen, stands still when the logo's dots fly onto it, and glides in otherwise. */
let last='',ride=[];
function arrive(small){
  ride.forEach(a=>a.cancel());ride=[];if(!Z()||still.matches)return;
  const t={duration:700,easing:'cubic-bezier(.16,1,.3,1)'},go=(el,...k)=>ride.push($(el).animate(k,t));
  if(last==='splash')return go('mine',{transform:NEAR(),opacity:0},{transform:NEAR(),opacity:1});
  go('mine',{transform:small?'translate(0px,0px) scale(1)':NEAR(700)},{transform:NEAR()});
  go('dots',{transform:small?lay(1624,150,1):'translate(0px,700px) scale(1)'},{transform:'translate(0px,0px) scale(1)'});
  document.querySelectorAll('#mine .a').forEach(e=>ride.push(e.animate([{visibility:'visible'},{visibility:'visible'}],250))); // its own colours stay until the dots have faded in on them
}
function draw(){
  const was=$('stage').classList.contains('zoom'),small=!$('mine').classList.contains('away'),list=x=>x==='pick'||x==='done';dress();$('stage').classList.toggle('swap',Z()&&(list(S.scene)||list(last)));
  const seen=S.scene==='intro'&&S.beat||S.scene==='home'&&S.tour||S.remote&&(S.scene==='home'||S.scene==='menu'&&S.m===1);
  $('home').classList.toggle('unnamed',!!S.first);
  $('mine').className=(S.scene==='intro'?'all bare':S.f>5?'all':'')+(S.power==='on'||S.tour?'':' asleep')+(R.zoom&&R.zoom.lift&&S.look==='zoom'&&!(S.scene==='menu'&&S.m===1)?' raised':'')+(seen?'':S.scene==='pick'||S.scene==='done'||S.scene==='menu'&&S.m!==1?' away quick':' away');$('home').classList.toggle('solo',!S.remote&&!S.tour);
  if(was!==Z())arrive(small);last=S.scene;
  const ask=nextKey();document.querySelectorAll('#mine .hit').forEach(g=>g.classList.toggle('ask',g.dataset.hit===String(ask)));
  if(S.scene==='menu')drawMenu();if(S.scene==='remotes')drawShelf();
  document.querySelectorAll('#mine .a').forEach((a,i)=>a.classList.toggle('lit',i===S.f));
  const live=S.power==='on'||S.tour;
  $('dots').innerHTML||( $('dots').innerHTML=KEYS.map((k,i)=>`<button class="key" tabindex="-1" data-f="${i}" style="${hues(i)}"><span class="dot"></span><span class="name">${k}</span><span class="goes"></span></button>`).join(''));
  [...$('dots').children].forEach((b,i)=>{const a=S.map[i],m=missing(a);
    {const q=near()&&R.zoom.size(i),[x,y]=R.at[i],z=b.style;z.left=q?(x-q[0]/2)*4.6+'px':'';z.top=q?150+ZY()+(y-(y<440&&R.zoom.lift||0)-q[1]/2)*4.6+'px':'';z.width=q?q[0]*4.6+'px':'';z.setProperty('--h',q?q[1]*4.6+'px':'')}
    b.className='key'+(near()&&R.zoom.size(i)[0]>R.zoom.size(i)[1]?' bar':'')+(Z()&&String(ask)===String(i+1)?' ask':'')+(a&&!m?' set':'')+(live?'':' asleep')+(S.f===i?' on':'');
    const inner=m?I.alert:a?badge(a):I.tv,d=b.firstChild; if(d.dataset.v!==inner){d.innerHTML=inner;d.dataset.v=inner}
    const mine=a&&!m; // your app on top, the button it sits on below
    roll(b.children[1],a?S.label[a]||a:KEYS[i],S.f===i&&S.scene==='home'); b.lastChild.textContent=m?'Not installed':mine?KEYS[i]:'TV default'; b.lastChild.classList.toggle('warn',!!m)});
  const st={on:['motekey is on',I.check],off:['motekey is off',I.power],stuck:['Not started yet',I.alert]}[S.power];
  $('foot').innerHTML=`<button tabindex="-1" data-f="6" class="pill${live?'':' bad'}${S.f===6?' on':''}">${st[1]}${st[0]}</button><button tabindex="-1" data-f="7" class="pill${S.f===7?' on':''}">${I.menu}Menu${S.known?'<i class="flag"></i>':''}</button>`;
  if(S.tour)$('foot').innerHTML=`<span class="steps">${[1,2,3,4].map(n=>`<i class="${n<=S.tour?'y':''}"></i>`).join('')}</span><span class="calm">${S.first?'Just practice. Nothing is saved yet.':'Just practice. Your own buttons stay as they are.'}</span>`;
  $('panel').innerHTML=panel();fit($('panel').querySelector('h2'));
  const say=S.scene==='home'||S.scene==='menu'?[...$(S.scene==='menu'?'info':'panel').querySelectorAll('h2,p,li,.act.on,.look.on')].map(e=>e.textContent).join('. '):S.scene==='intro'?[...$('intro').querySelectorAll('h2,p')].map(e=>e.textContent).join('. '):S.scene==='splash'?(S.why==='welcome'?'Welcome to motekey':'motekey'):S.scene==='pick'?opts()[S.row].label:S.scene!=='done'?'':[...$('done').querySelectorAll('h2,p')].map(e=>e.innerHTML.replace('<br>',' ')).join('. ');
  if($('live').textContent!==say)$('live').textContent=say;
}
/* Tutorial: practice on the real screen. 1 move to YouTube, 2 open it, 3 choose an app, 4 press the button, 5 done.
   It works on an empty copy of the buttons, so nothing the person has set can change. */
const leave=()=>`<div class="hint quiet"><span class="cap">Back</span>${S.first?'Skip':'Leave'} the tutorial</div>`;
let kept;
const goodbye=()=>setTimeout(()=>Native.leave(),220); // the press is seen first
/* Start screen: the logo's dots light up one by one, then fly out and become the six buttons.
   why: 'open' is a normal start, 'first' goes on to the intro, 'welcome' closes the first run. Any key skips it. */
let landing2,turn=start.turn;
/* One animation per normal start, in turn: the dots light up as above, then these, then from the top. Never on the first run or the welcome.
   Each gives dot i its [keyframes, duration, delay]. Dots sit 18.75 apart sideways and 19.5 down, in the logo's own units. */
const X=i=>i%3*18.75,Y=i=>(i>2)*19.5,RING=[0,1,2,5,4,3],at=(x,y,s=1,offset)=>({transform:`translate(${x}px,${y}px) scale(${s})`,...(offset&&{offset})});
const DANCE=[
  i=>[[at(0,0),at(0,0,0,.4),at(0,0,0,.55),at(0,0,1.18,.8),at(0,0)],750,i*80], // vanish and return one by one
  i=>[[at(0,0),at(0,-11,1,.35),at(0,3,1,.7),at(0,0)],600,i%3*110+(i>2)*55], // a wave
  i=>[[0,1,2,3,4,5,6].map(k=>{const p=RING[(RING.indexOf(i)+k)%6];return at(X(p)-X(i),Y(p)-Y(i))}),1300,0], // run around in a ring
  i=>{const x=18.75-X(i),y=9.75-Y(i);return[[at(0,0),at(x,y,.7,.35),at(x,y,.7,.5),at(-x/4,-y/4,1,.75),at(0,0)],950,0]}, // gather and burst
  i=>[[{...at(0,0),opacity:1},{...at(0,26,.6,.3),opacity:0},{...at(0,-34,1,.31),opacity:0},{...at(0,3,1,.75),opacity:1},{...at(0,0),opacity:1}],850,[0,2,4,1,3,5][i]*60], // fall and rain back in
  i=>[[at(0,0),at(0,0,.45,.3),at(0,0,1.25,.65),at(0,0)],420,[0,4,2,3,1,5][i]*130]]; // pressed like buttons
function splash(why){
  const el=$('splash');S.why=why;S.first=why==='first';el.className='scene off '+why;
  el.innerHTML=(why==='welcome'?'<p>Welcome to</p>':'')+$('home').querySelector('.logo').outerHTML;
  const big=el.querySelector('svg');big.setAttribute('class','big');
  [...big.querySelector('g').children].forEach((d,i)=>d.style.animationDelay=(why==='welcome'?500:250)+i*140+'ms');
  let ms=1600;
  if(why==='open'&&!still.matches){
    const n=turn;turn=(turn+1)%(DANCE.length+1);Native.turn(turn);
    if(n){el.classList.add('dance');ms=0;
      [...big.querySelector('g').children].forEach((d,i)=>{const[k,duration,wait]=DANCE[n-1](i),delay=350+wait;d.animate(k,{duration,delay,easing:'ease-in-out'});ms=Math.max(ms,delay+duration+150)})}
  }
  void el.offsetWidth;show('splash');
  clearTimeout(landing2);landing2=setTimeout(land,still.matches?1200:why==='welcome'?2300:ms);
}
function land(){
  clearTimeout(landing2);if(S.scene!=='splash')return;
  if(S.ready<7){landing2=setTimeout(land,60);return} // the apps and the remote are still being read
  if(S.why==='first')return intro(0);
  const st=$('stage').getBoundingClientRect(),k=st.width/1920,el=$('splash');
  el.getAnimations({subtree:true}).forEach(a=>a.finish());
  const from=[...el.querySelector('g').children].map(d=>{const b=d.getBoundingClientRect();return[(b.x+b.width/2-st.x)/k,(b.y+b.height/2-st.y)/k,b.width/2/k]});
  el.classList.add('flown');
  if(S.why==='welcome'){S.welcomed=true;Native.welcomed()}
  S.f=0;show('home');fly(from);
}
/* The very first start: a question, then the remote with its six buttons lighting up, then the tutorial.
   After the start screen, motekey's name stays off until the welcome at the end. */
const INTRO=['<h2>Tired of a button you never use?</h2>',()=>`<h2>Make it yours</h2><p>Your remote has ${MANY} app buttons. You choose what each one opens.</p>${ok('Show me how')}`];
function intro(beat){
  clearTimeout(landing2);S.beat=beat;
  if(!beat){S.first=S.remote=true;hold();S.f=0;landing2=setTimeout(()=>intro(1),2800)}
  $('intro').innerHTML=beat?INTRO[1]():INTRO[0];show('intro');
  if(beat&&!still.matches)document.querySelectorAll('#mine .a').forEach((a,i)=>a.animate([{opacity:.12},{opacity:1}],{duration:260,delay:480+i*130,fill:'backwards'}));
}
const hold=()=>{if(!kept)kept=S.map;S.map=Array(N).fill(null)}; // practice never touches the real buttons
function startTour(from){if(held!==hand)use(hand);hold();S.tour=1;S.f=0;show('home');fly(from)}
function stopTour(){if(kept)S.map=kept;kept=null;if(!S.tour)return;S.tour=0;if(S.scene==='pick'||S.scene==='done')grow(false)}
const nextKey=()=>S.scene!=='home'?null:S.tour===1?(N===2?'right':C5()&&S.f===4?'down':N===5&&S.f===4?'up':C2()?(S.f%2?'left':S.f<GOAL?'down':'up'):S.f%3<2?'right':'up'):S.tour===2?'ok':S.tour===4?(S.power==='on'?GOAL+1:'ok'):null;
const Many=()=>MANY[0].toUpperCase()+MANY.slice(1);
function tourPanel(){const k=KEYS[GOAL];
  return {1:`${Z()||P()&&N===2?'<h2>Just like your remote</h2><p>These are its '+MANY+' app buttons.':P()?`<h2>${Many()} buttons</h2><p>These are the app buttons on your remote.`:N===2?'<h2>Two dots, two buttons</h2><p>Each dot is an app button on your remote.':`<h2>${Many()} dots, ${MANY} buttons</h2><p>Each dot is an app button on your remote.`} Go to <b>${k}</b> with the arrows.</p>${Z()&&N===2?`<div class="hint"><span class="cap down">${I.r}</span>Press right</div>`:''}`,
    2:`<h2>Now open it</h2><p>Press <b>OK</b> to choose what the ${k} button opens.</p>`,
    4:`<h2>${nm(S.map[GOAL])} is set</h2><p>${S.power==='on'?`Try it: press the <b>${k}</b> button on your remote.`:`The button works once motekey is on. Press <b>OK</b> to go on.`}</p>`}[S.tour]+leave()}
function tourPress(k){
  if(S.tour===5){if(k==='ok'||k==='back'){const w=S.first;stopTour();w?splash('welcome'):show('home')}return}
  if(S.tour===3){const n=opts().length;
    if(k==='back'||k==='left'){S.tour=2;return closePick(false)}
    if(k==='ok'&&S.row>0){S.tour=4;return closePick(true)}
    const to=Math.max(0,Math.min(n-1,S.row+({up:-1,down:1}[k]||0)));if(to!==S.row){S.row=to;moveRow();draw()}return}
  if(k==='back'){const w=S.first;stopTour();if(w)return splash('welcome');S.m=3;return show('menu')}
  if(S.tour===1){
    const f=S.f,to=k==String(GOAL+1)?GOAL:N===2?{left:0,right:1,up:f,down:f}[k]:C5()?{down:f,...FIVE[f]}[k]:C2()?{left:f%2?f-1:f,right:f%2?f:f+1,up:f<2?f:f-2,down:f<N-2?f+2:f}[k]:{left:f%3?f-1:f,right:f%3<2&&f+1<N?f+1:f,up:f<3?f:f-3,down:f<3?Math.min(f+3,N-1):f}[k];
    if(to===undefined)return;S.f=to;if(to===GOAL)S.tour=2;return draw()}
  if(S.tour===2&&k==='ok'){S.tour=3;return openPick()}
  if(S.tour===4&&(k==String(GOAL+1)||S.power!=='on'&&k==='ok')){S.tour=5;const a=S.map[GOAL];
    $('done').innerHTML=`<div class="say"><h2>${nm(a)} opens</h2><p>${S.power==='on'?'Buttons you set work like this<br>from any screen on the TV.':'Once motekey is on, buttons you set<br>work like this from any screen.'}</p><p class="undo">To undo one, choose TV default.</p><div class="hint"><span class="cap">OK</span>Finish</div></div>${badge(a)}`;
    fit($('done').querySelector('h2'));grow(true);show('done')}
}
function panel(){
  if(S.tour)return tourPanel();
  const f=S.f,live=S.power==='on';
  if(f<N){const a=S.map[f],m=missing(a);
    const line=m?`It is not installed any more. For now, the <b>${KEYS[f]}</b> button does what the TV normally does.`:a?`Opens from the <b>${KEYS[f]}</b> button${live?'':' once motekey is on'}`:'Does what the TV normally does';
    return `<h2>${a?nm(a):KEYS[f]}</h2><p>${line}</p>${ok(a?'Choose another app':'Choose an app')}${live?jumpLine():''}`}
  if(f===6)return {on:`<h2>motekey is on</h2><p>Your buttons open the apps you chose.</p>`,off:`<h2>motekey is off</h2><p>The app buttons do what the TV normally does. Turn it on in Accessibility settings.</p>`,
    stuck:`<h2>Not started yet</h2><p>motekey is turned on, but the TV has not started it. Run the installer from your PC again to allow it.</p>`}[S.power]+ok('Open Accessibility settings');
  return `<h2>Menu</h2><p>${S.known?`<b>Version ${nx()} is ready to install.</b>`:'Updates, your remote, the tutorial and about.'}</p>${ok('Open the menu')}`;
}
// 1.1-beta.4 is shown as 1.1 beta 4
const named=v=>v.replace(/-beta\.([\d.]+)$/,' beta $1'), trial=()=>S.have.includes('-');
const v=()=>esc(named(S.have)), nx=()=>esc(named(S.next));
const act=(i,t)=>`<button class="act${S.b===i?' on':''}" tabindex="-1" data-b="${i}">${t}</button>`;
function updates(){
  return {idle:`<h2>Version ${v()}</h2><p>${trial()?'A beta, for testing. The finished version will show up here.':'Installed on this TV.'}</p>${ok('Check for updates')}`,
    checking:`<h2>Checking…</h2><p>Looking for a newer version on GitHub.</p>`,
    latest:`<h2>${trial()?'Nothing newer yet':'Up to date'}</h2><p>${trial()?`You have ${v()}. The finished version is not out yet.`:`${v()} is the latest version.`}</p>${ok('Check again')}`,
    mine:`<h2>New in ${esc(named(S.mineOf))}</h2><ul>${S.mine.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>${ok('Close')}`,
    soon:`<h2>Almost ready</h2><p>A new version is out, but it is still being prepared. Try again in a minute.</p>${ok('Try again')}`,
    offline:`<h2>No connection</h2><p>motekey could not reach GitHub. Check the TV’s internet, then try again.</p>${ok('Try again')}`,
    found:S.notes?`<h2>New in ${nx()}</h2><ul>${S.news.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><div class="acts">${act(1,'Update')}${act(2,'Close')}</div>`:`<h2>${nx()} is here</h2><p>You have ${v()}. Your buttons stay as they are.</p><div class="acts">${act(1,'Update')}${act(2,'Release notes')}</div>`,
    loading:`<h2>Downloading</h2><p>Version ${nx()}</p><div class="load">${HUE.map((c,i)=>`<i style="--c:${c}" class="${i<S.prog?'y':''}"></i>`).join('')}</div>`,
    failed:`<h2>Not installed</h2><p>Android did not install the update. You still have ${v()}.</p>${ok('Try again')}`,
    confirm:`<h2>Almost done</h2><p>Confirm the installation on the next screen.</p>`}[S.upd];
}
const LOOKS=[['zoom','Zoom'],['dots','Circles'],['pills','Pills']], looks=()=>(R.looks||['dots','pills']).map(v=>LOOKS.find(l=>l[0]===v));
const mini=v=>N===2?mini2(v):v==='zoom'?`<svg viewBox="0 0 200 150" aria-hidden="true"><path fill="#53648f" d="M16 0h168v150H16z"/>${N===5?HUE.slice(0,5).map((c,i)=>i===4?ci(56,28,19,c):`<rect x="${i%2?106:28}" y="${i<2?58:102}" width="66" height="32" rx="16" fill="${c}"/>`).join('')+ci(100,28,19,'#18223d')+ci(144,28,19,'#18223d'):HUE.map((c,i)=>ci(50+i%3*50,i<3?48:102,21,c)).join('')}</svg>`:N===4?mini4(v):N===5?mini5(v):`<svg viewBox="0 0 256 150" aria-hidden="true">${HUE.map((c,i)=>{if(v==='dots')return`<circle cx="${40+i%3*88}" cy="${i<3?36:114}" r="32" fill="${c}"/>`;
  const x=i%2?130:26,y=(i>>1)*52+2,h=42,q=h/2,w=100;return`<path fill="${c}" d="${i%2?`M${x} ${y}h${w-q}a${q} ${q} 0 0 1 0 ${h}h${q-w}z`:`M${x+w} ${y}h${q-w}a${q} ${q} 0 0 0 0 ${h}h${w-q}z`}"/>`}).join('')}</svg>`;
const mini4=v=>`<svg viewBox="0 0 256 150" aria-hidden="true">${HUE.slice(0,4).map((c,i)=>v==='dots'?ci(78+i%2*100,i<2?36:114,32,c):`<rect x="${i%2?134:22}" y="${i<2?26:82}" width="100" height="42" rx="21" fill="${c}"/>`).join('')}</svg>`;
const mini5=v=>`<svg viewBox="0 0 256 150" aria-hidden="true">${HUE.slice(0,5).map((c,i)=>v==='dots'?ci(40+i%3*88,i<3?36:114,32,c):`<rect x="${i===4?78:i%2?134:22}" y="${i===4?2:i<2?54:106}" width="100" height="42" rx="21" fill="${c}"/>`).join('')}</svg>`;
const mini2=v=>{const[a,b]=HUE;return`<svg viewBox="0 0 200 150" aria-hidden="true">${v==='zoom'?`<path fill="#e3e8f3" d="M20 0h160v150H20z"/>${ci(60,8,26,'#fff')}${ci(140,8,26,'#fff')}${ci(60,82,30,a)}${ci(140,82,30,b)}<rect x="48" y="130" width="104" height="40" rx="20" fill="#a9b5cf"/>`
  :v==='dots'?ci(52,75,38,a)+ci(140,75,38,b):`<path fill="${a}" d="M97 54H33a21 21 0 0 0 0 42h64z"/><path fill="${b}" d="M103 54h64a21 21 0 0 1 0 42h-64z"/>`}</svg>`};
function drawMenu(){
  const rows=[[I.down,'Updates',`<em>${v()}</em>`],[I.rem,'Show remote',`<i class="sw${S.remote?' y':''}"></i>`],[I.look,'Button design','<em></em>'],[I.play,'Tutorial',''],[I.info,'About',''],[I.two,'Choose your remote','<em></em>']];
  if(!$('items').children.length)$('items').innerHTML=rows.map((x,i)=>`<button class="item" tabindex="-1" data-m="${i}">${x[0]}<span>${x[1]}</span>${x[2]}</button>`).join('');
  [...$('items').children].forEach((b,i)=>{b.classList.toggle('on',i===S.m&&!S.b);b.style.order=[0,1,3,4,5,2][i]});$('items').children[5].querySelector('em').textContent=S.list.length||'';$('items').classList.add('more');
  const up=$('items').children[0];up.classList.toggle('new',S.known);up.querySelector('span').textContent=S.known?'New update':'Updates';up.querySelector('em').textContent=named(S.known?S.next:S.have);
  $('items').children[2].querySelector('em').textContent=LOOKS.find(([v])=>v===S.look)[1];
  $('items').querySelector('.sw').classList.toggle('y',S.remote);
  if($('info').classList.contains('slim')&&S.m!==1&&!still.matches)$('info').animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],280);
  $('info').classList.toggle('slim',S.m===1);$('info').classList.toggle('about',S.m===4);
  $('info').innerHTML=[updates,()=>`<h2>Remote is ${S.remote?'shown':'hidden'}</h2><p>${S.remote?(S.look==='zoom'?'Your buttons are shown on it, up close.</p>':'It stands next to your buttons and lights up the one you are on.</p>')+(S.who?`<p class="model">Model: ${esc(R.title)}</p>`:''):'The main screen shows only your '+MANY+' buttons.</p>'}${ok(S.remote?'Hide it':'Show it')}`,
    ()=>`<h2>Button design</h2><p>How your ${MANY} buttons look on the main screen.</p><div class="looks${looks().length>2?' three':''}">${looks().map(([v,t],i)=>`<button class="look${S.b===i+1?' on':''}" tabindex="-1" data-b="${i+1}" aria-pressed="${S.look===v}">${mini(v)}<span>${S.look===v?I.check:''}${t}</span></button>`).join('')}</div>${S.b&&S.look===looks()[S.b-1][0]?'<div class="hint"><span class="cap">Back</span>Done</div>':ok(S.b?'Use '+looks()[S.b-1][1].toLowerCase():'Choose')}`,
    ()=>`<h2>Tutorial</h2><p>Set up a button in four small steps. It is only practice, so your own buttons stay as they are.</p>${ok('Start')}`,
    ()=>`<h2>motekey</h2><p>Hotkeys for your TV remote<br>Version ${v()}</p><p class="small">It cannot read your screen, and it goes online only to check for updates.</p><p class="small">github.com/razandtim/motekey</p>${BY}<p class="made">Developed by Razvan Andrei Timofte</p><p class="fine">An independent project, not affiliated with TCL, Google or any other brand.</p>`,
    ()=>`<h2>Choose your remote</h2><p>${S.list.length>1?NUM[S.list.length]+' remotes are paired with this TV. Press any button on one, and motekey switches to it by itself.':S.list.length?'One remote is paired with this TV. You can add another one.':'motekey does not see a remote it knows yet. You can add one.'}</p>${ok(S.list.length>1?'See them':'Open')}`][S.m]();
}
function update(){
  if(S.upd==='mine'){S.upd=rest();return draw()}
  if(S.job||S.upd==='confirm')return;
  const get=S.known;S.b=0;S.notes=false;S.prog=0;S.upd=S.job=get?'loading':'checking';draw();
  get?Native.install():Native.check();
}
const opts=()=>[{app:null,label:'TV default'},...(R.warn!=null&&R.warn!==S.f&&S.hub&&!S.tour?[{app:ALL,label:'All apps'}]:[]),...S.apps.map(a=>({app:a,label:S.label[a]}))];
function drawRows(){
  const cur=S.map[S.f],o=opts();
  $('rows').innerHTML=o.map((x,i)=>`<button tabindex="-1" data-row="${i}" class="row${i===S.row?' on':''}">${badge(x.app)}<span class="t">${esc(x.label)}</span><span class="used">${x.app?S.map.map((a,j)=>a===x.app&&j!==S.f?`<i style="--c:${HUE[j]}" title="${KEYS[j]}"></i>`:'').join(''):''}</span>${x.app===cur?I.check:''}</button>`).join('');
  moveRow();
}
function moveRow(){
  const o=opts(),h=o.length*104,y=Math.max(Math.min(90,540-52-S.row*104),Math.min(90,990-h));
  [...$('rows').children].forEach((r,i)=>{r.classList.toggle('on',i===S.row);roll(r.querySelector('.t'),o[i].label,i===S.row)});
  $('rows').style.transform=`translateY(${y}px)`;
  const a=o[S.row].app,cur=S.map[S.f];queueMicrotask(()=>fit($('say').querySelector('h2')));
  $('say').innerHTML=`<h2>${a?nm(a):KEYS[S.f]}</h2><p>${a?`opens from the<br><b>${KEYS[S.f]}</b> button`:'does what the TV<br>normally does'}</p><div class="hint">${S.tour?(a?'<span class="cap">OK</span><span class="t">Choose '+nm(a)+'</span>':`<span class="cap down">${I.d}</span>Go down to an app you like`):`<span class="cap">Back</span><span class="t">${missing(cur)||!cur?'Leave it as it is':'Keep '+nm(cur)}</span>`}</div>`;
}
function grow(open){
  dress();
  const K=near()&&$('dots').children[S.f],D=K&&K.firstChild;
  const i=S.f,x=K?940+K.offsetLeft+(D.offsetWidth-D.offsetHeight)/2:N===2&&!P()?$('dots').offsetLeft+i*(Z()?448:444):N===4&&!P()?$('dots').offsetLeft+i%2*420:C5()?$('dots').offsetLeft+$('dots').children[i].offsetLeft+99:P()?96+(i%2)*(N===4?434:423)+(N===4?99:104.5):96+(i%3)*304,y=K?K.offsetTop:N===2?$('dots').offsetTop:C5()?$('dots').offsetTop+$('dots').children[i].offsetTop:P()?$('dots').offsetTop+(i/2|0)*236:178+(i/(N===4?2:3)|0)*(232+34+(document.querySelector('.key').offsetHeight-232)),k=(K?D.offsetHeight:P()?208:Z()?271:N===2?360:232)/1680,el=$('field');
  const small=`translate(${x+680}px,${y+300}px) scale(${k})`; el.style.setProperty('--c',HUE[i]);
  el.getAnimations().forEach(a=>a.cancel()); el.style.visibility=open?'visible':'hidden';
  if(still.matches)return;
  const vis={visibility:'visible'};
  el.animate(open?[{transform:small,...vis},{transform:'none',...vis}]:[{transform:'none',...vis},{transform:small,...vis}],{duration:open?460:340,easing:open?'cubic-bezier(.16,1,.3,1)':'cubic-bezier(.3,0,.1,1)'});
  if(!Z())return;
  const dot=$('dots').children[i].firstChild; // the circle is this button, which stays empty until it is back. Then the icon comes
  dot.animate([{opacity:0},{opacity:0}],open?200:325);
  if(!open&&dot.firstElementChild)dot.firstElementChild.animate([{opacity:0},{opacity:0,offset:.68},{opacity:1}],480);
}
function show(s){if(s!=='pick')calm();S.scene=s;for(const n of['home','menu','pick','done','splash','intro','remotes'])$(n).classList.toggle('off',n!==s);draw()}
/* The Apps button is the way to all apps, so one button always keeps it. Give the button that has it something else,
   and All apps moves on: to the button picked in the warning, which starts at TV+, or else at one nobody has changed yet. */
const has=i=>i===R.warn?!S.map[i]||S.map[i]===ALL:S.map[i]===ALL;
function moves(f,app,pick){ // everything that changes when button f gets this app
  const go=[[f,app]];
  if(R.warn==null||S.tour||!S.hub)return go;
  if(f===R.warn&&!app)S.map.forEach((a,i)=>{if(i!==f&&a===ALL)go.push([i,null])}); // back home: the button that kept it is free again
  if(!has(f)||app===ALL||f===R.warn&&!app||S.map.some((a,i)=>i!==f&&has(i)))return go;
  const spare=[4,2,1,0].filter(i=>i!==f&&i!==R.warn),to=pick??(f===R.warn?spare.find(i=>!S.map[i])??4:R.warn);
  go.push([to,to===R.warn?null:ALL]);return go;
}
const risky=()=>{const f=S.f,a=opts()[S.row].app;return has(f)&&!(f===R.warn&&!a)&&(S.hub?moves(f,a).length>1:f===R.warn)};
/* "Careful!": the whole screen turns into a warning, and All apps is carried to its new button on the drawn remote.
   OK has to be held for a second, so that a hasty press changes nothing. go: what would change. */
const care={on:false,go:[],to:null,next:0,held:0};
const spot=i=>[1080+R.at[i][0]*3.1,-690+R.at[i][1]*3.1]; // a button of the big drawn remote
function warn(){
  const go=moves(S.f,opts()[S.row].app),[to]=go[1]||[];
  Object.assign(care,{on:true,go,to});$('care').getAnimations().forEach(x=>x.cancel());$('care').className='';
  $('care').innerHTML=`<div class="care-burst"></div><div class="care-words"><div class="care-top"><div class="care-alarm">${I.alert}</div><h2>Careful!</h2></div><p>${to!=null?`<b>${KEYS[S.f]}</b> shows all your apps. That must not get lost, so pick the button that keeps it.`:`<b>${KEYS[S.f]}</b> is the button that shows all your apps. To get it back, choose TV default.`}</p><div id="keeper"></div><div id="opts"></div></div><div id="drawn"></div>`;
  drawCare();drawKeeper();
  move('.care-burst',[{transform:'scale(0)'},{transform:'none'}],{duration:560,easing:'cubic-bezier(.3,0,.1,1)'});
  move('.care-words',[{opacity:0,transform:'translateY(50px)'},{opacity:1,transform:'none'}],{duration:520,delay:240});
  move('.care-alarm',[0,-16,14,-10,7,-4,0].map(d=>({transform:`rotate(${d}deg)`})),{duration:760,delay:540,easing:'ease-out'});
  move('.care-big',[{transform:'translateY(600px)'},{transform:'none'}],{duration:760,delay:200});
  move('.care-tag',[{opacity:0},{opacity:1}],{duration:420,delay:800});
  carry(S.f,1100);
}
function drawKeeper(){ // the button that keeps All apps: in words on the left, and on the drawn remote
  const a=care.go[0][1],f=S.f,to=care.to,moved=to!=null;
  const chip=(i,b,c)=>`<span class="care-chip ${c}" style="left:${spot(i)[0]-46}px;top:${spot(i)[1]-46}px">${badge(b)}</span>`;
  const tag=i=>`<span class="care-tag" style="${R.at[i][0]<100?'right:830px':KEYS[i].length>6?'right:18px;padding:0 22px':'left:1690px'};top:${spot(i)[1]-44}px">${KEYS[i]}</span>`;
  if(moved)$('keeper').innerHTML=`<button class="care-arrow" data-aim="-1" tabindex="-1">${I.prev}</button><div class="care-pick" style="--c:${HUE[to]}">${badge(ALL)}<span><b>${KEYS[to]}</b><span>${S.map[to]?`Instead of ${nm(S.map[to])}`:'Still on TV default'}</span></span></div><button class="care-arrow" data-aim="1" tabindex="-1">${I.next}</button>`;
  $('drawn').innerHTML=`<svg class="care-big" viewBox="0 0 200 1000" style="left:1080px;top:-690px;width:620px;height:3100px" aria-hidden="true">${R.art}${R.at.map((p,i)=>`<path d="${R.shape(p,i)}" fill="${i===f||i===to?HUE[i]:'#8391b8'}"/>`).join('')}${moved?`<path class="ring" d="${R.shape(R.at[to],to,4)}" fill="none" stroke="#fff" stroke-width="3"/>`:''}</svg>
    ${tag(f)}${moved?tag(to)+chip(to,ALL,'all'):''}${chip(f,a,'new')}`;
}
function aim(d){ // left and right: the next button, from the top of the remote down
  if(care.to==null)return;
  const from=care.to,all=[4,0,1,2,3].filter(i=>i!==S.f);
  care.to=all[(all.indexOf(from)+d+all.length)%all.length];care.go=moves(S.f,care.go[0][1],care.to);
  clearTimeout(care.next);drawKeeper();$('live').textContent=$('keeper').textContent;
  move('.care-pick',[{transform:`translateX(${d*40}px)`},{transform:'none'}],{duration:320});
  carry(from,0,true);
}
const move=(q,frames,t)=>{if(!still.matches)$('care').querySelectorAll(q).forEach(e=>e.animate(frames,{fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)',...t}))};
function carry(from,delay,quick){ // All apps lifts off its old button and lands on the new one, while the new app drops in. Shown again every few seconds
  if(!care.on||still.matches)return;
  if(care.to!=null){const by=spot(from).map((v,n)=>v-spot(care.to)[n]);
    move('.all',Array.from({length:21},(_,n)=>{const u=n/20,up=Math.sin(Math.PI*u);return{transform:`translate(${by[0]*(1-u)}px,${by[1]*(1-u)-up*(quick?70:150)}px) scale(${1+up*(quick?.35:.75)}) rotate(${-up*14}deg)`}}),{duration:quick?460:900,delay,easing:'cubic-bezier(.45,0,.2,1)'})}
  if(!quick)move('.new',[{opacity:0,transform:'translateX(420px) scale(1.5)'},{opacity:1,offset:.3},{opacity:1,transform:'none'}],{duration:620,delay:delay+430});
  move('.ring',[{opacity:0,strokeWidth:1},{opacity:1,strokeWidth:6,offset:.3},{opacity:1,strokeWidth:3}],{duration:700,delay:delay+(quick?300:800)});
  care.next=setTimeout(()=>carry(S.f,0),delay+4600);
}
function drawCare(){
  const[[f,a]]=care.go;
  $('opts').innerHTML=`<button class="care-hold" tabindex="-1"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="care-fill" cx="60" cy="60" r="50" pathLength="100" transform="rotate(-90 60 60)"/><text x="60" y="73" text-anchor="middle">OK</text></svg><span><b>Hold OK to change ${care.go.length>1?'both':'it'}</b><span>${a?`${KEYS[f]} opens ${nm(a)}`:`${KEYS[f]} goes back to TV default`}</span></span></button>
    <button class="care-back" tabindex="-1"><span class="cap">Back</span>Leave it as it is</button>`;
  $('live').textContent=$('care').querySelector('.care-words').textContent;
}
function letGo(){clearTimeout(care.held);$('care').classList.remove('holding')} // OK came up too early, so nothing changes
function calm(){ // the warning goes away
  if(!care.on)return;care.on=false;letGo();clearTimeout(care.next);$('care').className='off';
}
function carePress(k){
  if(k==='back'){calm();return draw()}
  if((k==='left'||k==='right')&&!$('care').classList.contains('holding'))return aim(k==='left'?-1:1);
  if(k==='ok'){letGo();$('care').classList.add('holding');care.held=setTimeout(agree,1000)}
}
function agree(){
  const go=care.go;calm();closePick(true,go);
  if(go[1]&&!still.matches)$('dots').children[go[1][0]].firstChild.animate([{transform:'scale(.8)'},{transform:'scale(1.12)',offset:.45},{transform:'none'}],{duration:700,delay:260,easing:'ease-out'}); // here it is now
}
function openPick(){S.row=Math.max(0,opts().findIndex(o=>o.app===S.map[S.f]));drawRows();grow(true);show('pick')}
function closePick(save,go=save?moves(S.f,opts()[S.row].app):[]){for(const[i,a]of go){S.map[i]=a;if(!S.tour){const k=R.keys[i];S.all[k]=a;Native.set(k,a,S.label[a]||null)}}grow(false);show('home')}
/* Hold OK on Updates: what is new in the version you have, with a little dance of the logo */
const onUpdates=()=>S.scene==='menu'&&!S.m&&!S.tour&&S.upd!=='mine'&&S.upd!=='confirm'&&S.job!=='loading';
function mine(u){
  if(!onUpdates())return; // the person has moved on
  S.mine=u.notes;S.mineOf=u.version;
  S.b=0;S.notes=false;S.upd='mine';draw();if(still.matches)return;
  const f=DANCE[Math.floor(Math.random()*DANCE.length)];
  [...$('menu').querySelector('.logo g').children].forEach((d,i)=>{const[k,duration,delay]=f(i);d.animate(k,{duration,delay,easing:'ease-in-out'})});
}
function press(k,glow=true){
  if(!S.scene)return;if(care.on)return carePress(k);if(S.scene==='remotes')return shelfPress(k);peek(false);if(glow)tap(k);
  if(S.scene==='intro')return k==='back'?goodbye():S.beat?(k==='ok'&&startTour()):intro(1);
  if(S.scene==='splash'){return land()}
  if(S.tour)return tourPress(k);
  if(/^[1-6]$/.test(k)){const i=k-1;
    if(S.scene==='pick')closePick(false);S.upd=rest();S.f=i;return show('home')}
  if(S.scene==='pick'){const n=opts().length;
    if(k==='up'&&S.row>0){S.row--;moveRow();draw()} if(k==='down'&&S.row<n-1){S.row++;moveRow();draw()}
    if(k==='ok')return risky()?warn():closePick(true); if(k==='back'||k==='left')closePick(false); return}
  if(S.scene==='menu'){
    if(S.m===2&&S.b){
      if(k==='ok'){S.look=looks()[S.b-1][0];start.look=start.looks[held]=S.look===R.look?'':S.look;Native.look(held,start.look)}else if(k==='back'||k==='left')S.b=k==='left'?S.b-1:0;else if(k==='right')S.b=Math.min(S.b+1,looks().length);
      return draw()}
    if(S.m===2&&(k==='ok'||k==='right')){S.b=looks().findIndex(([v])=>v===S.look)+1;return draw()}
    if(S.b){
      if(k==='ok'){if(S.b===1)return update();S.notes=!S.notes;return draw()}
      if(k==='back'&&S.notes)S.notes=false;
      else if(k==='back'||k==='left')S.b=k==='left'?S.b-1:0;
      else if(k==='right')S.b=2;
      if(!S.b)S.notes=false;return draw()}
    if(S.m===0&&S.upd==='found'&&(k==='ok'||k==='right')){S.b=1;return draw()}
    if(k==='back'||k==='left'){S.upd=rest();return show('home')}
    if(k==='ok'){if(S.m===0)return update();if(S.m===1){S.remote=!S.remote;Native.showRemote(S.remote);draw()}if(S.m===3)startTour();if(S.m===5){at2=remotes().indexOf(held);show('remotes')}return}
    const row=[0,1,5,2,3,4],to=row[Math.max(0,Math.min(row.length-1,row.indexOf(S.m)+({up:-1,down:1}[k]||0)))];if(to!==S.m){S.upd=rest();S.m=to;draw()}return}
  if(k==='back')return goodbye();
  if(k==='ok')return S.f<N?openPick():S.f===6?setTimeout(()=>Native.settings(),220):(S.m=0,show('menu'));
  const f=S.f;let to=(Z()&&N===2?{left:[7,0][f]??6,right:[1,1][f]??(f===6?7:0),up:f<N?f:0,down:f<N?7:f}:N===2?{left:f<N?0:6,right:f<N?1:7,up:f<N?f:f-6,down:f<N?f+6:f}:C5()&&f<N?{down:f+4,...FIVE[f]}:C2()?{left:f<N?(f%2?f-1:f):6,right:f<N?(f%2?f:f+1):7,up:f<2?f:f<N?f-2:f-8+(N&~1),down:f<N-2?f+2:f<N?f+8-N:f}:{left:f<6?(f%3?f-1:f):6,right:f<N?(f%3<2&&f+1<N?f+1:f):7,up:f<3?f:f<6?f-3:f-3,down:f<3?Math.min(f+3,N-1):f<6?(f===3?6:7):f})[k];
  if(near())to=k==='left'&&f<N&&to===f?7:k==='right'&&f===7?0:to; // the two buttons below are on the left here
  if(to!==undefined&&to!==f){S.f=to;draw()}
}
$('stage').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.r)return at2===+b.dataset.r?shelfPress('ok'):(at2=+b.dataset.r,draw());if(care.on)return b.dataset.aim?aim(+b.dataset.aim):b.className==='care-back'&&carePress('back');
  if(b.dataset.b){S.b=+b.dataset.b;press('ok')}else if(b.dataset.row){S.row=+b.dataset.row;press('ok')}else if(b.dataset.f&&S.tour){if(+b.dataset.f===GOAL&&S.tour<3)press(S.tour===1?String(GOAL+1):'ok')}else if(b.dataset.f){S.f=+b.dataset.f;draw();press('ok')}else if(b.dataset.m){const m=+b.dataset.m;S.b=0;S.notes=false;if(m!==S.m){S.upd=rest();S.m=m;draw()}press('ok')}});
$('stage').addEventListener('pointerdown',e=>{if(e.target.closest('.care-hold'))carePress('ok')});for(const t of['pointerup','pointercancel'])addEventListener(t,letGo);
$('stage').addEventListener('wheel',e=>{if(S.scene!=='pick')return;e.preventDefault();if(Math.abs(e.deltaY)<4||e.timeStamp-spun<70)return;spun=e.timeStamp;press(e.deltaY>0?'down':'up')},{passive:false});
/* ---- More than one remote ---- */
// held: the remote on the screen. hand: the one pressed last. They differ while you set up a remote with another one
let held,hand,at2=0; // at2: the place in "Choose your remote", the + included
const NAV=['up','down','left','right','ok','back'], EASE='cubic-bezier(.16,1,.3,1)', NUM={1:'One',2:'Two',3:'Three',4:'Four',5:'Five',6:'Six'};
const known=m=>REMOTES[m]?m:'', entry=m=>S.list.find(r=>r.model===m), gone=m=>!!entry(m)&&!entry(m).on;
const remotes=()=>S.list.length?S.list.map(r=>r.model):[held]; // with none found, the one motekey guesses
function use(m){
  held=m;start.look=start.looks[m]||'';setRemote(m);
  const e=S.who=entry(m)||null;if(e&&m!==start.model)Native.model(start.model=m);
  const name=e?e.name:'';$('rname').textContent=name+(name&&!e.on?', not connected':'');$('rname').parentNode.hidden=!name;
}
// First the old remote leaves, all the way, then the one you just picked up comes from below. They are never on the screen together
const GONE=280;
function swapTo(m){
  const old=$('mine'),seen=!old.classList.contains('away')&&!still.matches,ghost=old.cloneNode(true),from=getComputedStyle(old).transform,zoomed=Z();
  document.querySelectorAll('.ghost').forEach(g=>g.remove());
  if(S.scene==='menu'&&S.m===2)S.b=0;
  S.f=0;old.classList.add('away');use(m);draw();
  if(!seen)return;
  ghost.classList.add('ghost','all');$('stage').append(ghost);
  const LOW='translate(0px,960px) scale(1)'; // below the screen, at its normal size: a zoomed one shrinks on its way out and grows on its way in
  ghost.animate([{transform:from==='none'?'translate(0px,0px) scale(1)':from},{transform:LOW}],{duration:GONE,easing:zoomed?'cubic-bezier(.5,0,.8,.6)':'cubic-bezier(.5,0,.9,.5)',fill:'forwards'}).onfinish=()=>ghost.remove();
  if(Z()){
    ride.forEach(a=>a.cancel());const t={duration:760,delay:GONE,easing:EASE,fill:'backwards'};
    ride=[$('mine').animate([{transform:LOW},{transform:NEAR()}],t),
      $('dots').animate([{transform:lay(1624,1110,1)},{transform:'translate(0px,0px) scale(1)'}],t)];
    $('panel').animate([{opacity:0},{opacity:0,offset:.5},{opacity:1}],GONE+300);return}
  $('mine').animate([{transform:'translateY(960px)'},{transform:'none'}],{duration:700,delay:GONE,easing:EASE,fill:'backwards'});
  if(S.scene!=='home')return;
  fly(R.at.map(([x,y])=>[1624+x,150+y+960,R.r])); // they come up with the remote
  [...$('dots').children].forEach(d=>d.firstChild.getAnimations().forEach(a=>a.effect.updateTiming({delay:GONE+a.effect.getTiming().delay})));
  clearTimeout(landing);landing=setTimeout(()=>$('dots').classList.remove('flying'),GONE+300);
}
function handed(m,k,glow=true){ // a button on remote m went down
  if(!S.scene)return;
  const app=/^[1-6]$/.test(k),other=m!==hand;hand=m;
  if(other||gone(m)){const e=entry(m);if(!e)S.list.push({name:'',model:m,on:true});else if(!e.on){e.on=true;if(m===held)use(m)}}
  if(S.scene==='splash'){if(m!==held)use(m);return press(k,false)}
  if(S.scene==='remotes'){
    if(app)return choose(m,k);
    if(other){at2=remotes().indexOf(m);return draw()}
    return shelfPress(k)}
  if(m===held)return press(k,glow);
  // Another remote is on the screen. The same one goes on setting it up; one just picked up, or an app button, brings its own to the screen
  if(app&&S.tour){const i=R.keys.indexOf(REMOTES[m].keys[k-1]);return i<0?undefined:press(String(i+1),false)}
  if(!app&&!other||care.on||S.tour||S.scene==='intro'||S.scene==='done'||S.scene==='pick'&&!app)return app?undefined:press(k,false);
  if(S.scene==='pick')closePick(false);
  const menu=S.scene==='menu'&&!app;
  swapTo(m);
  if(app){S.f=k-1;S.upd=rest();if(S.scene!=='home')show('home');else draw()}else if(menu)return press(k,false);
  setTimeout(()=>{if(held===m&&SPOT[k]&&!$('mine').classList.contains('away'))tap(k)},still.matches?0:420);
}
const jumpLine=()=>`<div class="also">${held===hand?'Or press an app button on your remote to jump to it.':`You are setting it up with the ${REMOTES[hand].title}.`}</div>`;
function drawShelf(){
  const el=$('shelf'),l=remotes(),key=l.join();
  if(el.dataset.l!==key){el.dataset.l=key;el.innerHTML=l.map((m,i)=>{const[,,,h,r]=REMOTES[m].box,{wide:W}=REMOTES[m],u=W/200;return`<button class="rem" tabindex="-1" data-r="${i}" data-model="${m}" aria-label="${REMOTES[m].title}"><span class="body" style="width:${W}px;--rad:${r*u}px;--up:${Math.max(430,1000-h*u)}px;--sink:${h*u<600?136:176}px">${picture(REMOTES[m]).replace('0 0 200 1000',REMOTES[m].box.slice(0,4).join(' '))}</span></button>`}).join('')+`<button class="rem add" tabindex="-1" data-r="${l.length}" aria-label="Add a remote"><span class="body" style="--rad:92px">${svg('<path d="M12 4v16M4 12h16"/>',2.4)}</span></button>`}
  [...el.children].forEach((b,i)=>b.classList.toggle('on',i===at2));
  el.style.setProperty('--x',(1920-(l.length+1)*304+72)/2+'px');
  const m=l[at2];
  if(!m){$('which').innerHTML=`<h2>Add a remote</h2><p>Pair it in the TV’s Bluetooth settings, and it shows up here.</p>${ok('Open Bluetooth')}`;$('tray').textContent='It has to be a remote that motekey knows.';return}
  const keys=REMOTES[m].keys,set=keys.filter(k=>S.all[k]).length;
  $('which').innerHTML=`<h2>${REMOTES[m].title}</h2><p>${NUM[keys.length]} app buttons, <b>${set} set</b></p>${ok(m===hand?'Use this remote':'Set up its buttons')}`;
  $('tray').textContent=!S.list.length?'motekey cannot tell which remote you have, so this is a guess.':m===hand?'You are holding this one.':gone(m)?'Not connected right now. You can still set up its buttons with the remote in your hand.':'You can set it up from here, or press any button on it to switch.';
}
function choose(m,app){ // the chosen remote moves from the shelf to its place, and its buttons with it
  const st=$('stage').getBoundingClientRect(),z=st.width/1920,b=$('shelf').querySelector(`[data-model=${m}] svg`).getBoundingClientRect(),u=b.width/z/200,[x0,y0]=REMOTES[m].box;
  const X=(b.left-st.left)/z-x0*u,Y=(b.top-st.top)/z-y0*u;
  if(m!==held)use(m);S.f=app?app-1:0;
  $('mine').classList.add('away');show('home');if(still.matches)return;
  const t={duration:760,easing:EASE},from={transform:`translate(${X-1624}px,${Y-150}px) scale(${u})`,opacity:1};
  ride.forEach(a=>a.cancel());ride=[];
  if(Z()){
    ride.push($('mine').animate([from,{transform:NEAR(),opacity:1}],t),
      $('dots').animate([{transform:lay(X,Y,u)},{transform:'translate(0px,0px) scale(1)'}],t));
  }else{
    if(S.remote)ride.push($('mine').animate([from,{transform:'none',opacity:1}],t));
    fly(R.at.map(([x,y])=>[X+x*u,Y+y*u,R.r*u]));
  }
}
function shelfPress(k){
  if(k==='back'){S.m=5;return show('menu')}
  if(k==='ok')return remotes()[at2]?choose(remotes()[at2],0):void setTimeout(()=>Native.pair(),220); // the TV's own Bluetooth screen
  const to=at2+({left:-1,right:1}[k]||0);if(to!==at2&&to>=0&&to<=remotes().length){at2=to;draw()}
}
/* Called by MainActivity */
const news={ // what the updater says
  found:u=>{S.known=true;S.next=u.version;S.news=u.notes;return 'found'}, latest:()=>{S.known=false;return 'latest'},
  loading:u=>{S.prog=u.step;return 'loading'}, cancelled:()=>'found'};
window.motekey={
  mine,release:letGo,
  press(k,glow=true,model=''){handed(known(model)||hand,k,glow)}, // model: of the remote it came from, or empty for a keyboard, a controller or a remote motekey cannot tell
  light(k,model=''){if(!known(model)||model===held)light(k)},
  app(k,model=''){ // an app button, as its position in NAMES
    const has=m=>REMOTES[m].keys.includes(k),m=known(model)&&has(model)?model:has(held)?held:remotes().find(has);
    if(m)handed(m,String(REMOTES[m].keys.indexOf(k)+1))},
  hold(){if(onUpdates())Native.notes()},
  apps(list){ // [{pkg, label, stamp}] of everything that can be opened
    list.sort((a,b)=>a.label.localeCompare(b.label));letters.clear();
    const was=S.scene==='pick'?opts()[S.row].app:null;
    S.apps=list.map(a=>a.pkg).filter(a=>a!==ALL);S.hub=S.apps.length<list.length;for(const a of list){S.label[a.pkg]=a.label;S.stamp[a.pkg]=a.stamp}
    if(S.scene==='pick'){S.row=Math.max(0,opts().findIndex(o=>o.app===was));drawRows()}
    S.ready|=1;if(S.scene)draw()},
  buttons(list){ // [{pkg, label}] per button, as saved
    const map=list.map(b=>b.pkg||null);for(const b of list)if(b.pkg&&!S.apps.includes(b.pkg))S.label[b.pkg]=b.label||b.pkg;
    S.all=map;spread();S.ready|=2;if(S.scene)draw()},
  power(p){if(p!==S.power){S.power=p;if(S.scene)draw()}},
  remotes(list){ // [{name, model, on}] of the paired ones that motekey knows. on: connected right now
    const had=remotes(),order=Object.keys(REMOTES);
    S.list=list.filter(r=>REMOTES[r.model]).sort((a,b)=>order.indexOf(a.model)-order.indexOf(b.model));S.ready|=4;
    const now=S.list.map(r=>r.model),on=S.list.filter(r=>r.on).map(r=>r.model),best=on.includes(start.model)?start.model:on[0]||(now.includes(start.model)?start.model:now[0]);
    if(!best){if(!start.model)held=hand=S.all[3]||S.all[5]?'RC833A':'RC833'} // buttons only the RC833A has are set
    else{if(!S.met||!now.includes(hand))hand=best;if(!S.met||!now.includes(held))held=hand;S.met=true}
    use(held);
    const fresh=now.find(m=>!had.includes(m));if(S.scene==='remotes')at2=fresh&&had.length?now.indexOf(fresh):Math.min(at2,remotes().length);
    if(S.scene)draw()},
  update(u){ // quiet: the check made when motekey opens, which only speaks up when there is something new
    if(u.quiet&&(u.is!=='found'||S.job||S.upd!=='idle'))return;
    S.job=u.is==='loading'?'loading':null;const now=news[u.is]?news[u.is](u):u.is;if(S.upd!=='mine')S.upd=now;if(S.scene)draw()},
  open(){if(S.scene==='pick'||S.scene==='done')grow(false);const first=start.first&&!S.welcomed;stopTour();S.upd=rest();splash(first?'first':'open')},
  back(){if(S.upd==='confirm')setTimeout(()=>{if(S.upd==='confirm'){S.upd=rest();draw()}},1500)}, // Android's install screen was left
};
// Measured from the layout: in a WebView, innerWidth can still be in the TV's own pixels when the page starts
const size=()=>{const{clientWidth:w,clientHeight:h}=document.body,k=Math.min(w/1920,h/1080);$('stage').style.transform=`translate(${(w-1920*k)/2}px,${(h-1080*k)/2}px) scale(${k})`};
new ResizeObserver(size).observe(document.body);size();
held=hand=REMOTES[start.model]?start.model:'RC833';start.look=start.looks[held]||'';setRemote(held);
Native.ready();
document.fonts.load('600 32px Outfit').catch(()=>{}).then(()=>splash(start.first?'first':'open'));
}
