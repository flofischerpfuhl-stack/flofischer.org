// A throwaway playtest fixture. No access to existing game profiles.
const options = new URLSearchParams(location.search);
const routes = {"pips-tower":["pips-tower",44],"pips-clockwork":["pips-tower",44],"fern-rangers":["fern-rangers",55],"momo":["momo",44],"momo-sunball":["momo",44],"tanks":["tanks",44],"tanks-trickshot":["tanks",44],"tanks-encore":["tanks",44]};
const trial=options.get('probe')==='1';
const key=trial ? options.get('cup') : null;
const selected=Object.hasOwn(routes,key)?routes[key]:null;
const n=Number(options.get('n'));
export function trialSelection(id) {
  return selected&&id===selected[0]&&Number.isInteger(n)&&n>=1&&n<=selected[1]?n-1:null;
}
// Resolve the real storage only inside the game's existing try/catch.
const browserStore = {
  getItem(key) { return window.localStorage.getItem(key); },
  setItem(key, value) { window.localStorage.setItem(key, value); },
  removeItem(key) { window.localStorage.removeItem(key); }
};

function makeTrial() {
  const entries = new Map();
  const put = (k,v) => entries.set('fw:games:'+k,JSON.stringify(v));
  const games = {};
  function seed(id,keys) {
    const stars=Object.fromEntries(keys.map(k=>[k,2]));
    games[id]={stars,best:{},plays:0,seconds:0,last:null};
  }
  for(const [cup,[id]] of Object.entries(routes)){
    const keys=[];
    for(let w=1;w<=4;w++)for(let i=1;i<=11;i++)
      keys.push('w'+w+'-'+(i===11?'boss':String(i).padStart(2,'0')));
    seed(cup,keys);
    put(cup+':regions-revealed',[0,1,2,3,4]);
    put(id+':map-hint',1);
  }
  seed('fern-rangers-sturmbastion',Array.from({length:11},(_,i)=>'sb-'+String(i+1).padStart(2,'0')));
  if(selected)put('cup:'+selected[0],key);
  put('profile:v1',{v:1,games});
  return {
    getItem(k){return entries.get(k)??null;},
    setItem(k,v){entries.set(k,String(v));},
    removeItem(k){entries.delete(k);}
  };
}
export const gameStorage = trial ? makeTrial() : browserStore;
