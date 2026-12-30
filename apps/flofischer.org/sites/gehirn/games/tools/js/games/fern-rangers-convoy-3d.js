/**
 * Miniatures for the rolling workshop. The road uses -Z as forward. Wheels,
 * light strips, cannons, shackles and the machine bodies share three draws.
 */
import { MODULES } from './fern-rangers-routes.js';
import { BOTS,wingPosition } from './fern-rangers-workshop.js';

const TYRE = 0x182338, STEEL = 0x415978, BONE = 0xfff2d4, HONEY = 0xffb324,
  SEA = 0x0fa699, SKY = 0x77edff, SCARLET = 0xe03940, MINT = 0x83ffca;
const PI = Math.PI, SIDES = [-1, 1];

function truck(k, s, x, z, stage, body, enemy = false, heavy = false) {
  const b = k.block, c = k.round, l = k.light, rig = s.convoy;
  const a = stage === 3 ? .71 : stage === 2 ? .59 : .48;
  const h = .46 + .015 * Math.sin(s.pos * 4 + x);
  const gold = !enemy && rig.boost > 0;
  const light = enemy ? 0xff5948 : gold ? 0xffffff : SKY;
  const face = enemy ? 1 : -1;
  k.put(b, x, h - .18, z, a * 1.77, .23, 1.29, TYRE);
  k.put(b, x, h, z, a * 2, .32, 1.37, body);
  k.put(b, x, h - .07, z - face * .68, a * 1.79, .13, .14, BONE);
  k.put(b, x, h + .19, z + face * .26, a * 1.42, .27, .61, BONE);
  k.put(b, x, h + .21, z + face * .26, a * 1.44, .15, .66, TYRE);
  k.put(b, x, h + .32, z + face * .23, a * 1.59, .08, .68, body);
  for (const i of SIDES) {
    for (let j = -1; j <= 1; j += stage === 3 ? 1 : 2) {
      const wheel = z + j * .46;
      k.put(c, x + a * i, .25, wheel, .49, .21, .49, TYRE, 0, PI/2);
      k.put(c, x + (a + .11) * i, .25, wheel, .31, .035, .31, STEEL, 0, PI/2);
      k.put(l, x + (a + .133) * i, .25, wheel, .03, .17, .044, HONEY, 0, 0, -s.pos * 4);
    }
    k.put(l, x + i * a * .65, h + .01, z + face * .69, .16, .08, .06, light);
    k.put(l, x + i * a * .53, h, z - face * .706, .17, .07, .08, gold ? 0xfffe9b : 0xff5334);
    k.put(b, x + i * a * .79, h + .16, z - face * .22, .15, .22, .65, TYRE);
    if (gold) {
      const flame = .41 + .18 * Math.sin(s.t * 37 + i);
      k.put(l, x + i * a * .53, h, z + .7 + flame * .5, .091, .065, flame, HONEY);
      k.put(l, x + i * a * .78, .075, z + .91, .04, .02, 1 + flame, MINT);
    }
  }
  if (enemy && !heavy) {
    const y = h + .34;
    k.put(b, x, y, z - .3, a * 1.52, .47, .58, HONEY);
    for (const i of SIDES) k.put(b, x + i * a * .47, y, z - .3, .08, .51, .62, BONE);
    return;
  }
  const fire = enemy ? 0 : Math.max(0, rig.timer - (gold ? .085 : .19)) * 1.35;
  const y = h + .47, barrel = z + face * (.46 - fire);
  k.put(c, x, y - .12, z - face * .05, a * 1.28, .25, a * 1.28, STEEL);
  k.put(b, x, y, z - face * .05, a, .29, .47, body);
  k.put(b, x, y + .14, z - face * .05, .13, .028, .46, BONE);
  k.put(c, x, y, barrel, .17, .91, .17, TYRE, 0, 0, PI/2);
  k.put(c, x, y, barrel + face * .42, .24, .26, .24, gold ? HONEY : STEEL, 0, 0, PI/2);
  k.put(l, x, y, barrel + face * .56, .13, .13, .028, light);
  if (enemy) return;
  const m = rig.modules;
  if (m.M) {
    k.put(l, x, h + .19, z + .392, .25, .075, .05, MINT);
    k.put(l, x, h + .19, z + .392, .075, .23, .05, MINT);
  }
  if (m.R) {
    k.put(b, x, .32, z - .77, 2 * a + .2, .4, .13, HONEY);
    for (let i = -2; i <= 2; i++) k.put(b, x + a * i * .38, .32, z - .845, .1, .38, .026, TYRE, 0, -.38);
  }
  for (const i of SIDES) {
    const bx = x + i * a * .79;
    if (m.S || stage >= 2) {
      const tint = i > 0 ? (m.I ? SKY : MINT) : (m.F ? 0xff8d48 : HONEY);
      k.put(b, bx, h + .35, z - .19, .23, .27, .46, body);
      k.put(c, bx, h + .37, z - .53, .16, .48, .16, TYRE, 0, 0, PI/2);
      k.put(l, bx, h + .37, z - .754, .17, .17, .095, tint);
    }
    if (m.A || m.V) {
      k.put(c, bx, h + .39, z + .49, .072, .67, .072, STEEL);
      k.put(l, bx, h + .73, z + .49, .107, .115, .107, m.A ? 0xe3abff : MINT);
    }
  }
}

