import { W, H, T } from './tanks-levels.js';
import { BELTS } from './tanks-trickshot-levels.js';

const METAL = 0x294158, RIM = 0x61768e, GOLD = 0xf2a525, CREAM = 0xfff0bb,
  FIRE = 0xe94232, TEAL = 0x13ba9a, ICE = 0x8deeff, SKY = 0x348afc, PLUM = 0x9951cc;
const PI = Math.PI;
function disk(k,x,z,y,d,h,color) { k.put(k.round,x,y,z,d,h,d,color); }
function arc(k,x,z,y,r,n,col,shift = 0, progress = 1) {
  const size = r * 2 * PI / n;
  for (let i=0; i<n; i++) {
    const a = i * 2 * PI / n + shift;
    k.put(k.light,x+Math.sin(a)*r,y,z+Math.cos(a)*r,size*.88,.04,.074,i/n < progress ? col : RIM,a);
  }
}
function station(k, x, z, p, s, q, time) {
  const pieces = s.cup;
  const b = k.block, l = k.light;
  const flash = s.t - p.hit < .18;
  const bob = Math.sin(time*3+z) * .059;
  switch (p.kind) {
    case 'portal': {
      disk(k,x,z,.045,1.19,.09,PLUM);
      disk(k,x,z,.093,.88,.04,METAL);
      arc(k,x,z,.119,.51,14,flash ? 0xffffff : 0xf2a2ff,.8*time);
      arc(k,x,z,.144,.295,8,0xc17aff,-time);
      for (let i=0;i<5;i++) {
        const a = time*2.6 + i*PI*.4, r = .34 + .09*Math.sin(time+i);
        k.put(l,x+Math.cos(a)*r,.319+.17*Math.sin(a),z+Math.sin(a)*r,.074,.11,.08,0xffcfef,a,i);
      }
      break;
    }
    case 'slash': case 'backslash': {
      const a = p.kind === 'slash' ? PI/4 : -PI/4;
      k.put(b,x,.131,z,1.34,.26,.23,METAL,a);
      k.put(b,x,.28,z,1.36,.19,.15,0x93d9ed,a);
      k.put(l,x,.395,z,1.02,.04,.079,flash ? 0xffb521 : 0xe2fcff,a);
      for (const i of [-1,1]) disk(k,x+i*.424,z-i*Math.sin(a)*.599,.229,.216,.46,GOLD);
      break;
    }
    case 'drum': {
      disk(k,x,z,.38,.641,.76,FIRE);
      for (const y of [.107,.552]) disk(k,x,z,y,.69,.083,METAL);
      disk(k,x,z,.789,.688,.096,p.fuse != null ? CREAM : GOLD);
      disk(k,x,z,.854,.537,.064,FIRE);
      k.put(l,x,.901,z,.206,.041,.206,0xffe6a1,.78);
      if (p.fuse != null) arc(k,x,z,.039,2.1,18,0xff5746,time*.69);
      break;
    }
    case 'bell': case 'bank': case 'switch': case 'star': {
      const bell = p.kind === 'bell', lit = !bell || Number(p.key) === pieces.count+1;
      const tint = !lit ? RIM : p.kind === 'bank' ? SKY : p.kind === 'star' ? GOLD : bell ? TEAL : GOLD;
      disk(k,x,z,.105,.94,.21,METAL);
      disk(k,x,z,.24,.822,.19,tint);
      disk(k,x,z,.357,.679,.069,CREAM);
      disk(k,x,z,.424,.539,.12,tint);
      if (!bell && p.kind !== 'star') {
        k.put(b,x,.48,z,.23,.078,.23,METAL,PI/4);
        k.put(l,x,.536,z,.126,.038,.126,0xfff9d5,PI/4);
      }
      if (lit) arc(k,x,z,.044,.568,8,flash ? 0xff5858 : p.kind === 'bank' ? ICE : 0xffe799,time*.38);
      break;
    }
    case 'emitter': {
      disk(k,x,z,.146,.946,.29,METAL);
      const a = Math.atan2(s.player.x-p.x,s.player.y-p.y);
      k.put(b,x,.407,z,.67,.316,.67,FIRE,a);
      k.put(l,x,.602,z,.294,.122,.294,flash ? 0xffffff : 0xff9a5c,a);
      k.put(b,x+Math.sin(a)*.39,.417,z+Math.cos(a)*.39,.32,.222,.381,METAL,a);
      k.put(l,x+Math.sin(a)*.536,.417,z+Math.cos(a)*.536,.242,.161,.143,0xff6262,a);
      break;
    }
    case 'flag': {
      disk(k,x,z,.11,.61,.22,TEAL);
      k.put(b,x-.22,.68,z,.068,1.33,.068,METAL);
      k.put(l,x-.22,1.39,z,.13,.14,.13,CREAM,PI/4,PI/4);
      for (let i=0;i<4;i++) {
        const angle = Math.sin(time*3+i*.55)*.34;
        k.put(b,x-.145+i*.18,1.119,z+Math.sin(angle)*.163,.202,.405,.071,i%2 ? 0xffc124 : CREAM,angle);
      }
      arc(k,x,z,.075,.547,9,0xffda73,-time*.4);
      break;
    }
    case 'shield': case 'clock': case 'drill': {
      const tint = p.kind === 'shield' ? SKY : p.kind === 'clock' ? GOLD : TEAL;
      disk(k,x,z,.067,.91,.134,METAL);
      k.put(b,x,.385+bob,z,.684,.388,.684,tint,time*.65);
      k.put(b,x,.495+bob,z,.715,.073,.715,CREAM,time*.65);
      break;
    }
    case 'hill':
      arc(k,x,z,.047,1.95,32,pieces.contested ? 0xff514d : pieces.claiming ? 0x56ffc3 : 0xffdc64);
      arc(k,x,z,.045,1.73,36,0xffe68c,PI,pieces.count/pieces.total);
      break;
    case 'belt': {
      const [dx,dz] = BELTS[p.key], a = Math.atan2(dx, dz);
      k.put(b,x,.016,z,1,.04,1,METAL,a);
      for (const side of [-1,1]) {
        k.put(b,x+.431*dz*side,.052,z-.431*dx*side,.115,.07,.987,RIM,a);
        for (let i=0;i<2;i++) {
          const d = -.36 + i*.429 + ((time*1.63)%.42);
          k.put(l,x+dx*d+dz*side*.154,.05,z+dz*d-dx*side*.154,.379,.029,.087,ICE,a+side*.61);
        }
      }
      break;
    }
    case 'bridge':
      for (const i of [-1,1]) k.put(l,x+i*.398,.05,z,.056,.04,.57,0xffc847);
      break;
    case 'door': case 'vault': case 'shutter': {
      const high = q === T.WALL;
      const tint = p.kind === 'door' ? GOLD : p.kind === 'vault' ? SKY : TEAL;
      if (high) {
        k.put(b,x,.588,z,.986,1.176,.986,METAL);
        k.put(b,x,.684,z,1.001,.713,1.001,tint);
        k.put(b,x,.685,z,1.02,.244,1.02,METAL);
      }
      const y = high ? 1.219 : .037;
      k.put(b,x,y,z,.975,.122,.942,tint);
      for (let i=-1;i<2;i++) k.put(b,x+i*.26,y+.074,z,.137,.04,.65,METAL,.32);
      for (const i of [-1,1]) k.put(l,x,y+.094,z+i*.391,.75,.029,.042,
        p.kind === 'shutter' && pieces.nextDoor - s.t < .8 ? 0xff5d42 : CREAM);
      break;
    }
  }
}

export function paintTricks(k, s, view) {
  k.begin();
  const t = view.reduced ? 0 : s.t, c = s.cup;
  if (c) {
    for (const p of c.pieces) {
      const x = p.x-W/2, z = p.y-H/2;
      if (p.used) {
        if (p.kind === 'bridge') {
          for (let i=-1;i<2;i++) k.put(k.block,x,.05,z+i*.32,.968,.09,.296,i ? 0xd8873e : GOLD);
        } else if (p.kind === 'door' || p.kind === 'vault') k.put(k.light,x,.03,z,.823,.029,.108,0xb5ffa3);
      } else station(k,x,z,p,s,s.grid[p.cell],t);
    }
    if ((c.shield || c.protect > 0) && s.player.alive) {
      arc(k,s.player.x-W/2,s.player.y-H/2,.12,.721,13,c.protect>0 ? 0xffffff : ICE,t*1.3);
      if (c.shield > 1) arc(k,s.player.x-W/2,s.player.y-H/2,.103,.837,16,ICE,-t*1.8);
    }
  }
  k.end();
}
