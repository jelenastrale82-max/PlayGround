import './style.css'

const app=document.querySelector('#app')
app.innerHTML=`<canvas id=c></canvas><div id=loading>LIBERTY DISTRICT</div><div id=hud><div id=health><b>♥</b><div><i id=hpbar></i></div></div><div id=armor><b>◆</b><div><i id=arbar></i></div></div><div id=money>$000000</div><div id=wanted>☆☆☆☆☆☆</div><div id=mission></div><div id=radio>RADIO: <span>LIBERTY FM</span></div><canvas id=minimap width=180 height=180></canvas></div><div id=help><span>WASD</span> Drive / Walk &nbsp; <span>F</span> Enter/Exit &nbsp; <span>SPACE</span> Handbrake &nbsp; <span>MOUSE</span> Aim &nbsp; <span>CLICK</span> Fire</div><div id=mobile><div id=stick><i></i></div><div class=mbtn id=enter>F</div><div class=mbtn id=fire>●</div></div>`

const canvas=document.querySelector('#c'),ctx=canvas.getContext('2d'),mm=document.querySelector('#minimap'),mctx=mm.getContext('2d')
let W,H,DPR
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px'}addEventListener('resize',resize);resize()

const keys={},world=2400
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLower==='f')toggleVehicle();if(e.key.toLower==='r')resetPlayer()})
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false)

let cam={x:0,y:-240,zoom:.72,ang:-Math.PI/2},mouse={x:W/2,y:H/2,down:false}
addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY})
addEventListener('mousedown',()=>mouse.down=true);addEventListener('mouseup',()=>mouse.down=false)

const player={x:0,z:0,ang:0,speed:0,inCar:false,hp:100,armor:50,money:250,wanted:0,cool:0}
const car={x:-55,z:50,ang:0,speed:0,color:'#286b8a',hp:100}
const roads=[]
for(let i=-1050;i<=1050;i+=210)roads.push(i)
const buildings=[]
const random=(a,b)=>a+Math.random()*(b-a)
for(let gx=-1050;gx<1050;gx+=210)for(let gz=-1050;gz<1050;gz+=210){
  for(let sx=-62;sx<=62;sx+=124)for(let sz=-62;sz<=62;sz+=124){
    let x=gx+sx,z=gz+sz,w=random(48,80),d=random(48,80),h=random(55,180)
    buildings.push({x,z,w,d,h,color:['#a3a89c','#8f9a96','#b3aa96','#747f78'][Math.floor(random(0,4))],windows:random(0,1)>.5})
  }
}
const props=[]
for(let i=0;i<150;i++){let x=random(-1150,1150),z=random(-1150,1150);if(!onRoad(x,z))props.push({x,z,type:Math.random()>.7?'tree':'lamp'})}
function onRoad(x,z){return roads.some(r=>Math.abs(x-r)<28)||roads.some(r=>Math.abs(z-r)<28)}

const peds=[]
for(let i=0;i<35;i++){let x=random(-1050,1050),z=random(-1050,1050);if(onRoad(x,z))peds.push({x,z,dx:random(-.35,.35),dz:random(-.35,.35),color:['#b56d54','#5a9c73','#c8a45d','#6c78a4'][i%4],alive:true})}
const traffic=[]
for(let i=0;i<18;i++){let vert=i%2===0, pos=roads[(i*3)%roads.length];traffic.push({x:vert?pos+13:random(-1100,1100),z:vert?random(-1100,1100):pos-13,ang:vert?Math.PI/2:0,speed:random(1.5,3),vert,color:['#8e3a32','#d09b39','#3f6f83','#777b73'][i%4]})}

let missionState=0,missionText='Reach the yellow marker'
const mission={x:-420,z:-630}
const bullets=[]
let frame=0,last=performance.now()
function project(x,y,z){let dx=x-cam.x,dz=z-cam.y,cs=Math.cos(cam.ang),sn=Math.sin(cam.ang),rx=dx*cs-dz*sn,rz=dx*sn+dz*cs,scale=cam.zoom*700/(rz+700);return {x:W/2+rx*scale,y:H*.58-y*scale,z:rz,scale}}

