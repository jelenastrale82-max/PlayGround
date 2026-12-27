import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import './style.css';

const rand=(a,b)=>a+Math.random()*(b-a);

function Game(){
 const mount=useRef(null), [started,setStarted]=useState(false), [hud,setHud]=useState({health:100,wanted:0,cash:250,mission:'Find the blue marker'});
 const state=useRef({started:false,keys:{},health:100,cash:250,wanted:0,mission:0,vehicle:null});

 useEffect(()=>{
  const el=mount.current, scene=new THREE.Scene(); scene.background=new THREE.Color(0x7eb0c9); scene.fog=new THREE.Fog(0x7eb0c9,35,105);
  const camera=new THREE.PerspectiveCamera(62,el.clientWidth/el.clientHeight,.1,500);
  const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(el.clientWidth,el.clientHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xbad8ef,0x506040,2));
  const sun=new THREE.DirectionalLight(0xffe7b5,2.4); sun.position.set(-25,55,20); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

  const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({color:0x6c784f,roughness:1})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  const roadMat=new THREE.MeshStandardMaterial({color:0x30343a,roughness:.9}), lineMat=new THREE.MeshBasicMaterial({color:0xdacb91});
  function road(x,z,w,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.06,d),roadMat);m.position.set(x,.03,z);m.receiveShadow=true;scene.add(m);}
  [-60,-30,0,30,60].forEach(v=>{road(v,0,12,220);road(0,v,220,12)});
  [-60,-30,0,30,60].forEach(v=>{for(let i=-100;i<100;i+=12){let a=new THREE.Mesh(new THREE.BoxGeometry(.18,.08,4),lineMat);a.position.set(v+.01,.09,i);scene.add(a);let b=a.clone();b.position.set(i,.09,v);b.rotation.y=Math.PI/2;scene.add(b)}});

  const buildings=[];
  const blockCenters=[]; for(let x=-75;x<=75;x+=30)for(let z=-75;z<=75;z+=30)if(Math.abs(x%60)>1||Math.abs(z%60)>1)blockCenters.push([x,z]);
  blockCenters.forEach(([x,z])=>{const c=['0x8c9a9d','0x9b9b83','0xa05d48','0x6f7e73','0x9a8f78','0x746c61'][Math.floor(rand(0,6))];const w=rand(13,18),d=rand(13,18),h=rand(6,24);const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:Number(c)}));b.position.set(x+(rand(-3,3)),h/2,z+(rand(-3,3)));b.castShadow=b.receiveShadow=true;scene.add(b);buildings.push(b); const roof=new THREE.Mesh(new THREE.BoxGeometry(w*.65,.8,d*.65),new THREE.MeshStandardMaterial({color:0x4b4b45}));roof.position.set(b.position.x,h+.4,b.position.z);roof.castShadow=true;scene.add(roof);});

  // street props
  for(let i=0;i<35;i++){let x=Math.floor(rand(-8,8))*30+(Math.random()>.5?8:-8),z=Math.floor(rand(-8,8))*30+(Math.random()>.5?8:-8);const t=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,2.5,7),new THREE.MeshStandardMaterial({color:0x5a3c25}));trunk.position.y=1.25;const leaf=new THREE.Mesh(new THREE.SphereGeometry(1.8,8,6),new THREE.MeshStandardMaterial({color:0x4f7441}));leaf.position.y=3.3;t.add(trunk,leaf);t.position.set(x,0,z);scene.add(t)}

  function makeCar(color,x,z,rot=0){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(2.1,1,4),new THREE.MeshStandardMaterial({color,metalness:.2,roughness:.55}));body.position.y=.8;body.castShadow=true;g.add(body);const top=new THREE.Mesh(new THREE.BoxGeometry(1.7,.7,2),new THREE.MeshStandardMaterial({color:0x1d2a31,roughness:.3}));top.position.set(0,1.55,.2);top.castShadow=true;g.add(top);[-.95,.95].forEach(wx=>[-1.25,1.25].forEach(wz=>{const wh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.35,10),new THREE.MeshStandardMaterial({color:0x181818}));wh.rotation.z=Math.PI/2;wh.position.set(wx,.42,wz);g.add(wh)}));g.position.set(x,.05,z);g.rotation.y=rot;scene.add(g);return g}
  const playerCar=makeCar(0x256b9a,0,18,0); playerCar.visible=false;
  const traffic=[]; for(let i=0;i<14;i++){let vertical=Math.random()>.5, lane=(Math.floor(rand(-3,4))*30)+(Math.random()>.5?3:-3);let p=rand(-100,100);let c=makeCar([0x9d3e32,0xd3bc70,0x315c52,0x777777][i%4],vertical?lane:p,vertical?p:lane,vertical?Math.PI/2:0);traffic.push({mesh:c,vertical,speed:rand(3,7),lane,dir:Math.random()>.5?1:-1})}

  const player=new THREE.Group(); const legs=new THREE.Mesh(new THREE.BoxGeometry(.9,1.3,.5),new THREE.MeshStandardMaterial({color:0x17243a}));legs.position.y=.65;const torso=new THREE.Mesh(new THREE.BoxGeometry(.95,1.15,.55),new THREE.MeshStandardMaterial({color:0xf0d9bd}));torso.position.y=1.75;const head=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),new THREE.MeshStandardMaterial({color:0x9b6a46}));head.position.y=2.65;player.add(legs,torso,head);player.position.set(0,.05,8);scene.add(player);
  const marker=new THREE.Mesh(new THREE.TorusGeometry(1.3,.12,8,24),new THREE.MeshBasicMaterial({color:0x2fbdf1}));marker.position.set(30,.8,0);marker.rotation.x=Math.PI/2;scene.add(marker); const pickup=new THREE.Mesh(new THREE.CapsuleGeometry(.5,.7,4,8),new THREE.MeshStandardMaterial({color:0xf2c94c,emissive:0x332200}));pickup.position.set(-30,.9,-60);scene.add(pickup);

  let last=performance.now(), clock=0;
  const key=e=>{state.current.keys[e.key.toLower?e.key.toLowerCase():e.key]=e.type==='keydown';if(e.key===' '&&e.type==='keydown')state.current.started&&interact()};
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  function interact(){if(state.current.vehicle){state.current.vehicle.visible=true;state.current.vehicle=null}else{if(player.position.distanceTo(playerCar.position)<4.5){state.current.vehicle=playerCar;player.visible=false}}}

  function update(now){requestAnimationFrame(update);const dt=Math.min((now-last)/1000,.05);last=now;clock+=dt;if(!state.current.started)return;
   marker.rotation.z+=dt;pickup.rotation.y+=dt*2;
   const s=state.current, keys=s.keys, inCar=!!s.vehicle;
   let moving=false, speed=0;
   if(inCar){const car=s.vehicle; if(keys.w||keys.arrowup)speed=12;if(keys.s||keys.arrowdown)speed=-7;if(keys.a||keys.arrowleft)car.rotation.y+=dt*1.5*(speed===0?.3:Math.sign(speed||1));if(keys.d||keys.arrowright)car.rotation.y-=dt*1.5*(speed===0?.3:Math.sign(speed||1));car.position.x+=Math.sin(car.rotation.y)*speed*dt;car.position.z+=Math.cos(car.rotation.y)*speed*dt;car.position.x=THREE.MathUtils.clamp(car.position.x,-105,105);car.position.z=THREE.MathUtils.clamp(car.position.z,-105,105);player.position.copy(car.position);moving=Math.abs(speed)>0}else{let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if(dx||dz){const len=Math.hypot(dx,dz);dx/=len;dz/=len;player.position.x+=dx*5*dt;player.position.z+=dz*5*dt;player.rotation.y=Math.atan2(dx,dz);moving=true}} 
   traffic.forEach(t=>{t.mesh.position[t.vertical?'z':'x']+=t.dir*t.speed*dt;if(t.mesh.position[t.vertical?'z':'x']>105)t.mesh.position[t.vertical?'z':'x']=-105;if(t.mesh.position[t.vertical?'z':'x']<-105)t.mesh.position[t.vertical?'z':'x']=105;if(player.position.distanceTo(t.mesh.position)<1.8&&moving&&inCar)s.wanted=Math.min(5,s.wanted+.05)});
   if(player.position.distanceTo(pickup.position)<2){pickup.visible=false;s.cash+=500;s.wanted=0;setHud(h=>({...h,cash:s.cash,wanted:0,mission:'Mission complete — explore the city'}));}
   if(!inCar&&player.position.distanceTo(marker.position)<2&&s.mission===0){s.mission=1;marker.position.set(-30,.8,-60);setHud(h=>({...h,mission:'Collect the briefcase'}));}
   if(player.position.distanceTo(marker.position)<1.5&&inCar)s.wanted=Math.max(0,s.wanted-dt);
   if(s.wanted>0)s.wanted+=dt*.08;
   const target=inCar?s.vehicle.position:player.position;camera.position.lerp(new THREE.Vector3(target.x-Math.sin(inCar?s.vehicle.rotation.y:player.rotation.y)*10,target.y+7,target.z-Math.cos(inCar?s.vehicle.rotation.y:player.rotation.y)*10),.08);camera.lookAt(target.x,target.y+1,target.z);
   sun.position.set(target.x-25,55,target.z+20);sun.target.position.copy(target);scene.add(sun.target);
   setHud(h=>({...h,wanted:Math.floor(s.wanted),cash:s.cash,health:Math.max(0,Math.round(s.health))}));
   renderer.render(scene,camera);
  }requestAnimationFrame(update);
  const resize=()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)};window.addEventListener('resize',resize);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('resize',resize);renderer.dispose();el.innerHTML=''};
 },[]);

 const start=()=>{state.current.started=true;setStarted(true)};
 const touch=(k,v)=>e=>{e.preventDefault();state.current.keys[k]=v};
 return <div className="game"><div ref={mount} className="viewport"/><div className="topbar"><div className="brand"><b>LIBERTY</b><span>AFTER DARK</span></div><div className="hud"><div>❤ <strong>{hud.health}</strong></div><div className="stars">{'★'.repeat(hud.wanted)}<span>{'★'.repeat(5-hud.wanted)}</span></div><div className="cash">${hud.cash}</div></div></div><div className="mission"><small>MISSION</small><b>{hud.mission}</b></div>
 {!started&&<div className="menu"><div className="poster"><div className="sunset"/><div className="skyline"/><div className="hero">😎</div></div><div className="menuText"><p className="eyebrow">WELCOME TO</p><h1>LIBERTY<br/><i>AFTER DARK</i></h1><p>Find the marker. Grab the briefcase. Own the night.</p><button onClick={start}>START GAME</button><div className="controls">WASD / ARROWS · MOVE &nbsp;&nbsp; SPACE · ENTER / EXIT CAR</div></div></div>}
 <div className="mobile"><button onPointerDown={touch('w',true)} onPointerUp={touch('w',false)}>▲</button><button onPointerDown={touch('a',true)} onPointerUp={touch('a',false)}>◀</button><button onPointerDown={touch('s',true)} onPointerUp={touch('s',false)}>▼</button><button onPointerDown={touch('d',true)} onPointerUp={touch('d',false)}>▶</button><button className="action" onPointerDown={e=>{e.preventDefault();state.current.started&&mount.current.dispatchEvent(new KeyboardEvent('keydown',{key:' '}))}}>GO</button></div>
 </div>
}
createRoot(document.getElementById('root')).render(<Game/>);
