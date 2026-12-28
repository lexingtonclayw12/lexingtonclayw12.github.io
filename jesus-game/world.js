import * as T from './vendor/three/three.module.min.js';
import * as Models from './models.js?v=cinema-4';
import {photoSurface} from './surfaces.js?v=cinema-4';
const V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=1;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const clamp=(x)=>Math.max(0,Math.min(255,x));
const std=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.87,...opts});
let mats;
function materials(){if(mats)return mats;seed=312;const stone=photoSurface('limestone'),earth=photoSurface('earth',26,22),wood=photoSurface('cedar');
 const make=(t,scale,opts={})=>std('#ffffff',{map:t.map,bumpMap:t.bump,bumpScale:scale,...opts});
 const ground=make(earth,.14);
 // Separate repeats for blocks and ground.
 mats={stone:make(stone,.085),pavers:['#fff2d9','#e1d4bc','#c8c2ae','#e9dbbe'].map(c=>make(stone,.09,{color:c})),ground,wood:make(wood,.08),iron:std('#51483a',{metalness:.65,roughness:.49}),dark:std('#332a20'),leaf:std('#65744c',{side:T.DoubleSide}),linen:std('#c8b388',{side:T.DoubleSide}),gold:std('#b99153',{metalness:.5,roughness:.5})};return mats;
}
function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,w,h,d,m,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
function sphere(p,r,m,x,y,z,s=[1,1,1]){const o=mesh(p,new T.SphereGeometry(r,16,12),m,x,y,z);o.scale.set(...s);return o}
function tube(p,pts,r,m){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),24,r,7,false),m)}
function rounded(w,d,h){const s=new T.Shape(),r=Math.min(w,d)*.14;s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:3});g.rotateX(-Math.PI/2);return g}
function path(p,points,width=3){const m=materials(),curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z))),length=curve.getLength(),rows=Math.ceil(length/.72),geos=[rounded(.78,.60,.06),rounded(.68,.60,.06),rounded(.85,.60,.06)],dummy=new T.Object3D();
 const batches=geos.map(()=>[]);for(let i=0;i<rows;i++){const t=(i+.5)/rows,pos=curve.getPointAt(t),dir=curve.getTangentAt(t),yaw=Math.atan2(dir.x,dir.z),cols=Math.floor(width/.76);for(let j=0;j<cols;j++){if(rand()<.035)continue;const offset=(j-(cols-1)/2)*.77+(i%2?.15:-.1),k=Math.floor(rand()*3);batches[k].push([pos.x+Math.cos(yaw)*offset,-.11+rand()*.025,pos.z-Math.sin(yaw)*offset,yaw+(rand()-.5)*.12])}}
 batches.forEach((arr,k)=>{const inst=new T.InstancedMesh(geos[k],m.pavers[k],arr.length);arr.forEach(([x,y,z,a],i)=>{dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,new T.Color().setScalar(.85+rand()*.22))});inst.castShadow=inst.receiveShadow=true;p.add(inst)});
}
function gate(p,x,z,angle=0){const m=materials(),g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;p.add(g);
 for(const side of [-1,1]){for(let r=0;r<9;r++){const b=box(g,1.05+(r%2)*.12,.48,1.15,m.pavers[r%4],side*2.05,.24+r*.49,0);b.rotation.y=(rand()-.5)*.025}box(g,1.24,.22,1.34,m.stone,side*2.05,4.48,0)}
 box(g,5.3,.55,1.25,m.stone,0,4.73,0);
 for(const side of [-1,1])for(let col=0;col<5;col++)for(let row=0;row<5;row++){const b=box(g,.92,.43,.79,m.pavers[(col+row)%4],side*(2.8+col*.92),.21+row*.44,0);b.rotation.y=(rand()-.5)*.025}
 for(let i=0;i<10;i++){const x0=-1.49+i*.33;box(g,.315,4.25,.19,m.wood,x0,2.12,0)}
 for(const y of [.65,2.15,3.65]){box(g,3.28,.12,.24,m.iron,0,y,.035);for(let j=0;j<10;j++)sphere(g,.045,m.iron,-1.49+j*.33,y,.18,[1,1,.55])}
 const ring=mesh(g,new T.TorusGeometry(.18,.035,9,24),m.iron,.38,1.8,.19);box(g,.12,.24,.08,m.iron,.38,1.97,.16);
}
function hill(p,x,z,sx,sy,sz,color){const geo=new T.SphereGeometry(1,45,26);const a=geo.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),r=1+.09*Math.sin(x*14+z*9)*Math.cos(z*11-y*6)+.045*Math.sin(x*31+y*17);a.setXYZ(i,x*r,y*r,z*r)}geo.computeVertexNormals();const o=mesh(p,geo,std(color),x,-3,z);o.scale.set(sx,sy,sz);o.castShadow=false}
function boat(p,x,z){const m=materials(),g=new T.Group();p.add(g);g.position.set(x,0,z);
 const shape=new T.Shape();shape.moveTo(0,-3.2);shape.quadraticCurveTo(1,-2.6,1.05,-1.4);shape.lineTo(1,1.8);shape.quadraticCurveTo(.5,2.8,0,3);shape.quadraticCurveTo(-.5,2.8,-1,1.8);shape.lineTo(-1.05,-1.4);shape.quadraticCurveTo(-1,-2.6,0,-3.2);
 const hull=mesh(g,new T.ExtrudeGeometry(shape,{depth:.6,bevelEnabled:true,bevelSize:.09,bevelThickness:.08,bevelSegments:3}),m.wood,0,.26,0);hull.rotation.x=Math.PI/2;
 for(let z0=-2;z0<2.4;z0+=.4)box(g,1.65,.065,.34,m.wood,0,.29,z0);
 for(const s of [-1,1]){tube(g,[[0,.5,-3.1],[s*.93,.52,-1.8],[s*1.0,.52,1.6],[0,.51,2.9]],.085,m.wood);for(const y of [.0,.18])tube(g,[[0,y,-3],[s*.92,y,-1.7],[s*.95,y,1.6],[0,y,2.9]],.026,m.iron)}
 box(g,1.75,.12,.3,m.wood,0,.51,-.8);box(g,1.75,.12,.3,m.wood,0,.51,1.1);
 box(g,.12,3.8,.12,m.wood,0,2.1,-.7);box(g,.095,.095,3.4,m.wood,0,3.52,-.6);
 const sail=new T.PlaneGeometry(2.8,2.15,16,14),a=sail.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setZ(i,.23*Math.cos(x*1.05)*Math.cos(y*1.1)+.018*Math.sin(x*15))}sail.computeVertexNormals();const cloth=mesh(g,sail,m.linen,0,2.39,-.7);cloth.rotation.y=Math.PI/2;
 for(const z0 of [-2.5,2.5])tube(g,[[0,3.94,-.7],[0,2.0,z0*.55],[0,.54,z0]],.018,m.linen);return g
}
function basket(p,x,z){const g=Models.createWovenBasket(x,0,z);p.add(g);return g}
function loaf(p,x,y,z){const o=sphere(p,.22,std('#b98a49'),x,y,z,[1.35,.58,.85]);for(let k=-1;k<=1;k++){const a=box(p,.018,.012,.22,std('#926839'),x+k*.085,y+.115,z);a.rotation.y=.3}return o}
function net(p,x,z){const m=materials(),g=new T.Group();g.position.set(x,.12,z);p.add(g);for(let i=-5;i<=5;i++){const t=i*.23;tube(g,[[-1.2,.03,t],[0,.20+rand()*.1,t+.05],[1.2,.03,t]],.014,m.linen);tube(g,[[t,.03,-1.2],[t,.23,0],[t,.03,1.2]],.014,m.linen)}return g}
function tomb(p){const m=materials(),g=new T.Group();g.position.set(0,0,-12);p.add(g);
 box(g,12,4.8,4,m.stone,0,2.35,-2);for(let i=0;i<20;i++){const x=(rand()-.5)*16,z=-2-rand()*5;const rock=mesh(g,new T.DodecahedronGeometry(1,1),m.pavers[i%4],x,1+rand()*3,z);rock.scale.set(1+rand()*2,1+rand()*2,1+rand()*2)}
 box(g,2.1,2.8,.08,m.dark,0,1.36,.04);for(const s of [-1,1])for(let i=0;i<6;i++)box(g,.52,.46,.48,m.pavers[i%4],s*1.34,.23+i*.46,.17);
 box(g,3.2,.5,.6,m.stone,0,2.9,.17);return g}
