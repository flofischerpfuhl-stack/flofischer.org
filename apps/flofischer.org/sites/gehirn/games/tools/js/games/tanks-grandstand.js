/** Cabinet, grandstand and four clubs' tabletop models. Every piece here
 * lives outside the playable tiles and is lit once per board/camera. */
import * as T from 'three';
import { RoundedBoxGeometry } from '../../vendor/three-0.170.0/RoundedBoxGeometry.js';
import { blockTrim } from './tanks-marquetry.js';

const clubs=['FERNHAVEN CUP','FOSSIL CLUB','FIRNWATCH CUP','CONCORDIA FINAL'];
const wood=['#b36d3d','#ab5831','#855f53','#643a40'];
const dark=['#452d34','#512536','#392d44','#311c34'];
const gold=0xf5c464, pale=0xffefb4, shell=0x293d53, steel=0x6792a2;
const tau=Math.PI*2;

function paint(table,w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const g=c.getContext('2d');
  draw(g,w,h);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  table.textures.push(texture);
  return texture;
}

function veneer(table,world) {
  return paint(table,1536,1100,(g,w,h)=>{
    let seed=547+world;
    const r=()=> (seed=seed*16807%2147483647)/2147483647;
    const polish=g.createLinearGradient(0,0,w,h);
    polish.addColorStop(0,dark[world]);polish.addColorStop(.33,wood[world]);
    polish.addColorStop(.69,wood[world]);polish.addColorStop(1,dark[world]);
    g.fillStyle=polish;g.fillRect(0,0,w,h);
    for(let i=0;i<850;i++) {
      const y=r()*h, x=r()*w, d=90+480*r();
      g.lineWidth=.5+r()*2;g.strokeStyle=i%3?'#230c2029':'#ffdba745';
      g.beginPath();g.moveTo(x-d,y);
      g.bezierCurveTo(x-d*.25,y+6,x+d*.45,y-12,x+d,y+1);
      g.stroke();
    }
    const trim=(x,y,r,d,paint)=>{
      g.lineWidth=d;g.strokeStyle=paint;g.beginPath();g.roundRect(x,y,w-2*x,h-2*y,r);g.stroke();
    };
    trim(11,11,45,21,dark[world]);trim(22,22,33,7,'#ffdea6');
    trim(31,31,23,3,'#f5b25e');trim(37,37,22,3,dark[world]);
    trim(111,116,7,23,dark[world]);trim(96,100,11,3,'#ffd77e');
    // Occlusion at the field lip and in the two planting troughs.
    for(const dir of [-1,1]) {
      const x=w/2+dir*(w/2-76);
      g.fillStyle=dark[world];g.beginPath();g.roundRect(x-25,126,50,h-252,22);g.fill();
      g.strokeStyle='#e2ac63';g.lineWidth=4;g.stroke();
    }
    for (let i=0;i<62;i++) {
      const x=95+i*22;
      g.fillStyle=i%3?'#ffcd79':'#fff3b7';
      g.fillRect(x,h-50,2,i%3?5:10);
      g.fillRect(x,43,2,i%3?5:10);
    }
  });
}

function nameplate(table,world) {
  const {ink,paper}=blockTrim(world);
  return paint(table,1024,152,(g,w,h)=>{
    g.fillStyle='#132434';g.fillRect(0,0,w,h);
    const fill=g.createLinearGradient(0,0,0,h);
    fill.addColorStop(0,ink);fill.addColorStop(1,'#122331');
    g.fillStyle=fill;g.fillRect(6,6,w-12,h-12);
    g.strokeStyle='#f9c975';g.lineWidth=5;g.strokeRect(12,12,w-24,h-24);
    g.fillStyle=paper;g.textAlign='center';g.textBaseline='middle';
    g.font='900 74px system-ui, sans-serif';
    g.fillText(clubs[world],w/2,h/2+3,w-270);
    for(const sign of [-1,1]){
      g.save();g.translate(w/2+sign*416,h/2);g.scale(sign,1);
      for(let i=0;i<3;i++){
        g.fillStyle=i===2?'#f8cb73':paper;
        g.beginPath();g.moveTo(-44+i*27,-22);g.lineTo(-29+i*27,-22);
        g.lineTo(-11+i*27,0);g.lineTo(-29+i*27,22);g.lineTo(-44+i*27,22);
        g.lineTo(-26+i*27,0);g.fill();
      }
      g.restore();
    }
  });
}

