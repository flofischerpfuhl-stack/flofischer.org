import * as T from 'three';
import { FieldKit } from './field-kit.js';
import { courtFit } from './sunball-view.js';
import { SIDE, END, BALL } from './sunball-courts.js';
import { KICKS } from './sunball.js';
import { FABRICS, pitchMap, drape } from './sunball-turf.js';

const TAU=Math.PI*2;
const MINT=0x5fffd1,ORANGE=0xff7041,GOLD=0xffc448,BLUE=0x183246;
const teamColor=p=>p.team===1?MINT:ORANGE;

function seats(k,world){
  const rail=FABRICS[world].rail;
  k.begin();
  k.put(k.block,0,-.55,0,14.95,.87,20.87,BLUE);
  k.put(k.block,0,-.27,0,14.97,.086,20.89,GOLD);
  for(const side of [-1,1]){
    k.put(k.block,side*(SIDE+.34),.018,0,.68,.39,19.37,rail);
    k.put(k.light,side*(SIDE+.04),.21,0,.08,.056,18.86,0xfde49e);
    k.put(k.light,side*(SIDE+.6),.21,0,.057,.056,19.5,GOLD);
    for(let i=0;i<32;i++){
      const along=(i-15.5)*.57;
      k.put(k.block,side*(SIDE+.315),.196,along,.41,.13,.5,i%4?BLUE:0xbe8e40);
      if(i%4===0)k.put(k.light,side*(SIDE+.315),.285,along,.16,.047,.16,0xffdb84,.785);
    }
    for(const half of [-1,1]){
      const x=side*8.01,z=half*5.58,c=half>0?MINT:ORANGE;
      k.put(k.block,x,-.45,z,1.96,.97,6.54,rail);
      k.put(k.block,x+.34*side,.06,z,1.1,.55,6.5,BLUE);
      k.put(k.light,x+.79*side,.35,z,.085,.12,6.54,c);
      for(let j=0;j<7;j++){
        const along=z+(j-3)*.86;
        k.put(k.block,x-side*.38,.134,along,.61,.22,.71,j%2?rail:BLUE);
        k.put(k.block,x+side*.31,.42,along,.63,.24,.71,j%2?BLUE:rail);
        // Two tiers of fans, scarves and little pennants. All pieces are
        // part of the three static rail batches, even during a goal.
        for(let tier=0;tier<2;tier++){
          const n=j+tier*11+world+(half===side?3:0);
          const u=x+side*(tier?.31:-.38),h=tier?.54:.245;
          const fur=[0xffd08b,0x985442,0xbeded9,0xceb6fa,0xd18d59][n%5];
          k.put(k.block,u,h+.19,along,.42,.38,.48,n%3?c:0xffe7a9);
          k.put(k.round,u,h+.485,along,.48,.31,.48,fur);
          k.put(k.light,u-side*.13,h+.35,along,.3,.11,.52,c);
          if(n%3){
            for(const ear of [-1,1])k.put(k.block,u+.052*side,h+.667,along+ear*.164,.16,.154,.14,fur,0,0,.24*ear);
          }else{
            k.put(k.round,u,h+.658,along,.518,.12,.518,rail);
            k.put(k.light,u-side*.195,h+.614,along,.34,.05,.403,GOLD);
          }
          if(tier&&n%2){
            k.put(k.light,u+.27*side,h+.57,along-.29,.039,.99,.039,0xf5c574);
            k.put(k.light,u+.27*side,h+.963,along-.087,.05,.263,.424,c);
          }
        }
      }
      for(const post of [-1,1]){
        const end=z+post*3.13;
        k.put(k.round,x+.64*side,1.13,end,.133,2.01,.133,0xd18c35);
        k.put(k.block,x+.64*side,2.14,end,.26,.26,.26,GOLD,0,.78);
        k.put(k.block,x+.87*side,1.72,end,.6,.068,1.01,c,0,side*.54);
        for(let l=-1;l<=1;l++)k.put(k.light,x+.87*side,1.785,end+.249*l,.59,.056,.116,0xfff0b5,0,side*.54);
      }
    }
    const y=side*10.48,c=side>0?MINT:ORANGE;
    k.put(k.block,0,-.28,y,14.68,.67,.61,rail);
    k.put(k.light,0,.095,y,13.89,.063,.17,c);
    for(const sign of [-1,1]){
      const x=sign*6.92;
      k.put(k.round,x,.08,y-side*.56,1.13,.77,1.13,0x95602c);
      k.put(k.round,x,.533,y-side*.56,.93,.144,.93,BLUE);
      for(let n=0;n<6;n++){
        const a=n*TAU/6;
        k.put(k.light,x+.31*Math.cos(a),.658,y-side*.56+.31*Math.sin(a),.14,.11,.14,c,a);
      }
      k.put(k.block,x,.73,y-side*.56,.34,.34,.34,0xffd66a,.76,.71);
    }
  }
  k.end();
}

