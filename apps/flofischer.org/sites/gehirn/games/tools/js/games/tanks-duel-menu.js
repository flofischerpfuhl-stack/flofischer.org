import { COURTS } from './tanks-duel.js';
import { paintBoard } from './tanks-blueprint-art.js';

export function chooseTable(stage) {
  const panel=document.createElement('dialog');
  panel.className='dd-choose';
  panel.setAttribute('aria-label','Pick a duel table');
  panel.innerHTML=`
    <header><span>Two players · one device</span><button aria-label="Close table selection" type="button">×</button></header>
    <h2>Table duel</h2>
    <p>Take turns driving and aiming. Each player gets five hearts. Bank a shot to hit twice as hard.</p>
    <div>${COURTS.map(c=>`<button type="button" data-court="${c.index}"><canvas aria-hidden="true"></canvas>${c.name}</button>`).join('')}</div>`;
  stage.append(panel);
  const items=panel.querySelectorAll('canvas');
  const paint=()=>items.forEach((canvas,i)=>paintBoard(canvas,COURTS[i]));
  const observer=new ResizeObserver(paint);
  return new Promise(resolve=>{
    panel.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button)panel.close(button.dataset.court??'');
    });
    panel.addEventListener('close',()=>{
      observer.disconnect();
      panel.remove();
      resolve(panel.returnValue===''?null:Number(panel.returnValue));
    },{once:true});
    panel.showModal();
    observer.observe(panel);
    paint();
  });
}