// A decal sits just above the road. It indicates the actual scoring lane.
function crossing(k, t, z, rig) {
  const bridge = t.item === 'gap';
  for (const side of SIDES) {
    const x = t.x * side, gold = side > 0;
    const accent = !gold ? MINT : !bridge || rig.planks >= 2 ? 0xffdf5c : 0xff615b;
    k.put(k.block, x, .008, z, 2.92, .026, 3.65, gold ? 0x3e3030 : 0x155455);
    if (gold && bridge) {
      for (let j = 0; j < 8; j++) {
        const d = z + 1.51 - .43 * j;
        if (j < rig.planks * 4) k.put(k.block, x, .063, d, 2.85, .11, .38, j % 2 ? 0xf6af45 : 0xffd26e);
        else k.put(k.light, x, .04, d, 2.43, .018, .046, 0x8e6150);
      }
    }
    for (const i of SIDES) {
      k.put(k.light, x + i * 1.35, .117, z, .055, .025, 3.55, accent);
      k.put(k.block, x + i * 1.34, .41, z + 1.67, .1, .85, .13, STEEL);
      k.put(k.light, x + i * 1.34, .83, z + 1.67, .14, .2, .17, accent);
      for (let j = -1; j <= 1; j++)
        k.put(k.light, x + i * .39, .142, z + j * .97, .94, .03, .12, accent, -i * .53);
    }
  }
}

function strongbox(k, x, z, body, glow, y = .5) {
  k.put(k.block, x, y, z, .91, .85, .76, body);
  k.put(k.block, x, y + .28, z, .97, .25, .8, BONE);
  k.put(k.block, x, y, z + .35, .83, .67, .107, TYRE);
  for (const i of SIDES) k.put(k.block, x + .32 * i, y, z, .08, .93, .85, STEEL);
  k.put(k.round, x, y, z + .429, .42, .1, .42, body, 0, 0, PI/2);
  k.put(k.light, x, y, z + .493, .141, .141, .041, glow, 0, PI/4);
}

