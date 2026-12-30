import { SIDE, END, PLAYER, BALL } from './sunball-courts.js';
import { KICKS, DASH, HOLD } from './sunball.js';

export const SUNBALL_HELP={
  goal:'You play for Mint. Score in the orange goal and defend the mint one. Reach the target first or lead at the whistle.',
  keys:[
    {k:['W','A','S','D'],b:'Move',t:'Run into the ball to carry it. Arrow keys or left drag work too.'},
    {k:['Space'],b:'Dash',t:'Steal from a carrier or stop a fast shot. Stand still to dash towards the ball.'},
    {k:['Q'],b:'Shoot',t:'Tap for an open corner. Hold to charge and steer, or hold the right mouse button to aim.'},
    {k:['E'],b:'Pass',t:'Send the ball to a teammate. Press again to call it back.'},
  ],
  touch:[
    {b:'Move',t:'Drag anywhere on the pitch. Run into the ball to take it.'},
    {b:'Dash',t:'Sprint into the other carrier to steal. A dash also blocks a powerful shot.'},
    {b:'Shoot',t:'Tap for an open corner. Drag the shot button with a second finger to aim. Hold until the ring fills to charge.'},
    {b:'Pass',t:'Send the ball to a teammate. Tap Call to ask for it back.'},
  ],
  rules:[
    {b:'Possession',t:'The shrinking ring shows how long you can carry. Pass or shoot before it runs out.'},
    {b:'Nature shots',t:'Fireball passes one rival, Tangle slows runners and Ice bank speeds up on a rebound. A completed pass or a gold sun gives a quick charge.'},
    {b:'Three stars',t:'Win within par or reach the target without conceding. If tied at the whistle, the next goal wins.'},
  ],
};

export function courtFit(w,h){
  const sideways=w>h*1.12,short=h<455,narrow=w<520;
  // Keep the coach's note outside the lines on both orientations. Reserve
  // its rail after kick-off, too, so the stick never moves the camera.
  const top=short?49:narrow?61:75;
  const bottom=sideways?short?10:29:narrow?153:167;
  const right=sideways?short?81:112:6;
  const left=sideways?Math.min(202,Math.max(112,w*.205))+12:6;
  const scale=Math.max(1,Math.min((w-left-right)/(sideways?22.6:14.92),(h-top-bottom)/(sideways?14.38:21.65)));
  return {sideways,cx:(w+left-right)*.5,cy:(h+top-bottom)*.5,k:scale};
}

export function matchKeys(s,code,down,event){
  const g=s.match;
  const shoot=code==='KeyQ';
  if(down&&!event?.repeat) {
    if(code==='Space'||code==='ShiftLeft'||code==='ShiftRight')g.dash(s);
    else if(code==='KeyE')g.pass(s);
    else if(shoot)g.begin('key');
    else if(/^(?:Arrow(Up|Left|Right|Down)|Key[WASD])$/.test(code))g.waiting=false;
  }
  if(shoot&&!down)g.release(s,'key');
  return shoot||code==='Space'||code==='ShiftLeft'||code==='ShiftRight'||code==='KeyE';
}

export function matchPointer(s,type,x,y,e){
  const g=s.match;
  if(type==='down')g.waiting=false;
  if(e.pointerType!=='mouse'||(e.button!==2&&g.aim?.source!=='mouse'))return false;
  if(e.type==='pointercancel'){g.cancel();return true;}
  if(type==='down')g.begin('mouse');
  if(g.aim?.source==='mouse') {
    const world=s.unproj?.(x,y);
    if(world)g.aimAlong(world.x-s.x,world.y-s.y);
    else {
      const o=s.proj(s.x,s.y),d=g.fromScreen(x-o.x,y-o.y);
      g.aimAlong(d.x,d.y);
    }
    if(type==='up')g.release(s,'mouse');
  }
  return true;
}

const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const arc=(el,n)=>el.style.setProperty('--ready',Math.round(n*100)+'%');

