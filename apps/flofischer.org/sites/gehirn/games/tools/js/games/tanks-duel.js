/**
 * Local hot-seat duels use the tournament drive, collision grid and shell
 * simulation. Both people get the full screen and the same controls. There
 * is one move budget and one volley per turn, no running clock while aiming.
 */
import { board } from './tanks-trickshot-levels.js';

export const DUEL = {
  title:'Table duel',label:'1 vs 1',unranked:true,
  choose:async stage=>(await import('./tanks-duel-menu.js')).chooseTable(stage),
  result:s=>s.duel.result,
  help:{
    goal:'Pass the device after each shot. Each player gets five hearts and four tiles of movement per turn.',
    touch:[{g:'stick',b:'Drive',t:'drag on the left'}, {g:'tap',b:'Aim and fire',t:'pull on the right, release to fire. Return to the centre to cancel.'},
      {g:'tap',b:'Ammo',t:'switch between the four shells'}],
    keys:[{k:['W','A','S','D'],b:'Drive',t:'or arrows'}, {k:['Space'],b:'Fire',t:'aim with the mouse and click, or fire along the hull'},
      {k:['E'],b:'Ammo',t:'or right-click. 1–4 select a shell directly.'}, {k:['Enter'],b:'Ready',t:'begin the next turn'}],
    rules:[
      {g:'goal',t:'A hit costs one heart. A bank shot costs two. Mind your own ricochets.'},
      {g:'spark',t:'Each player has one drill round, one spread and one crown. The crown takes three hearts after two banks.'},
      {g:'goal',t:'From turn 19 the first hit wins. Both tanks can go out in the same volley.'},
    ],
  },
};

export const AMMO=[
  {name:'Bank',symbol:'↗',banks:2,angles:[0],text:'2 rebounds'},
  {name:'Drill',symbol:'»',banks:1,angles:[0],text:'Pierces crates'},
  {name:'Fan',symbol:'⋔',banks:1,angles:[-.19,0,.19],text:'3 shells'},
  {name:'Crown',symbol:'♛',banks:4,angles:[0],text:'2 banks deal 3'},
];
export const TEAM=['Mint','Amber'];
export const COLORS=['#76f8cb','#ffbf62'];
export const SPEED=9.6, FUEL=4;
const GOAL=5;

// Each design is rotated 180° for the other seat. Entering either hoop
// preserves the direction of a shot. The lower edge is always passable.
function court(index,name,half) {
  const tiles=half.concat([...half].reverse().map(row=>[...row].reverse().join('').replace('P','r')));
  const result=board(index,name,'duel',0,'',tiles);
  return {...result,index,tiles:tiles.join('')};
}
export const COURTS=[
  court(0,'The crease',[
    '....................',
    '.........#..........',
    '....xx........#.....',
    '..P.....#.....#.....',
    '........#...........',
    '............x.......',
  ]),
  court(1,'Four cushions',[
    '....................',
    '...../.........j....',
    '........xx..........',
    '...P.........o......',
    '......o......o......',
    '......o..#..........',
  ]),
  court(11,'Sand tunnels',[
    '....................',
    '.........#...O......',
    '......x..#..........',
    '...P..x......#......',
    '......x..#...#......',
    '.........#..........',
  ]),
  court(12,'Lost temple',[
    '....................',
    '..P....###......o...',
    '.............j..o...',
    '...#..o.............',
    '...#..o..xxxx.......',
    '.............../....',
  ]),
  court(22,'Mirror lake',[
    '....................',
    '........j...........',
    '...P..~~~~~~~..#....',
    '......~~~~~~~..#....',
    '....#....o..........',
    '....#....o.../......',
  ]),
  court(23,'Under the ice',[
    '....................',
    '.......O...xx.......',
    '...P..#.............',
    '......#...~~~~~~....',
    '..........~~~~~~....',
    '...j......#.........',
  ]),
  court(33,'Glass foundry',[
    '....................',
    '...P...#...O........',
    '.......#.........j..',
    '......x..o..###.....',
    '..../....o..........',
    '......x.............',
  ]),
  court(34,'Pinball palace',[
    '....................',
    '...j....x.......x...',
    '......#....j........',
    '...P..#......o..O...',
    '..........x.........',
    '....o../....#.......',
  ]),
];