function freight(k, s, t, z) {
  const b = k.block, c = k.round, l = k.light, x = t.x;
  const bob = .059 * Math.sin(s.t * 4 + t.d);
  const flash = t.hitAt !== undefined && s.t - t.hitAt < .068;
  switch (t.item) {
    case 'deal': case 'gap': crossing(k, t, z, s.convoy); break;
    case 'wall': {
      const high = t.cost > .7;
      k.put(b, x, .71, z, 1.916, 1.41, .61, TYRE);
      const n = Math.ceil(5 * t.hp / t.maxHp);
      for (let i = 0; i < 5; i++)
        k.put(b, x, .21 + i * .257, z + .302, 1.74, .226, .13, i < n ? flash ? BONE : high ? 0xe58927 : 0x5185b4 : STEEL);
      for (const i of SIDES) k.put(b, x + .861 * i, .75, z, .13, 1.53, .92, STEEL);
      k.put(b, x, 1.41, z, 1.94, .17, .72, HONEY);
      for (let i = -3; i <= 3; i++) k.put(b, x + .254 * i, 1.4, z + .36, .116, .165, .042, TYRE, 0, -.45);
      break;
    }
    case 'plank': {
      const y = .48 + bob;
      for (let i = -1; i < 2; i++) k.put(b, x, y + i * .17, z, 1.09, .156, .49, i ? 0xd97a31 : HONEY, .22);
      for (const i of SIDES) k.put(b, x + i * .31, y, z - i * .069, .081, .57, .54, BONE, .22);
      k.put(l, x, .128, z, .76, .027, .76, 0xffd24e, PI/4);
      break;
    }
    case 'prism': {
      const y = .72 + bob;
      k.put(c, x, .11, z, 1.29, .21, 1.29, STEEL);
      k.put(b, x, y, z, .848, .848, .39, 0x0fbfce, .2 * Math.sin(s.t * 2), PI/4);
      k.put(l, x, y, z + .228, .42, .42, .057, MINT, 0, PI/4);
      for (let i = -1; i < 2; i++) k.beam(x,.66,z,x+i*1.14,.66,z-1.6,.049,MINT);
      break;
    }
    case 'fuel': {
      k.put(c, x, .52, z, .78, .97, .78, flash ? BONE : SCARLET);
      for (const i of SIDES) k.put(c, x, .52 + .31 * i, z, .84, .1, .84, TYRE);
      k.put(c, x + .19, 1.025, z, .23, .095, .23, STEEL);
      k.put(l, x, .52, z + .39, .31, .31, .042, t.fuse != null ? 0xffffff : HONEY, 0, PI/4);
      break;
    }
    case 'relay': case 'coil': {
      const coil = t.item === 'coil', y = coil ? 1.54 + bob : .73;
      if (coil) k.beam(x,y,z,s.boss.x,1.3,s.pos - s.boss.d,.058,SKY);
      else {
        k.put(c, x, .09, z, 1.27, .18, 1.27, STEEL);
        if (t.laser?.alive) k.beam(x,.16,z,(t.laser.x0 + t.laser.x1) * .5,.16,s.pos - t.laser.d,.058,SKY);
      }
      k.put(c, x, y, z, .59, 1.03, .59, flash ? 0xffffff : 0x319dd1);
      for (let i = -2; i <= 2; i++) k.put(c, x, y + i * .23, z, .83, .123, .83, i % 2 ? BONE : TYRE);
      k.put(l, x, y, z, .57, .86, .57, SKY, s.t * 2);
      break;
    }
    case 'safe': strongbox(k, x, z, flash ? BONE : HONEY, 0xffef91); break;
    case 'engine': strongbox(k, x, z, flash ? BONE : SEA, MINT); break;
    case 'locomotive': case 'escort': case 'raider': case 'coach': {
      const leader = t.item === 'locomotive', escort = t.item === 'escort';
      const tint = t.item === 'coach' ? SEA : t.item === 'raider' ? 0xbf3e89 : SCARLET;
      truck(k, s, x, z, leader ? 3 : escort ? 1 : 2, flash ? BONE : tint, true, leader || escort);
      const stop = s.convoy.stops[t.stop];
      if (leader && stop.objects.some(o => o.item === 'escort' && o.alive)) {
        for (const i of SIDES) k.put(b,x+.49*i,.65,z+.88,.98,1.18,.21,STEEL,.26*i);
        k.put(l,x,.68,z+1,.75,.1,.1,SKY);
      }
      break;
    }
  }
}

