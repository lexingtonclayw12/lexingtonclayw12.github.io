import * as T from './vendor/three/three.module.min.js';
import {makeCharacter} from './characters.js?v=cinema-4';
import {stories} from './stories.js?v=cinema-4';
import {buildWorld} from './world.js?v=cinema-4';
import {createCinema} from './cinema.js?v=cinema-4';
const $=s=>document.querySelector(s), V=(x,y,z)=>new T.Vector3(x,y,z);
const notice=$('#loadNotice');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){$('#loadMessage').textContent='WebGL could not start. Enable hardware acceleration or try another browser.';notice.classList.add('failed');throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;$('#world').appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.12,950);
const cinema=createCinema(renderer,scene,camera);
let saved={chapter:0,beat:0,unlocked:0,finished:false};
try{const s=JSON.parse(localStorage.getItem('the-way-progress-v3'));if(s&&Number.isInteger(s.chapter)&&s.chapter>=0&&s.chapter<stories.length&&Number.isInteger(s.beat)&&s.beat>=0&&s.beat<=stories[s.chapter].beats.length&&Number.isInteger(s.unlocked)&&s.unlocked>=s.chapter&&s.unlocked<stories.length)saved=s;}catch{}
function save(){try{localStorage.setItem('the-way-progress-v3',JSON.stringify(saved))}catch{}}
let world,cast={},player,targets={},marker,ring,beam,rain,fxObjects=[],chapter=saved.chapter,beatIndex=saved.beat,dialog=null,transition=null,modal='',ending=false,frame=0,storm=0,actionTime=0,actionDuration=0,lastAction='',clock=new T.Clock(),keys={},touch={},yaw=0,pitch=.17,drag=null,nearest=null;
const uiLabels=$('#worldLabels'),camPos=V(0,0,0),camAim=V(0,0,0),focusPos=V(0,0,0);
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3000)}
function clearGroup(g){if(!g)return;g.removeFromParent();g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
function makeMarker(){const g=new T.Group();ring=new T.Mesh(new T.RingGeometry(.52,.57,48),new T.MeshBasicMaterial({color:0xf2ce87,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;g.add(ring);
 beam=new T.Mesh(new T.CylinderGeometry(.025,.09,1.2,12),new T.MeshBasicMaterial({color:0xffdf96,transparent:true,opacity:.45,depthWrite:false}));beam.position.y=.65;g.add(beam);scene.add(g);return g}
function makeRain(){const count=750,geo=new T.BufferGeometry(),a=new Float32Array(count*6);geo.setAttribute('position',new T.BufferAttribute(a,3));const r=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xb9cde6,transparent:true,opacity:.36,depthWrite:false}));r.frustumCulled=false;scene.add(r);r.visible=false;return r}
function updateRain(t){if(!rain.visible)return;const a=rain.geometry.attributes.position;for(let i=0;i<a.count/2;i++){const x=((i*37.13-t*4)%48+48)%48-24,z=(i*17.71)%52-28,y=((i*9.23-t*15)%19+19)%19; a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x-.08,y-.42,z)}a.needsUpdate=true}
function labelFor(name,pos){const el=document.createElement('div');el.className='world-label';el.textContent=name;uiLabels.appendChild(el);return {name,pos,el}}
let labels=[];
function target(name,pos,type,obj){targets[name]={name,pos,type,obj};labels.push(labelFor(name,pos))}
function addEffects(){fxObjects=[];const fishMat=new T.MeshStandardMaterial({color:0x91a7a2,metalness:.35,roughness:.35});
 if(chapter===1){const school=new T.Group();school.visible=false;world.group.add(school);for(let i=0;i<18;i++){const f=new T.Mesh(new T.SphereGeometry(1,12,8),fishMat);f.scale.set(.12,.09,.33);f.position.set(Math.sin(i*2.4)*1.5,.15+(i%3)*.10,-14.4-(i%6)*.38);school.add(f)}fxObjects.push(school)}
 if(chapter===2){const baskets=world.props.Crowd;fxObjects.push(baskets);const food=new T.Group();food.visible=false;world.group.add(food);for(let i=0;i<18;i++){const o=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:0xc49a55}));o.scale.set(.22,.11,.16);o.position.set((i%6-2.5)*2.1-1,1.05,-17-Math.floor(i/6)*2.5);food.add(o)}fxObjects.push(food)}
 if(chapter===4){const laz=makeCharacter('Lazarus',false,8);laz.position.set(0,0,-14.1);laz.visible=false;world.group.add(laz);fxObjects.push(laz)}
}
function positionBoat(u){
 if(!world.props.Boat)return;
 const shift=7*u;world.props.Boat.position.z=-17-shift;targets.Boat.pos.z=-14.7-shift;
 if(chapter===1){world.props.Nets.position.set(-.55,.55,-15.8-shift);targets.Nets.pos.set(-.55,0,-15.8-shift);if(fxObjects[0])fxObjects[0].position.z=-shift}
 const names=chapter===1?['Simon','Andrew']:['Peter','Disciple'];
 names.forEach((n,i)=>{const z=-17+(i?1.7:-1.7)-shift,x=i?.72:-.72;cast[n].position.set(x,.55,z);targets[n].pos.set(x,0,z)});
 player.position.set(0,.55,-15.4-shift);
}
function applyAction(action,restoring=false){
 const p=world.props;
 if(action==='fill'&&p.Jars?.userData.wine)p.Jars.userData.wine.material.color.set(0x659091);
 if(action==='miracle'&&p.Jars?.userData.wine)p.Jars.userData.wine.material.color.set(0x682537);
 if(action==='catch'&&fxObjects[0])fxObjects[0].visible=true;
 if(action==='sit'&&p.Crowd){p.Crowd.visible=true;p.Crowd.children.forEach(c=>c.scale.y=.72)}
 if(action==='multiply'&&fxObjects[1])fxObjects[1].visible=true;
 if(action==='stone'&&p.Stone)p.Stone.position.x=4;
 if(action==='rise'&&fxObjects[0]){fxObjects[0].visible=true;fxObjects[0].position.z=-10.4}
 if(action==='calm')storm=0;
 if(action==='board'){
  if(!restoring){player.position.set(0,.55,-15.4);yaw=0}
  positionBoat(1);
 }
 if(action==='celebrate'&&chapter===0){for(const n of ['Mary','Guest'])if(cast[n])cast[n].userData.cheer=true}
 if(action&&!restoring&&['fill','miracle','serve','celebrate','board','catch','bread','sit','multiply','calm','mourn','stone','rise'].includes(action)){
  lastAction=action;actionDuration=action==='rise'||action==='calm'||action==='miracle'?5:3.5;actionTime=actionDuration;
  $('#cinemaCaption').textContent=({fill:'The stone jars are filled with water.',miracle:'Water becomes wine.',serve:'The gift is shared.',celebrate:'The people respond with joy.',board:'The journey moves onto the water.',catch:'The nets fill with fish.',bread:'The loaves and fish are brought forward.',sit:'The people gather in groups.',multiply:'The bread is broken and shared.',calm:'Peace. Be still.',mourn:'Jesus weeps with the family.',stone:'The stone is moved away.',rise:'Lazarus comes out of the tomb.'})[action];
  $('#cinematic').classList.add('playing');
 }
}
function loadChapter(index,at=0){
 if(world)clearGroup(world.group);for(const c of Object.values(cast))clearGroup(c);if(player)clearGroup(player);if(rain)clearGroup(rain);if(marker)clearGroup(marker);
 $('#cinematic').classList.remove('playing');uiLabels.replaceChildren();labels=[];targets={};cast={};world=null;chapter=index;beatIndex=at;dialog=null;transition=null;ending=false;actionTime=0;lastAction='';storm=index===3?1:0;yaw=0;pitch=.17;
 const q=stories[index];cinema.setLook(q.look);cinema.water.visible=index===1||index===3;
 world=buildWorld(scene,q,index);
 player=makeCharacter('Jesus',true);scene.add(player);player.position.set(q.start[0],0,q.start[1]);player.rotation.y=Math.PI;
 for(let i=0;i<q.cast.length;i++){const [name,x,z]=q.cast[i],c=makeCharacter(name,false,index*3+i);c.position.set(x,0,z);c.rotation.y=Math.atan2(-x,4-z);scene.add(c);cast[name]=c;target(name,V(x,0,z),'person',c)}
 for(const [name,obj] of Object.entries(world.props)){
  if(name==='Crowd')continue;
  const pos=obj.position.clone();pos.y=0;
  if(name==='Boat')pos.set(0,0,-14.7);
  if(name==='Tomb')pos.set(0,0,-9.5);
  if(name==='Stone')pos.set(3,0,-9.5);
  target(name,pos,'object',obj)
 }
 addEffects();for(let i=0;i<Math.min(at,q.beats.length);i++)applyAction(q.beats[i].action,true);
 
 marker=makeMarker();rain=makeRain();storm=index===3&&!q.beats.slice(0,at).some(b=>b.action==='calm')?1:0;rain.visible=storm>.1;
 camera.position.set(player.position.x+1,player.position.y+3.0,player.position.z+6.3);camera.lookAt(player.position.x,1.55,player.position.z-1);
 ending=at>=q.beats.length;closeDialog();setUI();save();
}
function current(){return stories[chapter].beats[beatIndex]}
function setUI(){const q=stories[chapter],b=current();$('#chapterName').textContent=q.place.toUpperCase();$('#questTitle').textContent=q.title;$('#questText').textContent=q.intro;$('#questCount').textContent=String(chapter+1).padStart(2,'0')+' / 05';$('#locationLabel').textContent='◉  '+q.place.toUpperCase()+' · '+q.time.toUpperCase();$('#objectiveText').textContent=b?b.label:'Story complete';$('#questProgress').style.width=(beatIndex/q.beats.length*100)+'%';$('#beatCount').textContent=beatIndex+' / '+q.beats.length+' moments';document.querySelectorAll('.journey-dots span').forEach((d,i)=>{d.classList.toggle('active',i===chapter);d.classList.toggle('done',i<saved.unlocked)});updateJournal()}
function openModal(id){modal=id;$('#'+id).classList.add('open');keys={};touch={}}
function closeModal(){if(modal)$('#'+modal)?.classList.remove('open');modal=''}
function closeDialog(){$('#storyCard').classList.remove('visible');dialog=null}
function showDialog(){const b=dialog.lines[dialog.idx];$('#storySpeaker').textContent=dialog.idx===0?dialog.speaker.toUpperCase():dialog.speaker.toUpperCase();$('#storyText').textContent='“'+b+'”';$('#continueBtn').innerHTML=(dialog.idx===dialog.lines.length-1?'FINISH':'CONTINUE')+' <span>↗</span>';$('#storyCard').classList.add('visible')}
function interact(selected=null){
 if(modal||actionTime>0)return;if(dialog){advance();return}if(ending){showEnd();return}
 const b=current(),required=targets[b.target];let candidate=null,dist=Infinity;
 for(const t of Object.values(targets)){const d=Math.hypot(t.pos.x-player.position.x,t.pos.z-player.position.z);if(d<dist){dist=d;candidate=t}}
 if(required&&Math.hypot(required.pos.x-player.position.x,required.pos.z-player.position.z)<3.1){candidate=required;dist=0}
 if(selected&&targets[selected]){candidate=targets[selected];dist=Math.hypot(candidate.pos.x-player.position.x,candidate.pos.z-player.position.z)}
 if(!candidate||dist>3.1){toast('Move closer to the marked person or object.');return}
 if(candidate.name!==b.target){if(candidate.type==='person'){dialog={speaker:candidate.name,lines:['I am glad you are here. The people are gathered nearby.'],idx:0,extra:true};showDialog()}else toast('Your next objective is marked with a gold ring.');return}
 dialog={speaker:b.speaker,lines:b.lines,idx:0,beat:b};showDialog()
}
function advance(){if(!dialog)return;if(dialog.idx<dialog.lines.length-1){dialog.idx++;showDialog();return}
 const d=dialog;closeDialog();if(d.extra)return;
 applyAction(d.beat.action);beatIndex++;saved.chapter=chapter;saved.beat=beatIndex;save();
 if(beatIndex>=stories[chapter].beats.length){ending=true;saved.unlocked=Math.max(saved.unlocked,Math.min(chapter+1,stories.length-1));if(chapter===stories.length-1)saved.finished=true;save();setUI();if(!actionTime)showEnd()}else{setUI();if(!actionTime)toast('Next · '+current().label)}
}
function finishScene(){if(!actionTime&&!lastAction)return;
 if(lastAction==='board')positionBoat(1);
 if(lastAction==='miracle'&&world.props.Jars?.userData.wine)world.props.Jars.userData.wine.material.color.set(0x682537);
 if(lastAction==='stone'&&world.props.Stone)world.props.Stone.position.x=4;
 if(lastAction==='rise'&&fxObjects[0]){fxObjects[0].visible=true;fxObjects[0].position.z=-10.4}
 if(lastAction==='calm')storm=0;
 if(lastAction==='catch'&&fxObjects[0]){fxObjects[0].visible=true;fxObjects[0].position.y=0}
 if(lastAction==='multiply'&&fxObjects[1])fxObjects[1].visible=true;
 actionTime=0;lastAction='';$('#cinematic').classList.remove('playing');if(ending)showEnd();else toast('Next · '+current().label)}
