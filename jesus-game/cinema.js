import * as T from './vendor/three/three.module.min.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const looks={
 day:{top:'#527e9a',horizon:'#e9cf9f',low:'#b7a080',sun:'#ffe2ab',dir:[-38,52,-46],fog:'#d5c5a5',hemi:1.65,key:2.8,night:0},
 dawn:{top:'#526d91',horizon:'#f2c595',low:'#b2a090',sun:'#ffd6a0',dir:[-27,19,-58],fog:'#cbb7a4',hemi:1.35,key:2.5,night:0},
 gold:{top:'#618398',horizon:'#efbb77',low:'#a39375',sun:'#ffd396',dir:[-45,24,-48],fog:'#d3b58b',hemi:1.5,key:2.6,night:0},
 night:{top:'#07142c',horizon:'#445b78',low:'#202d43',sun:'#c6ddff',dir:[-22,44,-54],fog:'#354861',hemi:.65,key:1.75,night:1}
};
export function createCinema(renderer,scene,camera){
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},horizon:{value:new T.Color()},low:{value:new T.Color()},sunColor:{value:new T.Color()},sunDir:{value:V(0,1,0)},night:{value:0}},vertexShader:`
 varying vec3 dir; void main(){vec4 w=modelMatrix*vec4(position,1.);dir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`
 varying vec3 dir;uniform vec3 top,horizon,low,sunColor,sunDir;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float h=d.y;vec3 c=mix(horizon,top,pow(clamp(h*1.65,0.,1.),.65));c=mix(c,low,clamp(-h*2.,0.,1.));float s=max(dot(d,sunDir),0.);
 c+=sunColor*(pow(s,22.)*.17+pow(s,180.)*.22+smoothstep(.99945,.9997,s)*2.);
 vec2 q=d.xz/max(.12,h+.18)*2.7;float cloud=noise(q)*.55+noise(q*2.1)*.28+noise(q*4.2)*.17;
 c=mix(c,c+sunColor*.22,smoothstep(.58,.82,cloud)*smoothstep(.02,.25,h)*(1.-night)*.6);
 vec2 st=vec2(atan(d.z,d.x),asin(d.y))*420.;vec2 cell=floor(st);float star=step(.996,hash(cell))*(1.-smoothstep(.08,.36,length(fract(st)-.5)));c+=night*star*sunColor*smoothstep(.08,.4,h);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(450,48,24),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 const hemi=new T.HemisphereLight(0xffffff,0xb5a48b,1),key=new T.DirectionalLight(0xffffff,1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:150});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=.025;scene.add(hemi,key,key.target);
 const rays=new T.Group();scene.add(rays);const rayMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color()},strength:{value:.025}},vertexShader:`varying vec3 n,v;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-w.xyz);h=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 tint;uniform float strength;varying vec3 n,v;varying float h;void main(){float edge=pow(abs(dot(normalize(n),normalize(v))),2.);float fade=sin(clamp(h,0.,1.)*3.14159);gl_FragColor=vec4(tint,strength*edge*fade);}`});
 for(let i=0;i<5;i++){const cone=new T.Mesh(new T.CylinderGeometry(.22,2.1,25,24,1,true),rayMat);cone.position.set(-13+i*5,10,-13-i*2);cone.rotation.z=-.55;cone.rotation.x=.35;rays.add(cone)}
 function setLook(name){const l=looks[name]||looks.day,u=skyMat.uniforms;for(const k of ['top','horizon','low'])u[k].value.set(l[k]);u.sunColor.value.set(l.sun);u.sunDir.value.set(...l.dir).normalize();u.night.value=l.night;scene.background=new T.Color(l.horizon);scene.fog=new T.FogExp2(l.fog,l.night?.010:.0055);hemi.color.set(l.night?'#a8c8ff':'#e5edee');hemi.groundColor.set(l.night?'#353348':'#b09a76');hemi.intensity=l.hemi;key.color.set(l.sun);key.intensity=l.key;key.position.set(...l.dir);key.target.position.set(0,0,0);rayMat.uniforms.tint.value.set(l.sun);rayMat.uniforms.strength.value=l.night?.009:.024;rays.visible=!l.night||name==='night';return l}
 // Render a mirrored view for the lake, clipped to the water plane.
 const reflection=new T.WebGLRenderTarget(512,512,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});const mirror=new T.PerspectiveCamera();const clip=new T.Plane(V(0,1,0),.12),texMatrix=new T.Matrix4();
 const waterMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uStorm:{value:0},uNight:{value:0},uReflection:{value:reflection.texture},uTexMatrix:{value:texMatrix},uSun:{value:V(-.3,.7,-.6)},uTint:{value:new T.Color('#4b7777')}},vertexShader:`
 uniform float uTime,uStorm;uniform mat4 uTexMatrix;varying vec3 wp;varying vec4 proj;void main(){vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);w.y+=sin(w.x*.8+uTime*1.1)*(.018+uStorm*.08)+cos(w.z*1.4-uTime)*(.013+uStorm*.055);wp=w.xyz;proj=uTexMatrix*w;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
 uniform float uTime,uStorm,uNight;uniform sampler2D uReflection;uniform vec3 uSun,uTint;varying vec3 wp;varying vec4 proj;
 void main(){float a=sin(wp.x*2.5+wp.z*1.4+uTime*1.2),b=cos(wp.z*4.1-wp.x*.8-uTime*1.5),c=sin(wp.x*8.2+wp.z*5.+uTime*1.7);
 vec3 n=normalize(vec3((a*.035+c*.014)*(1.+uStorm*2.),1.,(b*.05+c*.014)*(1.+uStorm*2.)));vec3 v=normalize(cameraPosition-wp);float fres=pow(1.-max(dot(n,v),0.),3.);
 vec2 uv=proj.xy/proj.w+n.xz*.036;vec3 refl=texture2D(uReflection,clamp(uv,.002,.998)).rgb;float spec=pow(max(dot(reflect(-uSun,n),v),0.),140.);
 vec3 col=mix(uTint*(.74+.09*a+.05*b),refl,clamp(.22+fres*.74,0.,.94));col+=mix(vec3(1.,.77,.48),vec3(.66,.80,1.),uNight)*spec*1.8;gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(340,190,100,70),waterMat);water.rotation.x=-Math.PI/2;water.position.set(0,-.12,-105);scene.add(water);water.visible=false;
 function reflect(frame){if(!water.visible||frame%4!==0)return;camera.updateMatrixWorld();mirror.copy(camera);mirror.position.copy(camera.position);mirror.position.y=2*(-.12)-camera.position.y;const dir=V(0,0,-1).applyQuaternion(camera.quaternion);dir.y=-dir.y;mirror.up.copy(V(0,1,0).applyQuaternion(camera.quaternion));mirror.up.y=-mirror.up.y;mirror.lookAt(mirror.position.clone().add(dir));mirror.updateMatrixWorld();texMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
 const old=renderer.getRenderTarget(),planes=renderer.clippingPlanes,shadows=renderer.shadowMap.autoUpdate;water.visible=false;renderer.clippingPlanes=[clip];renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflection);renderer.clear();renderer.render(scene,mirror);renderer.setRenderTarget(old);renderer.clippingPlanes=planes;renderer.shadowMap.autoUpdate=shadows;water.visible=true;}
 // Depth-aware lens blur. Focus is driven by the current subject.
 const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const postMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{image:{value:target.texture},depthMap:{value:target.depthTexture},resolution:{value:new T.Vector2(1,1)},focus:{value:9},strength:{value:1},uNear:{value:camera.near},uFar:{value:camera.far}},vertexShader:`varying vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 uvv;uniform sampler2D image,depthMap;uniform vec2 resolution;uniform float focus,strength,uNear,uFar;
 float linearDepth(float d){return (uNear*uFar)/(uFar-d*(uFar-uNear));}
 void main(){float z=linearDepth(texture2D(depthMap,uvv).x);float coc=clamp(abs(z-focus)/max(z,1.)*.0038,0.,.0045)*strength;vec2 r=vec2(coc*resolution.y/resolution.x,coc);vec3 c=texture2D(image,uvv).rgb*4.;float w=4.;
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 p=uvv+vec2(cos(a),sin(a))*r;float dz=linearDepth(texture2D(depthMap,p).x);float weight=1.-smoothstep(.6,2.8,abs(dz-z)/max(z*.08,1.));c+=texture2D(image,p).rgb*weight;w+=weight;}
 c/=w;float vig=1.-.13*pow(length((uvv-.5)*1.35),2.);gl_FragColor=vec4(c*vig,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const postScene=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1);postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),postMat));
 function resize(w,h){const size=renderer.getDrawingBufferSize(new T.Vector2());target.setSize(size.x,size.y);postMat.uniforms.resolution.value.copy(size)}
 function render(t,frame,focus,storm,night){waterMat.uniforms.uTime.value=t;waterMat.uniforms.uStorm.value=storm;waterMat.uniforms.uNight.value=night;waterMat.uniforms.uSun.value.copy(skyMat.uniforms.sunDir.value);postMat.uniforms.focus.value=Math.max(2,focus);sky.position.copy(camera.position);reflect(frame);renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCam)}
 resize();return {setLook,water,render,resize,key};
}