function stone(p){const m=materials(),g=new T.Group();p.add(g);g.position.set(0,1.05,-11.45);const o=mesh(g,new T.CylinderGeometry(1.13,1.2,.48,24),m.stone);o.rotation.x=Math.PI/2;return g}
function crowd(p){const m=materials(),bodies=['#a48c65','#8a7658','#a38d78','#738078','#966f55'].map(c=>std(c)),heads=['#a67653','#b88964','#8b5f43'].map(c=>std(c));const g=new T.Group();p.add(g);
 for(let i=0;i<25;i++){const x=(i%5-2)*2.15-1,z=-10-Math.floor(i/5)*2.5;const person=new T.Group();person.position.set(x,0,z);g.add(person);const body=mesh(person,new T.CapsuleGeometry(.25,.5,4,8),bodies[i%5],0,.72,0);sphere(person,.19,heads[i%3],0,1.27,0);const wrap=mesh(person,new T.CylinderGeometry(.15,.22,.15,12),m.linen,0,1.4,0);person.userData.standingY=0}
 return g}
function canopy(p){const m=materials(),g=new T.Group();p.add(g);
 for(const x of [-6,0,6])for(const z of [-8,-3]){box(g,.15,3.6,.15,m.wood,x,1.8,z);sphere(g,.13,m.gold,x,3.65,z)}
 for(let k=0;k<12;k++){const geo=new T.PlaneGeometry(.99,5,4,16),a=geo.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i)-5.5+k,y=a.getY(i);a.setXYZ(i,x,3.58+.52*Math.cos(y/5*Math.PI)-.05*Math.cos(x*6),-5.5+y)}geo.computeVertexNormals();mesh(g,geo,k%3===0?std('#b0966e',{side:T.DoubleSide}):m.linen)}
 for(const x of [-5,2,7]){box(g,1.7,.1,.72,m.wood,x,.83,-7);for(const dx of [-.65,.65])box(g,.12,.8,.6,m.wood,x+dx,.4,-7);for(let j=0;j<3;j++){const plate=mesh(g,new T.CylinderGeometry(.16,.11,.04,20),m.stone,x-.5+j*.5,.91,-7)}}
}
function grassGeometry(){
 const pos=[],idx=[];for(let k=0;k<18;k++){const a=k*2.39996,r=.18*Math.sqrt(k/18),x=Math.cos(a)*r,z=Math.sin(a)*r,h=.40+rand()*.42,dx=Math.cos(a)*.19,dz=Math.sin(a)*.19,wx=-Math.sin(a)*.025,wz=Math.cos(a)*.025,j=pos.length/3;
 pos.push(x-wx,0,z-wz,x+wx,0,z+wz,x+dx*.4-wx*.7,h*.58,z+dz*.4-wz*.7,x+dx*.4+wx*.7,h*.58,z+dz*.4+wz*.7,x+dx,h,z+dz);idx.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)}
 const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g
}
export function buildWorld(scene,story,index){
 seed=113+index*127;const m=materials(),group=new T.Group();scene.add(group);const props={},waterStory=index===1||index===3;
 const land=mesh(group,new T.PlaneGeometry(160,waterStory?65:125),m.ground,0,-.17,waterStory?22.5:0);land.rotation.x=-Math.PI/2;land.castShadow=false;
 hill(group,-65,-82,39,12,29,'#807b60');hill(group,0,-99,48,15,35,'#8b856b');hill(group,65,-85,43,13,32,'#79775e');hill(group,-85,10,30,13,35,'#78775f');
 path(group,[[0,25],[-.6,13],[0,4],[0,-10]],3.2);if(index===0||index===4)path(group,[[-12,5],[-5,3],[0,4],[6,0],[12,-5]],2.2);
 if(index===0||index===4){gate(group,11,-5,-.35);gate(group,-12,-7,.26);for(const a of [[-15,2,1.25,1],[15,-12,1.1,2],[-13,-17,1.1,0]]){const h=Models.createVillageHouse(...a);group.add(h)}}
 else {for(const [x,z,s] of [[-13,4,1.2],[14,-2,1.3],[-18,-12,1.05],[19,12,1.1]])group.add(Models.createOliveTree(x,z,s))}
 for(const [x,z,s] of [[-17,15,1.1],[17,14,1.0],[-23,-13,1.1],[22,-17,1.1],[-19,26,1.15]])group.add(Models.createOliveTree(x,z,s));
 // Loose stones and grasses are instanced.
 const dummy=new T.Object3D();for(const type of [0,1]){const count=280,geo=type?grassGeometry():new T.IcosahedronGeometry(1,1),inst=new T.InstancedMesh(geo,type?m.leaf:m.stone,count);for(let i=0;i<count;i++){let x=(rand()-.5)*72,z=(rand()-.5)*62;if(Math.abs(x)<8&&z>-17&&z<25)x+=x<0?-10:10;const r=type?.32+rand()*.55:.055+rand()*.19;dummy.position.set(x,type?-.16:-.13,z);dummy.scale.set(r*(.8+rand()),r*(type?1.2:.65),r);dummy.rotation.set(rand()*.25,rand()*6,0);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)}inst.receiveShadow=true;group.add(inst)}
 let water=null;
 if(waterStory){water=new T.Group();group.add(water);for(let i=0;i<13;i++){box(group,2.8,.15,.57,m.wood,0,-.025,-8-i*.58);if(i%3===0)for(const s of [-1,1])box(group,.16,1.1,.16,m.wood,s*1.3,.02,-8-i*.58)}
 boat(group,14,-39);boat(group,-16,-52);props.Boat=boat(group,0,-17);props.Nets=net(group,-4,-5);props.Rope=new T.Group();props.Rope.position.set(-3,0,-9);group.add(props.Rope);const ropeMat=m.linen;for(let i=0;i<4;i++){const coil=mesh(props.Rope,new T.TorusGeometry(.38+i*.09,.032,7,32),ropeMat,0,.08+i*.025,0);coil.rotation.x=Math.PI/2}tube(props.Rope,[[.6,.1,0],[1.0,.08,-.5],[1.4,.06,-1.2]],.035,ropeMat);
 }
 if(index===0){canopy(group);for(let i=0;i<5;i++)group.add(Models.createAmphora(-3.9+i*.48,0,-4));props.Jars=new T.Group();props.Jars.position.set(-3,0,-4);group.add(props.Jars);const liquid=std('#659091',{roughness:.2});for(let i=0;i<5;i++)mesh(props.Jars,new T.CylinderGeometry(.105,.105,.018,20),liquid,-.9+i*.48,1.14,0);props.Jars.userData.wine={material:liquid};
 props.Cup=new T.Group();props.Cup.position.set(4,0,-5);group.add(props.Cup);box(props.Cup,1.3,.12,.9,m.wood,0,.82,0);for(const x of [-.5,.5])box(props.Cup,.12,.8,.7,m.wood,x,.4,0);mesh(props.Cup,new T.CylinderGeometry(.14,.10,.25,16),m.gold,0,1,0);
 for(let i=0;i<3;i++){const x=-7+i*7;box(group,.14,3.6,.14,m.wood,x,1.8,-8);tube(group,[[x,3.55,-8],[x+3.5,3.12,-8],[x+7,3.55,-8]],.025,m.linen)}
 }
 if(index===2){props.Basket=basket(group,-3,-2);for(let i=0;i<5;i++)loaf(group,-3+(rand()-.5)*.5,.45,-2+(rand()-.5)*.4);props.Table=new T.Group();props.Table.position.set(4,0,-7);group.add(props.Table);basket(props.Table,0,0);for(let i=0;i<5;i++)loaf(props.Table,(rand()-.5)*.5,.45,(rand()-.5)*.4);props.Crowd=crowd(group);props.Crowd.visible=true}
 if(index===4){props.Tomb=tomb(group);props.Stone=stone(group)}
 const fx=new T.Group();group.add(fx);return {group,props,water,fx};
}
