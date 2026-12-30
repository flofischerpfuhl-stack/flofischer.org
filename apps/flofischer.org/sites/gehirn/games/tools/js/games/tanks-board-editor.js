import * as Profile from './profile.js';
import { W, H } from './tanks-levels.js';
import { GOALS } from './tanks-trickshot.js';
import { Blueprint, BRUSHES, PALETTES, template, decode, encode, inspect } from './tanks-blueprint.js';
import { paintBrush, paintBoard } from './tanks-blueprint-art.js';

const header = `<header>
  <button type="button" data-edit="back">‹ Map</button>
  <div class="tb-title"><small>BOUNCE BRIGADE</small><h2>Table workshop</h2></div>
  <span class="tb-spacer"></span>
  <button type="button" data-edit="share">Code</button>
  <button type="button" data-edit="play">Play ▸</button>
</header>`;
const settings = `<div class="tb-settings">
  <select aria-label="My table" class="tb-slot">
    ${[1,2,3,4,5,6].map(i=>'<option value="'+(i-1)+'">Table '+i+'</option>').join('')}
  </select>
  <select aria-label="Region" class="tb-world">
    <option value="0">Viridis</option><option value="1">Sahrun</option>
    <option value="2">Hibern</option><option value="3">Vulkara</option>
  </select>
  <label>Gold <input class="tb-time" type="number" inputmode="numeric" min="5" max="240" aria-label="Gold time in seconds">s</label>
</div>`;
const drawer = `<section class="tb-code" hidden aria-label="Challenge code">
  <div>
    <h3>Challenge code</h3>
    <p>Copy your table or paste a code to load it in this slot. Undo restores the previous table.</p>
    <textarea maxlength="600" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Table code"></textarea>
    <p role="status"></p>
    <div>
      <button type="button" data-edit="copy">Copy</button>
      <button type="button" data-edit="paste">Load code</button>
      <button type="button" data-edit="dismiss">Close</button>
    </div>
  </div>
</section>`;