function goal(k,g,team){
  const field=g.field,x=field.goal(team),half=field.net.width*.5;
  const z=-team*END,d=-team*.85;
  const c=team===1?ORANGE:MINT;
  const bright=g.ready&&g.scorer===team?0xffeb88:c;
  for(const sign of [-1,1]){
    const post=x+sign*half;
    k.put(k.round,post,.6,z,.186,1.31,.186,0xfff4c8);
    k.put(k.round,post,1.27,z,.289,.148,.289,bright);
    k.put(k.light,post,.594,z,.195,.38,.195,bright);
    k.beam(post,1.16,z,post,.138,z+d,.069,c);
    const edge=x+sign*half;
    const w=SIDE-sign*edge;
    if(w>.03){
      k.put(k.block,edge+sign*w*.5,.087,z-team*.26,w,.42,.49,BLUE);
      k.put(k.light,edge+sign*w*.5,.324,z-team*.18,w,.065,.17,c);
    }
  }
  // The net slopes away from the mouth, with the ball visible through it.
  k.beam(x-half,.96,z+d,x+half,.96,z+d,.126,c);
  k.beam(x-half,.07,z,x+half,.07,z,.087,bright);
  for(let i=0;i<=12;i++){
    const u=x-half+2*half*i/12;
    k.beam(u,.07,z+d,u,.97,z+d,.033,0xdbcac0);
    k.beam(u,.97,z+d,u,1.18,z,.027,0xffead1);
  }
  k.beam(x-half,.49,z+d,x+half,.49,z+d,.036,0xe6d7ce);
}

function fixture(k,decals,o,t){
  const {x,y:z,r}=o;
  if(o.kind==='post'){
    if(o.rate)k.beam(o.x0-o.dx,.054,o.y0-o.dy,o.x0+o.dx,.054,o.y0+o.dy,.14,BLUE);
    k.put(k.round,x,.133,z,r*2,.24,r*2,0x362a42);
    k.put(k.round,x,.336,z,r*1.94,.27,r*1.94,0x985230);
    k.put(k.round,x,.53,z,r*1.74,.146,r*1.74,0xffc660);
    k.put(k.round,x,.635,z,r*1.48,.094,r*1.48,0x273046);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+(o.rate?t:0);
      k.put(k.light,x+.48*r*Math.cos(a),.705,z+.48*r*Math.sin(a),.19,.06,.113,o.rate?0xff7442:0xffe381,-a);
    }
    return;
  }
  const portal=o.kind==='portal',sun=o.kind==='sun',bell=o.kind==='bell',ice=o.kind==='ice';
  const c=portal?0xc386ff:bell?0xff4626:sun?0xffda49:ice?0x98e7ff:0x9fe5f6;
  const lit=!(o.next>t);
  decals.add(x,z,r*2,r*2,0,c,lit?bell?.52+.46*o.heat:ice?.53:.75:.23,bell?o.heat:1,.056);
  if(!lit)return;
  if(o.kind==='wind'){
    const a=Math.atan2(o.dy,o.dx);
    for(let i=0;i<3;i++){
      const d=(i+1.6*t)%3-1.42;
      const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      for(const m of [-1,1])k.beam(u,.083,v,u-.34*Math.cos(a)+m*.42*Math.sin(a),.083,v-.34*Math.sin(a)-m*.42*Math.cos(a),.075,c);
    }
  }else if(ice){
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      k.beam(x,.083,z,x+.65*r*Math.cos(a),.083,z+.65*r*Math.sin(a),.051,0xebfeff);
    }
  }else if(bell){
    if(o.after)decals.add(x,z,r*(2.64-o.after),r*(2.64-o.after),0,0xffb84f,o.after,1,.082);
    k.put(k.round,x,.106,z,.58,.13,.58,0xff6339);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,rad=r*(1-.65*o.heat);
      k.put(k.light,x+rad*Math.cos(a),.16,z+rad*Math.sin(a),.14,.117,.26,i/8<o.heat?0xffeda4:c,-a);
    }
  }else{
    for(let i=0;i<8;i++){
      const a=i*TAU/8+t*(portal?2:.87),r0=sun?.62:.788;
      k.put(k.light,x+r0*Math.cos(a),.135,z+r0*Math.sin(a),sun?.24:.126,.089,sun?.087:.33,c,-a);
    }
    if(sun)k.put(k.block,x,.54+.079*Math.cos(t*3),z,.63,.63,.63,GOLD,t*2,.775);
    else k.put(k.round,x,.071,z,1.065,.044,1.065,0x644d94);
  }
}