function outriders(k,s,nose){
  const workshop=s.convoy.workshop;
  if(!workshop.ready)return;
  for(let i=0;i<3;i++){
    const slot=workshop.rack[i];
    if(!slot)continue;
    const x=wingPosition(s,i),z=-nose-.64,y=1.27+.055*Math.sin(s.t*6+i*2.15);
    const link=workshop.link(i);
    if(link){
      const x2=wingPosition(s,i+1);
      const y2=1.27+.055*Math.sin(s.t*6+(i+1)*2.15);
      k.beam(x,y,z,x2,y2,z,.046,link.color);
      const t=(s.t*1.75+i*.5)%1;
      k.put(k.light,x+(x2-x)*t,y+(y2-y)*t,z,.095,.095,.095,BONE,0,PI/4);
    }
    const battery=workshop.rack[i+3];
    const col=BOTS[slot.type].color;
    const level=.81+slot.rank*.17;
    k.put(k.block,x,y,z,.42*level,.29*level,.43*level,TYRE);
    k.put(k.block,x,y+.095,z,.43*level,.16*level,.4*level,col);
    k.put(k.light,x,y-.018,z+.211*level,.24,.046,.039,col);
    k.put(k.round,x,y,z-.21*level,.12,.33,.12,STEEL,0,0,PI/2);
    for(const dir of SIDES) {
      const px=x+dir*level*.285;
      k.put(k.round,px,y,z,.152,.21,.15,STEEL);
      k.put(k.light,px,y+.125,z,.35,.024,.044,SKY,s.t*28*dir);
      k.put(k.light,px,y-.12,z,.086,.073,.08,battery?BOTS[battery.type].color:SKY);
    }
    for(let n=0;n<slot.rank;n++){
      k.put(k.light,x+(n-(slot.rank-1)*.5)*.084,y+.19*level,z,.049,.033,.15,BONE);
    }
    if(s.t-workshop.fired[i]<.095)k.put(k.light,x,y,z-.44,.17,.17,.24,col,0,PI/4);
  }
}

/** The gold dial unbolts a tooth per cleared door. Live locks slide on
 * the rail, exactly at the centres used by the road collision grid. */
function mint(k,s,z) {
  const b=k.block,c=k.round,l=k.light,r=s.rally;
  const height=1.77;
  k.put(b,0,1.66,z-.82,6.6,3.35,1.18,TYRE);
  k.put(b,0,height,z-.6,5.84,3.02,1.02,STEEL);
  for (const sign of SIDES) {
    k.put(b,sign*3.1,1.72,z-.3,.41,3.48,.76,HONEY);
    for(let i=0;i<5;i++) k.put(b,sign*3.1,.29+i*.72,z+.09,.49,.21,.23,BONE);
    k.put(c,sign*3.1,3.65,z-.38,.35,.34,.35,HONEY);
    k.put(l,sign*3.1,3.91,z-.38,.23,.27,.23,r.phase==='offer'?MINT:SCARLET);
  }
  for(const [size,col,d] of [[3.06,HONEY,-.08],[2.76,TYRE,-.01],[2.3,SEA,.04],[2,STEEL,.1]]) {
    k.put(c,0,height,z+d,size,.19,size,col,0,0,PI/2);
  }
  for(let i=0;i<8;i++) {
    const a=PI*i/4+r.opened*PI/4;
    k.put(l,Math.sin(a)*1.27,height+Math.cos(a)*1.27,z+.14,.26,.12,.08,
      i<r.opened ? MINT : HONEY,0,-a);
  }
  k.put(b,0,.92,z+.27,5.96,.28,.25,TYRE);
  k.put(l,0,.92,z+.41,5.69,.048,.03,r.phase==='offer'?MINT:SKY);
  if(r.phase==='fire') for(const t of r.locks) if(t.alive) {
    const flash=s.t-t.hitAt<.082;
    const size=t.r*2;
    k.put(b,t.x,.92,z+.51,size,1.46,.27,HONEY);
    k.put(c,t.x,.95,z+.67,size*.86,.31,size*.86,TYRE,0,0,PI/2);
    k.put(c,t.x,.95,z+.84,size*.7,.15,size*.7,flash?BONE:SCARLET,0,0,PI/2);
    k.put(l,t.x,.97,z+.97,.4,.4,.13,flash?MINT:BONE,0,.785);
    k.put(b,t.x,.83,z+1.04,.12,.31,.06,TYRE);
  }
  if(r.phase==='done' && r.banked)for(let i=0;i<25;i++) {
    const a=i*2.39;
    k.put(c,Math.sin(a)*2.65,.53+Math.abs(Math.cos(i+s.t*3))*1.65,z+1.5+(i%6)*.6,
      .43,.08,.43,HONEY,0,i+s.t*5,s.t*7);
  }
}

