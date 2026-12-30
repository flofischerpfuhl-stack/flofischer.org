/** A keyboard- and touch-accessible alternative to walking the current route.
 * Keep eleven actual buttons in the map for assistive tools. The paper,
 * optional objectives and personal records are made only when opened. */
import { icon } from '../../../assets/kit/icons.js';

export function islandJournal($, state, escapeText, resume) {
  const panel=$('book'), list=$('list'), opener=$('levels');
  const label=panel.querySelector('[data-journal-label]');
  const total=panel.querySelector('[data-journal-total]');
  const close=()=>{if(panel.open)panel.close();};
  let area='',levels=[],selected=-1;
  let previous=null;
  const entry=(i,k)=>{
    const medal=state.medal?.(i),stamp=state.keepsake?.(i);
    const open=state.open(i),stars=state.stars(i),best=state.best(i);
    const goal=medal?.goal??'';
    const record=open&&best?'Best '+best.toLocaleString('en'):'';
    const target=open?goal:k?'Clear '+levels[k-1].name:state.need(levels[k].world??0);
    const number=String(k+1).padStart(2,'0');
    const sigil=medal?.earned?'won':open?'available':'locked';
    const status=medal?.earned?'Medal earned':open?'Medal goal':'Locked';
    const seal=open
      ? '<b aria-hidden="true" class="gm-book__number">'+number+'</b>'
      : '<b aria-hidden="true" class="gm-book__number">'+icon('lock',{size:15})+'</b>';
    const bonus=stamp&&open
      ? '<small class="gm-book__key'+(stamp.earned?' is-on':'')+'">'+
        (stamp.earned?'◆ ':'◇ ')+escapeText(stamp.text)+'</small>' : '';
    const line=record||bonus ? '<span class="gm-book__record">'+(record?'<small>'+escapeText(record)+'</small>':'')+bonus+'</span>' : '';
    const rating=open?stars+' / 3 ★':'Locked';
    return {won:!!medal?.earned,stars,stamp,html:
      '<li><button type="button" data-ow-level="'+i+'" data-seal="'+sigil+'" aria-current="'+
      (selected===i?'step':'false')+'" '+(open?'':'disabled')+'>'+seal+
      '<span class="gm-book__title">'+escapeText(levels[k].name)+'</span>'+
      '<span class="gm-book__rating">'+rating+'</span>'+
      '<span class="gm-book__goal"><span class="gm-book__spoken">'+status+'. </span>'+
        escapeText(target)+'</span>'+line+'</button></li>'};
  };
  function decorate() {
    label.textContent=area;
    let stars=0,medals=0,stamps=0,unit='';
    list.innerHTML=levels.map(({i},k)=>{
      const row=entry(i,k);
      stars+=row.stars;
      if(row.won)medals++;
      if(row.stamp){unit=row.stamp.unit || 'keys';if(row.stamp.earned)stamps++;}
      return row.html;
    }).join('');
    const n=levels.length;
    total.textContent=stars+'/'+(n*3)+' ★  ·  '+medals+'/'+n+' medals'+(unit?'  ·  '+stamps+'/'+n+' '+unit:'');
  }
  function sync(region, entries, index) {
    area=region;
    levels=entries;
    selected=index;
    // The closed list is queried by the map too. Keep this inexpensive
    // and independent from the modal record display.
    const key=levels.map(l=>l.i+'-'+state.stars(l.i)+'-'+state.open(l.i)).join('/')+
      '/'+area+'/'+state.profileId?.()+'/'+index;
    if(previous===key)return;
    previous=key;
    if(panel.open){decorate();return;}
    list.innerHTML=levels.map(l=>
      '<li><button type="button" data-ow-level="'+l.i+'" aria-current="'+(index===l.i?'step':'false')+'" '+
      (state.open(l.i)?'':'disabled')+'>'+escapeText(l.name)+'<span>'+
      (state.open(l.i)?state.stars(l.i)+' / 3 ★':'Locked')+'</span></button></li>').join('');
  }
  function focus(b) {
    if(!b)return;
    b.focus({preventScroll:true});
    b.scrollIntoView({block:'nearest'});
  }
  function show() {
    if(panel.open||!levels.length)return;
    decorate();
    opener.setAttribute('aria-expanded','true');
    panel.showModal();
    list.scrollTop=0;
    focus(list.querySelector('[aria-current=step]:enabled')??list.querySelector(':enabled'));
  }
  panel.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='KeyJ'){e.preventDefault();close();return;}
    const direction={ArrowUp:-1,ArrowDown:1,Home:-Infinity,End:Infinity}[e.key];
    if(!direction)return;
    e.preventDefault();
    const stops=[...list.querySelectorAll('button:enabled')];
    const start=stops.indexOf(document.activeElement);
    focus(stops[Math.max(0,Math.min(stops.length-1,start+direction))]);
  });
  panel.addEventListener('click',e=>{
    if(e.target.closest('[data-journal-close]'))close();
    if(e.target===panel) {
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    }
  });
  panel.addEventListener('close',()=>{
    if(!panel.open)opener.setAttribute('aria-expanded','false');
    resume();
  });
  return {sync,show,close,get open(){return panel.open;}};
}
