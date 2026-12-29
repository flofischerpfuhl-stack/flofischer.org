import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../sites/gehirn/progress/app.js', import.meta.url), 'utf8');
const now = new Date().toISOString();
const old = new Date(Date.now() - 3600_000).toISOString();

// Synthetic data only. Private production snapshots must never be copied into this repository.
function fixture() {
  const item = { projekt:'app', belegt:now, vor:'next', status:'arbeit' };
  return {
    schema:2, stand:now, inhaltStand:now,
    sync:{pc:{stand:now},laptop:{stand:now},inhalt:{stand:now}},
    repos:[{ id:'group', name:'Gruppe', projekte:[{id:'portal',name:'Portal'},{id:'app',name:'App'}] }],
    meilensteine:[
      {id:'start', projekt:'portal', typ:'start', erreicht:now, belegt:now, titel:'Start', ergebnis:'Bereit'},
      {id:'next', projekt:'app', typ:'release', belegt:now, titel:'Neue Fassung'}
    ],
    items:[
      {...item, id:'open', titel:'Prüfung <A>', sicht:'ziel'},
      {...item, id:'side', vor:null, titel:'Nebenarbeit', sicht:'neben'},
      {...item, id:'future', vor:null, titel:'Späterer Wunsch', sicht:'spaeter'},
      {...item, id:'unknown', projekt:'portal', vor:'start', titel:'Alter Plan', sicht:'klaeren', unsicher:true},
      {...item, id:'done', titel:'Erledigte Aufgabe', status:'gelandet', sicht:'erledigt'}
    ],
    fragen:[
      {id:'today', projekt:'app', gruppe:'testen', belegt:now, text:'Passt das?', sicht:'frage'},
      {id:'closed', projekt:'portal', gruppe:'schnell', belegt:now, text:'Erledigt?', sicht:'erledigt'}
    ],
    agents:[
      {id:'owner', projekt:'portal', titel:'Leitung', ort:'PC', lage:'wartet'},
      {id:'child', projekt:'app', titel:'Testen', ort:'Laptop', lage:'laeuft', chef:'owner', kind:true}
    ],
  };
}

// Render the actual application entry point in its local snapshot mode. Navigation,
// layout and user interaction are separately covered in browser checks.
function view(hash, data=fixture()) {
  const empty = () => {};
  const elements = new Map();
  function node(id) {
    if (!elements.has(id)) elements.set(id,{
      innerHTML:'', dataset:{}, insertAdjacentHTML:empty, addEventListener:empty, focus:empty, setAttribute:empty, removeAttribute:empty,
      getBoundingClientRect:()=>({ top:0 }), querySelectorAll:()=>[], querySelector:()=>null,
      closest:()=>null, classList:{add:empty,remove:empty,toggle:empty,contains:()=>false},
    });
    return elements.get(id);
  }
  const errors = [];
  runInNewContext(source, {
    document:{activeElement:node('body'),documentElement:node('page'),getElementById:node,
      addEventListener:empty,querySelector:node,querySelectorAll:()=>[]},
    window:{__BRETT:data,addEventListener:empty,scrollTo:empty},
    location:{hash},history:{},console:{error:e=>errors.push(String(e))},
    matchMedia:()=>({addEventListener:empty}),requestAnimationFrame:fn=>fn(),
  });
  assert.deepEqual(errors,[]);
  return {html:node('inhalt').innerHTML,tabs:node('reiter').innerHTML,warning:node('sync-info').innerHTML};
}

test('overview separates the public launch from the next version and later work', () => {
  const {html,tabs} = view('');
  assert.match(html,/Start erreicht/);
  assert.match(html,/1 von 2 erledigt/);
  assert.match(html,/Prüfung &lt;A&gt;/);
  assert.doesNotMatch(html,/Alter Plan|Erledigte Aufgabe|Späterer Wunsch|2 offen/);
  assert.match(tabs,/id="n-antw">1</);
  assert.match(html,/1 aktiver Agent/);
  assert.match(html,/1 wartet/);
});
test('a blocked release names its obstacle next to the badge, even when a review is pending', () => {
  const d = fixture();
  d.items[0].status = 'du';
  d.items.push({...d.items[0], id:'stop', titel:'Testfreigabe', status:'gesperrt',
    erklaerung:'Die Anzeige flackert beim Ziehen. Der Test läuft.'});
  const {html} = view('',d);
  assert.match(html,/Blockiert/);
  const app = html.split('data-project="app"')[1].split('class="meter"')[0];
  assert.ok(app.includes('Die Anzeige flackert beim Ziehen.'));
  assert.ok(!app.includes('Der Test läuft.'));
});
test('a fulfilled milestone does not show obsolete tasks as release conditions', () => {
  const {html} = view('#portal/timeline');
  assert.match(html,/Stand unbestätigt/);
  const first = html.split('data-phase="klaeren-portal"')[0];
  assert.match(first,/Start erreicht/);
  assert.doesNotMatch(first,/Alter Plan|[1-9] offen/);
  assert.match(html.split('data-phase="klaeren-portal"')[1],/Alter Plan/);
});
test('kanban defaults to current work and allows a separate backlog', () => {
  const {html} = view('#alle/kanban');
  assert.match(html,/Nebenarbeit/);
  assert.match(html,/Prüfung &lt;A&gt;/);
  assert.doesNotMatch(html,/Erledigte Aufgabe|Alter Plan|Späterer Wunsch/);
  const later = view('#alle/kanban/spaeter').html;
  assert.match(later,/Späterer Wunsch/);
  assert.doesNotMatch(later,/Nebenarbeit/);
});
test('stale snapshots and missing sources never imply current agent activity', () => {
  const d = fixture();
  d.stand = old;
  const {html,warning} = view('',d);
  assert.match(warning,/Zuletzt veröffentlicht/);
  assert.match(html,/Aktivität unbekannt/);
  assert.doesNotMatch(html,/1 aktiver Agent/);
  const fresh = fixture();
  fresh.sync.laptop.fehler = true;
  assert.doesNotMatch(view('',fresh).html,/1 aktiver Agent/);
});
test('a stalled update remains visible even after an unrelated fresh upload', () => {
  const data = fixture();
  data.sync.inhalt = {fehler:true,stand:old,offen:31};
  assert.match(view('',data).warning,/31 Meldungen/);
});