export function mountSunball(stage,api) {
  const box=document.createElement('div');
  box.className='sb-panel';box.hidden=true;
  box.innerHTML=`
    <div class="sb-announcement" role="status" hidden></div>
    <div class="sb-actions">
      <button type="button" class="sb-pass" title="Pass or call (E)">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 10h22m-6-6 6 6-6 6m8 6H6m6-6-6 6 6 6"/></svg>
        <b>Pass</b><small>E</small>
      </button>
      <button type="button" class="sb-shoot" title="Shoot (Q) · Drag to aim, hold to charge">
        <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10.8"/><path d="m16 10 5 4-2 6h-6l-2-6zM16 5v5m5 4 5-2m-15 2-5-2m7 8-3 5m9-5 3 5"/></svg>
        <b>Shoot</b><small>Hold Q</small>
      </button>
      <button type="button" class="sb-dash" title="Dash (Space)">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 11h7M2 16h10m-8 5h7m4-15 13 10-13 10 4-10z"/></svg>
        <b>Dash</b><small>Space</small>
      </button>
    </div>
    <div class="sb-plan"><b></b><span></span></div>`;
  stage.append(box);
  const [notice,actions,plan]=box.children,[pass,kick,dash]=actions.children;
  let hold=null,last=null,stamp=-1;
  function once(button,fn){
    const invoke=()=>{
      const s=api.session();
      if(!s?.match)return;
      fn(s);api.refresh();
    };
    button.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();invoke();}});
    button.addEventListener('click',e=>{if(!e.detail)invoke();});
  }
  once(pass,s=>s.match.pass(s));
  once(dash,s=>s.match.dash(s));
  kick.addEventListener('contextmenu',e=>e.preventDefault());
  kick.addEventListener('pointerdown',e=>{
    if(e.button!==0||hold)return;
    const s=api.session();
    if(!s?.match?.begin('thumb'))return;
    e.preventDefault();
    hold={s,id:e.pointerId,x:e.clientX,y:e.clientY};
    kick.setPointerCapture(e.pointerId);
    api.refresh();
  });
  const point=e=>{
    if(e.pointerId!==hold?.id)return;
    const g=hold.s.match;
    const d=g.fromScreen(e.clientX-hold.x,e.clientY-hold.y);
    if(Math.hypot(d.x,d.y)>10)g.aimAlong(d.x,d.y);
    else g.aimAlong(0,0);
  };
  kick.addEventListener('pointermove',point);
  kick.addEventListener('pointerup',e=>{
    if(e.pointerId!==hold?.id)return;
    const {s}=hold;
    point(e);hold=null;
    if(s===api.session()){s.match.release(s,'thumb');api.refresh();}
  });
  kick.addEventListener('lostpointercapture',e=>{
    if(e.pointerId===hold?.id){hold.s.match.cancel();hold=null;}
  });
  onceKeyboard(kick,api);

  return s=>{
    const g=s?.match;
    if(!g||s.result){
      if(!box.hidden)box.hidden=true;
      if(hold){hold.s.match.cancel();hold=null;}
      last=null;
      return;
    }
    if(box.hidden)box.hidden=false;
    const tick=Math.floor(s.time*24);
    if(last===g&&stamp===tick&&g.active&&!g.waiting&&!g.aim)return;
    if(last!==g){
      last=g;
      pass.hidden=!g.ally;
      const par=Math.floor(g.L.par/60)+':'+String(g.L.par%60).padStart(2,'0');
      set(plan.firstElementChild,'Move to kick off · ★★★ '+par);
      set(plan.lastElementChild,g.L.hint);
      const shot=KICKS[g.nature];
      kick.title='Shoot (Q) · '+shot.name+' · '+shot.tip;
      kick.style.setProperty('--power','#'+shot.color.toString(16).padStart(6,'0'));
    }
    stamp=tick;
    set(pass.querySelector('b'),g.mine?'Pass':'Call');
    set(kick.querySelector('b'),g.aim?'Release':'Shoot');
    set(kick.querySelector('small'),g.currentShot?KICKS[g.nature].name:g.aim?Math.round(g.charge*100)+'%':'Hold Q');
    arc(kick,g.currentShot?1:g.charge);
    kick.classList.toggle('is-charged',g.currentShot);
    const cd=g.captain.cooldown;
    arc(dash,1-cd/DASH);
    set(dash.querySelector('small'),cd>0?cd.toFixed(1)+'s':'Space');
    if(plan.hidden===g.waiting)plan.hidden=!g.waiting;
    const text=g.waiting?'':g.status;
    if(notice.hidden===!!text)notice.hidden=!text;
    if(text){
      notice.classList.toggle('is-goal',!!g.ready);
      notice.classList.toggle('is-away',!!g.ready&&g.scorer<0);
      set(notice,text);
    }
  };
}
function onceKeyboard(kick,api){
  kick.addEventListener('click',e=>{
    if(e.detail)return;
    const s=api.session();
    if(!s?.match?.begin('keyboard'))return;
    s.match.release(s,'keyboard');api.refresh();
  });
}