export class TableDuel {
  constructor(s) {
    this.seat=0;
    this.turn=1;
    this.fuel=FUEL;
    this.stock=[[true,true,true,true],[true,true,true,true]];
    this.round=0;
    this.waiting=true;
    this.fired=false;
    this.hits=0;
    s.maxShells=1;
    s.t=s.readyT+.55;
    for (const [i,tank] of s.tanks.entries()) {
      tank.seat=i;
      tank.hp=tank.maxHp=GOAL;
      tank.cd=0;
      tank.aim=tank.ang=i?Math.PI:0;
    }
  }
  get ammo(){return AMMO[this.round];}
  get color(){return COLORS[this.seat];}
  get name(){return TEAM[this.seat];}
  ready(s) {
    if (!this.waiting||s.result) return;
    this.waiting=false;
    this.fired=false;
    this.fuel=FUEL;
    s.cancelInput();
    s.aimAt=s.aimAng=s.botMove=null;
    s.tournamentRingColor=this.color;
    s.readyT=s.t;
    s.sound.play('click');
  }
  equip(s,i) {
    if (this.waiting||this.fired||s.result||!this.stock[this.seat][i]) return;
    this.round=i;
    s.cup.drill=i===1?1:0;
    s.sound.play('pin');
  }
  cycle(s) {
    let i=this.round;
    do i=(i+1)%AMMO.length;while(!this.stock[this.seat][i]);
    this.equip(s,i);
  }
  hit(s,tank,shot) {
    const bank=shot.banks>0;
    const damage=this.turn>=19 ? GOAL : this.round===3 && shot.banks>=2?3:bank?2:1;
    tank.hp=Math.max(0,tank.hp-damage);
    tank.flash=.32;tank.hitAt=s.t;
    s.fx.push({kind:'pop',x:tank.x,y:tank.y,t:0,max:1.04,text:(bank?'BANK  ':'')+'−'+damage});
    s.spark(tank.x,tank.y);
    s.sound.play('hit',50);
    s.buzz(25);
    this.hits++;
    if (tank.hp) return;
    tank.alive=false;tank.disabledAt=s.t;
    s.fx.push({kind:'boom',x:tank.x,y:tank.y,t:0,max:1.4,r:1.33});
    s.sound.play('boom');
  }
  endTurn(s) {
    this.fired=false;
    this.fuel=FUEL;
    const [a,b]=s.tanks;
    if (!a.hp||!b.hp) {
      this.result=a.hp===b.hp?'Draw':TEAM[!b.hp?0:1]+' wins!';
      s.result={won:!!(a.hp||b.hp),score:this.hits,stars:0,
        reason:s.L.name+' · '+this.turn+' turns · Mint '+a.hp+' / Amber '+b.hp,stats:{}};
      return;
    }
    this.seat=1-this.seat;
    this.turn++;
    s.player=s.tanks[this.seat];
    // Team 0 is the person at the controls. Both people get identical
    // muzzle, thumb assist, portal and drill rules.
    for(const tank of s.tanks)tank.team=+(tank!==s.player);
    this.round=0;s.cup.drill=0;
    s.cancelInput();s.aimAt=s.aimAng=s.botMove=null;
    this.waiting=true;
  }
  act(s,dt) {
    const p=s.player;
    if (s.mineQueued) {this.cycle(s);s.mineQueued=false;}
    const v=s.readMove();
    if (this.fuel>0) {
      const x=p.x,y=p.y,other=s.tanks[1-this.seat];
      s.drive(p,v.x,v.y,3,8,Math.min(dt,this.fuel/3));
      if ((p.x-other.x)**2+(p.y-other.y)**2 < (p.r+other.r+.06)**2) {
        p.x=x;p.y=y;p.vx=p.vy=0;
      }
      this.fuel=Math.max(0,this.fuel-Math.hypot(p.x-x,p.y-y));
      if(this.fuel<.001)this.fuel=0;
      s.cup.floor(s,p,dt);
    } else p.vx=p.vy=p.moving=0;
    const pull=s.pad.aimVector();
    if (pull) {
      const ang=s.screenAngle(...pull);
      if (ang!=null) s.aimAng=s.magnet(ang);
    }
    if(s.aimAng!=null)p.aim=s.aimAng;
    else if(s.aimAt)p.aim=Math.atan2(s.aimAt.y-p.y,s.aimAt.x-p.x);
    else if(v.x||v.y)p.aim=Math.atan2(v.y,v.x);
    if(!s.fireQueued)return;
    for(const da of this.ammo.angles)s.fireShell(p,p.aim+da,SPEED,this.ammo.banks);
    if(this.round)this.stock[this.seat][this.round]=false;
    this.fired=true;this.firedAt=s.t;this.rest=.65;
    p.vx=p.vy=p.moving=0;
    s.cancelInput();
  }
  update(s,dt) {
    if (this.waiting) return;
    s.t+=dt;
    s.updateFx(dt);
    if(s.result)return;
    for(const p of s.tanks) {
      p.recoil=Math.max(0,p.recoil-dt*4);
      p.flash=Math.max(0,p.flash-dt);
    }
    if(!this.fired) this.act(s,dt);
    if(!this.fired)return;
    for (const shell of s.shells) {
      s.moveShell(shell,dt);
      if(shell.age>8)s.killShell(shell,true);
    }
    if(s.shells.length)s.shells=s.shells.filter(o=>o.alive);
    if(!s.shells.length && (this.rest-=dt)<=0)this.endTurn(s);
  }
}
