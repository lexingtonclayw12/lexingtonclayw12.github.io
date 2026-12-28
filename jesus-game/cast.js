import * as THREE from './vendor/three/three.module.min.js';
import {makeCharacter} from './characters.js?v=character-2';

const cast=[
  ['Jesus','Jesus',0,'Playable character','A warm olive complexion, dark wavy hair, a woven tunic and a blue mantle.'],
  ['Mary','Mary',0,'Cana','A layered head covering and a woven shawl over a long tunic.'],
  ['Steward','Steward',1,'Cana','A belted tunic with stitched borders and a wrapped head covering.'],
  ['Guest','Guest',2,'Cana','A belted garment with a textured hem and folded fabric.'],
  ['Simon','Simon',2,'Sea of Galilee','A working tunic with shaped sleeves and handwoven fabric.'],
  ['Andrew','Andrew',3,'Sea of Galilee','Layered cloth and a natural, textured hair silhouette.'],
  ['Child','Child',4,'Hillside','A smaller figure with a woven tunic and soft fabric folds.'],
  ['Disciple','Disciple',5,'Hillside','A belted tunic with a stitched hem and textured cloth.'],
  ['Peter','Peter',6,'The storm','A bearded figure with a draped garment and detailed sandals.'],
  ['Martha','Martha',8,'Bethany','A folded veil and shawl with a long woven garment.']
];
const viewport=document.querySelector('#viewport'),list=document.querySelector('#castList');
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(error){document.querySelector('#error').hidden=false;throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;viewport.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.05,40);
const bg=document.createElement('canvas');bg.width=bg.height=512;
const ctx=bg.getContext('2d'),gradient=ctx.createRadialGradient(255,170,15,255,225,380);
gradient.addColorStop(0,'#a18d70');gradient.addColorStop(.48,'#625b4b');gradient.addColorStop(1,'#293333');ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512);
const bgTexture=new THREE.CanvasTexture(bg);bgTexture.colorSpace=THREE.SRGBColorSpace;scene.background=bgTexture;
scene.add(new THREE.HemisphereLight('#eee9d9','#79624f',1.7));
const key=new THREE.DirectionalLight('#ffe3bd',2.5);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:.1,far:20});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.004;scene.add(key);
const rim=new THREE.DirectionalLight('#d7eaff',1.5);rim.position.set(-3,3,-3);scene.add(rim);
const fill=new THREE.DirectionalLight('#ffe4ca',.45);fill.position.set(-3,2,3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({color:'#393d37',roughness:1}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.14;floor.receiveShadow=true;scene.add(floor);
const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.78,.84,.12,64),new THREE.MeshStandardMaterial({color:'#78664e',roughness:.83}));
plinth.position.y=-.06;plinth.castShadow=true;plinth.receiveShadow=true;scene.add(plinth);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.76,.012,8,64),new THREE.MeshStandardMaterial({color:'#b79861',metalness:.35,roughness:.6}));
ring.rotation.x=Math.PI/2;ring.position.y=-.002;scene.add(ring);
let model=null,index=0,view='full',angle=0,elevation=.06,distance=5.5,auto=false,drag=null,pinch=null;
const target=new THREE.Vector3(0,1.32,0),goal=target.clone();let desiredDistance=5.5;
function setView(v){view=v;angle=0;elevation=.06;
 const height=model?.scale.y||1;goal.set(0,(v==='face'?2.43:v==='cloth'?1.55:1.32)*height,0);
 desiredDistance=(v==='face'?.87:v==='cloth'?3.10:5.5)*height;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
}
function select(i){index=i;if(model){scene.remove(model);model.traverse(o=>{if(o.geometry)o.geometry.dispose()});}
 const [label,name,seed,role,description]=cast[i];model=makeCharacter(name,i===0,seed);scene.add(model);
 document.querySelector('#name').textContent=label;document.querySelector('#role').textContent=role;document.querySelector('#description').textContent=description;
 list.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));setView('full');distance=desiredDistance;target.copy(goal);
}
cast.forEach(([label],i)=>{const b=document.createElement('button');b.textContent=label;b.type='button';b.setAttribute('aria-pressed',String(i===0));b.onclick=()=>select(i);list.appendChild(b)});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
document.querySelector('#rotate').onclick=e=>{auto=!auto;e.currentTarget.setAttribute('aria-pressed',String(auto));e.currentTarget.textContent=auto?'Stop rotation':'Auto rotate'};
const pointers=new Map(),canvas=renderer.domElement;
canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];pinch=null});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&d)desiredDistance=THREE.MathUtils.clamp(desiredDistance*pinch/d,.48,9);pinch=d;return;}
 if(drag){angle-=(e.clientX-drag[0])*.008;elevation=THREE.MathUtils.clamp(elevation+(e.clientY-drag[1])*.006,-.65,.8);drag=[e.clientX,e.clientY]}});
function release(e){pointers.delete(e.pointerId);drag=null;pinch=null;if(pointers.size===1)drag=[...pointers.values()][0];}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
canvas.addEventListener('wheel',e=>{e.preventDefault();desiredDistance=THREE.MathUtils.clamp(desiredDistance*Math.exp(e.deltaY*.001),.48,9)},{passive:false});
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(viewport);select(0);resize();
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);if(auto)angle+=dt*.45;
 distance=THREE.MathUtils.lerp(distance,desiredDistance,1-Math.exp(-dt*9));target.lerp(goal,1-Math.exp(-dt*9));
 camera.position.set(Math.sin(angle)*Math.cos(elevation)*distance,target.y+Math.sin(elevation)*distance,Math.cos(angle)*Math.cos(elevation)*distance);
 camera.lookAt(target);renderer.render(scene,camera);
}frame();