const MINT='#61f9cd',AMBER='#ff904d',TAU=Math.PI*2;
const palette={bell:'#fa6663',ice:'#a1dfff',wind:'#79e2ec',sun:'#ffe57a',portal:'#d28eff',post:'#693341'};
function dot(g,x,y,r,tint,outline){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=tint;g.fill();
  if(outline){g.strokeStyle=outline;g.stroke();}
}
function line(g,points,col,w){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.stroke();
}
function flat(g,s,view){
  const game=s.match,{w,h}=view;
  const {cx,cy,sideways,k}=courtFit(w,h);
  game.sideways=sideways;
  s.projFn=(x,y,z=0)=>({x:cx+k*(sideways?-y:x),y:cy+k*(sideways?x:y)-z*k*.29,s:k});
  s.unproj=null;
  g.fillStyle='#153040';g.fillRect(0,0,w,h);
  g.save();
  g.translate(cx,cy);g.scale(k,k);
  if(sideways)g.rotate(Math.PI*.5);
  g.fillStyle=['#347d5e','#966242','#365f83','#6e3648'][s.L.world];
  g.fillRect(-SIDE,-END,SIDE*2,END*2);
  g.lineWidth=.09;g.strokeStyle='#d9f9ee';
  g.strokeRect(-SIDE,-END,SIDE*2,END*2);
  dot(g,0,0,2.2,'#ffffff0d','#d9f9ee');
  line(g,[-SIDE,0,SIDE,0],'#d9f9ee',.08);
  for(const z of game.field.marks){
    const c=palette[z.kind];
    dot(g,z.x,z.y,z.r,z.kind==='post'?c:c+'45',c);
    if(z.kind==='wind'){
      const a=Math.atan2(z.dy,z.dx);
      g.save();g.translate(z.x,z.y);g.rotate(a);
      line(g,[-.95,0,.92,0,.5,-.4,.92,0,.5,.4],c,.12);
      g.restore();
    }
    if(z.kind==='bell')dot(g,z.x,z.y,z.heat*z.r,'#ff9944a8');
    if(z.kind==='sun'&&!(z.next>game.clock))dot(g,z.x,z.y,.45,c);
  }
  for(const t of [-1,1]){
    const x=game.field.goal(t),y=-END*t,r=s.L.net.width/2;
    line(g,[x-r,y,x+r,y],t===1?AMBER:MINT,.4);
  }
  for(const p of game.players){
    dot(g,p.x,p.y,PLAYER,p.team===1?MINT:AMBER,'#102b38');
    dot(g,p.x+.32*Math.sin(p.face),p.y+.32*Math.cos(p.face),.15,'#14283d');
  }
  const b=game.ball;
  dot(g,b.x,b.y,BALL,'#ffe04c','#fff');
  g.restore();
}

export function paintSunball(g,s,view){
  const m=s.match;
  g.save();
  g.lineCap='round';g.lineJoin='round';
  s.layout={w:view.w,h:view.h};
  if(view.gl){
    s.projFn=view.gl.projectFn();s.unproj=view.gl.groundAt;
  }else flat(g,s,view);
  const a=Math.min(1,Math.max(0,view.alpha??1));
  for(const p of m.players){
    const {x,y,s:k}=s.proj(p.previousX+(p.x-p.previousX)*a,p.previousY+(p.y-p.previousY)*a,1.43);
    const tint=p.team===1?MINT:AMBER;
    if(p===m.captain){
      const size=Math.max(5,Math.min(10,k*.25));
      g.lineWidth=2;g.strokeStyle='#092f38';g.fillStyle=MINT;
      g.beginPath();g.moveTo(x-size,y-size);g.lineTo(x+size,y-size);
      g.lineTo(x,y+size*.22);g.closePath();g.fill();g.stroke();
    }else{
      g.lineWidth=1.2;
      dot(g,x,y,p.goalkeeper?4:3,tint,'#0d2b37');
      if(p.goalkeeper)dot(g,x,y,1.7,'#102e47');
    }
    if(m.owner===p){
      const scale=Math.max(13,k*.92);
      const o=s.proj(p.x,p.y,.56);
      g.beginPath();g.arc(o.x,o.y,scale,-Math.PI*.5,TAU*(.75-m.held/HOLD));
      g.lineWidth=4;g.strokeStyle='#112941ca';g.stroke();
      g.lineWidth=2.3;g.strokeStyle=m.held>HOLD*.74?'#ff5257':p.charged?'#ffe666':tint;g.stroke();
    }
  }
  if(m.aim&&m.mine){
    const path=m.path();
    let i=0;
    for(const v of path){
      const {x,y}=s.proj(v.x,v.y,v.h);
      const hot=v.warp||v.scored;
      g.lineWidth=1;
      dot(g,x,y,hot?5:++i%3===0?2.7:1.55,hot?'#82fff6':m.currentShot?'#ffe87f':'#fff','#1b2939');
    }
  }
  if(!m.ended&&!m.ready){
    const b=m.ball;
    const {x,y,s:k}=s.proj(b.x,b.y,b.h);
    const size=Math.max(6,BALL*k);
    g.beginPath();g.arc(x,y,size+.6,0,TAU);
    g.strokeStyle='#3d200edb';g.lineWidth=3.6;g.stroke();
    g.strokeStyle='#fff9be';g.lineWidth=1.8;g.stroke();
    if(m.waiting||m.mine){
      const goal=s.proj(m.field.goal(1),-END,.62);
      const d=m.sideways?1:0,c=1-d;
      const x=goal.x-d*9,y=goal.y+c*9;
      const arrow=[x-6*d-6*c,y+6*c-6*d,x+2*d,y-2*c,x-6*d+6*c,y+6*c+6*d];
      line(g,arrow,'#5b3325',5);line(g,arrow,'#fff6b8',2.4);
    }
  }
  if(s.stick){
    const {x0,y0,x,y}=s.stick;
    g.lineWidth=2;
    dot(g,x0,y0,45,'#fbfff824','#fbfffb77');dot(g,x,y,16,'#fbfff8ab','#ffffff');
  }
  g.restore();
}