function sunGlobe(){
  const g=new T.IcosahedronGeometry(BALL,1),p=g.attributes.position;
  const colors=[],v=new T.Color();
  // Each base triangle contains four smaller panels. Dark leather
  // between the golden panels makes the spin visible on a small screen.
  for(let i=0;i<p.count/3;i++){
    v.set(i%4===3?0x753923:i%3===0?0xffffca:0xffbe29);
    for(let n=0;n<3;n++)colors.push(v.r,v.g,v.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=new T.MeshPhongMaterial({vertexColors:true,shininess:27,emissive:0x522809,flatShading:true});
  const ball=new T.Mesh(g,m);
  ball.name='Sunball';return ball;
}

function sheet(group,width,depth,y,map,lit){
  const g=new T.PlaneGeometry(width,depth).rotateX(-Math.PI/2);
  const m=lit?new T.MeshLambertMaterial({map}):new T.MeshBasicMaterial({map,toneMapped:false});
  const mesh=new T.Mesh(g,m);
  mesh.position.y=y;mesh.receiveShadow=lit;
  group.add(mesh);
  return mesh;
}

export function sunStadium(world){
  const group=new T.Group();
  group.name='Sunball stadium';
  const rim=new FieldKit(group,336);
  seats(rim,world);
  const terrain=sheet(group,SIDE*2,END*2,-.015,pitchMap(world),true);
  const cloth=sheet(group,98,98,-1.34,drape(world),false);
  const ball=sunGlobe();group.add(ball);

  return {
    group,terrain,
    update(camera,frustum,vp){
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp);
    },
    draw(k,decals,s,view){
      const m=s.match,b=m.ball,t=view.reduced?0:m.clock;
      k.begin();decals.begin();
      goal(k,m,1);goal(k,m,-1);
      for(const o of m.field.marks)fixture(k,decals,o,m.clock);
      for(const p of m.players){
        const c=teamColor(p);
        const n=p===m.captain?.95:.76;
        decals.add(p.x,p.y,n*2,n*2,0,c,.98,1,.082);
        if(p.stun)for(let i=0;i<3;i++){
          const a=t*7+i*TAU/3;
          k.put(k.light,p.x+.43*Math.cos(a),1.5,p.y+.43*Math.sin(a),.145,.145,.145,0xffd770,a,.785);
        }
        if(p.rush)k.beam(p.x-p.dx*1.52,.118,p.y-p.dy*1.52,p.x,.118,p.y,.16,c);
      }
      ball.position.set(b.x,b.h,b.y);
      ball.rotation.set(b.spin*.71,t,b.spin*.57);
      ball.material.emissive.set(b.power?KICKS[b.power].color:0x532e09);
      const flash=b.power?KICKS[b.power].color:0xffcb43;
      if(!view.reduced)for(let i=1;i<m.trail.length;i++){
        const a=m.trail[i-1],z=m.trail[i];
        k.beam(a.x,a.h,a.y,z.x,z.h,z.y,.019*i,flash);
      }
      if(m.ready&&!view.reduced){
        const progress=1-m.ready/1.38;
        for(let i=0;i<64;i++){
          const a=TAU*i/64,d=progress*(2+i%6);
          const y=.32+progress*(4+i%5)-8*progress*progress;
          if(y>0)k.put(k.light,b.x+d*Math.cos(a),y,b.y+d*Math.sin(a),.112,.205,.048,
            i%3?(m.scorer===1?MINT:ORANGE):GOLD,i+progress*5,a+progress*7);
        }
      }
      decals.end();k.end();
    },
    dispose(){
      group.removeFromParent();rim.dispose();
      for(const o of [ball,terrain,cloth]){
        o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
      }
    },
  };
}

/** A pitched camera high enough to see both goal lines. The offset
 * reserves screen space only, so the exact same world can turn in play. */
export function stadiumCamera(camera,match,w,h){
  const {sideways,cx,cy,k}=courtFit(w,h);
  match.sideways=sideways;
  const d=42,lean=.30,across=sideways?1:0;
  const half=sideways?SIDE:END;
  const distance=d-half*Math.sin(lean)-1.2;
  camera.fov=Math.atan(h/(2*k*distance))*360/Math.PI;
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  const p=camera.projectionMatrix;
  p.elements[8]=1-2*cx/w;
  p.elements[9]=2*cy/h-1;
  camera.projectionMatrixInverse.copy(p).invert();
  camera.position.set(across*Math.sin(lean)*d,Math.cos(lean)*d,(1-across)*Math.sin(lean)*d);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
}
