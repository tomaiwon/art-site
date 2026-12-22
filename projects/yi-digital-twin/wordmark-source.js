import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import glyphs from './wordmark-font.json';
// Build with esbuild, --bundle --format=iife --target=es2022 --minify.
async function main(){
const shell=document.querySelector('[data-home-wordmark]');
if(!shell)return;
const canvas=shell.querySelector('canvas'),toggle=shell.querySelector('button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(reduced.matches)return;
const scene=new THREE.Scene();
const renderer=new THREE.WebGLRenderer({canvas, antialias:true, alpha:true,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.setClearColor(0x12191b,0);
renderer.shadowMap.enabled=false;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
const camera = new THREE.OrthographicCamera(-3.52,3.52,1.0,-1.0,.1,40);
camera.position.set(-.48,2.14,10);
camera.lookAt(-.48,.63,0);
const hemi=new THREE.HemisphereLight(0xf0f3ee,0x8a8985,2.7);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff3df,2.7);key.position.set(-4,6,7);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=3;key.shadow.camera.bottom=-3;key.shadow.bias=-.0003;key.shadow.normalBias=.015;scene.add(key);
const rim=new THREE.DirectionalLight(0xb4d1da,1.5);rim.position.set(3,4,-5);scene.add(rim);
const plane=new THREE.Mesh(new THREE.PlaneGeometry(15,10),new THREE.ShadowMaterial({opacity:.20}));
plane.rotation.x=-Math.PI/2; plane.position.y=-.23;plane.receiveShadow=true; // no ground plane in the void
const font=new FontLoader().parse(glyphs);
const textMat=new THREE.MeshStandardMaterial({color:0xe9e3d4, roughness:.62, metalness:.04});
const sideMat=new THREE.MeshStandardMaterial({color:0x8f9289, roughness:.68, metalness:.02});
const letters=[];
let x=-3.20; const size=.90;
for(const ch of 'Yi Huang'){
 const adv=glyphs.glyphs[ch].ha/glyphs.resolution*size;
 if(ch!==' '){
  const geometry=new TextGeometry(ch,{font,size,depth:.13,curveSegments:8,bevelEnabled:true,bevelSize:.014,bevelThickness:.012,bevelSegments:2});
  geometry.computeBoundingBox(); const b=geometry.boundingBox; const center=(b.min.x+b.max.x)/2;
  geometry.translate(-center,0,-.065);
  const pivot=new THREE.Group();pivot.position.set(x+center,.22,.05);
  const mesh=new THREE.Mesh(geometry,[textMat,sideMat]);mesh.castShadow=true;mesh.receiveShadow=true;
  pivot.add(mesh);scene.add(pivot);
  letters.push({ch,pivot,rest:pivot.position.clone(),bound:b.max.x});
 }
 x+=adv-.017;
}
const g=letters.at(-1), right=x-.07, baseX=right+.61;
let seed=934; function random(){seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;}
function crackle(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d'),data=ctx.createImageData(256,256),pts=[];
 for(let i=0;i<105;i++)pts.push([random()*256,random()*256]);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let a=1e10,b=1e10;for(const p of pts){
   let dx=Math.abs(x-p[0]);dx=Math.min(dx,256-dx);const dy=y-p[1],d=dx*dx+dy*dy;
   if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  const edge=Math.sqrt(b)-Math.sqrt(a),f=edge<.55?206:edge<1.1?226:245;
  const i=(y*256+x)*4,k=f+(random()-.5)*14;data.data[i]=k;data.data[i+1]=k;data.data[i+2]=k;data.data[i+3]=255;
 }ctx.putImageData(data,0,0);
 const tex=new THREE.CanvasTexture(c);tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.8,1.7);
 tex.anisotropy=4;return tex;
}
let vasePivot=new THREE.Group();
scene.add(vasePivot);
const gltf=await new GLTFLoader().loadAsync(canvas.dataset.modelSrc);
const vaseModel=gltf.scene;
vaseModel.updateMatrixWorld(true);
let bound=new THREE.Box3().setFromObject(vaseModel), h=bound.max.y-bound.min.y, center=bound.getCenter(new THREE.Vector3()), scl=1.25/h;
const crack=crackle(), glazeColor=crack.clone();glazeColor.colorSpace=THREE.SRGBColorSpace;glazeColor.needsUpdate=true;
const porcelain=new THREE.MeshPhysicalMaterial({color:0xa3aa9d,map:glazeColor,roughness:.43,metalness:0,clearcoat:.29,clearcoatRoughness:.40,bumpMap:crack,bumpScale:.003,roughnessMap:crack});
vaseModel.traverse(n=>{
 if(!n.isMesh)return;
 const geom=n.geometry.index?n.geometry.toNonIndexed():n.geometry; n.geometry=geom; const positions=geom.getAttribute('position'), uv=new Float32Array(positions.count*2);
 const world=new THREE.Vector3();
 for(let i=0;i<positions.count;i++){
   world.fromBufferAttribute(positions,i);n.localToWorld(world);
   uv[i*2]=Math.atan2(world.z-center.z,world.x-center.x)/(Math.PI*2)+.5;
   uv[i*2+1]=(world.y-bound.min.y)/h;
 }
 for(let i=0;i+2<positions.count;i+=3){const us=[uv[i*2],uv[(i+1)*2],uv[(i+2)*2]];if(Math.max(...us)-Math.min(...us)>.5){for(let j=i;j<i+3;j++)if(uv[j*2]<.5)uv[j*2]+=1;}}
 geom.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 n.material=porcelain;n.castShadow=false;n.receiveShadow=false;
});
vaseModel.scale.setScalar(scl);
vaseModel.position.set(-center.x*scl,-bound.min.y*scl,-center.z*scl);
vasePivot.add(vaseModel);
const rest=new THREE.Vector3(baseX,-.15,.12);
function ease(a,b,t){const x=THREE.MathUtils.clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
function arc(t,start,end,height){
 if(t<start||t>end)return 0;
 const u=(t-start)/(end-start);return 4*height*u*(1-u);
}
const motionSeed=(Math.random()*4294967296)>>>0;
const previewMode=false;
function choice(i,salt=0){let k=(motionSeed+Math.imul(i+31,0x9e3779b9)+salt)>>>0;k^=k>>>16;k=Math.imul(k,0x7feb352d);k^=k>>>15;k=Math.imul(k,0x846ca68b);k^=k>>>16;return (k>>>0)/4294967296;}
// Four forms, shuffled afresh in each four-pass group, no adjacent repeats.
// Mode order is deterministic within a session so it cannot flicker between frames.
const bag=[];
function modeFor(index){
 if(previewMode)return ((index%4)+4)%4;
 while(bag.length<=index){
  const group=bag.length/4, next=[0,1,2,3];
  for(let i=3;i>0;i--){const j=Math.floor(choice(group,57+i)* (i+1));[next[i],next[j]]=[next[j],next[i]];}
  if(bag.length&&next[0]===bag[bag.length-1])[next[0],next[1]]=[next[1],next[0]];
  bag.push(...next);
 }
 return bag[index]??0;
}
function sample(t) {
 const duration=6,startX=3.66,endX=-4.55;
 const index=Math.max(0,Math.floor(t/duration)),mode=modeFor(index);
 t=((t%duration)+duration)%duration;
 const u=t/duration,speed=(startX-endX)/duration,x=startX-speed*t;
 const variant=previewMode?.5:choice(index,413);
 const cycle=(t/(.84+.18*variant))%1;
 const hop=.29*4*cycle*(1-cycle);
 const pass=ease(.63,1.37,t)-ease(4.55,5.62,t);
 let y=-.20+hop, z=.64*Math.cos(x*3.1+.5), tilt=.22+.19*Math.cos(cycle*2*Math.PI),yaw=t*.84,pitch=.06*Math.sin(t*4);
 let spin=0,lift=0;
 if(mode===1){ // floating horizontal drift
  y=-.18+.14*Math.sin(t*1.8);
  z=.63*Math.cos(x*2.15+variant*2);
  tilt=1.10*pass+.10*Math.sin(t*2.9);yaw=.50*t;
 }
 if(mode===2){ // aerial somersault
  const a=2.05+variant*.68,b=a+1.15;
  if(t>=a&&t<=b){ const f=(t-a)/(b-a);spin=2*Math.PI*f*f*(3-2*f);lift=.18*4*f*(1-f); }
 }
 if(mode===3){ // three-dimensional slalom
  y=-.22+.30*(.5+.5*Math.sin(t*3.0+variant));
  z=.94*Math.sin(x*2.42+.45);
  tilt=.32*Math.sin(t*3.0+.4);yaw=1.38*t;pitch=.17*Math.cos(t*3.1);
 }
 vasePivot.position.set(x,y,z);
 vasePivot.rotation.set(pitch,yaw,tilt);
 if(mode===1||mode===2){
  const q0=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,0));
  if(spin)vasePivot.rotation.z+=spin;
  const mid=new THREE.Vector3(0,.625,0);
  vasePivot.position.add(mid.clone().applyQuaternion(q0).sub(mid.clone().applyQuaternion(vasePivot.quaternion)));
  vasePivot.position.y+=lift;
 }
 for(const l of letters){
  l.pivot.position.copy(l.rest);
  const crossing=(startX-l.rest.x)/speed;
  const dt=t-crossing+.11;
  const impulse=dt>=0?Math.sin(dt*13)*Math.exp(-dt*4.8):0;
  const pressed=dt>=0&&dt<.31?Math.sin(dt/.31*Math.PI):0;
  const vz=mode===3?Math.sin(l.rest.x*2.42+.45):mode===1?Math.cos(l.rest.x*2.15+variant*2):Math.cos(l.rest.x*3.1+.5);
  const side=vz>0?-1:1;
  l.pivot.position.z+=.38*pressed*side;l.pivot.position.y+=.075*impulse;
  l.pivot.position.x-=.058*pressed;l.pivot.rotation.set(-.12*impulse*side,.23*pressed*side,.19*impulse);
 }
 renderer.render(scene,camera);
}
// Do not render while hidden/offscreen or explicitly paused. Static HTML remains
// available if WebGL fails, JavaScript is disabled, or reduced motion is enabled.
let elapsed=0, last=0, raf=0, paused=false, visible=!('IntersectionObserver' in window), lost=false;
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h||lost)return;
 renderer.setSize(w,h,false);
 const width=Math.max(6.75,2.04*(w/h)),ht=width/(w/h);
 camera.left=-width/2;camera.right=width/2;camera.top=ht/2;camera.bottom=-ht/2;camera.updateProjectionMatrix();
 if(!reduced.matches)sample(elapsed);
}
function canAnimate(){return visible&&!document.hidden&&!reduced.matches&&!paused&&!lost;}
function tick(now){
 raf=0;
 if(!canAnimate()){last=0;sync();return;}
 if(last)elapsed+=Math.min(.10,(now-last)/1000);
 last=now;sample(elapsed);raf=requestAnimationFrame(tick);
}
function sync(){
 if(lost||reduced.matches){shell.classList.remove('is-ready');toggle.hidden=true;}
 else{shell.classList.add('is-ready');toggle.hidden=false;}
 if(canAnimate()){if(!raf)raf=requestAnimationFrame(tick);}
 else{if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
}
toggle.addEventListener('click',()=>{
 paused=!paused;toggle.setAttribute('aria-pressed',String(paused));
 toggle.setAttribute('aria-label',paused?'继续标题动效 / Resume title animation':'暂停标题动效 / Pause title animation');
 sync();
});
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(shell);
}
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',sync);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;sync();});
new ResizeObserver(resize).observe(shell);
resize();sync();
} main().catch(()=>{ const shell=document.querySelector('[data-home-wordmark]'); if(shell){shell.classList.remove('is-ready');shell.querySelector('button').hidden=true;} });