function rectPoly(a,b,c,d,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fill()}
function box(x,z,w,d,h,base,roof){let p=[project(x-w/2,h,z-d/2),project(x+w/2,h,z-d/2),project(x+w/2,h,z+d/2),project(x-w/2,h,z+d/2)], q=[project(x-w/2,0,z-d/2),project(x+w/2,0,z-d/2),project(x+w/2,0,z+d/2),project(x-w/2,0,z+d/2)];rectPoly(q[0],q[1],p[1],p[0],shade(base,.82));rectPoly(q[1],q[2],p[2],p[1],shade(base,.95));rectPoly(q[2],q[3],p[3],p[2],shade(base,.72));ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);ctx.lineTo(p[1].x,p[1].y);ctx.lineTo(p[2].x,p[2].y);ctx.lineTo(p[3].x,p[3].y);ctx.closePath();ctx.fill()}
function shade(hex,m){let n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return `rgb(${r*m|0},${g*m|0},${b*m|0})`}
function drawRoad(){let left=-1200,right=1200
ctx.fillStyle='#5d6260';ctx.fillRect(0,0,W,H)
ctx.fillStyle='#7b806d';ctx.fillRect(W*.05,H*.05,W*.9,H*.9)
roads.forEach(r=>{let a=project(r-28,0,-1200),b=project(r+28,0,-1200),c=project(r+28,0,1200),d=project(r-28,0,1200);rectPoly(a,b,c,d,'#353936')})
roads.forEach(r=>{let a=project(r,0,-1200),b=project(r,0,1200);ctx.strokeStyle='#c7b978';ctx.lineWidth=2;ctx.setLineDash([18,22]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([])})
roads.forEach(r=>{let a=project(-1200,0,r),b=project(1200,0,r);ctx.strokeStyle='#c7b978';ctx.lineWidth=2;ctx.setLineDash([18,22]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([])})}

function drawPerson(p){let s=project(p.x,0,p.z);if(s.z<30)return;let sc=Math.max(.25,Math.min(1.8,s.scale));ctx.fillStyle=p.color;ctx.beginPath();ctx.ellipse(s.x,s.y-20*sc,7*sc,11*sc,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9bd99';ctx.beginPath();ctx.arc(s.x,s.y-35*sc,5*sc,0,Math.PI*2);ctx.fill();ctx.fillStyle='#24282b';ctx.fillRect(s.x-6*sc,s.y-10*sc,4*sc,12*sc);ctx.fillRect(s.x+2*sc,s.y-10*sc,4*sc,12*sc)}
function drawCar(c,own=false){let s=project(c.x,0,c.z);if(s.z<20)return;let sc=Math.max(.3,Math.min(2,s.scale)),a=c.ang-cam.ang
ctx.save();ctx.translate(s.x,s.y);ctx.rotate(-a);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-19*sc,-7*sc,38*sc,20*sc);ctx.fillStyle=c.color;ctx.fillRect(-16*sc,-21*sc,32*sc,38*sc);ctx.fillStyle='#17252b';ctx.fillRect(-12*sc,-15*sc,24*sc,13*sc);ctx.fillStyle='#15191a';ctx.fillRect(-16*sc,-18*sc,5*sc,8*sc);ctx.fillRect(11*sc,-18*sc,5*sc,8*sc);ctx.fillRect(-16*sc,9*sc,5*sc,8*sc);ctx.fillRect(11*sc,9*sc,5*sc,8*sc);ctx.restore()}

function update(dt){frame++
 let speedScale=dt/16.67
 if(player.inCar){let acc=(keys.w||keys.arrowup?0.12:0)-(keys.s||keys.arrowdown?0.08:0);car.speed+=(acc*speedScale);car.speed*=Math.pow(.985,speedScale);if(keys[' '])car.speed*=.92;let steer=(keys.a||keys.arrowleft?-1:0)+(keys.d||keys.arrowright?1:0);car.ang+=steer*car.speed*.018*speedScale;car.x+=Math.sin(car.ang)*car.speed*speedScale;car.z+=Math.cos(car.ang)*car.speed*speedScale;player.x=car.x;player.z=car.z;player.ang=car.ang}
 else{let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if(dx||dz){let len=Math.hypot(dx,dz);player.x+=dx/len*2.2*speedScale;player.z+=dz/len*2.2*speedScale;player.ang=Math.atan2(dx,dz)}}
 player.x=Math.max(-1180,Math.min(1180,player.x));player.z=Math.max(-1180,Math.min(1180,player.z));car.x=Math.max(-1180,Math.min(1180,car.x));car.z=Math.max(-1180,Math.min(1180,car.z))
 traffic.forEach(t=>{if(t.vert){t.z+=t.speed*speedScale;if(t.z>1150)t.z=-1150}else{t.x+=t.speed*speedScale;if(t.x>1150)t.x=-1150};if(Math.hypot(t.x-player.x,t.z-player.z)<25&&player.inCar){player.hp-=.08*speedScale}})
 peds.forEach(p=>{if(!p.alive)return;p.x+=p.dx*speedScale;p.z+=p.dz*speedScale;if(Math.abs(p.x)>1150||Math.abs(p.z)>1150||Math.random()<.003){p.dx=random(-.35,.35);p.dz=random(-.35,.35)};if(player.inCar&&Math.hypot(p.x-player.x,p.z-player.z)<18){p.alive=false;player.wanted=Math.min(6,player.wanted+1);player.money+=25}})
 if(mouse.down&&frame%7===0&&player.cool<=0){player.cool=7;let bx=player.x,bz=player.z,ba=cam.ang-Math.PI/2;bullets.push({x:bx,z:bz,dx:Math.sin(ba)*8,dz:Math.cos(ba)*8,life:60});player.wanted=Math.min(6,player.wanted+.05)}player.cool-=speedScale
 bullets.forEach(b=>{b.x+=b.dx*speedScale;b.z+=b.dz*speedScale;b.life-=speedScale;peds.forEach(p=>{if(p.alive&&Math.hypot(p.x-b.x,p.z-b.z)<10){p.alive=false;b.life=0;player.wanted=Math.min(6,player.wanted+.8)}})});
 for(let i=bullets.length-1;i>=0;i--)if(bullets[i].life<=0)bullets.splice(i,1)
 if(player.wanted>0&&frame%300===0)player.wanted=Math.max(0,player.wanted-.15)
 if(Math.hypot(player.x-mission.x,player.z-mission.z)<55&&missionState===0){missionState=1;player.money+=500;player.armor=50;missionText='MISSION PASSED  +$500  |  Collect the armor deal';mission.x=420;mission.z=660}
 else if(Math.hypot(player.x-mission.x,player.z-mission.z)<55&&missionState===1){missionState=2;player.money+=1000;missionText='DISTRICT CLEANUP COMPLETE  +$1000';mission.x=-420;mission.z=-630}
 else if(Math.hypot(player.x-mission.x,player.z-mission.z)<55&&missionState===2){missionState=3;player.money+=2500;player.armor=100;missionText='FREE ROAM  |  $2500 bonus';mission.x=0;mission.z=0}
 if(player.hp<=0){player.hp=100;player.armor=25;player.money=Math.max(0,player.money-100);player.x=0;player.z=0;player.inCar=false;player.wanted=0;missionText='WASTED  — Hospital fee $100'}
 cam.x+=(player.x-cam.x)*.08*speedScale;cam.y+=(player.z-cam.y)*.08*speedScale
 cam.ang=-player.ang-Math.PI/2
}
function toggleVehicle(){if(!player.inCar&&Math.hypot(player.x-car.x,player.z-car.z)<45){player.inCar=true;car.speed=0}else if(player.inCar){player.inCar=false;player.x=car.x+35;player.z=car.z+35}}
function resetPlayer(){if(player.inCar){car.x=0;car.z=50;car.speed=0}else{player.x=0;player.z=0}}

function render(){let now=performance.now(),dt=Math.min(33,now-last);last=now;update(dt)
 ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H)
 let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#8fb4c3');sky.addColorStop(.55,'#c2bda1');sky.addColorStop(1,'#686d61');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 drawRoad()
 let objects=[...buildings.map(b=>({type:'b',...b})),...props.map(p=>({type:'p',...p})),...traffic.map(t=>({type:'t',...t})),...peds.filter(p=>p.alive).map(p=>({type:'ped',...p})),{type:'mission',...mission},{type:'car',...car},{type:'player',...player}].sort((a,b)=>project(b.x,0,b.z).z-project(a.x,0,a.z).z)
 objects.forEach(o=>{if(o.type==='b')box(o.x,o.z,o.w,o.d,o.h,o.color,shade(o.color,1.12));else if(o.type==='p'){let s=project(o.x,0,o.z);if(s.z>20){let sc=Math.max(.25,Math.min(1.5,s.scale));if(o.type==='tree'||o.type==='p'&&o.type!=='lamp'){ctx.fillStyle='#4d5d39';ctx.beginPath();ctx.arc(s.x,s.y-25*sc,12*sc,0,7);ctx.fill();ctx.fillStyle='#5b4634';ctx.fillRect(s.x-2*sc,s.y-20*sc,4*sc,20*sc)}else{ctx.fillStyle='#344043';ctx.fillRect(s.x-2*sc,s.y-45*sc,4*sc,45*sc)}}}else if(o.type==='t')drawCar(o);else if(o.type==='ped')drawPerson(o);else if(o.type==='mission'){let s=project(o.x,0,o.z);if(s.z>20){ctx.fillStyle='#f2c21a';ctx.beginPath();ctx.moveTo(s.x,s.y-55*s.scale);ctx.lineTo(s.x-18*s.scale,s.y-25*s.scale);ctx.lineTo(s.x+18*s.scale,s.y-25*s.scale);ctx.closePath();ctx.fill();ctx.fillRect(s.x-2*s.scale,s.y-25*s.scale,4*s.scale,25*s.scale)}}else if(o.type==='car')drawCar(o,true);else if(o.type==='player'&&!o.inCar){drawPerson(o)}})
 bullets.forEach(b=>{let s=project(b.x,5,b.z);ctx.fillStyle='#ffe084';ctx.beginPath();ctx.arc(s.x,s.y,3*s.scale,0,7);ctx.fill()})
 document.querySelector('#hpbar').style.width=player.hp+'%';document.querySelector('#arbar').style.width=player.armor+'%';document.querySelector('#money').textContent='$'+String(Math.floor(player.money)).padStart(6,'0');document.querySelector('#wanted').textContent='★'.repeat(Math.ceil(player.wanted))+'☆'.repeat(6-Math.ceil(player.wanted));document.querySelector('#mission').textContent=missionText
 drawMinimap();if(frame<100)document.querySelector('#loading').style.opacity=1-frame/100;else document.querySelector('#loading').style.display='none'
 requestAnimationFrame(render)
}

function drawMinimap(){mctx.clearRect(0,0,180,180);mctx.fillStyle='#45514d';mctx.fillRect(0,0,180,180);mctx.strokeStyle='#303632';mctx.lineWidth=13;roads.forEach(r=>{let y=90+(r/1100)*85;mctx.beginPath();mctx.moveTo(5,y);mctx.lineTo(175,y);mctx.stroke();let x=90+(r/1100)*85;mctx.beginPath();mctx.moveTo(x,5);mctx.lineTo(x,175);mctx.stroke()});mctx.fillStyle='#f5c518';mctx.beginPath();mctx.arc(90+(mission.x/1100)*85,90+(mission.z/1100)*85,5,0,7);mctx.fill();mctx.save();mctx.translate(90+(player.x/1100)*85,90+(player.z/1100)*85);mctx.rotate(player.ang);mctx.fillStyle='#fff';mctx.beginPath();mctx.moveTo(0,-7);mctx.lineTo(5,6);mctx.lineTo(-5,6);mctx.closePath();mctx.fill();mctx.restore()}

// mobile controls
const stick=document.querySelector('#stick'),stickDot=stick.querySelector('i');let stickState={x:0,y:0},touchId=null
stick.addEventListener('touchstart',e=>{e.preventDefault();touchId=e.changedTouches[0].identifier},{passive:false})
stick.addEventListener('touchmove',e=>{e.preventDefault();let t=[...e.changedTouches].find(x=>x.identifier===touchId);if(!t)return;let r=stick.getBoundingClientRect(),dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),m=38;if(l>m){dx=dx/l*m;dy=dy/l*m}stickDot.style.transform=`translate(${dx}px,${dy}px)`;stickState.x=dx/m;stickState.y=dy/m;keys.w=stickState.y<-.25;keys.s=stickState.y>.25;keys.a=stickState.x<-.25;keys.d=stickState.x>.25},{passive:false})
function endStick(){touchId=null;stickDot.style.transform='';stickState={x:0,y:0};keys.w=keys.s=keys.a=keys.d=false}stick.addEventListener('touchend',endStick);stick.addEventListener('touchcancel',endStick)
document.querySelector('#enter').addEventListener('touchstart',e=>{e.preventDefault();toggleVehicle()});document.querySelector('#fire').addEventListener('touchstart',e=>{e.preventDefault();mouse.down=true});document.querySelector('#fire').addEventListener('touchend',()=>mouse.down=false)

render()
