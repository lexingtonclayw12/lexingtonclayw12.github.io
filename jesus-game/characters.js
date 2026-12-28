import * as THREE from './vendor/three/three.module.min.js';

// Sculpted, texture mapped figures in the same coordinate system as the village.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const gauss=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function random(seed){let s=seed>>>0;return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
function canvasTexture(size,paint,color=true){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t}
function weave(bump=false){return canvasTexture(512,(ctx,n)=>{const r=random(728);const data=ctx.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;const warp=Math.cos(x*Math.PI/2.5),weft=Math.cos(y*Math.PI/2.5);const over=((Math.floor(x/5)+Math.floor(y/5))%2===0);const thread=(over?warp*.65+weft*.22:weft*.65+warp*.22);const slub=Math.sin(x*.19+Math.sin(y*.014)*2)*1.8+Math.sin(y*.15)*1.3;const v=clamp((bump?128:235)+thread*(bump?54:10)+slub+(r()-.5)*(bump?16:7),0,255);data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v;data.data[i+3]=255}ctx.putImageData(data,0,0)},!bump)}
const clothMap=weave(),clothBump=weave(true);
const pores=canvasTexture(512,(ctx,n)=>{const r=random(31);ctx.fillStyle='#808080';ctx.fillRect(0,0,n,n);for(let i=0;i<36000;i++){const a=.08+r()*.2;ctx.fillStyle=r()>.5?'rgba(40,40,40,'+a+')':'rgba(210,210,210,'+a+')';ctx.beginPath();ctx.arc(r()*n,r()*n,.25+r()*.85,0,TAU);ctx.fill()}},false);
const hairTexture=canvasTexture(512,(ctx,n)=>{const r=random(91);ctx.fillStyle='#b1a59a';ctx.fillRect(0,0,n,n);for(let i=0;i<900;i++){const x=r()*n;ctx.strokeStyle=r()>.48?'rgba(55,40,30,.2)':'rgba(235,217,192,.22)';ctx.lineWidth=.5+r()*1.2;ctx.beginPath();for(let y=0;y<=n;y+=8){const xx=x+Math.sin(y*.045+x*.13)*(2+r()*2);if(!y)ctx.moveTo(xx,y);else ctx.lineTo(xx,y)}ctx.stroke()}});
const borderMap=canvasTexture(256,(ctx,n)=>{ctx.fillStyle='#e6dbc8';ctx.fillRect(0,0,n,n);ctx.strokeStyle='#a2937a';ctx.lineWidth=3;for(const y of [18,30,226,238]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(n,y);ctx.stroke()}ctx.strokeStyle='#b5a386';ctx.lineWidth=6;for(let x=-32;x<n+32;x+=32){ctx.beginPath();ctx.moveTo(x,128);ctx.lineTo(x+16,70);ctx.lineTo(x+32,128);ctx.lineTo(x+16,186);ctx.closePath();ctx.stroke()}});
const skinColors=['#a97854','#b68762','#946447','#c2926d','#a47452','#896047','#b1815e'];
const hairColors=['#35251b','#2d211b','#493226','#423025','#554036'];
const fabrics=['#d1b88f','#866c53','#9c7957','#687c73','#a36d54','#8a8168','#707489'];
const cache=new Map();
function material(kind,color){const key=kind+color;if(cache.has(key))return cache.get(key);let m;
 if(kind==='skin')m=new THREE.MeshPhysicalMaterial({color,roughness:.72,clearcoat:.025,clearcoatRoughness:.85,bumpMap:pores,bumpScale:.004});
 else if(kind==='face')m=new THREE.MeshPhysicalMaterial({color,vertexColors:true,roughness:.72,clearcoat:.025,clearcoatRoughness:.85,bumpMap:pores,bumpScale:.004});
 else if(kind==='cloth'||kind==='border'){const map=(kind==='border'?borderMap:clothMap).clone(),bump=clothBump.clone();map.repeat.set(kind==='border'?12:3,kind==='border'?1:5);bump.repeat.set(3,5);m=new THREE.MeshStandardMaterial({color,map,bumpMap:bump,bumpScale:.009,roughness:.97,side:THREE.DoubleSide})}
 else if(kind==='hair')m=new THREE.MeshStandardMaterial({color,map:hairTexture,bumpMap:hairTexture,bumpScale:.008,roughness:.91,side:THREE.DoubleSide});
 else m=new THREE.MeshStandardMaterial({color,roughness:kind==='eye'?.32:.8,side:THREE.DoubleSide});
 cache.set(key,m);return m
}
function mesh(parent,geo,mat,shadow=true){const m=new THREE.Mesh(geo,mat);m.castShadow=shadow;m.receiveShadow=shadow;parent.add(m);return m}
function ellipsoid(parent,mat,p,s,shadow=true){const m=mesh(parent,new THREE.SphereGeometry(1,18,14),mat,shadow);m.position.set(...p);m.scale.set(...s);return m}
function surface(nu,nv,fn,colorFn){const p=[],uv=[],idx=[],colors=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,q=fn(u,v);p.push(q.x,q.y,q.z);uv.push(u,v);if(colorFn)colors.push(...colorFn(u,v,q))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;idx.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(colorFn)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g}
// Merge the small strands of hair into a few draw calls.
function merge(geos){const all=geos.map(g=>g.index?g.toNonIndexed():g);const out=new THREE.BufferGeometry();for(const name of ['position','normal','uv']){const size=name==='uv'?2:3;const a=[];for(const g of all){const b=g.getAttribute(name);if(b)for(let i=0;i<b.array.length;i++)a.push(b.array[i]);else for(let i=0;i<g.getAttribute('position').count*size;i++)a.push(0)}out.setAttribute(name,new THREE.Float32BufferAttribute(a,size))}return out}
function strand(points,radius,segments=18,radial=7){const c=new THREE.CatmullRomCurve3(points);const g=new THREE.TubeGeometry(c,segments,radius,radial,false);const p=g.attributes.position;for(let i=0;i<=segments;i++){const t=i/segments,center=c.getPointAt(t),f=.20+.80*Math.pow(Math.max(0,Math.sin(Math.PI*(.055+.94*t))),.42);for(let j=0;j<=radial;j++){const k=i*(radial+1)+j;const a=V(p.getX(k),p.getY(k),p.getZ(k)).sub(center).multiplyScalar(f).add(center);p.setXYZ(k,a.x,a.y,a.z)}}g.computeVertexNormals();return g}
function line(parent,points,r,mat,shadow=false){return mesh(parent,strand(points,r,Math.max(8,points.length*3),6),mat,shadow)}
// Smooth cubic interpolation through anatomical cross sections.
function profileAt(profile,y){let i=1;while(i<profile.length-1&&y>profile[i][0])i++;const a=profile[i-1],b=profile[i],prev=profile[Math.max(0,i-2)],next=profile[Math.min(profile.length-1,i+1)];const d=b[0]-a[0],t=clamp((y-a[0])/d),t2=t*t,t3=t2*t;return a.slice(1).map((n,k)=>{const j=k+1,m0=(b[j]-prev[j])/(b[0]-prev[0])*d,m1=(next[j]-a[j])/(next[0]-a[0])*d;return (2*t3-3*t2+1)*n+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[j]+(t3-t2)*m1})}
const headProfile=[[2.252,.013,.054,.042],[2.268,.065,.095,.066],[2.293,.097,.124,.087],[2.323,.114,.139,.111],[2.36,.125,.146,.131],[2.401,.140,.152,.148],[2.447,.140,.149,.152],[2.492,.135,.142,.147],[2.539,.128,.134,.139],[2.588,.104,.110,.115],[2.620,.059,.065,.068],[2.635,.001,.002,.002]];
function sculptHead(seed){const width=1+Math.sin(seed*2.13)*.065,nose=1+Math.cos(seed*1.79)*.22;
 function features(x,y){const ax=Math.abs(x);return nose*(.038*gauss(x,0,.025)*gauss(y,2.423,.067)+.040*gauss(x,0,.034)*gauss(y,2.390,.022))+.013*gauss(ax,.034,.018)*gauss(y,2.38,.015)-.016*gauss(ax,.061,.033)*gauss(y,2.454,.021)+.012*gauss(ax,.091,.039)*gauss(y,2.418,.031)+.009*gauss(ax,.061,.05)*gauss(y,2.483,.018)+.008*gauss(x,0,.064)*gauss(y,2.351,.032)+.011*gauss(x,0,.063)*gauss(y,2.296,.023)}
 function point(a,y,offset=0){const [rx,front,back]=profileAt(headProfile,y);const x=Math.sin(a)*rx*width,c=Math.cos(a);let z=c*(c>0?front:back);if(c>0)z+=features(x,y)*Math.min(1,c*3);return V(x+Math.sin(a)*offset,y,z+c*offset)}
 function frontZ(x,y){const [rx]=profileAt(headProfile,y);const a=Math.asin(clamp(x/(Math.max(.001,rx)*width),-.999,.999));return point(a,y).z}
 return {point,frontZ}
}
function facePatch(parent,frontZ,mat,nu,nv,fn,shadow=false){return mesh(parent,surface(nu,nv,(u,v)=>{const [x,y,d]=fn(u,v);return V(x,y,frontZ(x,y)+d)}),mat,shadow)}
function face(parent,skin,faceMat,hairColor,seed,kind,age){const {point,frontZ}=sculptHead(seed);
 const g=surface(80,64,(u,v)=>point(u*TAU,mix(2.252,2.635,v)),(u,v,p)=>{const front=Math.max(0,Math.cos(u*TAU));const blush=front*(gauss(Math.abs(p.x),.09,.047)*gauss(p.y,2.408,.037)+.65*gauss(p.x,0,.043)*gauss(p.y,2.39,.033));const shade=front*gauss(Math.abs(p.x),.061,.045)*gauss(p.y,2.443,.025);return [1-.025*shade,1-.105*blush-.06*shade,1-.14*blush-.08*shade]});mesh(parent,g,faceMat);
 for(const side of [-1,1]){ellipsoid(parent,skin,[side*.142,2.409,-.007],[.034,.054,.035]);ellipsoid(parent,material('plain','#99674f'),[side*.161,2.409,.011],[.014,.032,.019],false);
  line(parent,[V(side*.155,2.442,.02),V(side*.171,2.424,.025),V(side*.164,2.392,.021)],.005,skin);
  const cx=side*.062,cy=2.451,w=.034;const eyeY=(t,upper)=>cy+side*(t-.5)*.004+(upper?.0105:-.0085)*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.8);
  facePatch(parent,frontZ,material('eye','#d8c8b6'),24,8,(u,v)=>{const x=cx+(u*2-1)*w,y=mix(eyeY(u,false),eyeY(u,true),v);return [x,y,.0028+.005*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)]});
  const iris=material('eye',age>1?'#503825':'#493323');facePatch(parent,frontZ,iris,28,10,(u,v)=>{const a=u*TAU,r=v;const x=cx+Math.cos(a)*.0115*r,y=cy+Math.sin(a)*.0086*r;return [x,y,.009]});
  facePatch(parent,frontZ,material('eye','#221b16'),24,5,(u,v)=>[cx+Math.cos(u*TAU)*.0047*v,cy+Math.sin(u*TAU)*.006*v,.0105]);
  ellipsoid(parent,material('eye','#e4cbb0'),[cx-.003,cy+.003,frontZ(cx-.003,cy+.003)+.011],[.0018,.0018,.0015],false);
  const upper=[],lower=[],brow=[];for(let i=0;i<=12;i++){const t=i/12,x=cx+(t*2-1)*w;for(const [arr,up] of [[upper,true],[lower,false]]){const y=eyeY(t,up);arr.push(V(x,y,frontZ(x,y)+.004))}const bx=cx+(t*2-1)*.042,by=2.481+.009*Math.sin(Math.PI*t)+side*(t-.5)*.006;brow.push(V(bx,by,frontZ(bx,by)+.004))}
  line(parent,upper,.0035,skin);line(parent,lower,.0028,skin);mesh(parent,strand(brow,.0075,24),material('hair',hairColor),false);
  const nostrilX=side*.027,nostrilY=2.382;ellipsoid(parent,material('plain','#815641'),[nostrilX,nostrilY,frontZ(nostrilX,nostrilY)+.001],[.008,.0036,.0035],false);
 }
 // Contoured lip surfaces sit directly on the sculpted face.
 const lipMat=material('plain','#a76b59');for(const upper of [true,false])facePatch(parent,frontZ,lipMat,30,5,(u,v)=>{const t=u*2-1,x=t*.046,edge=Math.max(0,1-t*t);const seam=2.345-.002*Math.cos(t*Math.PI);const h=upper?(.007+.0025*Math.cos(t*Math.PI*2)):-.008;return [x,seam+h*edge*v,.0018+.0018*Math.sin(v*Math.PI)*edge]});
 const mouth=[];for(let i=0;i<=12;i++){const t=i/6-1,x=t*.043,y=2.345-.002*Math.cos(t*Math.PI);mouth.push(V(x,y,frontZ(x,y)+.003))}line(parent,mouth,.0018,material('plain','#684737'));
 if(kind==='jesus'||kind==='bearded')beard(parent,point,frontZ,hairColor,seed,age);
 hair(parent,point,hairColor,seed,kind,age);
 return {point,frontZ}
}
function hair(parent,point,color,seed,kind,age){const r=random(seed+99),hm=material('hair',color);const hairline=a=>2.392+.142*Math.max(0,Math.cos(a))-.033*Math.max(0,-Math.cos(a))+.008*Math.sin(5*a+seed);
 mesh(parent,surface(64,24,(u,v)=>{const a=u*TAU,y=mix(hairline(a),2.635,v);const p=point(a,y,.009+.003*Math.sin(a*16+v*8));p.y+=.007*v;return p}),hm);
 const groups=[[],[],[]],long=kind==='jesus',short=kind==='short',n=long?46:28;
 for(let i=0;i<n;i++){const a=mix(.90,TAU-.90,(i+.35)/n),start=2.55+r()*.047,end=long?2.01+r()*.18:short?2.32+r()*.075:2.22+r()*.13,phase=r()*TAU,pts=[];
  for(let j=0;j<=12;j++){const t=j/12,y=mix(start,end,t),aa=a+.035*Math.sin(t*TAU*1.7+phase),base=point(aa,clamp(y,2.26,2.62),.012);if(y<2.28){const q=clamp((2.28-y)/.27);base.x=Math.sin(aa)*(.145+q*.035);base.z=Math.cos(aa)*(.14+q*.025)-.018*q}base.y=y;const wave=.013*Math.sin(t*TAU*2.2+phase);base.x+=Math.cos(aa)*wave;base.z-=Math.sin(aa)*wave;pts.push(base)}
  groups[i%3].push(strand(pts,long?.023+r()*.012:.016+r()*.008,28,7));
  if(long&&i%2===0){const fine=pts.map(p=>p.clone().add(V(.004,.002,.012)));groups[(i+1)%3].push(strand(fine,.0035,26,5))}
 }
 // Fine swept locks across the crown follow the scalp.
 for(let i=0;i<32;i++){const a=i/32*TAU,pts=[];for(let j=0;j<=9;j++){const t=j/9,aa=a+.48*t,y=mix(hairline(a)+.004,2.628,t);pts.push(point(aa,y,.012))}groups[i%3].push(strand(pts,.0045,16,5))}
 const tones=[color,age>1?'#675548':'#493326',age>1?'#80705e':'#3a291f'];groups.forEach((gs,i)=>{if(gs.length)mesh(parent,merge(gs),material('hair',tones[i]))})
}
function beard(parent,point,frontZ,color,seed,age){const r=random(seed+203),hm=material('hair',color);
 mesh(parent,surface(48,16,(u,v)=>{const a=mix(-1.34,1.34,u),t=Math.abs(a)/1.34,top=2.325+.077*Math.pow(t,1.5),bottom=2.237+.075*Math.pow(t,1.6),y=mix(bottom,top,v);const p=point(a,Math.max(2.256,y),.009+.012*Math.sin(Math.PI*v)+.003*Math.sin(a*28));p.y=y;return p}),hm);
 const gs=[[],[]];for(let i=0;i<82;i++){const a=mix(-1.30,1.30,r()),t=Math.abs(a)/1.34,top=2.325+.077*Math.pow(t,1.5),bottom=2.238+.075*Math.pow(t,1.6),start=mix(bottom+.012,top,r()),pts=[];for(let j=0;j<=5;j++){const v=j/5,y=Math.max(2.23,start-v*(.023+r()*.012)),aa=a+.018*Math.sin(v*TAU*1.2+i);const p=point(aa,Math.max(2.256,y),.020+.002*Math.sin(v*TAU));p.y=y;pts.push(p)}gs[i%2].push(strand(pts,.0025+r()*.0018,10,5))}
 for(const side of [-1,1])for(let i=0;i<7;i++){const pts=[];for(let j=0;j<=6;j++){const t=j/6,x=side*mix(.008,.067,t),y=2.374-i*.0019-.019*t;pts.push(V(x,y,frontZ(x,y)+.004+.003*Math.sin(t*Math.PI)))}gs[i%2].push(strand(pts,.0028,12,5))}
 gs.forEach((a,i)=>mesh(parent,merge(a),material('hair',i&&age>1?'#786454':color),false))
}
function headcloth(parent,seed,female,color){const cloth=material('cloth',color);
 const cap=surface(56,20,(u,v)=>{const a=u*TAU,y=mix(2.50+.018*Math.cos(a*2),2.652,v),rad=Math.sqrt(Math.max(.0001,1-Math.pow((y-2.535)/.125,2))),fold=.004*Math.sin(a*14+v*6);return V(Math.sin(a)*(.153*rad+fold),y,Math.cos(a)*(.158*rad+fold)-.008)});mesh(parent,cap,cloth);
 const wraps=[];for(let k=0;k<4;k++){const pts=[];for(let i=0;i<=40;i++){const a=i/40*TAU,y=2.51+k*.023+.017*Math.sin(a+.7),rad=Math.sqrt(Math.max(.1,1-Math.pow((y-2.535)/.125,2)));pts.push(V(Math.sin(a)*.157*rad,y,Math.cos(a)*.162*rad-.008))}wraps.push(strand(pts,.0045,45,5))}mesh(parent,merge(wraps),cloth,false);
 if(female){const veil=surface(48,26,(u,v)=>{const a=mix(.90,TAU-.90,u),y=mix(2.00+.06*Math.cos(a*3),2.55,v),f=.009*Math.sin(a*13+v*2);const rx=mix(.25,.154,v)+f,rz=mix(.25,.155,v)+f;return V(Math.sin(a)*rx,y,Math.cos(a)*rz-.01)});mesh(parent,veil,cloth)}
}
const bodyProfile=[[.22,.42,.285],[.38,.44,.30],[.72,.40,.27],[1.08,.35,.24],[1.35,.32,.22],[1.57,.34,.23],[1.81,.39,.25],[1.98,.425,.23],[2.06,.35,.19],[2.13,.14,.125]];
function clothPoint(a,y,seed,extra=0){const [rx,rz]=profileAt(bodyProfile,y),v=clamp((y-.22)/1.91),hem=Math.pow(1-v,1.8),belt=gauss(y,1.36,.15);const fold=(.013+.025*hem)*(Math.sin(a*9+Math.sin(a*3+seed)*.8+v*2)+.43*Math.sin(a*17-v*4+seed))*(1-.7*belt);return V(Math.sin(a)*(rx+fold+extra),y+hem*.011*Math.sin(a*5+seed),Math.cos(a)*(rz+fold+extra))}
function garment(parent,seed,base,wrapColor,style){const cloth=material('cloth',base),edge=material('border',style==='jesus'?'#8c6247':'#9a7754');
 mesh(parent,surface(80,48,(u,v)=>clothPoint(u*TAU,mix(.22,2.13,v),seed)),cloth);
 // Woven border strips follow every fold of the hem.
 for(const [lo,hi] of [[.255,.292],[.31,.324]])mesh(parent,surface(80,3,(u,v)=>clothPoint(u*TAU,mix(lo,hi,v),seed,.003)),edge);
 const collar=[];for(let i=0;i<=64;i++)collar.push(clothPoint(i/64*TAU,2.124,seed,.002));line(parent,collar,.006,material('cloth',base));
 // A woven waist sash follows the body rather than floating above it.
 mesh(parent,surface(64,6,(u,v)=>{const a=u*TAU,y=1.345+v*.072+.017*Math.sin(a+seed);return clothPoint(a,y,seed,.012)}),material('cloth',wrapColor||'#876749'));
 const end=surface(10,22,(u,v)=>V(-.28+(u-.5)*.085-.055*v,1.36-v*.40,.19+.04*Math.sin(v*Math.PI)+.012*Math.cos(u*TAU*2)));mesh(parent,end,material('cloth',wrapColor||'#876749'));
 if(style==='jesus'||style==='shawl'){const mantle=material('cloth',wrapColor);const cape=surface(58,35,(u,v)=>{const a=mix(Math.PI*.40,Math.PI*1.60,u),bottom=mix(1.02,.68,Math.pow(Math.sin(Math.PI*u),2)),y=mix(bottom,2.10,v),extra=.028+(1-v)*.040+.012*Math.sin(a*12+v*3);return clothPoint(a,y,seed,extra)});mesh(parent,cape,mantle);
  // A broad wool wrap crosses one shoulder and falls across the chest.
  const curve=new THREE.CatmullRomCurve3([V(-.27,1.36,.185),V(-.16,1.59,.24),V(.03,1.83,.255),V(.23,2.035,.14),V(.27,2.085,-.05),V(.13,1.91,-.22),V(-.15,1.55,-.23),V(-.28,1.25,-.12)]);
  const ribbon=(u,v)=>{const p=curve.getPoint(v),t=curve.getTangent(v),normal=V(p.x*.7,.10,p.z*3).normalize(),side=new THREE.Vector3().crossVectors(t,normal).normalize();const width=.18+.045*Math.sin(Math.PI*v);p.addScaledVector(side,(u-.5)*width*2);p.addScaledVector(normal,.040+.009*Math.cos(u*TAU*3+v*4));return p};
  mesh(parent,surface(16,64,ribbon),mantle);
  for(const u of [.03,.97]){const pts=[];for(let i=0;i<=45;i++)pts.push(ribbon(u,i/45));line(parent,pts,.0045,edge)}
 }
}
function limb(parent,profile,mat){const min=profile[0][0],max=profile[profile.length-1][0];return mesh(parent,surface(24,20,(u,v)=>{const y=mix(min,max,v),[rx,rz,cz]=profileAt(profile,y),a=u*TAU;return V(Math.sin(a)*rx,y,Math.cos(a)*rz+cz)}),mat)}
function hand(parent,skin,side){const palm=new THREE.Group();palm.position.y=-.425;parent.add(palm);
 limb(palm,[[-.155,.052,.028,0],[-.105,.063,.033,.001],[-.04,.052,.032,0],[.015,.040,.032,0]],skin);
 const nail=material('plain','#b58a70');for(let i=0;i<4;i++){const x=(i-1.5)*.027,len=[.095,.119,.114,.092][i],pts=[V(x,-.14,.001),V(x*1.07,-.17,.004),V(x*1.1,-.14-len,.022)];mesh(palm,strand(pts,.014,12,7),skin);ellipsoid(palm,nail,[x*1.1,-.132-len,.029],[.008,.012,.003],false)}
 const thumb=mesh(palm,strand([V(side*.049,-.054,.002),V(side*.080,-.09,.023),V(side*.087,-.134,.039)],.019,12),skin);return palm
}
function arm(parent,side,skin,cloth,trim,shortSleeve){const shoulder=new THREE.Group();shoulder.position.set(side*.375,1.975,0);parent.add(shoulder);
 limb(shoulder,[[-.46,.09,.09,0],[-.30,.108,.105,0],[-.12,.125,.12,0],[.02,.115,.11,0]],skin);
 const sleeveEnd=shortSleeve?-.32:-.43;mesh(shoulder,surface(32,20,(u,v)=>{const a=u*TAU,y=mix(sleeveEnd,.045,v),r=mix(.135,.145,v)+.008*Math.sin(a*7+v*3);return V(Math.sin(a)*r,y,Math.cos(a)*r)}),cloth);
 const cuff=[];for(let i=0;i<=32;i++){const a=i/32*TAU;cuff.push(V(Math.sin(a)*.139,sleeveEnd+.01,Math.cos(a)*.139))}line(shoulder,cuff,.006,trim);
 const elbow=new THREE.Group();elbow.position.y=-.44;shoulder.add(elbow);
 limb(elbow,[[-.435,.042,.036,0],[-.30,.065,.06,.006],[-.15,.081,.075,.006],[0,.09,.088,0]],skin);
 hand(elbow,skin,side);return {shoulder,elbow,side}
}
function leg(parent,side,skin){const hip=new THREE.Group();hip.position.set(side*.157,1.25,0);parent.add(hip);
 limb(hip,[[-.62,.105,.108,0],[-.44,.132,.14,.007],[-.19,.155,.158,0],[.04,.14,.13,0]],skin);
 const knee=new THREE.Group();knee.position.y=-.59;hip.add(knee);limb(knee,[[-.58,.045,.048,0],[-.43,.061,.061,-.008],[-.23,.093,.099,-.014],[0,.105,.11,0]],skin);
 const foot=ellipsoid(knee,skin,[0,-.575,.067],[.072,.072,.154]);const leather=material('plain','#654832');
 ellipsoid(knee,leather,[0,-.624,.066],[.082,.026,.17]);for(const z of [.04,.14])line(knee,[V(-.07,-.58,z),V(0,-.52,z+.012),V(.07,-.58,z)],.016,leather);
 return {hip,knee}
}
function makeCharacter(name,isJesus=false,seed=0){const root=new THREE.Group(),r=random(seed+47),child=name==='Child',female=name==='Mary'||name==='Martha',age=name==='Simon'||name==='Martha'||name==='Steward'?2:1;
 if(!isJesus){for(const ch of name)seed=(seed*31+ch.charCodeAt(0))>>>0;}
 const skinColor=isJesus?'#a97955':skinColors[(seed+2)%skinColors.length],hairColor=hairColors[(seed+1)%hairColors.length];
 const skin=material('skin',skinColor),faceMat=material('face',skinColor),base=isJesus?'#dbc9a9':fabrics[seed%fabrics.length],wrap=isJesus?'#526f80':female?'#a48569':fabrics[(seed+3)%fabrics.length];
 garment(root,seed,base,wrap,isJesus?'jesus':female||seed%3===0?'shawl':'plain');
 const neck=limb(root,[[2.075,.100,.091,-.008],[2.16,.086,.082,-.01],[2.26,.085,.083,-.008],[2.29,.091,.087,-.008]],skin);
 const head=new THREE.Group();root.add(head);const kind=isJesus?'jesus':female?'short':child?'short':seed%3===0?'short':'bearded';
 face(head,skin,faceMat,hairColor,seed,kind,age);
 if(female||(!isJesus&&!child&&seed%3===0))headcloth(head,seed,female,female?'#c4ae8a':fabrics[(seed+1)%fabrics.length]);
 const trim=material('cloth',wrap),arms=[arm(root,-1,skin,material('cloth',base),trim,seed%2===0),arm(root,1,skin,material('cloth',base),trim,seed%2===0)];
 const legs=[leg(root,-1,skin),leg(root,1,skin)];
 if(child)root.scale.setScalar(.72);else if(female)root.scale.set(.94,.96,.94);else root.scale.set(1+Math.sin(seed*2)*.025,1+Math.sin(seed*1.1)*.018,1);
 root.userData={name,isJesus,arms,legs,head,seed};return root
}
export {makeCharacter};
