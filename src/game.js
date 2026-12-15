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
const characterSprites={
 idle:new Image(),walk:new Image(),jump:new Image()
};
characterSprites.idle.src=new URL('./assets/Idle-sprites.png',import.meta.url).href;
characterSprites.walk.src=new URL('./assets/walk-sprites.png',import.meta.url).href;
characterSprites.jump.src=new URL('./assets/jump-sprites.png',import.meta.url).href;
const spriteFrames={idle:[],walk:[],jump:[]};
function prepareSprite(type){
 const image=characterSprites[type];if(!image.naturalWidth)return;
 const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
 const data=g.getImageData(0,0,c.width,c.height).data;
 const bg=[data[0],data[1],data[2]],runs=[];let first=-1,last=-1,minY=c.height,maxY=-1;
 for(let x=0;x<c.width;x++){
  let top=c.height,bottom=-1,count=0;
  for(let y=0;y<c.height;y++){
   const i=(y*c.width+x)*4,dr=data[i]-bg[0],dg=data[i+1]-bg[1],db=data[i+2]-bg[2];
   if(Math.sqrt(dr*dr+dg*dg+db*db)>42&&data[i+3]>20){top=Math.min(top,y);bottom=Math.max(bottom,y);count++;}
  }
  if(count>1){if(first<0)first=x;last=x;minY=Math.min(minY,top);maxY=Math.max(maxY,bottom);}
  else if(first>=0&&x-last>3){if(last-first>8&&maxY-minY>35)runs.push({x:first,y:minY,w:last-first+1,h:maxY-minY+1});first=-1;last=-1;minY=c.height;maxY=-1;}
 }
 if(first>=0&&last-first>8&&maxY-minY>35)runs.push({x:first,y:minY,w:last-first+1,h:maxY-minY+1});
 const count=type==='idle'?4:type==='walk'?5:8;
 const chosen=runs.filter(r=>r.w<115&&r.h>38).sort((a,b)=>a.x-b.x).slice(-count);
 spriteFrames[type]=chosen.map(r=>{
  const out=document.createElement('canvas');out.width=r.w;out.height=r.h;
  const og=out.getContext('2d');og.drawImage(image,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
  const pixels=og.getImageData(0,0,r.w,r.h),p=pixels.data;
  for(let i=0;i<p.length;i+=4){const dr=p[i]-bg[0],dg=p[i+1]-bg[1],db=p[i+2]-bg[2];if(Math.sqrt(dr*dr+dg*dg+db*db)<42)p[i+3]=0;}
  og.putImageData(pixels,0,0);return out;
 });
}
Object.keys(characterSprites).forEach(type=>{characterSprites[type].addEventListener('load',()=>prepareSprite(type));});
ctx.imageSmoothingEnabled=false;
const healthEl=document.querySelector('#health'),coinsEl=document.querySelector('#coins');
const overlay=document.querySelector('#overlay'),win=document.querySelector('#win');
let W=960,H=540,viewScale=1,dpr=1,running=false,coins=0,health=3,camera=0,frame=0,facing=1;
const keys={left:false,right:false,jump:false};
const pointerDirections=new Map(),pointerJumps=new Set(),keyDirections=new Map();
function horizontalInput(){if(pointerDirections.size){const p=[...pointerDirections.values()];return p[p.length-1]}const k=[...keyDirections.values()];return k.length?k[k.length-1]:0}
let jumpWasDown=false;
const world={width:2600,ground:455};
const player={x:360,y:300,w:32,h:44,vx:0,vy:0,onGround:false,invuln:0,jumpsLeft:2};
const platforms=[
{x:0,y:455,w:520,h:90},{x:570,y:455,w:390,h:90},{x:1010,y:455,w:440,h:90},{x:1510,y:455,w:390,h:90},{x:1970,y:455,w:630,h:90},
{x:210,y:365,w:110,h:18},{x:390,y:300,w:100,h:18},{x:680,y:365,w:120,h:18},{x:850,y:300,w:110,h:18},{x:1110,y:365,w:130,h:18},{x:1320,y:300,w:110,h:18},{x:1600,y:365,w:120,h:18},{x:1790,y:300,w:110,h:18},{x:2070,y:365,w:120,h:18},{x:2260,y:300,w:130,h:18}
];
const coinSpots=[ [245,330],[430,265],[720,330],[900,265],[1160,330],[1370,265],[1650,330],[1840,265],[2120,330],[2320,265],[520,410],[1450,410],[1940,410] ];
const pickups=coinSpots.map(([x,y])=>({x,y,taken:false}));
const slimes=[{x:350,y:427,w:28,h:24,vx:1.1,min:325,max:490,alive:true},{x:1150,y:427,w:28,h:24,vx:1.3,min:1050,max:1410,alive:true},{x:1710,y:427,w:28,h:24,vx:1.5,min:1530,max:1880,alive:true}];
const portal={x:2470,y:375,w:42,h:80};
function resize(){dpr=Math.min(devicePixelRatio||1,2);const viewportW=innerWidth,viewportH=innerHeight;viewScale=Math.min(viewportW/960,viewportH/540);W=viewportW/viewScale;H=viewportH/viewScale;canvas.width=Math.round(viewportW*dpr);canvas.height=Math.round(viewportH*dpr);canvas.style.width=viewportW+'px';canvas.style.height=viewportH+'px';ctx.setTransform(dpr*viewScale,0,0,dpr*viewScale,0,0);}
addEventListener('resize',resize);resize();
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-camera),Math.round(y),w,h)}
function bgRect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-camera*.32),Math.round(y),w,h)}

