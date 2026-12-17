import './style.css';
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
if(Capacitor.isNativePlatform()) ScreenOrientation.lock({orientation:'landscape'}).catch(()=>{});
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
let audioContext=null;
function unlockAudio(){
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!audioContext)audioContext=new AC();if(audioContext.state==='suspended')audioContext.resume();return audioContext}catch(_){return null}
}
function playCoinSound(){
 const ac=unlockAudio();if(!ac)return;const now=ac.currentTime;
 [880,1175,1568].forEach((hz,i)=>{const osc=ac.createOscillator(),gain=ac.createGain();osc.type='sine';osc.frequency.setValueAtTime(hz,now+i*.065);gain.gain.setValueAtTime(.0001,now+i*.065);gain.gain.exponentialRampToValueAtTime(.13,now+i*.065+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+i*.065+.16);osc.connect(gain);gain.connect(ac.destination);osc.start(now+i*.065);osc.stop(now+i*.065+.17)});
}
function playSlimeSound(){
 const ac=unlockAudio();if(!ac)return;const now=ac.currentTime;
 const osc=ac.createOscillator(),gain=ac.createGain();osc.type='triangle';osc.frequency.setValueAtTime(190,now);osc.frequency.exponentialRampToValueAtTime(62,now+.19);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.22,now+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);osc.connect(gain);gain.connect(ac.destination);osc.start(now);osc.stop(now+.23);
 const length=Math.floor(ac.sampleRate*.11),buffer=ac.createBuffer(1,length,ac.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),ng=ac.createGain();noise.buffer=buffer;filter.type='lowpass';filter.frequency.value=420;ng.gain.setValueAtTime(.0001,now);ng.gain.exponentialRampToValueAtTime(.12,now+.012);ng.gain.exponentialRampToValueAtTime(.0001,now+.12);noise.connect(filter);filter.connect(ng);ng.connect(ac.destination);noise.start(now);noise.stop(now+.13);
}
function playSlimeDeathSound(){
 const ac=unlockAudio();if(!ac)return;const now=ac.currentTime;
 // Layered cartoon splat: a deep pitch drop, a rubbery mid tone and a crisp wet pop.
 const voices=[{type:'sine',from:310,to:52,peak:.25,attack:.006,decay:.22},{type:'triangle',from:155,to:68,peak:.13,attack:.012,decay:.17}];
 voices.forEach(v=>{const o=ac.createOscillator(),g=ac.createGain();o.type=v.type;o.frequency.setValueAtTime(v.from*(.94+Math.random()*.12),now);o.frequency.exponentialRampToValueAtTime(v.to,now+v.decay);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(v.peak,now+v.attack);g.gain.exponentialRampToValueAtTime(.0001,now+v.decay);o.connect(g);g.connect(ac.destination);o.start(now);o.stop(now+v.decay+.015)});
 const length=Math.floor(ac.sampleRate*.14),buffer=ac.createBuffer(1,length,ac.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.pow(1-t,2.6);}
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),ng=ac.createGain();noise.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(1250,now);filter.frequency.exponentialRampToValueAtTime(130,now+.13);ng.gain.setValueAtTime(.0001,now);ng.gain.exponentialRampToValueAtTime(.24,now+.005);ng.gain.exponentialRampToValueAtTime(.0001,now+.14);noise.connect(filter);filter.connect(ng);ng.connect(ac.destination);noise.start(now);noise.stop(now+.15);
}
let musicEnabled=true,musicTimer=null,musicStep=0;
// Original adventurous 8-bit melody, not a transcription of an existing game soundtrack.
const melody=[523.25,659.25,783.99,1046.5,987.77,783.99,659.25,783.99,587.33,698.46,880,1174.66,1046.5,880,783.99,659.25];
function musicNote(ac,hz,start,duration,volume,type='square'){
 const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(hz,start);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(volume,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+duration);o.connect(g);g.connect(ac.destination);o.start(start);o.stop(start+duration+.02);
}
function startSoundtrack(){
 const ac=unlockAudio();if(!ac||!musicEnabled||musicTimer)return;musicStep=0;
 musicTimer=setInterval(()=>{if(!musicEnabled||ac.state!=='running')return;const step=musicStep%16,at=ac.currentTime+.025;
 const hz=melody[step];musicNote(ac,hz,at,.15,.027,'square');
 if(step%2===0){const bass=[130.81,110,146.83,98][Math.floor(step/4)%4];musicNote(ac,bass,at,.31,.05,'triangle');}
 if(step===0||step===4||step===8||step===12){const chords=[[261.63,329.63,392],[220,261.63,329.63],[293.66,369.99,440],[196,246.94,293.66]][Math.floor(step/4)];chords.forEach((hz,i)=>musicNote(ac,hz,at+i*.012,.27,.012,'sine'));}
 if(step%4===2)musicNote(ac,melody[(step+3)%16]*2,at,.07,.008,'square');
 musicStep++;
 },190);
}
function stopSoundtrack(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}}
function updateMusicButton(){const label=musicEnabled?'MUSIC: ON':'MUSIC: OFF';['#music-toggle','#settings-music'].forEach(id=>{const b=document.querySelector(id);if(b)b.textContent=label;});}