function countercharge(k,s) {
  const boss=s.boss;
  if (!boss?.alive || boss.d-s.pos>36) return;
  for(const t of s.convoy.shields) {
    const o=t.discharge, side=t.side, lane=1.86*side;
    if(!o)continue;
    const c=o.phase==='return'?HONEY:SKY;
    if(o.phase!=='return') {
      k.put(k.round,lane,.032,-3.55,1.56,.049,1.56,STEEL);
      k.put(k.round,lane,.071,-3.55,1.27,.045,1.27,SEA);
      for(let j=0;j<3;j++)for(const dir of SIDES) {
        const z=4.7+j*.57+(s.t*2%1)*.52;
        k.put(k.light,lane+dir*.22,.072,-z,.58,.041,.117,c,-dir*.66);
      }
    }
    const a=3.1*s.t;
    k.put(k.light,o.x,o.y,-o.z,.49,.49,.49,c,a,PI/4);
    k.put(k.light,o.x,o.y,-o.z,.34,.34,.85,BONE,a+.38,PI/4,a);
    for(let i=0;i<4;i++){
      const b=a+i*PI*.5;
      k.put(k.block,o.x+.55*Math.cos(b),o.y+.55*Math.sin(b),-o.z,.22,.115,.235,HONEY,a,b+PI/2);
    }
    if(o.phase==='return')k.beam(lane,.55,-3.55,o.x,o.y,-o.z,.091,c);
  }
}

// The scouting party sends a light biplane or a supply airship along
// the left verge. Both aircraft and the rotating propeller join the
// existing three convoy batches. The shadows sit on the road shoulder.
function escort(k,s,post,shadows){
  const age=s.t-post.sent, drop=Math.min(1,age*1.35);
  const x=-3.24,z=-2.7;
  const h=1.94+.08*Math.sin(s.t*3);
  const tip=post.gold?HONEY:BONE;
  shadows?.add(x,z,.65,.025);
  if(post.claimed==='wing'){
    const y=h-.23*(1-drop);
    k.put(k.block,x,y,z,.34,.3,1.31,SCARLET);
    k.put(k.block,x,y+.16,z-.04,.24,.14,.33,STEEL);
    k.put(k.light,x,y+.24,z-.09,.21,.019,.14,SKY);
    for(const dy of [-.11,.27]){
      k.put(k.block,x,y+dy,z-.18,1.86,.074,.39,SCARLET);
      for(const side of SIDES)k.put(k.light,x+.72*side,y+dy+.043,z-.18,.14,.025,.32,tip);
    }
    for(const side of SIDES)k.put(k.block,x+.64*side,y+.065,z-.18,.05,.38,.07,STEEL);
    k.put(k.block,x,y+.04,z+.55,.87,.079,.26,tip);
    k.put(k.block,x,y+.23,z+.52,.075,.36,.19,SCARLET,0,0,-.17);
    k.put(k.block,x,y,z-.68,.073,.86,.05,TYRE,0,18*s.t);
    k.put(k.round,x,y,z-.73,.21,.18,.21,tip,0,0,PI/2);
  }else{
    k.put(k.round,x,h+.19,z,.91,.39,.91,SEA);
    k.put(k.round,x,h+.429,z,.7,.14,.71,tip);
    k.put(k.round,x,h+.535,z,.46,.1,.46,SEA);
    k.put(k.round,x,h-.074,z,.68,.17,.68,tip);
    k.put(k.round,x,h-.24,z,.46,.18,.46,SEA);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      k.put(k.block,x+.428*Math.sin(a),h+.19,z+.428*Math.cos(a),.084,.38,.05,tip,a);
    }
    for(const side of SIDES){
      k.beam(x+side*.21,h-.31,z,x+side*.13,h-.65,z,.031,STEEL);
      k.put(k.block,x+.36*side,h+.11,z,.067,.067,.22,MINT);
    }
    k.put(k.block,x,h-.63,z,.39,.28,.37,0x985032);
    k.put(k.light,x,h-.53,z,.4,.055,.38,MINT);
    if(drop<1){
      const u=drop*drop;
      k.put(k.block,x+(s.px-x)*u,h-.88+(.99-h)*u,z+2*u,.37,.31,.32,HONEY,.32);
      k.put(k.light,x+(s.px-x)*u,h-.707+(.99-h)*u,z+2*u,.12,.02,.31,MINT,.32);
    }
  }
}