$('#skipScene').onclick=finishScene;
function showEnd(){const q=stories[chapter];$('#endTitle').textContent=q.title;$('#endText').textContent=q.ending;$('#nextChapter').textContent=chapter<stories.length-1?'TRAVEL TO NEXT STORY →':'RETURN TO JOURNAL';openModal('endModal')}
function updateJournal(){const box=$('#chapterList');box.replaceChildren();stories.forEach((s,i)=>{const b=document.createElement('button');b.className='chapter-option';b.disabled=i>saved.unlocked;b.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span><strong>'+s.title+'</strong><small>'+(i===chapter?'Current':i>saved.unlocked?'Locked':'Explore')+'</small>';b.onclick=()=>{closeModal();if(i===chapter)return;const at=0;saved.chapter=i;saved.beat=at;loadChapter(i,at);toast('Story opened')};box.appendChild(b)})}
$('#nextChapter').onclick=()=>{closeModal();if(chapter<stories.length-1){saved.chapter=chapter+1;saved.beat=0;loadChapter(chapter+1);toast(stories[chapter].place)}else openModal('journalModal')};
$('#stayBtn').onclick=()=>closeModal();$('#journalBtn').onclick=()=>{updateJournal();openModal('journalModal')};$('#closeJournal').onclick=closeModal;
$('#continueBtn').onclick=advance;$('#helpBtn').onclick=()=>openModal('helpModal');$('#closeHelp').onclick=closeModal;$('#startBtn').onclick=closeModal;$('#touchInteract').onclick=interact;
$('#resetBtn').onclick=()=>{if(!confirm('Restart the journey from Cana? Your saved progress will be reset.'))return;saved={chapter:0,beat:0,unlocked:0,finished:false};closeModal();loadChapter(0);toast('Journey restarted')};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;if(actionTime>0&&(k==='escape'||k===' ')){finishScene();return}if(k==='escape'){if(modal)closeModal();else if(dialog)advance();else openModal('helpModal');return}if(!modal&&(k==='e'||k===' '))interact()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>{keys={};touch={};drag=null});
renderer.domElement.addEventListener('pointerdown',e=>{if(modal||dialog)return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.003,-.25,.7);drag.x=e.clientX;drag.y=e.clientY});
renderer.domElement.addEventListener('pointerup',e=>{if(!drag||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7)return;let chosen=null,dist=40;for(const l of labels){if(l.el.style.display==='none')continue;const r=l.el.getBoundingClientRect(),d=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));if(d<dist){dist=d;chosen=l.name}}if(chosen){const p=targets[chosen].pos;if(Math.hypot(p.x-player.position.x,p.z-player.position.z)<3.1)interact(chosen);else toast('Move closer to '+chosen+'.')}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(ev,()=>drag=null);
let distance=6.4;renderer.domElement.addEventListener('wheel',e=>{distance=T.MathUtils.clamp(distance+e.deltaY*.006,3.6,10)},{passive:true});
document.querySelectorAll('[data-move]').forEach(b=>{const k=b.dataset.move;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[k]=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>touch[k]=false});
let audio=null,master=null;
$('#soundBtn').onclick=()=>{try{if(!audio){audio=new AudioContext();master=audio.createGain();master.gain.value=.018;master.connect(audio.destination);for(const [i,hz] of [110,164.8,220].entries()){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=hz;g.gain.value=.2/(i+1);o.connect(g);g.connect(master);o.start()}}else if(audio.state==='running')audio.suspend();else audio.resume();$('#soundBtn').classList.toggle('on',audio.state==='running')}catch{toast('Audio is unavailable.')}};
function animate(dt,t){
 const q=stories[chapter],b=current();const blocked=!!(dialog||modal||actionTime>0);let f=blocked?0:(keys.w||keys.arrowup||touch.up?1:0)-(keys.s||keys.arrowdown||touch.down?1:0),s=blocked?0:(keys.d||keys.arrowright||touch.right?1:0)-(keys.a||keys.arrowleft||touch.left?1:0);
 if(f||s){const l=Math.hypot(f,s);f/=l;s/=l;const dx=Math.sin(yaw)*f+Math.cos(yaw)*s,dz=-Math.cos(yaw)*f+Math.sin(yaw)*s,spd=keys.shift?5.3:3.4;let x=T.MathUtils.clamp(player.position.x+dx*spd*dt,-11,11),z=player.position.z+dz*spd*dt;
 const wet=chapter===1||chapter===3,afloat=wet&&stories[chapter].beats.slice(0,beatIndex).some(b=>b.action==='board');
 if(afloat){x=T.MathUtils.clamp(x,-.9,.9);z=T.MathUtils.clamp(z,-26.5,-21.5)}
 else{z=T.MathUtils.clamp(z,wet?-18:-9.3,24);if(wet&&z<-9.3&&Math.abs(x)>1.05){z=player.position.z;x=T.MathUtils.clamp(x,-1.05,1.05)}}
 player.position.x=x;player.position.z=z;player.position.y=afloat||wet&&z<-14.6?.55:0;player.rotation.y=Math.atan2(dx,dz);
 player.userData.legs.forEach((a,i)=>{const v=Math.sin(t*8+i*Math.PI);a.hip.rotation.x=v*.2;a.knee.rotation.x=Math.max(0,-v)*.13});player.userData.arms.forEach((a,i)=>{a.shoulder.rotation.x=Math.sin(t*8+i*Math.PI)*.28;a.elbow.rotation.x=-.12});
 }else{player.userData.legs.forEach(a=>{a.hip.rotation.x=0;a.knee.rotation.x=0});player.userData.arms.forEach(a=>{a.shoulder.rotation.x=0;a.elbow.rotation.x=0})}
 for(const c of Object.values(cast)){const dx=player.position.x-c.position.x,dz=player.position.z-c.position.z;if(Math.hypot(dx,dz)<8){const a=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(a-c.rotation.y),Math.cos(a-c.rotation.y));c.rotation.y+=diff*Math.min(1,dt*3)}c.userData.head.rotation.y=Math.sin(t*.8+c.userData.seed)*.04;if(c.userData.cheer)c.userData.arms[0].shoulder.rotation.z=-.3+Math.sin(t*2)*.15}
 const goal=b?targets[b.target]:null;
 $('#direction').style.display=goal?'flex':'none';if(goal){const dx=goal.pos.x-player.position.x,dz=goal.pos.z-player.position.z,angle=Math.atan2(dx*Math.cos(yaw)+dz*Math.sin(yaw),dx*Math.sin(yaw)-dz*Math.cos(yaw));$('#compassArrow').style.transform='rotate('+angle+'rad)';$('#distanceText').textContent=Math.ceil(Math.hypot(dx,dz))+' m to objective'}
 marker.visible=!!goal&&!dialog&&!modal;if(goal){marker.position.copy(goal.pos);marker.position.y=.045;ring.rotation.z=t*.35;beam.position.y=.65+Math.sin(t*2)*.08}
 let near=false;if(goal)near=Math.hypot(goal.pos.x-player.position.x,goal.pos.z-player.position.z)<3.1;for(const tar of Object.values(targets))if(tar.type==='person'&&Math.hypot(tar.pos.x-player.position.x,tar.pos.z-player.position.z)<3.1)near=true;
 $('#hintPill').classList.toggle('show',near&&!blocked);$('#hintPill span').textContent=goal&&Math.hypot(goal.pos.x-player.position.x,goal.pos.z-player.position.z)<3.1?b.label:'Speak';
 if(actionTime>0){
  actionTime=Math.max(0,actionTime-dt);const u=1-actionTime/actionDuration,e=u*u*(3-2*u);
  if(lastAction==='board'){positionBoat(e)}
  if(lastAction==='calm')storm=1-e;
  if(lastAction==='miracle'&&world.props.Jars?.userData.wine)world.props.Jars.userData.wine.material.color.copy(new T.Color(0x659091)).lerp(new T.Color(0x682537),e);
  if(lastAction==='stone'&&world.props.Stone)world.props.Stone.position.x=4*e;
  if(lastAction==='rise'&&fxObjects[0]){fxObjects[0].visible=e>.12;fxObjects[0].position.z=-14.1+3.7*e}
  if(lastAction==='catch'&&fxObjects[0]){fxObjects[0].visible=e>.35;fxObjects[0].position.y=-.25*(1-e)}
  if(lastAction==='multiply'&&fxObjects[1])fxObjects[1].visible=e>.45;
  if(lastAction==='sit'&&world.props.Crowd)world.props.Crowd.children.forEach(c=>{c.scale.y=1-.28*e});
  if(actionTime===0){if(lastAction==='miracle'&&world.props.Jars?.userData.wine)world.props.Jars.userData.wine.material.color.set(0x682537);finishScene()}
 }
 rain.visible=storm>.08;updateRain(t);
 let aim=player.position.clone().add(V(-Math.sin(yaw)*.65,1.95,-Math.cos(yaw)*.65)),pos=player.position.clone().add(V(Math.sin(yaw)*distance,2.12+pitch*3,Math.cos(yaw)*distance));
 if(dialog&&dialog.beat){const tar=targets[dialog.beat.target],p=tar.pos.clone(),shot=dialog.beat.shot;
 if(tar.type==='person'){const delta=player.position.clone().sub(p);delta.y=0;if(delta.length()<.5)delta.set(0,0,1);delta.normalize();const side=V(delta.z,0,-delta.x);pos=p.clone().addScaledVector(delta,2.6).addScaledVector(side,1.15);pos.y=1.85;aim=p.clone().add(V(0,1.85,0));}
 else{pos=p.clone().add(V(2.1,2.5,3.3));aim=p.clone().add(V(0,.8,0));}
 player.rotation.y=Math.atan2(p.x-player.position.x,p.z-player.position.z);
 }else if(actionTime>0){
 const p=targets[stories[chapter].beats[Math.max(0,beatIndex-1)].target].pos,u=1-actionTime/actionDuration,a=u*.85;
 pos=p.clone().add(V(4*Math.cos(a),2.35+u*.9,4+3*Math.sin(a)));aim=p.clone().add(V(0,1.1,0));
 }
 camPos.lerp(pos,1-Math.exp(-dt*4));camAim.lerp(aim,1-Math.exp(-dt*5));camera.position.copy(camPos);camera.lookAt(camAim);focusPos.copy(camAim);cinema.key.target.position.set(player.position.x,0,player.position.z);cinema.key.position.copy(cinema.key.target.position).add(chapter===3?V(-22,44,-54):V(-38,40,-46));
 camera.updateMatrixWorld();
 for(const l of labels){const d=l.pos.distanceTo(player.position),p=l.pos.clone().add(V(0,targets[l.name]?.type==='person'?2.9:1.9,0)).project(camera);const show=d<24&&p.z>-1&&p.z<1&&Math.abs(p.x)<.96&&Math.abs(p.y)<.9&&!blocked;l.el.style.display=show?'block':'none';if(show){l.el.style.left=(p.x*.5+.5)*100+'%';l.el.style.top=(-p.y*.5+.5)*100+'%';l.el.classList.toggle('required',goal?.name===l.name);l.el.textContent=l.name+(goal?.name===l.name?' · NEXT':'')}}
}
function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;animate(dt,t);cinema.render(t,frame++,camera.position.distanceTo(focusPos),storm,chapter===3?1:0)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);cinema.resize()});
loadChapter(chapter,beatIndex);camPos.copy(camera.position);camAim.copy(player.position).add(V(0,1.95,-.65));notice.remove();if(ending)showEnd();else openModal('helpModal');tick();
