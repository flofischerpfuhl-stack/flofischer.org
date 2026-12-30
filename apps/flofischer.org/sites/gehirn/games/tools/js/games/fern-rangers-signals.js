/** Orders for the harbour. The beacon stores actual gate crossings.
 * A switch follows neither the camera nor the sender once deployed.
 * The copy beam is passed once, after normal add/multiply gates.
 */
export const COMMANDS=[
  {name:'Weiche',cost:12,duration:5,color:'#70f3c8',detail:'Lenkt Trupps auf Höhe der grünen Bojen zur gewählten Spur.'},
  {name:'Eisstoß',cost:22,duration:4,color:'#a2e4ff',detail:'Bremst alle vorrückenden Automaten auf dem Damm.'},
  {name:'Doppel',cost:44,duration:3.6,color:'#ffdb73',detail:'Verdoppelt die Trupps beim Durchqueren der goldenen Linie.'},
];
export const SWITCH_FROM=12.8,SWITCH_TO=16.8,DOUBLE_AT=34.5;
export const BEACON_HELP={
  goal:'Schalte den Bastionskern aus. Halte den Sender am Leben, bis die letzte Welle besiegt ist.',
  keys:[
    {k:['A','D'],b:'Lenken',t:'Bewege den Sender mit A und D, den Pfeiltasten oder der Maus.'},
    {k:['1','2','3'],b:'Befehle',t:'Ziele zuerst mit dem Sender. Dann löse den gewünschten Befehl aus.'},
    {k:['Esc'],b:'Pause',t:'R startet die Runde neu.'},
  ],
  touch:[
    {g:'drag',b:'Lenken',t:'Ziehe den Sender nach links und rechts. Er entsendet automatisch Verstärkung.'},
    {g:'tap',b:'Befehle',t:'Wähle die Spur mit dem Sender und tippe unten auf einen Befehl.'},
  ],
  rules:[
    {g:'gate-plus',t:'Jeder Durchgang mit Verstärkung lädt das Leuchtfeuer um einen Punkt auf. Sammle bis zu 60 Punkte.'},
    ...COMMANDS.map((a,i)=>({g:['fork','ice','squad'][i],t:a.name+' · '+a.cost+' Punkte. '+a.detail})),
    {g:'boss',t:'Der Kern bleibt bis zum Ende der letzten Automatenwelle geschützt. Deine Trupps warten dort auf die Öffnung.'},
  ],
};

export class Beacon {
  constructor() {
    this.charge=12;
    this.expires=[0,0,0];
    this.aim=0;
    this.copies=0;
  }
  can(s,i) {
    return !!COMMANDS[i] && !s.preview && !s.result && this.expires[i]<=s.t &&
      this.charge>=COMMANDS[i].cost && (i!==1 || s.enemyMass>0);
  }
  fire(s,i) {
    if(!this.can(s,i))return false;
    this.charge-=COMMANDS[i].cost;
    this.expires[i]=s.t+COMMANDS[i].duration;
    if(i===0)this.aim=s.px;
    s.sound.play(i===2?'upgrade':'pin');
    return true;
  }
  pass(s,g,previous) {
    if(this.expires[0]>s.t&&g.z>=SWITCH_FROM&&previous<SWITCH_TO) {
      // The short fork moves even an outside stream to the inside lane
      // before it reaches the next row. No instantaneous teleports.
      const k=Math.min(1,(g.z-previous)/Math.max(.001,SWITCH_TO-previous));
      g.x+=(this.aim-g.x)*k;
    }
    if(this.expires[2]>s.t&&previous<=DOUBLE_AT&&g.z>DOUBLE_AT&&g.n>0) {
      const n=g.n;
      if(!Number.isSafeInteger(n*2))throw Error('Beacon would overflow group size');
      this.copies+=n;g.n+=n;s.spawned+=n;s.reinforcements+=n;
      s.effect({type:'echo',time:s.t,x:g.x,z:g.z,count:n});
    }
  }
}

/** Real buttons beside the sender. A second finger can spend charge
 * without releasing the finger that is steering. */
export function mountBeacon(stage,api) {
  let box,bar,value,last,sampled=-1;
  function build() {
    box=document.createElement('div');box.className='sb-orders';
    box.innerHTML='<div><b>Leuchtfeuer</b><strong></strong><i></i></div>';
    bar=box.querySelector('i');value=box.querySelector('strong');
    for(const [i,cmd] of COMMANDS.entries()) {
      const button=document.createElement('button');
      button.type='button';button.title=cmd.detail;button.dataset.signal=String(i);
      button.style.setProperty('--beam',cmd.color);
      button.innerHTML='<span>'+(i+1)+'</span>'+cmd.name+' <small></small>';
      button.addEventListener('click',()=>{
        const s=api.session();if(s?.beacon?.fire(s,i))api.refresh();
      });
      box.append(button);
    }
    stage.append(box);
  }
  return function show(s) {
    const b=s?.beacon;
    if(!b||s.result){if(box&&!box.hidden)box.hidden=true;return;}
    if(!box)build();
    const sample=Math.floor(10*s.t);
    if(s===last&&!box.hidden&&sample===sampled&&b.charge===+value.textContent)return;
    last=s;sampled=sample;box.hidden=false;
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
    if(value.textContent!==String(b.charge)){
      set(value,String(b.charge));
      bar.style.transform='scaleX('+b.charge/60+')';
    }
    for(const [i,cmd] of COMMANDS.entries()) {
      const button=box.children[i+1],cool=b.expires[i]-s.t,disabled=!b.can(s,i);
      if(button.disabled!==disabled)button.disabled=disabled;
      button.classList.toggle('is-lit',cool>0);
      set(button.lastElementChild,cool>0?cool.toFixed(1)+'s':String(cmd.cost));
    }
  };
}
