import * as THREE from './vendor/three.module.min.js';

const V = (x,y,z) => new THREE.Vector3(x,y,z);
const body = [0,0xeb2826,0xff8d26,0xffd521,0x69bf23,0x39c5ee,0x5431c5,0xa765c1,0xf87cb5,0xb8babf,0xfff9ed];
const limb = [0,0x871f33,0x773a83,0x205a2d,0x133a5f,0x823454,0x801941,0x692682,0x79215d,0x494953,0xd51e35];
const shoe = [0,0xc52926,0xfd6c2b,0x326333,0x1c4360,0x3153a1,0x872650,0x71319a,0xa12e70,0x50515e,0xe12639];
const rainbow = [0xe92624,0xff9a24,0xffe135,0x75d529,0x55cfe9,0x6828dd,0xa667bc];
const columns = [0,1,1,1,2,1,2,1,2,3,2];
const altColumns = [0,1,2,2,1,2,3,2,4,1,1];
const mats = new Map(), shapes = new Map();
const material = (color, roughness=.36, clearcoat=.24) => {
 const key = [color,roughness,clearcoat].join('/');
 if (!mats.has(key)) mats.set(key,new THREE.MeshPhysicalMaterial({color,roughness,clearcoat,clearcoatRoughness:.32}));
 return mats.get(key);
};
function add(group,geo,color,x,y,z,rot=0,roughness=.36){
 const m=new THREE.Mesh(geo,material(color,roughness)); m.position.set(x,y,z);m.rotation.z=rot;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
}
function roundRect(w,h,r){
 const x=-w/2,y=-h/2; const s=new THREE.Shape();
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
 s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
 s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function solid(shape,d,b=.013){
 const g=new THREE.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:b>0,bevelSegments:3,steps:1,bevelSize:b,bevelThickness:b,curveSegments:12});
 return g.translate(0,0,-d/2+b);
}
function box(group,w,h,d,r,color,x,y,z,rot=0,bevel=.02){
 const k=[w,h,d,r,bevel].join('/');
 if(!shapes.has(k)) shapes.set(k,solid(roundRect(w-2*bevel,h-2*bevel,r),d,bevel));
 return add(group,shapes.get(k),color,x,y,z,rot);
}
const sphereGeo=new THREE.SphereGeometry(1,24,16);
function ball(group,x,y,z,sx,sy,sz,color,rough=.34,rot=0){
 const m=add(group,sphereGeo,color,x,y,z,rot,rough);m.scale.set(sx,sy,sz);return m;
}
function tube(group,points,r,color,ends=true){
 const p=points.map(v=>V(...v));const curve=new THREE.CatmullRomCurve3(p);
 const m=add(group,new THREE.TubeGeometry(curve,Math.max(10,p.length*5),r,10,false),color,0,0,0);
 if(ends){ball(group,...points[0],r,r,r,color);ball(group,...points.at(-1),r,r,r,color);}
 return {m,curve};
}
function tapered(group,points,startR,endR,color){
 const p=points.map(v=>V(...v)); const curve=new THREE.CatmullRomCurve3(p);
 const segments=22,sides=12;const frames=curve.computeFrenetFrames(segments,false);
 const positions=[],indices=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments, center=curve.getPointAt(t), r=THREE.MathUtils.lerp(startR,endR,t);
  for(let j=0;j<=sides;j++){
   const a=j/sides*2*Math.PI;
   const q=center.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a));
   positions.push(q.x,q.y,q.z);
   if(i<segments&&j<sides){const n=i*(sides+1)+j;indices.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
 add(group,geo,color,0,0,0);ball(group,...points.at(-1),endR,endR,endR,color);return curve;
}
function star(r,ri){
 const s=new THREE.Shape();
 for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,d=i%2?ri:r; if(i)s.lineTo(Math.cos(a)*d,Math.sin(a)*d);else s.moveTo(Math.cos(a)*d,Math.sin(a)*d);}
 s.closePath();return s;
}
function eye(g,x,y,scale,cfg={}){
 const {ring=0x522720,shape='oval',tilt=0,gaze=.10,iris=0x29212b}=cfg;
 const eg=new THREE.Group();g.add(eg);eg.position.set(x,y,.473);eg.scale.setScalar(scale);eg.rotation.z=tilt;
 if(shape==='star'){
  add(eg,solid(star(.256,.162),.104,.012),ring,0,0,.062);
  ball(eg,0,0,.12,.137,.142,.095,0xfffdf7,.24);
 }else if(shape==='square'||shape==='goggle'){
  const span=shape==='goggle'?.41:.355, high=shape==='goggle'?.28:.348;
  box(eg,span,high,.11,.075,ring,0,0,.045);
  box(eg,span-.087,high-.077,.081,.065,0xfffdf8,0,0,.101,0,.014);
 }else{
  const round=shape==='round';
  ball(eg,0,0,.045,round?.194:.157,.198,.093,ring);
  ball(eg,0,0,.108,round?.149:.115,.154,.081,0xfffcf9,.24);
 }
 const round=shape==='round'||shape==='star';const squared=shape==='square'||shape==='goggle';
 const px=gaze*.12, py=-.009;
 ball(eg,px,py,squared?.151:.177,round?.085:.071,squared?.074:.095,.031,iris,.2);
 ball(eg,px,py,squared?.168:.197,round?.062:.051,squared?.055:.074,.023,0x100e14,.15);
 ball(eg,px-.022,py+.032,squared?.186:.216,.024,.027,.011,0xffffff,.16);
 ball(eg,px+.023,py-.027,squared?.186:.215,.010,.010,.008,0xffffff,.2);
 return eg;
}
function path(draw){const s=new THREE.Shape();draw(s);s.closePath();return s;}
const smile = path(s=>{
 s.moveTo(-.19,.036);s.bezierCurveTo(-.196,.056,-.171,.059,-.15,.042);
 s.bezierCurveTo(-.08,-.014,.09,-.014,.16,.067);s.bezierCurveTo(.185,.094,.203,.069,.185,.031);
 s.bezierCurveTo(.15,-.076,.055,-.113,-.025,-.101);s.bezierCurveTo(-.102,-.092,-.166,-.043,-.19,.036);
});
const teeth = path(s=>{
 s.moveTo(-.141,.027);s.quadraticCurveTo(.012,-.041,.159,.05);
 s.quadraticCurveTo(.148,.017,.113,-.001);s.quadraticCurveTo(.009,-.054,-.112,-.015);s.quadraticCurveTo(-.138,.001,-.141,.027);
});
const smileGeo=solid(smile,.044,.006), teethGeo=solid(teeth,.012,.003);
function mouth(g,x,y,sc,lip,rot=0){
 const gg=new THREE.Group();gg.position.set(x,y,.481);gg.scale.setScalar(sc);gg.rotation.z=rot;g.add(gg);
 const rim=add(gg,smileGeo,lip,0,0,.034);rim.scale.set(1.14,1.21,1);
 add(gg,smileGeo,0x3e1623,0,0,.057);
 add(gg,teethGeo,0xfff9e9,0,.006,.085);
 ball(gg,.019,-.072,.082,.074,.020,.011,0xee7387);
}
function brow(g,x,y,w,rot,col){
 tube(g,[[x-w*.5,y-.018,.543],[x,y+.015,.56],[x+w*.5,y+.002,.545]],.025,col);
}
function fingerHand(g,side,x,y,z,color,size=1){
 const gg=new THREE.Group();gg.name='Five-finger hand';gg.position.set(x,y,z);gg.scale.setScalar(size);gg.rotation.z=side*-.22;g.add(gg);
 ball(gg,0,0,0,.147,.155,.083,color);
 const lengths=[.135,.208,.233,.203,.150];
 for(let i=0;i<5;i++){
  const a=(i-2)*.51-side*.22;
  const sx=Math.sin(a), sy=Math.cos(a);
  tube(gg,[[sx*.091,sy*.08,0],[sx*(.113+lengths[i]*.39),.067+sy*lengths[i]*.58,.012],[sx*(.114+lengths[i]*.59),.084+sy*lengths[i],.016]],.046,color);
 }
 return gg;
}
function legs(g,n,w){
 for(const s of [-1,1]){
  const x=s*Math.min(.48,w*.25);
  if(n===10){
   box(g,.191,.289,.247,.056,0xe52233,x,.177,.015,s*-.17);
   const fin=path(q=>{q.moveTo(-.11,-.09);q.quadraticCurveTo(-.134,.018,.069,.14);q.lineTo(.102,-.08);});
   add(g,solid(fin,.14,.014),0xc1102d,x+s*.072,.128,.106,s*.19);
   ball(g,x,.078,.133,.117,.065,.164,0xf13243);
  }else{
   tube(g,[[x,.315,-.035],[x-s*.017,.205,.0],[x+s*.025,.103,.027]],n===1?.074:.065,limb[n]);
   if(n===2){
    ball(g,x+s*.012,.133,.038,.078,.068,.073,0xfff9ed,.39);
    ball(g,x+s*.034,.071,.114,.101,.066,.146,shoe[n],.31,s*.08);
    for(let j=0;j<7;j++){
     const a=j*2.39996;
     ball(g,x+s*.034+Math.cos(a)*.059,.095+Math.sin(a)*.026,.226+.014*Math.cos(j),.012,.008,.007,j%2?0xffbd56:0xff9a38,.21);
    }
   }else ball(g,x+s*.034,.079,.114,.099,.071,.146,shoe[n],.38,s*.08);
  }
 }
}
function arms(g,n,w,h){
 if(n===8)return;
 for(const s of [-1,1]){
  const x=s*(w/2-.019), y=h-(n===2?.66:n===10?.57:.60);
  const special=(n===5&&s===1)||n===10;
  if(special){
   tube(g,[[x,y,.035],[x+s*.27,y-.15,.096],[x+s*.4,y-.008,.163],[x+s*.47,y+.1,.225]],n===10?.081:.066,limb[n]);
   if(n===10)ball(g,x+s*.448,y+.097,.23,.115,.074,.095,0xd91734);
   const hand=fingerHand(g,s,x+s*.48,y+.165,.231,n===5?0x164f9c:0xfffaf3,n===10?1.16:1.06);
   if(n===10)add(hand,solid(star(.067,.032),.012,.002),0xd42135,0,.012,.084);
  }else if(n===7 && s===-1){
   tapered(g,[[x,y,.05],[x-.23,y-.095,.052],[x-.54,y-.10,.087],[x-.77,y-.035,.122]],.1,.075,limb[n]);
  }else{
   const longer=n===4?.48:n===1?.33:.41;
   tapered(g,[[x,y,.018],[x+s*.132,y-.124,.035],[x+s*.199,y-longer*.64,.088],[x+s*.213,y-longer,.14]],n===2?.069:.10,n===2?.057:.075,limb[n]);
   ball(g,x+s*.215,y-longer+.01,.148,n===2?.065:.082,n===2?.085:.106,n===2?.064:.081,n===2?limb[n]:shoe[n],.42,s*.18);
  }
 }
}
function tentacles(g,w,h){
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const tentacle=new THREE.Group();
  tentacle.name='Eight tentacle '+(s===-1?'left':'right')+' '+(i+1);g.add(tentacle);
  const x=s*(w*.5-.037), y=h-.76-i*Math.min(.75,(h-1.12)/3), lift=[.26,-.05,-.25,.11][i];
  const p=i===3?[[x,.53,.02],[x+s*.19,.32,.09],[x+s*.36,.12,.171],[x+s*.54,.071,.271],[x+s*.65,.104,.329]]:
    [[x,y,.05],[x+s*(.23+i*.026),y-.105,.13],[x+s*(.45+(i%2)*.08),y+lift*.56,.235],[x+s*(.57+(i%2)*.12),y+lift,.316],[x+s*(.58+(i%2)*.15),y+lift+.104,.341]];
  const c=tapered(tentacle,p,.102,.041,i%2?0x88266d:0xa02b77);
  for(let j=0;j<4;j++){
   const t=.34+j*.141, {x:xx,y:yy,z:zz}=c.getPointAt(t), r=.036-j*.004;
   ball(tentacle,xx,yy,zz+.07-j*.008,r,r,.017,0xffa6cf);
   ball(tentacle,xx,yy,zz+.083-j*.008,r*.52,r*.52,.008,0xbd4689);
  }
 }
}
function crown3(g,top){
 const col=0xea3230;
 const p=path(s=>{
  s.moveTo(-.35,-.051);s.quadraticCurveTo(-.427,.045,-.403,.25);
  s.quadraticCurveTo(-.29,.24,-.177,.085);s.quadraticCurveTo(-.141,.29,0,.379);
  s.quadraticCurveTo(.139,.292,.179,.085);s.quadraticCurveTo(.285,.245,.408,.252);
  s.quadraticCurveTo(.43,.076,.35,-.051);s.quadraticCurveTo(0,-.14,-.35,-.051);
 });
 add(g,solid(p,.132,.022),col,0,top+.009,.328);
 tube(g,[[-.32,top-.043,.41],[0,top-.077,.426],[.32,top-.043,.41]],.025,0xf2902a);
 for(const [x,y] of [[-.405,.25],[0,.38],[.411,.25]])ball(g,x,top+y,.328,.068,.062,.066,0xffcc29,.29);
}
function crown7(g,top){
 for(let i=0;i<7;i++){
  const x=(i-3)*.124, h=[.29,.4,.35,.45,.375,.34,.29][i];
  box(g,.12,h,.133,.023,rainbow[i],x*1.25,top+h/2-.021,.254,(3-i)*.109,.012);
 }
}
function domino(g,y){
 const s= path(p=>{
  p.moveTo(-.05,.036);p.bezierCurveTo(-.215,.163,-.385,.127,-.576,.25);p.bezierCurveTo(-.575,.062,-.534,-.14,-.286,-.162);
  p.bezierCurveTo(-.166,-.167,-.086,-.12,0,-.056);p.bezierCurveTo(.085,-.12,.165,-.167,.286,-.162);
  p.bezierCurveTo(.534,-.14,.575,.062,.576,.25);p.bezierCurveTo(.385,.127,.215,.163,.05,.036);p.quadraticCurveTo(0,.021,-.05,.036);
 });
 const m=add(g,solid(s,.095,.012),0x6c215f,0,y,.493);m.scale.x=1.24;
}
const numberMaps = new Map();
function numberling(n,g,top){
 if(typeof document==='undefined')return;
 if(!numberMaps.has(n)){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192;const c=canvas.getContext('2d');
  if(!c)return;
  c.font='bold 140px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#17151b';c.fillText(String(n),128,104);
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;numberMaps.set(n,tx);
 }
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:numberMaps.get(n),transparent:true,depthWrite:false,toneMapped:false}));
 sp.name='Numberling '+n;sp.position.set(0,top,0);sp.scale.set(n===10?.96:.72,n===10?.72:.54,1);g.add(sp);
}
export function getLayout(n,alternate=false){
 if(!Number.isInteger(n)||n<1||n>10)throw new RangeError('Numberblock must be an integer 1–10.');
 const cols=(alternate?altColumns:columns)[n],result=[];
 for(let i=0;i<n;i++){
  const row=Math.floor(i/cols), rowCols=Math.min(cols,n-row*cols);
  result.push([(i%cols)-(rowCols-1)/2,.78+row,0]);
 }
 return result;
}
export function createCharacter(n,options={}){
 const layout=getLayout(n,options.alternate??false), g=new THREE.Group(), detail=new THREE.Group();
 const row=layout.at(-1)[1],width=Math.max(...layout.map(p=>Math.abs(p[0])))*2+.92, height=row+.46;
 const blocks=[];
 g.name='Numberblock '+n; detail.name='Face and accessories '+n;
 for(let i=0;i<layout.length;i++){
  const [x,y,z]=layout[i];
  let color=body[n];
  if(n===7)color=rainbow[i];
  if(n===9)color=[0x969ba6,0xb6bac3,0xd9dce1][Math.min(2,Math.floor((y-.78)/(options.alternate?3:1)))];
  const m=box(g,.92,.92,.92,.068,n===10?0xe12234:color,x,y,z,0,.055);m.name='Block '+(i+1);m.userData={index:i,color};blocks.push(m);
  if(n===10){
   // White insets are children of the red frame, so the motif remains intact during block animations.
   box(m,.787,.787,.033,.045,0xfffcf2,0,0,.453,0,.012);
   box(m,.787,.787,.033,.045,0xfffcf2,0,0,-.453,0,.012);
   for(const s of [-1,1]){
    const side=box(m,.787,.787,.033,.045,0xfffcf2,s*.453,0,0,0,.012);side.rotation.y=Math.PI/2;
    const cap=box(m,.787,.787,.033,.045,0xfffcf2,0,s*.453,0,0,.012);cap.rotation.x=Math.PI/2;
   }
  }
 }
 g.add(detail);if(n!==8)legs(detail,n,width);arms(detail,n,width,height);
 let ey=row+.094, dx=.218, sc=1, rim=0x713228, shape='oval', lip=0xd95655, mx=0, my=row-.237, ms=.94;
 switch(n){
  case 1: ey=row+.076;sc=1.49;rim=0x8d2725;shape='round';my=row-.245;lip=0xa42228;break;
  case 2: dx=.195;sc=1.19;rim=0x7a367b;my=row-.25;lip=0xf86e70;
   tube(detail,[[-.065,ey,.57],[0,ey+.047,.599],[.065,ey,.57]],.027,rim);
   for(const s of [-1,1])tube(detail,[[s*.348,ey+.005,.565],[s*.446,ey,.517],[s*.466,ey-.041,.213]],.028,rim);
   break;
  case 3: dx=.204;sc=.98;rim=0xc45119;shape='round';lip=0xe53c21;crown3(detail,height);
   for(let j=0;j<3;j++){
    const [x,y]=layout[j], top=y===row;
    const knob=ball(detail,x+(top?.309:0),y-(top?.323:.283),.493,.058,.058,.027,0xec2b25);
    knob.name='Three button '+(j+1);
   }
   break;
  case 4: dx=width>1.5?.39:.214;sc=width>1.5?1.24:.92;rim=0x276029;shape='square';lip=0x386c23;
   for(const s of [-1,1])for(const k of [-1,1])box(detail,.093,.104,.09,.014,0x3f7d1f,s*dx+k*.055,ey+.257,.49,-k*.07,.008);
   break;
  case 5: dx=.205;sc=1.04;rim=0x21477f;lip=0xe0848a;break;
  case 6:
   dx=width>1.5?.48:.215;sc=width>1.5?1.06:.85;rim=0xe03946;shape='round';lip=0xe4678a;
   for(const [x,y] of layout){
     ball(detail,x,y-(y===row?.20:0),.477,.119,.119,.026,0x8898ff,.32);
     ball(detail,x-.023,y-(y===row?.20:0)+.028,.498,.037,.022,.006,0xb6c0ff,.31);
   }
   for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=s*dx+(i-1)*.069;
    tube(detail,[[x,ey+.139,.532],[x+(i-1)*.014,ey+.197,.54],[x+(i-1)*.027,ey+.226+(i===1?.023:0),.555]],.023,0xe74348);
   }
   break;
  case 7: dx=.214;sc=.98;rim=0xf7d821;shape='goggle';lip=0xf4d826;crown7(detail,height);break;
  case 8: dx=width>1.5?.285:.207;sc=width>1.5?1.22:1.0;rim=0x742467;lip=0xa42770;my=row-.295;domino(detail,ey);tentacles(detail,width,height);break;
  case 9: dx=width>1.5?.43:.211;sc=width>1.5?1.21:.92;rim=0x3f414e;shape='square';lip=0x565960;break;
  case 10: dx=width>1.5?.39:.224;sc=width>1.5?1.24:.94;rim=0xd82236;shape='star';lip=0xd9253d;my=row-.231;break;
 }
 if(n===1) eye(detail,0,ey,sc,{ring:rim,shape,gaze:.18,iris:0x392126});
 else for(const s of [-1,1]){
  eye(detail,s*dx,ey,sc,{ring:rim,shape:n===5?(s===-1?'star':'round'):shape,tilt:(n===8||n===7)?s*-.075:(n===2?s*.06:0),gaze:n===7?-.26:.07-s*.15});
  if([3,5,9].includes(n))brow(detail,s*dx,ey+(n===9?.282:.224),n===9?.234:.165,n===9?0:s*-.13,n===9?0x5f626b:n===3?0xbb741b:0x245983);
 }
 mouth(detail,mx,my,ms,lip,n===5?-.15:.04);
 if(options.numberling!==false&&options.label!==false)numberling(n,detail,height+(n===3||n===7?.73:n===10?.48:.38));
 const cached=new Set([...shapes.values(),sphereGeo]);const ownedGeometries=new Set();g.traverse(o=>{if(o.geometry&&!cached.has(o.geometry))ownedGeometries.add(o.geometry);});
 const bounds=new THREE.Box3().setFromObject(g);
 const visualWidth=2*Math.max(-bounds.min.x,bounds.max.x);
 const labelTop=options.numberling!==false&&options.label!==false?height+(n===3||n===7?1.0:n===10?.84:.65):height;
 g.userData={number:n,ownedGeometries,blocks,face:detail,features:detail,restPositions:blocks.map(m=>m.position.clone()),width:visualWidth,height:Math.max(bounds.max.y,labelTop),bodyWidth:width,bodyHeight:height,layout};
 return g;
}