export function cabinet(table,world) {
  const group=table.owned,club=blockTrim(world);
  const enamel=new T.MeshPhongMaterial({shininess:27,specular:0x493a2e});
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const rounded=new RoundedBoxGeometry(1,1,1,1,.105);
  const square=new T.BoxGeometry(1,1,1);
  const drum=new T.CylinderGeometry(.5,.5,1,16);
  const cone=new T.ConeGeometry(.5,1,10);
  const taper=new T.CylinderGeometry(.5,.31,1,14);
  const marble=new T.SphereGeometry(.5,12,8);
  const pyramid=new T.ConeGeometry(.7,1,4);
  const wheel=new T.TorusGeometry(.45,.065,5,20);
  const families=new Map();
  const put=(geo,x,y,z,w,h,d,c,ry=0,rz=0,rx=0,light=false)=>{
    let family=families.get(geo);
    if(!family)families.set(geo,family=[[],[]]);
    family[light?1:0].push([x,y,z,w,h,d,c,rx,ry,rz]);
  };
  const box=(...a)=>put(rounded,...a);
  const beam=(...a)=>put(square,...a);
  const disc=(x,y,z,w,h,c)=>put(drum,x,y,z,w,h,w,c);
  const bulb=(x,y,z,size,c)=>put(marble,x,y,z,size,size,size,c,0,0,0,true);

  // The cut edge is visible on the near side, especially on a wide table.
  const coat=new T.MeshPhongMaterial({color:wood[world],specular:0x443329,shininess:22});
  const base=new T.Mesh(new RoundedBoxGeometry(26,1.35,18.6,3,.54),coat);
  base.position.y=-.72;base.receiveShadow=true;group.add(base);
  const skin=new T.Shape();
  const x=12.82,y=9.14,r=.89;
  skin.moveTo(-x+r,-y);skin.lineTo(x-r,-y);skin.quadraticCurveTo(x,-y,x,-y+r);
  skin.lineTo(x,y-r);skin.quadraticCurveTo(x,y,x-r,y);skin.lineTo(-x+r,y);
  skin.quadraticCurveTo(-x,y,-x,y-r);skin.lineTo(-x,-y+r);skin.quadraticCurveTo(-x,-y,-x+r,-y);
  const top=new T.ShapeGeometry(skin),uv=top.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/(x*2)+.5,uv.getY(i)/(y*2)+.5);
  const cap=new T.Mesh(top,new T.MeshPhongMaterial({map:veneer(table,world),shininess:20}));
  cap.rotation.x=-Math.PI/2;cap.position.y=-.031;cap.receiveShadow=true;group.add(cap);
  box(0,-1.34,0,25.3,.52,17.92,dark[world]);
  for(const side of [-1,1]) {
    beam(0,-.7,side*9.304,24.5,.1,.036,gold);
    beam(0,-1,side*9.265,24.5,.075,.035,dark[world]);
    beam(side*12.998,-.7,0,.03,.095,17.4,gold);
    for(const z of [-8,8]) {
      box(side*11.72,-1.76,z,1.4,1.78,1.36,dark[world]);
      disc(side*11.72,.035,z,1.12,.14,gold);
      disc(side*11.72,.14,z,.92,.16,shell);
      disc(side*11.72,.232,z,.72,.08,club.trim);
      disc(side*11.72,.294,z,.45,.08,pale);
      beam(side*11.72,.34,z,.315,.026,.076,steel,side*.73);
    }
    for(let j=0;j<7;j++){
      const along=-5.98+1.98*j;
      put(taper,side*11.88,.146,along,.87,.34,.87,club.trim);
      disc(side*11.88,.316,along,.91,.088,gold);
      disc(side*11.88,.364,along,.76,.045,0x443138);
    }
    // Padded rails and a fine brass wire outside the collision wall.
    box(side*11.135,.19,0,.23,.38,14.4,shell);
    box(side*11.135,.393,0,.103,.08,14.32,gold);
    box(0,.15,side*7.085,22.53,.32,.22,shell);
    box(0,.332,side*7.085,22.41,.08,.102,gold);
  }

  // Tilt the plaque towards the camera, with brass pins on its four corners.
  const tilt=.21;
  box(0,.253,8.12,8.83,.24,1.46,gold,0,0,tilt);
  const sign=new T.Mesh(new T.PlaneGeometry(8.63,1.28),new T.MeshBasicMaterial({map:nameplate(table,world),toneMapped:false}));
  sign.position.set(0,.392,8.15);sign.rotation.x=-Math.PI/2+tilt;group.add(sign);
  for(const side of [-1,1]) {
    for(const z of [-1,1])disc(side*4.05,.412-z*.092,8.15+z*.44,.119,.052,pale);
    // A brass winding wheel flanks each club badge.
    const x=side*5.38,z=8.12;
    disc(x,.065,z,1.46,.17,shell);disc(x,.18,z,1.29,.125,club.trim);
    for(let k=0;k<12;k++) {
      const a=k*tau/12;
      beam(x+Math.sin(a)*.444,.29,z+Math.cos(a)*.444,.135,.102,.186,gold,a);
    }
    disc(x,.3,z,.865,.14,gold);disc(x,.393,z,.61,.104,dark[world]);
    box(x,.49,z,.64,.15,.18,pale,side*-.89);
  }

  // Raked spectator benches, scalloped fabric backs and advertising flags.
  box(0,.275,-8.07,20.72,.6,1.58,dark[world]);
  box(0,.587,-8.05,20.62,.133,1.52,wood[world]);
  for(let row=0; row<2; row++)box(0,.73+row*.16,-8.59-row*.19,20.56,.31,.285,row?gold:club.trim);
  for(let i=0;i<12;i++){
    const x=(i-5.5)*1.6;
    box(x,.675,-7.95,1.37,.14,.94,i%3?club.trim:club.ribbon);
    box(x,.776,-7.36,1.3,.068,.074,gold);
    // A small occlusion patch under each moving spectator.
    put(drum,x,.75,-7.96,.79,.008,.37,dark[world]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=side*(1.59+i*3.2);
      put(drum,x,1.47,-8.68,.056,1.74,.056,gold);
      bulb(x,2.38,-8.68,.128,pale);
      // The angled flag has two folds and a cream end stripe.
      for(let k=0;k<5;k++) {
        const c=k===3?pale:i%2?club.trim:club.ribbon;
        put(square,x+side*(.067+k*.135),2.1-.042*k,-8.65+.043*Math.sin(k*1.6),
          .166,.46-k*.061,.063,c,side*Math.cos(k*1.6)*-.31,side*-.14,-.27);
      }
    }
    // Bank of six tournament lamps with deep lenses and a striped mast.
    const x=side*10.4,z=-8.12;
    disc(x,.33,z,1.1,.7,shell);disc(x,.71,z,.91,.126,gold);
    for(let i=0;i<4;i++)disc(x,.945+i*.33,z,.385,.335,i%2?pale:club.trim);
    box(x,2.35,z,1.57,.96,.46,shell,0,0,-.73);
    for(let i=0;i<6;i++) {
      const offset=(Math.floor(i/3)-.5)*.406;
      const xx=x+(i%3-1)*.443;
      put(drum,xx,2.54-offset*.68,z+.211+offset*.74,.398,.14,.398,steel,0,0,.83);
      bulb(xx,2.62-offset*.68,z+.293+offset*.74,.322,pale);
    }
  }

  landmarks(world,{put,box,beam,disc,bulb,drum,cone,marble,pyramid,wheel,club});
  const p=new T.Vector3(),s=new T.Vector3(),e=new T.Euler(),q=new T.Quaternion(),m=new T.Matrix4(),color=new T.Color();
  for(const [geo,range] of families)for(let k=0;k<2;k++){
    const data=range[k];
    if(!data.length)continue;
    const batch=new T.InstancedMesh(geo,k?lit:enamel,data.length);
    batch.name='Tournament cabinet';
    for(let i=0;i<data.length;i++){
      const [x,y,z,w,h,d,c,rx,ry,rz]=data[i];
      batch.setMatrixAt(i,m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d)));
      batch.setColorAt(i,color.set(c));
    }
    batch.castShadow=batch.receiveShadow=!k;group.add(batch);
  }
}