ctx.imageSmoothingEnabled=false;
const healthEl=document.querySelector('#health'),coinsEl=document.querySelector('#coins'),soulsEl=document.querySelector('#souls'),damageEl=document.querySelector('#damage');
const overlay=document.querySelector('#overlay'),win=document.querySelector('#win');
let W=960,H=540,viewScale=1,dpr=1,running=false,coins=0,health=3,camera=0,frame=0,facing=1,distance=0,difficulty=0,nextSpawnX=0;
const BEST_KEY='fantasy-adventure-best-distance',SOULS_KEY='fantasy-adventure-souls',REBIRTH_KEY='fantasy-adventure-rebirths',UPGRADE_KEY='fantasy-adventure-upgrades',BANK_KEY='fantasy-adventure-bank-coins',CHECKPOINT_KEY='fantasy-adventure-checkpoint';
let souls=0,damage=1,rebirths=0,bankCoins=0,extraHeart=false,airJump=false,shootingUnlocked=false,checkpoint=0;
try{souls=Math.max(0,Number(localStorage.getItem(SOULS_KEY))||0);rebirths=Math.max(0,Number(localStorage.getItem(REBIRTH_KEY))||0);bankCoins=Math.max(0,Number(localStorage.getItem(BANK_KEY))||0);checkpoint=Math.max(0,Number(localStorage.getItem(CHECKPOINT_KEY))||0);const u=JSON.parse(localStorage.getItem(UPGRADE_KEY)||'{}');extraHeart=!!u.extraHeart;airJump=!!u.airJump;shootingUnlocked=!!u.shooting;}catch(_){}damage=1+Math.floor(souls/10);
const rainbow=['#ff4545','#ff922e','#ffe34d','#55d66b','#42b9ff','#6575ff','#bd65ed'];
function saveProgress(){try{localStorage.setItem(REBIRTH_KEY,String(rebirths));localStorage.setItem(BANK_KEY,String(bankCoins));localStorage.setItem(UPGRADE_KEY,JSON.stringify({extraHeart,airJump,shooting:shootingUnlocked}));localStorage.setItem(CHECKPOINT_KEY,String(checkpoint));}catch(_){}updateShop();}
function updateShop(){const set=(id,v)=>{const e=document.querySelector(id);if(e)e.textContent=v;};set('#shop-souls',souls);set('#shop-rebirths',rebirths);set('#shop-coins',bankCoins);set('#shop-checkpoint',Math.floor(checkpoint/10)+' m');const h=document.querySelector('#buy-heart');if(h){h.disabled=extraHeart||rebirths<10;h.textContent=extraHeart?'HEART UNLOCKED':'BUY +1 HEART · 10 REBIRTHS';}const a=document.querySelector('#buy-air');if(a){a.disabled=airJump||rebirths<25;a.textContent=airJump?'AIR JUMP UNLOCKED':'BUY AIR JUMP · 25 REBIRTHS';}const s=document.querySelector('#buy-shoot');if(s){s.disabled=shootingUnlocked||bankCoins<100;s.textContent=shootingUnlocked?'SHOOTING UNLOCKED':'UNLOCK SHOOTING · 100 COINS';}}
function saveBankCoins(){try{localStorage.setItem(BANK_KEY,String(bankCoins))}catch(_){}updateShop();}
function buyShop(id){if(id==='heart'&&!extraHeart&&rebirths>=10){rebirths-=10;extraHeart=true;saveProgress();}else if(id==='air'&&!airJump&&rebirths>=25){rebirths-=25;airJump=true;saveProgress();}else if(id==='shoot'&&!shootingUnlocked&&bankCoins>=100){bankCoins-=100;shootingUnlocked=true;saveBankCoins();saveProgress();}else return;}
function saveSouls(){try{localStorage.setItem(SOULS_KEY,String(souls))}catch(_){}damage=1+Math.floor(souls/10);if(soulsEl)soulsEl.textContent=souls;if(damageEl)damageEl.textContent=damage;const a=document.querySelector('#menu-souls'),b=document.querySelector('#menu-damage');if(a)a.textContent=souls;if(b)b.textContent=damage;}
function awardSoul(amount=1){souls+=amount;saveSouls();}
let bestDistance=0;
try{bestDistance=Number(localStorage.getItem(BEST_KEY))||0}catch(_){}
function updateBestDisplay(){
 const value=Math.floor(bestDistance/10)+' m';
 const a=document.querySelector('#best-score'),b=document.querySelector('#best-score-gameover');
 if(a)a.textContent=value;if(b)b.textContent=value;
}
updateBestDisplay();saveSouls();
const keys={left:false,right:false,jump:false};
const pointerDirections=new Map(),pointerJumps=new Set(),keyDirections=new Map();
function horizontalInput(){if(pointerDirections.size){const p=[...pointerDirections.values()];return p[p.length-1]}const k=[...keyDirections.values()];return k.length?k[k.length-1]:0}
let jumpWasDown=false;
let lastDirectionTap=0,lastTappedDirection=0,sprintDirection=0;
const DOUBLE_TAP_MS=300,SPRINT_FRAMES=48;
function noteDirectionTap(dir){if(!dir)return;const now=performance.now();if(dir===lastTappedDirection&&now-lastDirectionTap<=DOUBLE_TAP_MS){sprintDirection=dir;lastDirectionTap=0;lastTappedDirection=0;}else{lastTappedDirection=dir;lastDirectionTap=now;}}
const world={ground:455};
const player={x:120,y:300,w:32,h:44,vx:0,vy:0,onGround:false,invuln:0,jumpsLeft:2};
let platforms=[],pickups=[],chests=[],slimes=[],houses=[],activeRoom=null;let randomState=1;let boss=null,nextBossCheckX=2200,nextHouseX=1650,nextTempleX=3100;
function rand(){randomState=(randomState*1664525+1013904223)>>>0;return randomState/4294967296}
const UPGRADE_DISTANCE=6000; // Shared threshold for slime evolution, checkpoints, and boss scaling.
function upgradeLevelAt(x){return Math.floor(Math.max(0,x)/UPGRADE_DISTANCE);}
function mobMaxHealth(level){return 10*(Math.max(0,level)+1);}
function slimeColour(level){return rainbow[Math.max(0,level-1)%rainbow.length];}
function addPlatform(x,y,w){platforms.push({x,y,w,h:y>=450?90:18});if(rand()<.78)pickups.push({x:x+30+rand()*Math.max(0,w-60),y:y-35,taken:false});if(rand()<.24)chests.push({x:x+Math.max(22,Math.min(w-42,w*(.25+rand()*.5))),y:y-27,amount:5+Math.floor(rand()*11),opened:false});}
function generateAhead(){while(nextSpawnX<player.x+W*2.2){if(nextSpawnX>=nextBossCheckX){nextBossCheckX=nextSpawnX+2200+rand()*1400;const bossStillPresent=boss&&!boss.defeated&&boss.x+boss.w>camera-260;if(rand()<.28&&!bossStillPresent){const arenaX=nextSpawnX+125,arenaY=455,arenaW=660;platforms.push({x:nextSpawnX,y:455,w:125,h:90,groundBridge:true});platforms.push({x:arenaX,y:arenaY,w:arenaW,h:90,bossIsland:true});const bossLevel=upgradeLevelAt(arenaX),bossHp=Math.max(10,Math.round(10*(1+bossLevel*.85+bossLevel*.15)));boss={x:arenaX+arenaW*.58,y:arenaY-112,baseY:arenaY-112,w:116,h:112,hp:bossHp,maxHp:bossHp,min:arenaX+160,max:arenaX+arenaW-151,vx:1.25,patrolDir:1,vy:0,mode:'patrol',attackTimer:240+Math.floor(rand()*240),aimTimer:0,targetX:arenaX+arenaW*.58,gateX:arenaX+arenaW-10,defeated:false};nextSpawnX=arenaX+arenaW;continue;}}const gap=65+rand()*Math.min(95,65+difficulty*1.5),x=nextSpawnX+gap,w=125+rand()*145,y=300+rand()*105;
 // Continuous ground is always present; the elevated platform is an optional random obstacle/reward.
 platforms.push({x:nextSpawnX,y:455,w:gap+w,h:90,groundBridge:true});
 if(rand()<Math.min(.78,.34+difficulty*.035)){const sx=nextSpawnX+gap+25+rand()*Math.max(10,w-55),level=upgradeLevelAt(sx),hp=mobMaxHealth(level);slimes.push({x:sx,y:427,w:28,h:28,level,hp,maxHp:hp,vx:(.65+rand()*.55)*(rand()<.5?-1:1),min:nextSpawnX+gap+8,max:nextSpawnX+gap+w-36,alive:true});}
 if(rand()<.72)addPlatform(x,y,w);
 nextSpawnX=x+w;}while(nextHouseX<player.x+W*2.2){houses.push({x:nextHouseX,y:455,w:116,h:104,unlocked:false,open:false,roomType:'slime',roomDone:false,roomEnemyHp:2+upgradeLevelAt(nextHouseX),roomEntered:false});nextHouseX+=1900+rand()*1500;}while(nextTempleX<player.x+W*2.2){houses.push({x:nextTempleX,y:455,w:150,h:116,unlocked:false,open:false,roomType:'slime',roomDone:false,roomEntered:false,isTemple:true});nextTempleX+=3600+rand()*2400;}}
function resetWorld(){activeRoom=null;platforms=[];pickups=[];chests=[];slimes=[];houses=[];boss=null;nextHouseX=checkpoint+1650;nextTempleX=checkpoint+3100;randomState=(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0;distance=checkpoint;difficulty=upgradeLevelAt(checkpoint);nextBossCheckX=checkpoint+2200;nextSpawnX=checkpoint;const startX=checkpoint;addPlatform(startX,455,650);nextSpawnX=startX+650;generateAhead();}
function resize(){dpr=Math.min(devicePixelRatio||1,2);const viewportW=innerWidth,viewportH=innerHeight;viewScale=Math.min(viewportW/960,viewportH/540);W=viewportW/viewScale;H=viewportH/viewScale;canvas.width=Math.round(viewportW*dpr);canvas.height=Math.round(viewportH*dpr);canvas.style.width=viewportW+'px';canvas.style.height=viewportH+'px';ctx.setTransform(dpr*viewScale,0,0,dpr*viewScale,0,0);}
addEventListener('resize',resize);resize();
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-camera),Math.round(y),w,h)}
function bgRect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-camera*.32),Math.round(y),w,h)}

const heroSheets={movement:new Image(),combat:new Image()};
heroSheets.movement.src=new URL('./assets/Dwarf-2D-Pixel-Art-Sprite-Pack2-1536x1024 (1).webp',import.meta.url).href;
heroSheets.combat.src=new URL('./assets/Dwarf-2D-Pixel-Art-Sprite-Pack3-1536x1024.webp',import.meta.url).href;