test('an update published only in one place shows a mismatch', () => {
  const d = fixture();
  d.versionen=[{name:'App',projekt:'app',kanal:'Desktop',version:'2.0.1',abruf:now,
      seiteVersion:'2.0.0',seiteAbruf:now,abweichung:true}];
  const {html,warning}=view('#app/timeline',d);
  assert.match(warning,/Update und Downloadseite weichen voneinander ab/);
  assert.match(html,/Seite 2.0.0/);
  assert.doesNotMatch(html,/stimmen überein/);
});

test('superseded releases are not shown as a finished project', () => {
  const d = fixture();
  d.meilensteine[1].abgeloest=true;
  d.meilensteine[1].erreicht=now;
  d.items[0].sicht='klaeren';
  const {html}=view('#app/timeline',d);
  assert.match(html,/Plan überholt/);
  assert.doesNotMatch(html,/Ziel erreicht|Veröffentlicht|100 %/);
});

test('the ring, the meter and their kanban links count the same milestone leaves', () => {
  const d = fixture();
  d.items.push(
    {...d.items[0], vor:'next', id:'opt', status:'fertig', sicht:'erledigt', optional:true, titel:'Option'},
    {...d.items[0], vor:'next', id:'sideDone', status:'fertig', sicht:'erledigt', zielbezug:null, titel:'Nebensache'},
    {...d.items[0], vor:'next', id:'laterDone', status:'gelandet', sicht:'erledigt', bereich:'spaeter', titel:'Zugabe'},
    {...d.items[0], vor:'next', id:'later', status:'geplant', sicht:'spaeter', titel:'Idee'},
    {...d.items[0], vor:'next', id:'former', status:'gesperrt', sicht:'klaeren', titel:'Vorgänger'},
  );
  const {html} = view('',d);
  assert.match(html,/class="ring" href="#alle\/kanban\/all" aria-label="Alle 2 Aufgaben ansehen"/);
  assert.match(html,/id="meter-app"[\s\S]*?50 %[\s\S]*?1 von 2 erledigt/);
  const all = view('#alle/kanban/all',d).html;
  assert.equal((all.match(/class="entry task"/g)||[]).length,2);
  assert.match(all,/Erledigte Aufgabe/);
  assert.match(all,/Prüfung &lt;A&gt;/);
  assert.doesNotMatch(all,/Vorgänger|Idee|Option|Nebenarbeit/);
  const release = view('#app/timeline',d).html.split('data-phase="neben-app"')[0];
  assert.match(release,/1 offen/);
  assert.doesNotMatch(release,/Vorgänger|Idee|Option|Nebenarbeit/);
});

test('one finished launch can never become an unfinished product because of follow-up tasks', () => {
  const d = fixture();
  for(let n=1;n<=5;n++) d.items.push({...d.items[4], id:'launch-'+n, projekt:'portal', vor:'start'});
  d.items.push({...d.items[1],id:'follow-up',projekt:'portal'});
  const {html} = view('',d);
  const row=html.split('data-project="portal"')[1].split('data-project="app"')[0];
  assert.match(row,/100 %/);
  assert.match(row,/5 von 5 erledigt/);
  const launch = view('#portal/timeline',d).html;
  assert.match(launch,/Start erreicht/);
  assert.match(launch,/Parallel/);
  assert.match(launch,/Nebenarbeit/);
});

test('a later milestone appears on its own and never pads the current release', () => {
  const d=fixture();
  d.meilensteine.push({...d.meilensteine[1],id:'subsequent',titel:'Spätere Version',reihe:11});
  d.items.push({...d.items[0],id:'retest',vor:'subsequent',titel:'Zweiter Test'});
  const {html} = view('',d);
  assert.match(html,/1 von 2 erledigt/);
  assert.doesNotMatch(html,/1 von 3 erledigt/);
  const phases = view('#app/timeline',d).html.split('data-phase="subsequent"');
  assert.doesNotMatch(phases[0],/Zweiter Test/);
  assert.match(phases[1],/Zweiter Test/);
});

test('an old question opens by direct link but is not a request for a new answer', () => {
  const {html,tabs}=view('#portal/antworten/%40closed');
  assert.match(html,/Beantwortet/);
  assert.match(html,/Erledigt\?/);
  assert.doesNotMatch(tabs,/id="n-antw"/);
  assert.doesNotMatch(view('#alle/antworten').html,/Erledigt\?/);
});

test('deeply nested active agents remain visible across project boundaries', () => {
  const d=fixture();
  d.agents.push({...d.agents[1],id:'nested',chef:'child',titel:'Einzelprüfung'});
  const {html}=view('#app/agents/laeuft',d);
  assert.match(html,/Leitung[\s\S]*Testen[\s\S]*Einzelprüfung/);
  assert.match(html,/2 Subagents aktiv/);
  assert.equal((html.match(/data-id="nested"/g)||[]).length,1);
});