function landmarks(world,{put,box,beam,disc,bulb,drum,cone,marble,pyramid,wheel,club}) {
  for(const side of [-1,1]) {
    const x=side*8.46, z=8.15;
    box(x,.02,z,4.14,.11,1.455,dark[world]);
    box(x,.11,z,4.04,.134,1.325,club.trim);
    if(world===0) {
      // White watermills and their tiled outbuildings.
      const ax=x-side*.55,oak=0x9d5130,roof=0xd94e36;
      box(ax,.624,z,1.29,.94,1.03,0xffebb2);
      for(let j=0;j<2;j++) {
        const d=j?1:-1;
        box(ax,.685,z+d*.52,1.37,.136,.081,oak);
        box(ax,.68,z+d*.53,.294,.306,.093,shell);
        box(ax,1.18,z+d*.312,1.55,.18,.842,roof,0,0,d*.6);
      }
      beam(ax,1.46,z,1.51,.1,.156,0xffb863);
      const wx=ax+.385*side;
      put(wheel,wx,.81,z+.649,1.36,1.36,1.36,oak,0,0,-.17);
      for(let i=0;i<4;i++)beam(wx,.81,z+.677,1.38,.074,.09,gold,0,i*tau/8+.17);
      bulb(wx,.81,z+.712,.232,roof);
      for (let k=0;k<2;k++){
        const tx=x+side*(.646+k*.755);
        disc(tx,.43,z,.2,.61,oak);
        put(marble,tx,.817-k*.13,z,.965-k*.22,.878-k*.19,1,0x498c52);
        put(marble,tx+.09,1.024-k*.146,z,.759-k*.19,.641,.759,0x86c35a);
      }
    } else if(world===1) {
      // Copper step pyramids and a turquoise oasis obelisk.
      for(let k=0;k<2;k++){
        const tx=x+side*(-.15-1.11*k);
        for(let l=0;l<4;l++){
          const w=(1.34-l*.213)*(1-k*.26);
          box(tx,.257+.155*l,z,w,.16,w,l%2?0xe5a25c:0xffcd74);
          beam(tx,.281+.155*l,z+w*.5,.23,.17,.062,0xb05a3c);
        }
        put(pyramid,tx,.988,z,.546,.4,.546,pale,Math.PI*.25);
      }
      box(x+side*1.23,.56,z,.69,.8,.69,pale);
      box(x+side*1.23,1,z,.8,.167,.8,gold);
      put(pyramid,x+side*1.23,1.32,z,.81,.56,.81,club.trim,Math.PI*.25);
      box(x+side*1.23,.57,z+.35,.366,.366,.04,club.trim,0,.785);
    } else if(world===2) {
      // A tiny snow village in the winter league.
      const tx=x-side*.126;
      box(tx,.62,z,1.39,.891,1,0xa65847);
      for(const d of [-1,1]){
        box(tx+.335*d,.69,z+.513,.362,.412,.08,pale);
        beam(tx+.335*d,.69,z+.591,.048,.43,.075,0xb77046);
        box(tx+.387*d,1.207,z,1.126,.21,1.33,0xebfcff,0,-d*.61);
        for(let i=0;i<3;i++){
          const y=.43+.292*i, r=(1.08-i*.18)*(d>0?1:.82);
          put(cone,tx+d*1.407,y,z,r,.89,r,0x245768);
          put(cone,tx+d*1.407,y+.136,z,r*.834,.735,r*.834,0xeaf9ff);
        }
      }
      box(tx+.643,1.455,z-.264,.22,.59,.22,0x4c5569);
    } else {
      // Twin smelters, a glowing crucible and a chain of transfer pipes.
      for(let k=0;k<2;k++){
        const px=x+side*(1.281-k*.676);
        disc(px,.46,z,.716,.67,shell);
        for(let j=0;j<4;j++)disc(px,.88+j*.207-k*.081,z,.57-.036*j,.22,j%2?0x9b443c:0xda784e);
        disc(px,1.627-k*.08,z,.54,.106,steel);
        bulb(px,1.686-k*.08,z,.393,0xffbd36);
      }
      const tx=x-side*.638;
      put(drum,tx,.456,z,1.149,.57,1.149,shell);
      put(wheel,tx,.753,z,1.18,1.18,1.18,gold,0,0,Math.PI/2);
      disc(tx,.78,z,.982,.071,0xf5471d);
      for(let i=0;i<5;i++){
        const a=i/5*tau;
        bulb(tx+.286*Math.sin(a),.857,z+.284*Math.cos(a),.17+i*.041,i%2?0xffba24:0xff7526);
      }
      for(const d of [-1,1])put(drum,x,.38,z+d*.49,.14,3.54,.14,0xe3954a,0,Math.PI/2);
    }
  }
}