const vehicleRow=s=>1.39+Math.min(1.37,s.radius*.55);

/** Expand the leader's projected silhouette to include the active kit.
 * Widths enclose the wheels and antennae, including at the verge. */
export function motorcadeBounds(s,project,bounds){
  const rig=s?.convoy;
  if(!rig||!s.n)return;
  const row=vehicleRow(s);
  function include(x,z,y,r){
    const p=project(x,z,y);
    bounds.top=Math.min(bounds.top,p.y-2);
    bounds.left=Math.min(bounds.left,p.x-p.s*r);
    bounds.right=Math.max(bounds.right,p.x+p.s*r);
  }
  if(rig.level)include(s.px,row+.66,1.25,1.02);
  const bay=rig.workshop;
  if(bay?.ready)for(let i=0;i<3;i++){
    if(bay.rack[i])include(wingPosition(s,i),row+.82,1.62,.55);
  }
}

export function drawMotorcade(k, s, shadows) {
  k.begin();
  const rig = s.convoy;
  if (rig) {
    // Stay on the leading edge, leaving the captain and the road visible.
    const nose=vehicleRow(s);
    if (rig.level && s.n > 0) {
      shadows?.add(s.px,-nose,.79+.09*rig.level,.018);
      truck(k, s, s.px, -nose, rig.level, rig.boost > 0 ? HONEY : SEA);
    }
    if(s.n>0)outriders(k,s,nose);
    if(s.n>0 && rig.outpost?.claimed)escort(k,s,rig.outpost,shadows);
    if(rig.seals)countercharge(k,s);
    if(s.rally && s.goal-s.pos<48) mint(k,s,s.pos-s.goal);
    for (const t of rig.targets) {
      if (t.item==='latch') continue;
      const z = s.pos - t.d;
      if (t.alive && z > -44 && z < 1.5) {
        if (t.cost) shadows?.add(t.x,z,t.item==='wall'?1.1:.76,.017);
        freight(k,s,t,z);
      }
    }
    for (const beam of rig.bolts) {
      const fromTruck = Math.abs(beam.d - s.pos - 1.25) < 1.3;
      k.beam(beam.x, beam.mount!=null?1.27:fromTruck ? .94 : .68, beam.mount!=null?-nose-1:fromTruck ? -nose - .83 : s.pos - beam.d,
        beam.x1, .61, s.pos - beam.d1, beam.size * Math.min(1, (beam.end - s.t) * 13), beam.color);
    }
    for (const gate of s.ents) {
      if (!gate.module || !gate.alive) continue;
      const z = s.pos - gate.d;
      if (z < -34 || z > .18) continue;
      const x = (gate.x0 + gate.x1) * .5, w = gate.x1 - gate.x0;
      const color = MODULES[gate.module].color;
      for (let i = 0; i < (gate.forged ? 3 : 1); i++) {
        for (const j of SIDES) k.put(k.light, x + w * .17 * j, .029, z + 1.1 + i * .42, w * .39, .028, .1, color, -j * .39);
      }
    }
  }
  k.end();
}