function drawHero(){
 if(player.invuln>0&&frame%8<4)return;
 const airborne=!player.onGround,moving=Math.abs(player.vx)>.1;
 const type=airborne?'jump':moving?'walk':'idle',frames=spriteFrames[type];
 if(!frames.length)return;
 const index=type==='idle'?0:Math.floor(frame/(type==='walk'?7:5))%frames.length;
 const sprite=frames[index],height=62,width=height*(sprite.width/sprite.height);
 const x=player.x-camera+(player.w-width)/2,y=player.y+player.h-height+2;
 ctx.save();
 if(facing<0){ctx.translate(Math.round(x)+width,Math.round(y));ctx.scale(-1,1);ctx.drawImage(sprite,0,0,width,height);}
 else ctx.drawImage(sprite,Math.round(x),Math.round(y),width,height);
 ctx.restore();
}
function draw(){ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#75b6c4');sky.addColorStop(1,'#d4d69b');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // distant hills and stars/sun
 ctx.fillStyle='#80a982';ctx.beginPath();ctx.moveTo(0,350);for(let x=0;x<=W+80;x+=80)ctx.lineTo(x,300+Math.sin((x+camera*.15)/90)*34);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 ctx.fillStyle='#ffe7a0';ctx.fillRect(W-120,85,42,42);
 
 // ground and platforms
 platforms.forEach(p=>{rect(p.x,p.y,p.w,p.h,'#704a37');rect(p.x,p.y,p.w,9,'#5ca05b');for(let x=p.x;x<p.x+p.w;x+=26)rect(x,p.y+14,18,5,'#8c6144')});
 // coins
 pickups.forEach(c=>{if(c.taken)return;let bob=Math.sin(frame*.12+c.x)*4;rect(c.x-5,c.y-8+bob,10,16,'#e5a92e');rect(c.x-2,c.y-5+bob,4,10,'#fff0a1')});
 // slimes
 slimes.forEach(s=>{if(!s.alive)return;rect(s.x,s.y+8,s.w,s.h-8,'#4b9b66');rect(s.x+4,s.y,s.w-8,12,'#68c47d');rect(s.x+7,s.y+8,4,5,'#142a35');rect(s.x+19,s.y+8,4,5,'#142a35')});
 // portal
 rect(portal.x,portal.y,portal.w,portal.h,'#533b79');rect(portal.x+6,portal.y+7,portal.w-12,portal.h-7,'#9b76c5');rect(portal.x+12,portal.y+14,portal.w-24,portal.h-14,'#6de0cf');rect(portal.x+16,portal.y+23,5,5,'#fff');
 drawHero();
 // vignette / ground hint
 ctx.fillStyle='#203b3540';ctx.fillRect(0,H-5,W,5);
}
function collide(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function reset(){player.x=360;player.y=300;player.vx=0;player.vy=0;player.invuln=0;player.jumpsLeft=2;jumpWasDown=false;camera=0;facing=1;coins=0;health=3;pickups.forEach(c=>c.taken=false);slimes.forEach((s,i)=>{s.alive=true;s.x=[350,1150,1710][i]});healthEl.textContent=health;coinsEl.textContent=coins}
function update(){if(!running)return;frame++;player.vx=horizontalInput()*4.4;if(player.vx<-.1)facing=-1;else if(player.vx>.1)facing=1;player.x=Math.max(0,Math.min(world.width-player.w,player.x+player.vx));if(keys.jump&&!jumpWasDown&&player.jumpsLeft>0){player.vy=player.jumpsLeft===2?-10.8:-9.2;player.onGround=false;player.jumpsLeft--}jumpWasDown=keys.jump;player.vy=Math.min(12,player.vy+.48);let oldY=player.y;player.y+=player.vy;player.onGround=false;
 platforms.forEach(p=>{if(player.x+player.w>p.x&&player.x<p.x+p.w&&oldY+player.h<=p.y&&player.y+player.h>=p.y&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true;player.jumpsLeft=2}});
 if(player.y>H+80){hurt();player.y=300;player.x=Math.max(20,player.x-120)}
 pickups.forEach(c=>{if(!c.taken&&Math.abs((player.x+14)-c.x)<20&&Math.abs((player.y+18)-c.y)<24){c.taken=true;coins++;coinsEl.textContent=coins;playCoinSound()}});
 slimes.forEach(s=>{if(!s.alive)return;s.x+=s.vx;if(s.x<s.min||s.x>s.max)s.vx*=-1;if(collide(player,s)){if(player.vy>1&&player.y+player.h-s.y<18){s.alive=false;playSlimeSound();player.vy=-7}else if(player.invuln<=0)hurt()}});
 if(player.invuln>0)player.invuln--;if(collide(player,portal)){running=false;win.classList.remove('hidden')}
 camera=Math.max(0,Math.min(world.width-W,player.x-W*.36));
}
function hurt(){health--;healthEl.textContent=health;player.invuln=75;player.vy=-6;if(health<=0){running=false;overlay.classList.remove('hidden');overlay.querySelector('h1').innerHTML='TRY<br><em>AGAIN</em>';overlay.querySelector('p').textContent='The forest is dangerous. Your coins: '+coins;document.querySelector('#start').textContent='RESTART QUEST';}}
let lastTime=0,accumulator=0;function loop(time=0){const elapsed=Math.min(50,time-lastTime||1000/60);lastTime=time;accumulator+=elapsed;while(accumulator>=1000/60){update();accumulator-=1000/60}draw();requestAnimationFrame(loop)}loop();
document.querySelector('#start').addEventListener('click',()=>{unlockAudio();reset();overlay.classList.add('hidden');win.classList.add('hidden');running=true});
document.querySelector('#again').addEventListener('click',()=>{unlockAudio();reset();win.classList.add('hidden');running=true});
const controls=document.querySelector('#controls');
const pointerModes=new Map();
function applyPointer(e){
 const el=document.elementFromPoint(e.clientX,e.clientY);
 const pad=el&&el.closest('[data-pad]');
 const jump=el&&el.closest('[data-key="jump"]');
 pointerDirections.delete(e.pointerId);pointerJumps.delete(e.pointerId);
 if(pad){const mode=pad.dataset.pad;pointerDirections.set(e.pointerId,mode==='left'?-1:mode==='right'?1:0)}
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
addEventListener('keydown',e=>{if(['ArrowLeft','a','ArrowRight','d',' ','ArrowUp','w'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a'){keyDirections.delete(e.key);keyDirections.set(e.key,-1)}if(e.key==='ArrowRight'||e.key==='d'){keyDirections.delete(e.key);keyDirections.set(e.key,1)}if(e.key===' '||e.key==='ArrowUp'||e.key==='w')keys.jump=true});
addEventListener('keyup',e=>{keyDirections.delete(e.key);if(e.key===' '||e.key==='ArrowUp'||e.key==='w')keys.jump=false});