export function mountBoardEditor(root, api) {
  root.classList.add('tb-lab');
  root.setAttribute('aria-label','Bounce Brigade table workshop');
  root.innerHTML=`<div class="tb-desk">
    ${header}
    <div class="tb-board">
      <div class="tb-frame">
        <canvas tabindex="0" role="application" aria-label="Table grid. Move with arrows. Press Space to place a piece, Delete to erase."></canvas>
      </div>
      <div class="tb-readout" role="status"></div>
      <div class="tb-history">
        <button type="button" data-edit="undo" title="Undo (Z)">↶ Undo</button>
        <button type="button" data-edit="redo" title="Redo (Y)">↷ Redo</button>
        <button type="button" data-edit="mirror">Flip</button>
        <button type="button" data-edit="example">Example</button>
        <button type="button" data-edit="clear">Clear</button>
      </div>
    </div>
    <div class="tb-tray">
      ${settings}
      <div class="tb-tabs" role="group" aria-label="Piece groups">${PALETTES.map(([name],i) =>
        '<button type="button" data-group="'+i+'">'+name+'</button>').join('')}</div>
      <div class="tb-brushes" role="group" aria-label="Pieces"></div>
      <p class="tb-detail"></p>
      <p class="tb-guide">Drag to paint. Right-click or use Floor to erase. Tables travel with your save. Playtests give no campaign stars or coins.</p>
    </div>
  </div>${drawer}`;
  const $ = sel=>root.querySelector(sel);
  const el = key=>$('[data-edit="'+key+'"]');
  const code=$('.tb-code'), field=$('textarea'), error=$('.tb-code [role=status]'), desk=$('.tb-desk');
  const canvas=$('.tb-frame canvas'), world=$('.tb-world'), clock=$('.tb-time'), slot=$('.tb-slot');
  const brushes=$('.tb-brushes'), detail=$('.tb-detail'), notice=$('.tb-readout');
  const tabs=[...root.querySelectorAll('[data-group]')];
  let owner;
  let index=0,group=0,cursor=-1,book=[],stroke=null,brush='#',artWorld,model;
  const item=()=>book[index];
  const tray=()=>{
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
    brushes.innerHTML=Array.from(PALETTES[group][1],k=>
      `<button type="button" data-tile="${k}" title="${BRUSHES[k][1]}" aria-pressed="${k===brush}">
        <canvas aria-hidden="true"></canvas><span>${BRUSHES[k][0]}</span></button>`).join('');
    artWorld=item().drawing.world;
    for(const b of brushes.children) paintBrush(b.firstElementChild,b.dataset.tile,artWorld);
    describe();
  };
  function describe(){
    const a=BRUSHES[brush];
    detail.textContent=a[0]+' · '+a[1];
    if(cursor>=0) detail.textContent+='  ('+(cursor%W+1)+', '+(Math.floor(cursor/W)+1)+')';
  }
  function draw(){
    paintBoard(canvas,item().drawing,cursor);
  }
  function refresh(persist=true) {
    const b=item(), d=b.drawing;
    model=inspect(d);
    el('undo').disabled=!b.undoStack.length;
    el('redo').disabled=!b.redoStack.length;
    el('play').disabled=!!model.error;
    notice.classList.toggle('has-error',!!model.error);
    notice.textContent=model.error || GOALS[model.mode]+'  ·  Gold in '+d.par+'s';
    world.value=d.world;
    clock.value=d.par;
    slot.value=index;
    if(artWorld!==d.world)tray();
    draw();
    if(persist && owner===Profile.profile()){
      const game=Profile.game('tanks');
      if(!Array.isArray(game.tables))game.tables=[];
      game.tables[index]=encode(d);
      game.tableIndex=index;
      Profile.save();
    }
  }
  function share(on) {
    code.hidden=!on;
    desk.inert=on;
    if(on) {
      field.value=encode(item().drawing);
      error.textContent=model.error || '';
      field.focus();field.select();
    }else el('share').focus({preventScroll:true});
  }
  function strokeEnd() {
    if(!stroke)return;
    const {id}=stroke;stroke=null;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    item().finish();
    refresh();
  }
  function pixel(e){
    const r=canvas.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)/r.width*W), y=Math.floor((e.clientY-r.top)/r.height*H);
    if(x<0||y<0||x>=W||y>=H)return;
    const next=y*W+x;
    if(next===cursor && stroke.prev===next)return;
    if(stroke.prev!=null && !'PHB123'.includes(stroke.key)){
      const u=stroke.prev%W, v=Math.floor(stroke.prev/W);
      const n=Math.max(Math.abs(x-u),Math.abs(y-v));
      for(let i=1;i<n;i++) item().paint(Math.round(v+(y-v)*i/n)*W+Math.round(u+(x-u)*i/n),stroke.key);
    }
    cursor=next;stroke.prev=next;
    item().paint(next,stroke.key); draw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(stroke || (e.button!==0 && e.button!==2))return;
    e.preventDefault();
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    stroke={id:e.pointerId,key:e.button===2?'.':brush};
    item().start();pixel(e);
  });
  canvas.addEventListener('pointermove',e=>{if(stroke?.id===e.pointerId)pixel(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(stroke?.id===e.pointerId)strokeEnd();
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('focus',()=>{if(cursor<0){cursor=5*W+9;draw();}});
  canvas.addEventListener('blur',()=>{cursor=-1;draw();});
  canvas.addEventListener('keydown',e=>{
    if(stroke)return;
    const k=e.key;
    if(k==='ArrowUp')cursor=Math.max(0,cursor-W);
    else if(k==='ArrowDown')cursor=Math.min(W*H-1,cursor+W);
    else if(k==='ArrowLeft')cursor=Math.max(0,cursor-1);
    else if(k==='ArrowRight')cursor=Math.min(W*H-1,cursor+1);
    else if(k===' '||k==='Enter'||k==='Backspace'||k==='Delete'){
      item().start();
      item().paint(cursor,k===' '||k==='Enter'?brush:'.');
      item().finish();refresh();
    }else return;
    describe();draw();e.preventDefault();
  });
  root.addEventListener('keydown',e=>{
    if(e.defaultPrevented)return;
    if(e.key==='Escape'){
      e.preventDefault();
      if(code.hidden)api.back();else share(false);
      return;
    }
    if(!code.hidden || stroke || /^(INPUT|SELECT)$/.test(e.target.tagName))return;
    if(e.code==='KeyZ' || e.code==='KeyY'){
      e.preventDefault();
      if(e.code==='KeyY'||e.shiftKey)item().redo();else item().undo();
      refresh();
    }
  });
  slot.addEventListener('change',()=>{
    const choice=Number(slot.value);
    strokeEnd();
    index=choice;
    refresh();
  });
  world.addEventListener('change',()=>{item().replace({...item().drawing,world:Number(world.value)});refresh();});
  clock.addEventListener('change',()=>{
    const par=Math.round(Math.max(5,Math.min(240,Number(clock.value)||item().drawing.par)));
    item().replace({...item().drawing,par});refresh();
  });
  root.addEventListener('click',async e=>{
    const button=e.target.closest('button');
    if(!button || button.disabled)return;
    strokeEnd();
    const {edit,group:tab,tile}=button.dataset;
    if(tab!=null){group=+tab;brush=PALETTES[group][1][0];tray();return;}
    if(tile!=null){
      brush=tile;
      for(const b of brushes.children)b.setAttribute('aria-pressed',String(b===button));
      describe();return;
    }
    switch(edit){
      case 'back': api.back();return;
      case 'play': if(model.level)api.play(model.level);return;
      case 'share': share(true);return;
      case 'dismiss': share(false);return;
      case 'copy':
        field.value=encode(item().drawing);field.focus();field.select();
        try {await navigator.clipboard.writeText(field.value);error.textContent='Copied your table.';}
        catch {error.textContent='Select Copy to copy the highlighted code.';}
        return;
      case 'paste': {
        const d=decode(field.value);
        if(!d){error.textContent='Check the table code. It begins with BB1.';return;}
        item().replace(d);share(false);break;
      }
      case 'clear': item().clear();break;
      case 'example': item().replace(template(item().drawing.world));break;
      case 'undo': item().undo();break;
      case 'redo': item().redo();break;
      case 'mirror': item().mirror();break;
      default:return;
    }
    refresh();
  });
  const observer=new ResizeObserver(()=>{if(!root.hidden && book.length)draw();});
  observer.observe(canvas);
  return {
    show(){
      if(owner!==Profile.profile()) {
        owner=Profile.profile();
        book=[];
        cursor=-1;
      }
      const game=Profile.game('tanks');
      const saved=Array.isArray(game.tables)?game.tables:[];
      index=Number.isInteger(game.tableIndex)&&game.tableIndex>=0&&game.tableIndex<6?game.tableIndex:0;
      book=Array.from({length:6},(_,i)=>{
        const d=decode(saved[i]) ?? template(i);
        return book[i] && encode(book[i].drawing)===encode(d)?book[i]:new Blueprint(d);
      });
      code.hidden=true;desk.inert=false;
      refresh(false);
      el('back').focus({preventScroll:true});
    },
    hide:strokeEnd,
  };
}