const spriteFrames={idle:[],walk:[],run:[],jump:[],attack:[]};
const characterSpriteSets={rabbit:{idle:[],walk:[],run:[],jump:[],attack:[]},ghost:{idle:[],walk:[],run:[],jump:[],attack:[]},hero:{idle:[],walk:[],run:[],jump:[],attack:[]},dwarf:{idle:[],walk:[],run:[],jump:[],attack:[]}};
const CHARACTER_KEY='fantasy-adventure-selected-character';let selectedCharacter='adventurer';
try{const saved=localStorage.getItem(CHARACTER_KEY);if(saved==='rabbit'||saved==='ghost'||saved==='hero'||saved==='dwarf')selectedCharacter=saved;}catch(_){}
function sliceCharacterSheet(image,count){
 if(!image.complete||!image.naturalWidth)return [];
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const s=canvas.getContext('2d',{willReadFrequently:true});s.drawImage(image,0,0);
 const im=s.getImageData(0,0,canvas.width,canvas.height),p=im.data,w=canvas.width,h=canvas.height,bg=[p[0],p[1],p[2]];
 const nearBg=i=>p[i*4+3]>12&&Math.max(Math.abs(p[i*4]-bg[0]),Math.abs(p[i*4+1]-bg[1]),Math.abs(p[i*4+2]-bg[2]))<52;
 const removed=new Uint8Array(w*h),q=[];for(let x=0;x<w;x++)q.push(x,(h-1)*w+x);for(let y=1;y<h-1;y++)q.push(y*w,y*w+w-1);
 while(q.length){const i=q.pop();if(removed[i]||!nearBg(i))continue;removed[i]=1;p[i*4+3]=0;const x=i%w,y=(i/w)|0;if(x)q.push(i-1);if(x<w-1)q.push(i+1);if(y)q.push(i-w);if(y<h-1)q.push(i+w);}
 const seen=new Uint8Array(w*h),parts=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const start=y*w+x;if(seen[start]||p[start*4+3]<=12)continue;const stack=[start];seen[start]=1;let x0=x,x1=x,y0=y,y1=y,area=0;
  while(stack.length){const i=stack.pop(),px=i%w,py=(i/w)|0;area++;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);for(let yy=Math.max(0,py-1);yy<=Math.min(h-1,py+1);yy++)for(let xx=Math.max(0,px-1);xx<=Math.min(w-1,px+1);xx++){const n=yy*w+xx;if(!seen[n]&&p[n*4+3]>12){seen[n]=1;stack.push(n);}}}
  const bw=x1-x0+1,bh=y1-y0+1;if(area>=90&&bw>=12&&bw<=72&&bh>=18&&bh<=105)parts.push({x0,x1,y0,y1});
 }
 parts.sort((a,b)=>a.x0-b.x0);
 return parts.slice(0,count).map(a=>{const c=document.createElement('canvas');c.width=a.x1-a.x0+1;c.height=a.y1-a.y0+1;c.getContext('2d').putImageData(s.getImageData(a.x0,a.y0,c.width,c.height),0,0);return c;});
}
// Keep every asset URL statically analyzable so Vite copies the spritesheets
// into the production web bundle and the Android APK.
const characterAssetUrls={
 rabbit:{
  idle:new URL('./assets/characters/Rabbit/Idle-sprites.png',import.meta.url).href,
  walk:new URL('./assets/characters/Rabbit/walk-sprites.png',import.meta.url).href,
  jump:new URL('./assets/characters/Rabbit/jump-sprites.png',import.meta.url).href
 },
 ghost:{
  idle:new URL('./assets/characters/Ghost/Ghost-idle-sprites.jpg',import.meta.url).href,
  walk:new URL('./assets/characters/Ghost/Ghost-walk-sprites.jpg',import.meta.url).href,
  run:new URL('./assets/characters/Ghost/Ghost-run-sprites.jpg',import.meta.url).href,
  jump:new URL('./assets/characters/Ghost/Ghost-jump-sprites.jpg',import.meta.url).href,
  attack:new URL('./assets/characters/Ghost/Ghost-attack-sprites.jpg',import.meta.url).href
 },
 dwarf:{all:new URL('./assets/characters/Dwarf/Dwarf-sprites.jpg',import.meta.url).href}
};
function loadCharacterSheet(who,type,url,count){
 const img=new Image();
 img.addEventListener('load',()=>{
  const frames=sliceCharacterSheet(img,count);
  characterSpriteSets[who][type]=frames;
  if(who==='rabbit'&&type==='walk'){
   characterSpriteSets.rabbit.run=frames;
   characterSpriteSets.rabbit.attack=frames;
  }
  if(!frames.length)console.error('No character frames detected:',who,type,url);
 });
 img.addEventListener('error',()=>console.error('Unable to load character spritesheet:',who,type,url));
 img.src=url;
}
loadCharacterSheet('rabbit','idle',characterAssetUrls.rabbit.idle,4);
loadCharacterSheet('rabbit','walk',characterAssetUrls.rabbit.walk,5);
loadCharacterSheet('rabbit','jump',characterAssetUrls.rabbit.jump,8);
loadCharacterSheet('ghost','idle',characterAssetUrls.ghost.idle,4);
loadCharacterSheet('ghost','walk',characterAssetUrls.ghost.walk,6);
loadCharacterSheet('ghost','run',characterAssetUrls.ghost.run,6);
loadCharacterSheet('ghost','jump',characterAssetUrls.ghost.jump,8);
loadCharacterSheet('ghost','attack',characterAssetUrls.ghost.attack,4);
const heroCharacterSheet=new Image();
heroCharacterSheet.src=new URL('./assets/characters/hero/hero.svg',import.meta.url).href;
heroCharacterSheet.addEventListener('load',()=>{
 const types=['idle','walk','run','jump','attack'];
 types.forEach((type,row)=>{
  const frames=[];
  for(let col=0;col<6;col++){
   const cell=document.createElement('canvas');cell.width=128;cell.height=128;
   const c=cell.getContext('2d');c.drawImage(heroCharacterSheet,col*128,row*128,128,128,0,0,128,128);
   const data=c.getImageData(0,0,128,128),a=data.data;let x0=128,y0=128,x1=-1,y1=-1;
   for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(a[(y*128+x)*4+3]>12){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
   if(x1>=x0&&y1>=y0){const f=document.createElement('canvas');f.width=x1-x0+1;f.height=y1-y0+1;f.getContext('2d').putImageData(c.getImageData(x0,y0,f.width,f.height),0,0);frames.push(f);}
  }
  characterSpriteSets.hero[type]=frames;
 });
});
function currentSpriteFrames(){return selectedCharacter==='adventurer'?spriteFrames:characterSpriteSets[selectedCharacter];}
function updateCharacterSelection(){document.querySelectorAll('.character-slot[data-character]').forEach(b=>{const active=b.dataset.character===selectedCharacter;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});}
document.querySelectorAll('.character-slot[data-character]').forEach(b=>b.addEventListener('click',()=>{selectedCharacter=b.dataset.character;try{localStorage.setItem(CHARACTER_KEY,selectedCharacter)}catch(_){}updateCharacterSelection();}));
updateCharacterSelection();

let heroLastActionAt=performance.now(),heroAttackUntil=0;
function sliceHeroRow(sheet,rowTop,centers,count,type,targetFrames=spriteFrames){
 if(!sheet.naturalWidth)return;
 const attack=type==='attack',cellW=attack?148:128,cellH=attack?150:160,outW=attack?196:128,frames=[];
 centers.slice(0,count).forEach(cx=>{
  const source=document.createElement('canvas');source.width=cellW;source.height=cellH;
  const sg=source.getContext('2d',{willReadFrequently:true});
  sg.drawImage(sheet,cx-cellW/2,rowTop,cellW,cellH,0,0,cellW,cellH);
  const pixels=sg.getImageData(0,0,cellW,cellH),p=pixels.data;
  // Remove only background pixels connected to the frame edge. This avoids
  // punching holes in similarly coloured parts of the dwarf or its weapon.
  const bgSeen=new Uint8Array(cellW*cellH),bgStack=[];
  const cornerIds=[0,cellW-1,(cellH-1)*cellW,cellH*cellW-1];
  const cornerColours=cornerIds.map(at=>{const i=at*4;return p[i+3]>12?[p[i],p[i+1],p[i+2]]:null;}).filter(Boolean);
  const nearBackground=at=>{
   const i=at*4;if(p[i+3]<=12)return false;
   const r=p[i],g=p[i+1],b=p[i+2],grey=Math.max(r,g,b)-Math.min(r,g,b);
   if(grey<18&&r>65&&r<225)return true;
   return cornerColours.some(c=>Math.max(Math.abs(r-c[0]),Math.abs(g-c[1]),Math.abs(b-c[2]))<24);
  };
  for(let x=0;x<cellW;x++){bgStack.push(x,(cellH-1)*cellW+x);}
  for(let y=1;y<cellH-1;y++){bgStack.push(y*cellW,y*cellW+cellW-1);}
  while(bgStack.length){
   const at=bgStack.pop();if(bgSeen[at]||!nearBackground(at))continue;
   bgSeen[at]=1;p[at*4+3]=0;
   const x=at%cellW,y=Math.floor(at/cellW);
   if(x>0)bgStack.push(at-1);if(x<cellW-1)bgStack.push(at+1);
   if(y>0)bgStack.push(at-cellW);if(y<cellH-1)bgStack.push(at+cellW);
  }
  // Some source frames contain a solid purple/grey matte inset from the
  // crop edge. Detect the dominant opaque border colour and remove matching
  // pixels everywhere in the frame, not just in the edge-connected region.
  const borderCounts=new Map();
  for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++){
   if(x!==0&&x!==cellW-1&&y!==0&&y!==cellH-1)continue;
   const i=(y*cellW+x)*4;if(p[i+3]<=12)continue;
   const key=(p[i]>>4)+','+(p[i+1]>>4)+','+(p[i+2]>>4);
   borderCounts.set(key,(borderCounts.get(key)||0)+1);
  }
  let matteKey='',matteCount=0;
  for(const [key,n] of borderCounts)if(n>matteCount){matteKey=key;matteCount=n;}
  if(matteKey&&matteCount>=Math.max(5,(cellW+cellH)*.06)){
   const mc=matteKey.split(',').map(v=>Number(v)*16+8);
   for(let at=0;at<cellW*cellH;at++){
    const i=at*4;if(p[i+3]<=12)continue;
    const distance=Math.max(Math.abs(p[i]-mc[0]),Math.abs(p[i+1]-mc[1]),Math.abs(p[i+2]-mc[2]));
    if(distance<=34)p[i+3]=0;
   }
  }
  // Keep the connected character silhouette (including a held weapon), while
  // removing small detached specks that are not part of the character.
  const seen=new Uint8Array(cellW*cellH),components=[];
  for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++){
   const start=y*cellW+x,si=start*4;
   if(seen[start]||p[si+3]<=12)continue;
   const stack=[start],component={pixels:[],minX:x,minY:y,maxX:x,maxY:y};
   seen[start]=1;
   while(stack.length){
    const at=stack.pop(),px=at%cellW,py=Math.floor(at/cellW);
    component.pixels.push(at);component.minX=Math.min(component.minX,px);component.minY=Math.min(component.minY,py);component.maxX=Math.max(component.maxX,px);component.maxY=Math.max(component.maxY,py);
    for(let yy=Math.max(0,py-1);yy<=Math.min(cellH-1,py+1);yy++)for(let xx=Math.max(0,px-1);xx<=Math.min(cellW-1,px+1);xx++){
     const ni=yy*cellW+xx;if(seen[ni]||p[ni*4+3]<=12)continue;seen[ni]=1;stack.push(ni);
    }
   }
   components.push(component);
  }
  components.sort((a,b)=>b.pixels.length-a.pixels.length);
  const main=components[0];
  if(main){
   const threshold=Math.max(8,main.pixels.length*.018);
   components.slice(1).forEach(c=>{
    const dx=Math.max(0,main.minX-c.maxX,c.minX-main.maxX),dy=Math.max(0,main.minY-c.maxY,c.minY-main.maxY);
    if(c.pixels.length<threshold&&(dx>7||dy>7))c.pixels.forEach(at=>p[at*4+3]=0);
   });
  }
  let minX=cellW,minY=cellH,maxX=-1,maxY=-1;
  for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++)if(p[(y*cellW+x)*4+3]>12){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  const c=document.createElement('canvas');
  if(maxX>=minX&&maxY>=minY){
   const sw=maxX-minX+1,sh=maxY-minY+1;c.width=sw;c.height=sh;
   c.getContext('2d').putImageData(sg.getImageData(minX,minY,sw,sh),0,0);
  }else{c.width=1;c.height=1;}
  frames.push(c);
 });
 targetFrames[type]=frames;
}
function prepareHeroSprites(){
 const move=heroSheets.movement,combat=heroSheets.combat;
 if(move.complete&&move.naturalWidth){
  const six=[280,444,608,772,936,1100],eight=[280,444,608,772,936,1100,1264,1428];
  sliceHeroRow(move,42,six,6,'idle');
  sliceHeroRow(move,232,six,6,'idle2');
  sliceHeroRow(move,420,eight,8,'walk');
  sliceHeroRow(move,600,eight,8,'run');
  sliceHeroRow(move,770,eight,8,'jump');
 }
 if(combat.complete&&combat.naturalWidth){
  sliceHeroRow(combat,48,[280,444,608,772,936,1100],6,'attack');
 }
}
Object.values(heroSheets).forEach(img=>img.addEventListener('load',prepareHeroSprites));
const dwarfSheet=new Image();
dwarfSheet.addEventListener('load',()=>{
 const six=[275,440,605,770,935,1100],eight=[275,440,605,770,935,1100,1265,1430];
 sliceHeroRow(dwarfSheet,28,six,6,'idle',characterSpriteSets.dwarf);
 sliceHeroRow(dwarfSheet,225,eight,8,'walk',characterSpriteSets.dwarf);
 sliceHeroRow(dwarfSheet,410,eight,8,'run',characterSpriteSets.dwarf);
 sliceHeroRow(dwarfSheet,590,eight,8,'jump',characterSpriteSets.dwarf);
 sliceHeroRow(dwarfSheet,820,six,6,'attack',characterSpriteSets.dwarf);
});
dwarfSheet.addEventListener('error',()=>console.error('Unable to load dwarf spritesheet:',characterAssetUrls.dwarf.all));
dwarfSheet.src=characterAssetUrls.dwarf.all;
function drawHero(inRoom=false){
 if(player.invuln>0&&frame%8<4)return;
 const now=performance.now(),airborne=!player.onGround,moving=Math.abs(player.vx)>.1,sets=currentSpriteFrames();
 if(airborne||moving||now<heroAttackUntil)heroLastActionAt=now;
 let type='idle';if(airborne)type='jump';else if(now<heroAttackUntil)type='attack';else if(moving)type=Math.abs(player.vx)>5.5?'run':'walk';
 let frames=sets[type]||[];if(!frames.length&&(type==='run'||type==='attack'))frames=sets.walk||[];if(!frames.length&&type==='jump')frames=sets.idle||[];
 const idleReady=now-heroLastActionAt>=1500;if(type==='idle'&&!idleReady)frames=[];if(!frames.length&&type==='idle')frames=sets.idle||[];if(!frames.length)return;
 const speed=type==='idle'?10:type==='attack'?4:type==='jump'?6:type==='run'?5:7,index=type==='idle'&&!idleReady?0:Math.floor(frame/speed)%frames.length;
 const spr=frames[index],height=selectedCharacter==='adventurer'?96:88,width=height*(spr.width/spr.height),x=player.x-(inRoom?0:camera)+(player.w-width)/2,y=player.y+player.h-height;
 ctx.save();if(facing<0){ctx.translate(Math.round(x)+width,Math.round(y));ctx.scale(-1,1);ctx.drawImage(spr,0,0,width,height);}else ctx.drawImage(spr,Math.round(x),Math.round(y),width,height);ctx.restore();
}
const BIOMES=[
 {name:'EMERALD PLAINS',skyTop:'#75b6c4',skyBottom:'#d4d69b',hill:'#80a982',ground:'#704a37',grass:'#5ca05b',detail:'#8c6144',kind:'forest'},
 {name:'SUNSCORCHED DESERT',skyTop:'#e8a65e',skyBottom:'#f5d49a',hill:'#c58b52',ground:'#9b6338',grass:'#d5a34d',detail:'#e6bd75',kind:'desert'},
 {name:'FROSTFALL TUNDRA',skyTop:'#789ebd',skyBottom:'#d8edf0',hill:'#9eb9c7',ground:'#526878',grass:'#c5e4e8',detail:'#819aa8',kind:'snow'},
 {name:'WHISPERING WOODS',skyTop:'#527e69',skyBottom:'#b5c69a',hill:'#466d50',ground:'#493d32',grass:'#527c43',detail:'#786348',kind:'forest'},
 {name:'VOLCANIC WASTES',skyTop:'#704b59',skyBottom:'#d18a62',hill:'#573e49',ground:'#382d35',grass:'#a64e36',detail:'#75463e',kind:'volcano'},
 {name:'MISTY SWAMPLANDS',skyTop:'#526e70',skyBottom:'#a5b69a',hill:'#49665b',ground:'#3c4639',grass:'#66794a',detail:'#7b7950',kind:'swamp'},
 {name:'CRYSTAL CAVERNS',skyTop:'#514f83',skyBottom:'#b3a6d8',hill:'#625d91',ground:'#393451',grass:'#7772b5',detail:'#a69be0',kind:'crystal'}
];
function biomeAt(x){return BIOMES[upgradeLevelAt(x)%BIOMES.length];}
function biomeBlendAt(x){
 const level=upgradeLevelAt(x),within=Math.max(0,x)-level*UPGRADE_DISTANCE;
 if(level>0&&within<450)return {from:BIOMES[(level-1)%BIOMES.length],to:BIOMES[level%BIOMES.length],t:(within+450)/900};
 if(within>UPGRADE_DISTANCE-450)return {from:BIOMES[level%BIOMES.length],to:BIOMES[(level+1)%BIOMES.length],t:(within-(UPGRADE_DISTANCE-450))/900};
 const b=BIOMES[level%BIOMES.length];return {from:b,to:b,t:1};
}
function blendColour(a,b,t){
 const hex=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16));
 const aa=hex(a),bb=hex(b);return '#'+aa.map((v,i)=>Math.round(v+(bb[i]-v)*t).toString(16).padStart(2,'0')).join('');
}
function drawBiomeBackdrop(b){
 const farY=315;
 ctx.fillStyle=b.hill;ctx.beginPath();ctx.moveTo(0,farY+45);
 for(let x=0;x<=W+80;x+=80){const wx=x+camera*.15;const y=farY+Math.sin(wx/105)*24+Math.sin(wx/43)*8;ctx.lineTo(x,y);}
 ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 for(let i=-2;i<W/115+3;i++){
  const sx=((i*115-camera*.22)%(W+180)+(W+180))%(W+180)-40;
  const base=farY+42+Math.sin((sx+camera*.15)/105)*24;
  if(b.kind==='forest'){ctx.fillStyle=b.detail;ctx.fillRect(Math.round(sx+17),Math.round(base-43),8,47);ctx.fillStyle=b.grass;for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(sx+21,base-90+k*22);ctx.lineTo(sx-5,base-35+k*10);ctx.lineTo(sx+47,base-35+k*10);ctx.closePath();ctx.fill();}}
  else if(b.kind==='desert'){ctx.fillStyle='#e9c17b';ctx.beginPath();ctx.ellipse(sx+30,base-8,62,17,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#b77a45';ctx.fillRect(Math.round(sx+25),Math.round(base-45),5,36);ctx.fillRect(Math.round(sx+14),Math.round(base-39),12,5);ctx.fillRect(Math.round(sx+25),Math.round(base-30),12,5);}
  else if(b.kind==='snow'){ctx.fillStyle='#dcecf0';ctx.beginPath();ctx.moveTo(sx-5,base);ctx.lineTo(sx+34,base-85-(i%3)*12);ctx.lineTo(sx+76,base);ctx.closePath();ctx.fill();ctx.fillStyle='#718fa3';ctx.beginPath();ctx.moveTo(sx+20,base-31);ctx.lineTo(sx+34,base-85-(i%3)*12);ctx.lineTo(sx+48,base-30);ctx.closePath();ctx.fill();}
  else if(b.kind==='volcano'){ctx.fillStyle='#43323a';ctx.beginPath();ctx.moveTo(sx-8,base);ctx.lineTo(sx+32,base-86);ctx.lineTo(sx+78,base);ctx.closePath();ctx.fill();ctx.fillStyle='#ed7950';ctx.fillRect(Math.round(sx+25),Math.round(base-83),14,5);ctx.fillStyle='#ffb15c';ctx.fillRect(Math.round(sx+29),Math.round(base-78),6,17);}
  else if(b.kind==='swamp'){ctx.fillStyle='#39483b';ctx.fillRect(Math.round(sx+27),Math.round(base-60),7,61);ctx.fillStyle='#71835a';ctx.beginPath();ctx.ellipse(sx+30,base-61,32,14,-.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(sx+9,base-48,20,9,.3,0,Math.PI*2);ctx.fill();}
  else {ctx.fillStyle='#a79be5';ctx.beginPath();ctx.moveTo(sx+4,base);ctx.lineTo(sx+27,base-75);ctx.lineTo(sx+42,base);ctx.closePath();ctx.fill();ctx.fillStyle='#d6d0ff';ctx.fillRect(Math.round(sx+25),Math.round(base-72),4,51);}
 }
}
function draw(){ctx.clearRect(0,0,W,H);const transition=biomeBlendAt(player.x),biome=biomeAt(player.x);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,blendColour(transition.from.skyTop,transition.to.skyTop,transition.t));sky.addColorStop(1,blendColour(transition.from.skyBottom,transition.to.skyBottom,transition.t));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Crossfade the scenery itself, not just its colours, as the player crosses each biome boundary.
 if(transition.t<1){ctx.save();ctx.globalAlpha=1-transition.t;drawBiomeBackdrop(transition.from);ctx.restore();}
 if(transition.t>0){ctx.save();ctx.globalAlpha=transition.t;drawBiomeBackdrop(transition.to);ctx.restore();}
 
 // Ground and platforms smoothly adopt the biome palette across the same transition zone.
 platforms.forEach(p=>{const tr=biomeBlendAt(p.x),g=blendColour(tr.from.ground,tr.to.ground,tr.t),gr=blendColour(tr.from.grass,tr.to.grass,tr.t),d=blendColour(tr.from.detail,tr.to.detail,tr.t);rect(p.x,p.y,p.w,p.h,g);rect(p.x,p.y,p.w,9,gr);for(let x=p.x;x<p.x+p.w;x+=26)rect(x,p.y+14,18,5,d)});
 // Small roadside houses with doors that can be opened by interacting nearby.
 houses.forEach(h=>{
  const hx=h.x-camera,hy=h.y-h.h;
  if(h.isTemple){ctx.fillStyle='#51443b';ctx.fillRect(Math.round(hx-9),Math.round(hy+39),h.w+18,h.h-39);ctx.fillStyle='#b9a17a';ctx.fillRect(Math.round(hx),Math.round(hy+43),h.w,h.h-43);ctx.fillStyle='#756047';ctx.beginPath();ctx.moveTo(hx-15,hy+44);ctx.lineTo(hx+h.w/2,hy-22);ctx.lineTo(hx+h.w+15,hy+44);ctx.closePath();ctx.fill();ctx.fillStyle='#d9c49a';ctx.fillRect(Math.round(hx+17),Math.round(hy+45),13,h.h-45);ctx.fillRect(Math.round(hx+h.w-30),Math.round(hy+45),13,h.h-45);ctx.fillStyle='#624735';ctx.fillRect(Math.round(hx+h.w/2-18),Math.round(hy+62),36,h.h-62);ctx.fillStyle=h.open?'#38271f':h.unlocked?'#e5bd70':'#8b6542';ctx.fillRect(Math.round(hx+h.w/2-14),Math.round(hy+65),28,h.h-65);ctx.fillStyle='#f0d9a5';ctx.fillRect(Math.round(hx+h.w/2-3),Math.round(hy+77),6,6);ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(h.unlocked?(h.open?'OPEN':'UNLOCKED'):'TEMPLE',Math.round(hx+h.w/2),Math.round(hy-25));if(Math.abs(player.x+player.w/2-(h.x+h.w/2))<100){ctx.fillStyle='#172b43dd';ctx.fillRect(Math.round(hx+16),Math.round(hy-48),h.w-32,19);ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.fillText(h.open?'DOOR OPEN':h.unlocked?'INTERACT: CLOSE':'INTERACT: ENTER TEMPLE',Math.round(hx+h.w/2),Math.round(hy-35));}return;}
  ctx.fillStyle='#513c43';ctx.fillRect(Math.round(hx-7),Math.round(hy+35),h.w+14,h.h-35);
  ctx.fillStyle='#d6a66a';ctx.fillRect(Math.round(hx),Math.round(hy+38),h.w,h.h-38);
  ctx.fillStyle='#9b563f';ctx.beginPath();ctx.moveTo(hx-12,hy+42);ctx.lineTo(hx+h.w/2,hy-12);ctx.lineTo(hx+h.w+12,hy+42);ctx.closePath();ctx.fill();
  ctx.fillStyle='#704536';ctx.fillRect(Math.round(hx+13),Math.round(hy+57),22,20);ctx.fillRect(Math.round(hx+h.w-35),Math.round(hy+57),22,20);
  ctx.fillStyle='#b9dce0';ctx.fillRect(Math.round(hx+16),Math.round(hy+60),16,14);ctx.fillRect(Math.round(hx+h.w-32),Math.round(hy+60),16,14);
  ctx.fillStyle='#68412f';ctx.fillRect(Math.round(hx+43),Math.round(hy+58),31,47);
  ctx.fillStyle=h.open?'#38271f':h.unlocked?'#e5bd70':'#9b563f';ctx.fillRect(Math.round(hx+46),Math.round(hy+61),25,44);
  if(!h.open){ctx.fillStyle='#f5cf78';ctx.fillRect(Math.round(hx+65),Math.round(hy+81),3,3);}
  ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(h.unlocked?(h.open?'OPEN':'UNLOCKED'):'LOCKED',Math.round(hx+h.w/2),Math.round(hy-17));
  if(Math.abs(player.x+player.w/2-(h.x+h.w/2))<88){ctx.fillStyle='#172b43dd';ctx.fillRect(Math.round(hx+13),Math.round(hy-42),h.w-26,19);ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.fillText(h.open?'DOOR OPEN':h.unlocked?'INTERACT: CLOSE':'INTERACT: UNLOCK',Math.round(hx+h.w/2),Math.round(hy-29));}
 });
 // House interiors are shown while exploring a room.
 if(activeRoom){const h=activeRoom;ctx.fillStyle='#18253b';ctx.fillRect(0,0,W,H);const wall=h.isTemple?'#b7a17c':h.roomType==='chest'?'#d9b77d':h.roomType==='enemy'?'#77647a':'#78918c';ctx.fillStyle=wall;ctx.fillRect(0,H*.18,W,H*.72);ctx.fillStyle='#4c3540';ctx.fillRect(0,H*.18,W,12);ctx.fillStyle='#b98a5b';ctx.fillRect(0,H*.78,W,H*.12);ctx.fillStyle='#5b4035';ctx.fillRect(0,H*.22,W,14);ctx.fillStyle='#f3d69a';ctx.font='bold 24px system-ui';ctx.textAlign='center';ctx.fillText(h.isTemple?'TEMPLE SLIME TRIAL':h.roomType==='slime'?'SLIME HOUSE':h.roomType==='chest'?'TREASURE HOUSE':h.roomType==='enemy'?'GUARDIAN HOUSE':'HOUSE',W/2,H*.13);ctx.fillStyle='#68412f';ctx.fillRect(38,H*.57,54,H*.21);ctx.fillStyle='#38271f';ctx.fillRect(47,H*.61,36,H*.17);ctx.fillStyle='#d6b17b';ctx.fillRect(0,H*.76,W,8);if(h.roomType==='chest'){ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText(h.roomDone?'CHEST EMPTY':(Math.abs(player.x-W*.72)<85?'PRESS E TO OPEN THE CHEST':'FIND THE CHEST'),W/2,H*.34);ctx.fillStyle=h.roomDone?'#8b6548':'#bd7b3e';ctx.fillRect(W*.72-30,H*.62,60,42);ctx.fillStyle='#f5cf78';ctx.fillRect(W*.72-5,H*.62,10,42);}else if(h.roomType==='slime'){const living=(h.roomSlimes||[]).filter(s=>s.alive).length,bossAlive=h.roomBoss&&!h.roomBoss.defeated;ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText(h.roomDone?'TEMPLE CLEARED':living+' SLIMES REMAIN'+(bossAlive?' · BOSS!':''),W/2,H*.34);(h.roomSlimes||[]).forEach(s=>{if(!s.alive)return;const x=s.x,y=s.y;const colour=slimeColour(s.level+1);ctx.fillStyle=colour;ctx.fillRect(Math.round(x-s.w/2+4),Math.round(y+8),s.w-8,s.h-8);ctx.fillRect(Math.round(x-s.w/2),Math.round(y),s.w,12);ctx.fillStyle='#142a35';ctx.fillRect(Math.round(x-s.w/2+7),Math.round(y+8),4,5);ctx.fillRect(Math.round(x-s.w/2+19),Math.round(y+8),4,5);ctx.fillStyle='#263b32';ctx.fillRect(Math.round(x-s.w/2),Math.round(y-7),s.w,4);ctx.fillStyle='#f06b70';ctx.fillRect(Math.round(x-s.w/2),Math.round(y-7),s.w*Math.max(0,s.hp/s.maxHp),4);});if(bossAlive){const b=h.roomBoss,bx=b.x,by=b.y+Math.sin(frame*.09)*4;ctx.fillStyle='#23543f';ctx.fillRect(Math.round(bx+8),Math.round(by+b.h-13),b.w-16,14);ctx.fillStyle='#287e58';ctx.beginPath();ctx.moveTo(bx,by+b.h);ctx.quadraticCurveTo(bx-9,by+b.h*.45,bx+25,by+18);ctx.quadraticCurveTo(bx+b.w*.5,by-17,bx+b.w-25,by+18);ctx.quadraticCurveTo(bx+b.w+9,by+b.h*.45,bx+b.w,by+b.h);ctx.closePath();ctx.fill();ctx.fillStyle='#69d58a';ctx.beginPath();ctx.ellipse(bx+b.w*.48,by+31,b.w*.31,15,-.08,0,Math.PI*2);ctx.fill();ctx.fillStyle='#163c36';ctx.fillRect(bx+31,by+48,9,15);ctx.fillRect(bx+b.w-40,by+48,9,15);ctx.fillStyle='#fff';ctx.fillRect(bx+33,by+49,3,4);ctx.fillRect(bx+b.w-38,by+49,3,4);ctx.fillStyle='#183d35';ctx.fillRect(bx+45,by+77,26,5);ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('GIANT SLIME',bx+b.w/2,by-15);ctx.fillStyle='#301f2a';ctx.fillRect(bx+4,by-9,b.w-8,7);ctx.fillStyle='#f06b70';ctx.fillRect(bx+4,by-9,(b.w-8)*Math.max(0,b.hp/b.maxHp),7);}}else if(h.roomType==='enemy'){ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText(h.roomDone?'ROOM CLEARED':'MOVE CLOSE AND ATTACK THE GUARDIAN',W/2,H*.34);if(!h.roomDone){ctx.fillStyle='#287e58';ctx.beginPath();ctx.ellipse(W*.7,H*.65,48,39,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#172b35';ctx.fillRect(W*.7-18,H*.63,7,10);ctx.fillRect(W*.7+12,H*.63,7,10);ctx.fillStyle='#f06b70';ctx.fillRect(W*.7-42,H*.54,84,6);ctx.fillStyle='#fff';ctx.fillRect(W*.7-42,H*.54,84*h.roomEnemyHp/(2+upgradeLevelAt(h.x)),6);}}ctx.fillStyle='#6b4634';ctx.fillRect(12,H*.56,112,H*.22);ctx.fillStyle='#c18b54';ctx.fillRect(19,H*.59,98,H*.19);ctx.fillStyle='#172b43dd';ctx.fillRect(10,H*.36,125,24);ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.fillText('E  EXIT',72,H*.377);drawHero(true);if(player.x<150){ctx.fillStyle='#172b43dd';ctx.fillRect(10,H*.31,130,22);ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.fillText('E  EXIT HOUSE',75,H*.31+15);}return;} // shots
 projectiles.forEach(p=>rect(p.x-5,p.y-3,12,6,'#ffe36b'));
 // coins
 pickups.forEach(c=>{if(c.taken)return;let bob=Math.sin(frame*.12+c.x)*4;rect(c.x-5,c.y-8+bob,10,16,'#e5a92e');rect(c.x-2,c.y-5+bob,4,10,'#fff0a1')});
 // Soul chests on platforms.
 chests.forEach(c=>{if(c.opened)return;const bob=Math.sin(frame*.07+c.x)*1.5;rect(c.x-13,c.y+7+bob,26,18,'#8b4d2d');rect(c.x-14,c.y+bob,28,10,'#bd7b3e');rect(c.x-3,c.y+3+bob,6,13,'#f5cf78');rect(c.x-15,c.y+14+bob,30,3,'#5b3028')});
 // slimes
 slimes.forEach(s=>{if(!s.alive)return;const slimeBase=slimeColour(s.level+1);rect(s.x,s.y+8,s.w,s.h-8,slimeBase);rect(s.x+4,s.y,s.w-8,12,slimeBase);if(s.maxHp>1){ctx.fillStyle='#263b32';ctx.fillRect(Math.round(s.x-camera),Math.round(s.y-7),s.w,3);ctx.fillStyle='#f06b70';ctx.fillRect(Math.round(s.x-camera),Math.round(s.y-7),s.w*s.hp/s.maxHp,3);}rect(s.x+7,s.y+8,4,5,'#142a35');rect(s.x+19,s.y+8,4,5,'#142a35')});
 // Boss arena gate stays closed until the boss is defeated.
 if(boss&&!boss.defeated){const gx=boss.gateX-camera;ctx.fillStyle='#d8e8efaa';ctx.fillRect(Math.round(gx),300,8,155);ctx.fillStyle='#8ac6d8';for(let gy=308;gy<450;gy+=18)ctx.fillRect(Math.round(gx-5),gy,18,4);}
 // giant slime boss
 if(boss&&!boss.defeated){const bx=boss.x-camera,by=boss.y+Math.sin(frame*.09)*4;ctx.fillStyle='#23543f';ctx.fillRect(Math.round(bx+8),Math.round(by+boss.h-13),boss.w-16,14);ctx.fillStyle='#287e58';ctx.beginPath();ctx.moveTo(bx,by+boss.h);ctx.quadraticCurveTo(bx-9,by+boss.h*.45,bx+25,by+18);ctx.quadraticCurveTo(bx+boss.w*.5,by-17,bx+boss.w-25,by+18);ctx.quadraticCurveTo(bx+boss.w+9,by+boss.h*.45,bx+boss.w,by+boss.h);ctx.closePath();ctx.fill();ctx.fillStyle='#69d58a';ctx.beginPath();ctx.ellipse(bx+boss.w*.48,by+31,boss.w*.31,15,-.08,0,Math.PI*2);ctx.fill();ctx.fillStyle='#163c36';ctx.fillRect(bx+31,by+48,9,15);ctx.fillRect(bx+boss.w-40,by+48,9,15);ctx.fillStyle='#fff';ctx.fillRect(bx+33,by+49,3,4);ctx.fillRect(bx+boss.w-38,by+49,3,4);ctx.fillStyle='#183d35';ctx.fillRect(bx+45,by+77,26,5);ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('GIANT SLIME',bx+boss.w/2,by-15);ctx.fillStyle='#301f2a';ctx.fillRect(bx+4,by-9,boss.w-8,7);ctx.fillStyle='#f06b70';ctx.fillRect(bx+4,by-9,(boss.w-8)*(boss.hp/boss.maxHp),7);}
 // endless-run distance marker
 ctx.fillStyle='#203b35cc';ctx.fillRect(W/2-74,12,148,25);ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText(Math.floor(distance/10)+' m',W/2,30);ctx.fillStyle='#203b35cc';ctx.fillRect(12,12,Math.min(230,biome.name.length*8+24),25);ctx.fillStyle='#fff';ctx.font='bold 11px system-ui';ctx.textAlign='left';ctx.fillText(biome.name,22,29);
 drawHero();
 // vignette / ground hint
 ctx.fillStyle='#203b3540';ctx.fillRect(0,H-5,W,5);
}
function collide(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function reset(){player.x=checkpoint;player.y=300;player.vx=0;player.vy=0;player.invuln=0;player.jumpsLeft=airJump?3:2;jumpWasDown=false;sprintDirection=0;lastTappedDirection=0;lastDirectionTap=0;camera=Math.max(0,checkpoint-W*.36);facing=1;coins=0;health=extraHeart?4:3;projectiles=[];resetWorld();healthEl.textContent=health;coinsEl.textContent=coins;}
function update(){if(!running)return;frame++;if(activeRoom){const room=activeRoom;if(player.invuln>0)player.invuln--;if(room.roomType==='slime'&&!room.roomDone){(room.roomSlimes||[]).forEach(s=>{if(!s.alive)return;s.x+=s.vx;if(s.x<75){s.x=75;s.vx=Math.abs(s.vx);}if(s.x+s.w>W-75){s.x=W-75-s.w;s.vx=-Math.abs(s.vx);}const slimeBody={x:s.x-s.w/2,y:s.y,w:s.w,h:s.h};if(collide(player,slimeBody)){const previousBottom=player.y+player.h-player.vy;const stomp=player.vy>0&&previousBottom<=s.y+12;if(stomp){s.hp-=damage;if(s.hp<=0){s.alive=false;awardSoul();playSlimeDeathSound();}player.y=s.y-player.h;player.vy=-4.5;player.onGround=false;player.jumpsLeft=airJump?3:2;}else{const fromLeft=player.x+player.w/2<slimeBody.x+slimeBody.w/2;player.x=fromLeft?slimeBody.x-player.w:slimeBody.x+slimeBody.w;player.x=Math.max(25,Math.min(W-player.w-25,player.x));player.vx=0;if(player.invuln<=0)hurt();}}});const b=room.roomBoss;if(b&&!b.defeated){if(b.mode==='patrol'){b.x+=b.vx*b.patrolDir;if(b.x<=b.min){b.x=b.min;b.patrolDir=1;}else if(b.x>=b.max){b.x=b.max;b.patrolDir=-1;}b.attackTimer--;if(b.attackTimer<=0){b.mode='aim';b.aimTimer=65;b.targetX=Math.max(b.min,Math.min(b.max,player.x+player.w/2-b.w/2));b.patrolDir=b.targetX>=b.x?1:-1;}}else if(b.mode==='aim'){b.aimTimer--;if(b.aimTimer<=0){b.mode='leap';b.vy=-11.5;b.vx=Math.max(-7.2,Math.min(7.2,(b.targetX-b.x)/28));}}else if(b.mode==='leap'){b.x+=b.vx;b.vx*=.992;b.vy+=.43;b.y+=b.vy;if(b.y>=b.baseY){b.y=b.baseY;b.vy=0;b.vx=1.25;b.mode='patrol';b.attackTimer=240+Math.floor(rand()*240);}}if(collide(player,b)&&player.invuln<=0){const fromLeft=player.x+player.w/2<b.x+b.w/2;player.x=fromLeft?b.x-player.w-2:b.x+b.w+2;hurt();}}if(!(room.roomSlimes||[]).some(s=>s.alive)&&(!b||b.defeated)){room.roomDone=true;awardSoul(25);playSlimeDeathSound();exitActiveRoom();return;}}const roomDir=horizontalInput();if(roomDir!==sprintDirection)sprintDirection=0;const roomWalkSpeed=4.4,roomSprintSpeed=7.2;player.vx=roomDir*(sprintDirection!==0&&roomDir===sprintDirection?roomSprintSpeed:roomWalkSpeed);if(roomDir<0)facing=-1;else if(roomDir>0)facing=1;player.x=Math.max(25,Math.min(W-player.w-25,player.x+player.vx));if(attackCooldown>0)attackCooldown--;if(keys.jump&&!jumpWasDown&&player.jumpsLeft>0){player.vy=-Math.sqrt(2*.48*52);player.onGround=false;player.jumpsLeft--;}jumpWasDown=keys.jump;player.vy=Math.min(12,player.vy+.48);player.y+=player.vy;const roomFloor=H*.76;if(player.y+player.h>=roomFloor){player.y=roomFloor-player.h;player.vy=0;player.onGround=true;player.jumpsLeft=airJump?3:2;}else player.onGround=false;return;}if(attackCooldown>0)attackCooldown--;const direction=horizontalInput();if(direction!==sprintDirection)sprintDirection=0;player.vx=direction*(sprintDirection!==0&&direction===sprintDirection?7.2:4.4);if(player.vx<-.1)facing=-1;else if(player.vx>.1)facing=1;player.x=Math.max(camera+36,player.x+player.vx);if(boss&&!boss.defeated&&player.x+player.w>boss.gateX)player.x=boss.gateX-player.w;distance=Math.max(distance,player.x);difficulty=upgradeLevelAt(distance);if(difficulty>0&&difficulty*UPGRADE_DISTANCE>checkpoint){checkpoint=difficulty*UPGRADE_DISTANCE;saveProgress();}generateAhead();if(keys.jump&&!jumpWasDown&&player.jumpsLeft>0){player.vy=-Math.sqrt(2*.48*52);player.onGround=false;player.jumpsLeft--}jumpWasDown=keys.jump;player.vy=Math.min(12,player.vy+.48);let oldY=player.y;player.y+=player.vy;player.onGround=false;
 platforms.forEach(p=>{if(player.x+player.w>p.x&&player.x<p.x+p.w&&oldY+player.h<=p.y&&player.y+player.h>=p.y&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true;player.jumpsLeft=airJump?3:2}});
 if(player.y>H+80){hurt();player.y=300;player.x=Math.max(camera+30,player.x-150);player.vy=0}
 pickups.forEach(c=>{if(!c.taken&&Math.abs((player.x+14)-c.x)<20&&Math.abs((player.y+18)-c.y)<24){c.taken=true;coins++;bankCoins++;coinsEl.textContent=coins;saveBankCoins();playCoinSound()}});
 chests.forEach(c=>{if(!c.opened&&Math.abs((player.x+player.w/2)-c.x)<28&&Math.abs((player.y+player.h/2)-(c.y+10))<34){c.opened=true;awardSoul(c.amount);playCoinSound()}});
 slimes.forEach(s=>{if(!s.alive)return;s.x+=s.vx;if(s.x<s.min||s.x>s.max)s.vx*=-1;if(collide(player,s)){if(player.vy>0&&oldY+player.h<=s.y+10){s.hp-=damage;if(s.hp<=0){s.alive=false;awardSoul();playSlimeDeathSound();}player.vy=-4.5;player.onGround=false;player.jumpsLeft=airJump?3:2;}else if(player.invuln<=0)hurt();}});
 projectiles.forEach(p=>{p.x+=p.vx;p.life--;slimes.forEach(s=>{if(s.alive&&p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h){s.hp-=damage;p.life=0;if(s.hp<=0){s.alive=false;awardSoul();playSlimeDeathSound();}}});if(boss&&!boss.defeated&&p.x>=boss.x&&p.x<=boss.x+boss.w&&p.y>=boss.y&&p.y<=boss.y+boss.h){boss.hp-=damage;p.life=0;if(boss.hp<=0){boss.defeated=true;awardSoul(10);playSlimeDeathSound();}}});projectiles=projectiles.filter(p=>p.life>0&&p.x>camera-80&&p.x<camera+W+80);if(player.invuln>0)player.invuln--;camera=Math.max(camera,player.x-W*.36);const cutoff=camera-260;platforms=platforms.filter(p=>p.x+p.w>cutoff);pickups=pickups.filter(c=>c.x>cutoff&&!c.taken);chests=chests.filter(c=>c.x>cutoff&&!c.opened);slimes=slimes.filter(s=>s.x+s.w>cutoff&&s.alive);houses=houses.filter(h=>h.x+h.w>cutoff);
 if(boss&&!boss.defeated){if(boss.mode==='patrol'){boss.x+=boss.vx*boss.patrolDir;if(boss.x<=boss.min){boss.x=boss.min;boss.patrolDir=1;}else if(boss.x>=boss.max){boss.x=boss.max;boss.patrolDir=-1;}boss.attackTimer--;if(boss.attackTimer<=0){boss.mode='aim';boss.aimTimer=65;boss.targetX=Math.max(boss.min,Math.min(boss.max,player.x+player.w/2-boss.w/2));boss.patrolDir=boss.targetX>=boss.x?1:-1;}}else if(boss.mode==='aim'){boss.aimTimer--;if(boss.aimTimer<=0){boss.mode='leap';boss.vy=-11.5;boss.vx=Math.max(-7.2,Math.min(7.2,(boss.targetX-boss.x)/28));}}else if(boss.mode==='leap'){boss.x+=boss.vx;boss.vx*=.992;boss.vy+=.43;boss.y+=boss.vy;if(boss.y>=boss.baseY){boss.y=boss.baseY;boss.vy=0;boss.vx=1.25;boss.mode='patrol';boss.attackTimer=240+Math.floor(rand()*240);}}// Keep the player on the entrance side even while the boss leaps or changes direction.
 if(collide(player,boss)&&player.invuln<=0){const fromLeft=player.x+player.w/2<boss.x+boss.w/2;player.x=fromLeft?boss.x-player.w-2:boss.x+boss.w+2;player.vx=fromLeft?-4:4;hurt();}}
}
let attackCooldown=0,projectiles=[];
function exitActiveRoom(){const h=activeRoom;if(!h)return;activeRoom=null;player.x=h.outsideX??(h.x+h.w/2-player.w/2);player.y=h.outsideY??(455-player.h);player.vx=0;player.vy=0;player.onGround=true;player.invuln=30;camera=Math.max(0,player.x-W*.36);}
function createRoomSlimeEncounter(h){const level=upgradeLevelAt(h.x??distance),floorY=H*.76,biomeSlimes=slimes.filter(s=>s.alive&&upgradeLevelAt(s.x)===level),templates=biomeSlimes.length?biomeSlimes:slimes.filter(s=>s.alive);h.roomSlimes=Array.from({length:4},(_,i)=>{const source=templates.length?templates[i%templates.length]:null,w=source?.w??28,height=source?.h??28,hp=mobMaxHealth(source?.level??level),speed=source?Math.abs(source.vx):.65+rand()*.55;return{x:W*(.32+i*.13),y:floorY-height,w,height,h:height,vx:(i%2?1:-1)*speed,level:source?.level??level,hp,maxHp:hp,alive:true};});h.roomBoss=null;if(rand()<.3){const source=boss&&!boss.defeated?boss:null,bossHp=source?.maxHp??Math.max(10,Math.round(10*(1+level*.85+level*.15)));h.roomBoss={x:W*.58,y:floorY-112,baseY:floorY-112,w:source?.w??116,h:source?.h??112,hp:bossHp,maxHp:bossHp,min:150,max:W-150,vx:source?.vx??1.25,patrolDir:1,vy:0,mode:'patrol',attackTimer:240+Math.floor(rand()*240),aimTimer:0,targetX:W*.58,defeated:false,biomeLevel:level};}}
function interact(){
 if(!running)return;
 if(activeRoom){if(player.x<155){exitActiveRoom();return;}return;}
 const h=houses.find(v=>Math.abs(player.x+player.w/2-(v.x+v.w/2))<88&&Math.abs(player.y+player.h-v.y)<75);
 if(!h)return;
 h.unlocked=true;h.open=true;
 h.outsideX=player.x;h.outsideY=player.y;activeRoom=h;h.roomEntered=true;if(!h.roomSlimes)createRoomSlimeEncounter(h);player.x=165;player.y=H*.76-player.h;player.vx=0;player.vy=0;player.onGround=true;player.jumpsLeft=airJump?3:2;playCoinSound();
}
function shoot(){if(!running||!shootingUnlocked||attackCooldown>0)return;attackCooldown=18;projectiles.push({x:player.x+player.w/2+facing*20,y:player.y+player.h*.48,vx:facing*10,life:85});}
function attack(){heroAttackUntil=performance.now()+560;heroLastActionAt=performance.now();if(activeRoom){const room=activeRoom;if(room.roomType==='slime'&&!room.roomDone){let hit=false;(room.roomSlimes||[]).forEach(s=>{if(!s.alive||Math.abs((player.x+player.w/2)-s.x)>82||player.y+player.h<s.y-24||player.y>s.y+s.h+24)return;s.hp-=damage;hit=true;if(s.hp<=0){s.alive=false;awardSoul();playSlimeDeathSound();}});const b=room.roomBoss;if(b&&!b.defeated&&Math.abs((player.x+player.w/2)-(b.x+b.w/2))<118&&player.y+player.h>b.y-24&&player.y<b.y+b.h+24){b.hp-=damage;hit=true;if(b.hp<=0){b.defeated=true;awardSoul(10);playSlimeDeathSound();}}if(hit)playSlimeSound();if(!(room.roomSlimes||[]).some(s=>s.alive)&&(!b||b.defeated)){room.roomDone=true;awardSoul(25);playSlimeDeathSound();exitActiveRoom();}return;}if(room.roomType==='enemy'&&!room.roomDone&&Math.abs(player.x-W*.7)<125){room.roomEnemyHp--;playSlimeSound();if(room.roomEnemyHp<=0){room.roomDone=true;awardSoul(20);coins+=20;bankCoins+=20;coinsEl.textContent=coins;saveBankCoins();playSlimeDeathSound();}}else return;}if(shootingUnlocked){shoot();return}
 if(!running||attackCooldown>0)return;
 attackCooldown=14;
 let killed=false;
 if(boss&&!boss.defeated){const dx=(boss.x+boss.w/2)-(player.x+player.w/2),verticalOverlap=player.y+player.h>boss.y-12&&player.y<boss.y+boss.h+12;if(Math.abs(dx)<=118&&dx*facing>=-18&&verticalOverlap){boss.hp-=damage;killed=true;if(boss.hp<=0){boss.defeated=true;awardSoul(10);playSlimeDeathSound();}}}
 slimes.forEach(s=>{
  if(!s.alive)return;
  const dx=(s.x+s.w/2)-(player.x+player.w/2);
  const verticalOverlap=player.y+player.h>s.y-10&&player.y<s.y+s.h+10;
  if(Math.abs(dx)<=82&&dx*facing>=-12&&verticalOverlap){s.hp-=damage;killed=true;if(s.hp<=0){s.alive=false;awardSoul();playSlimeDeathSound();}}
 });
 if(killed)playSlimeSound();
}
function hurt(){health--;healthEl.textContent=health;player.invuln=75;player.vy=-6;if(health<=0){
 running=false;
 if(distance>bestDistance){bestDistance=distance;try{localStorage.setItem(BEST_KEY,String(bestDistance))}catch(_){}}
 updateBestDisplay();
 win.classList.add('hidden');
 overlay.classList.remove('hidden');
 overlay.querySelector('.eyebrow').textContent='RUN COMPLETE';
 overlay.querySelector('h1').innerHTML='RUN<br><em>OVER</em>';
 overlay.querySelector('p').textContent='Distance: '+Math.floor(distance/10)+' m · Coins: '+coins;
 document.querySelector('#start').textContent='RUN AGAIN';
}}
let lastTime=0,accumulator=0;function loop(time=0){const elapsed=Math.min(50,time-lastTime||1000/60);lastTime=time;accumulator+=elapsed;while(accumulator>=1000/60){update();accumulator-=1000/60}draw();requestAnimationFrame(loop)}loop();
document.querySelector('#rebirth').addEventListener('click',()=>{if(souls<100){alert('You need 100 souls to rebirth.');return;}souls=0;checkpoint=0;rebirths++;saveSouls();saveProgress();updateShop();});
document.querySelector('#shop-open').addEventListener('click',()=>{updateShop();document.querySelector('#shop').classList.remove('hidden');});
document.querySelector('#shop-close').addEventListener('click',()=>document.querySelector('#shop').classList.add('hidden'));
document.querySelector('#settings-open').addEventListener('click',()=>{updateMusicButton();document.querySelector('#settings').classList.remove('hidden');});
document.querySelector('#settings-close').addEventListener('click',()=>document.querySelector('#settings').classList.add('hidden'));
document.querySelector('#settings-music').addEventListener('click',()=>{musicEnabled=!musicEnabled;if(musicEnabled)startSoundtrack();else stopSoundtrack();updateMusicButton();});
document.querySelector('#buy-heart').addEventListener('click',()=>buyShop('heart'));
document.querySelector('#buy-air').addEventListener('click',()=>buyShop('air'));
document.querySelector('#buy-shoot').addEventListener('click',()=>buyShop('shoot'));
updateShop();
document.querySelector('#start').addEventListener('click',()=>{unlockAudio();startSoundtrack();reset();overlay.classList.add('hidden');win.classList.add('hidden');running=true});
document.querySelector('#again').addEventListener('click',()=>{unlockAudio();startSoundtrack();reset();win.classList.add('hidden');running=true});
document.querySelector('#music-toggle').addEventListener('click',()=>{musicEnabled=!musicEnabled;if(musicEnabled)startSoundtrack();else stopSoundtrack();updateMusicButton();});
updateMusicButton();
document.querySelector('#attack').addEventListener('pointerdown',e=>{e.preventDefault();unlockAudio();if(shootingUnlocked)shoot();else attack();});
const interactButton=document.querySelector('#interact');if(interactButton)interactButton.addEventListener('pointerdown',e=>{e.preventDefault();interact();});
const controls=document.querySelector('#controls');
const pointerModes=new Map();
function applyPointer(e){
 const el=document.elementFromPoint(e.clientX,e.clientY);
 const pad=el&&el.closest('[data-pad]');
 const jump=el&&el.closest('[data-key="jump"]');
 pointerDirections.delete(e.pointerId);pointerJumps.delete(e.pointerId);
 if(pad){const mode=pad.dataset.pad,dir=mode==='left'?-1:mode==='right'?1:0;const previous=pointerDirections.get(e.pointerId);if(dir&&previous!==dir)noteDirectionTap(dir);pointerDirections.set(e.pointerId,dir)}
 else if(jump){pointerJumps.add(e.pointerId)}
 keys.jump=pointerJumps.size>0;
}
controls.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-pad],[data-key="jump"]');if(!el)return;e.preventDefault();try{controls.setPointerCapture(e.pointerId)}catch(_){}applyPointer(e)});
controls.addEventListener('pointermove',e=>{if(!controls.hasPointerCapture(e.pointerId))return;e.preventDefault();applyPointer(e)});
function releasePointer(e){pointerDirections.delete(e.pointerId);pointerJumps.delete(e.pointerId);pointerModes.delete(e.pointerId);keys.jump=pointerJumps.size>0}
controls.addEventListener('pointerup',releasePointer);
controls.addEventListener('pointercancel',releasePointer);
controls.addEventListener('lostpointercapture',releasePointer);
controls.addEventListener('contextmenu',e=>e.preventDefault());
function clearInputs(){pointerDirections.clear();pointerJumps.clear();pointerModes.clear();keyDirections.clear();keys.jump=false}
addEventListener('blur',clearInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs()});
addEventListener('keydown',e=>{if(['ArrowLeft','a','ArrowRight','d',' ','ArrowUp','w','x','X'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a'){if(!e.repeat)noteDirectionTap(-1);keyDirections.delete(e.key);keyDirections.set(e.key,-1)}if(e.key==='ArrowRight'||e.key==='d'){if(!e.repeat)noteDirectionTap(1);keyDirections.delete(e.key);keyDirections.set(e.key,1)}if(e.key===' '||e.key==='ArrowUp'||e.key==='w')keys.jump=true;if((e.key==='x'||e.key==='X')&&!e.repeat){unlockAudio();if(shootingUnlocked)shoot();else attack()}if((e.key==='e'||e.key==='E')&&!e.repeat)interact()});
addEventListener('keyup',e=>{keyDirections.delete(e.key);if(e.key===' '||e.key==='ArrowUp'||e.key==='w')keys.jump=false});
