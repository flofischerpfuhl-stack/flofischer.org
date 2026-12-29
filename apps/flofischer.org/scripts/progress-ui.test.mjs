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
      innerHTML:'', dataset:{}, addEventListener:empty, focus:empty, setAttribute:empty, removeAttribute:empty,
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
  return {html:node('inhalt').innerHTML,tabs:node('reiter').innerHTML,warning:node('datenwarnung').innerHTML};
}

test('overview separates the public launch from the next version and later work', () => {
  const {html,tabs} = view('');
  assert.match(html,/Start erreicht/);
  assert.match(html,/1 offen/);
  assert.match(html,/Prüfung &lt;A&gt;/);
  assert.doesNotMatch(html,/Alter Plan|Erledigte Aufgabe|Späterer Wunsch|2 offen/);
  assert.match(tabs,/id="n-antw">1</);
  assert.match(html,/1 Agent aktiv/);
  assert.match(html,/1 wartet/);
});
test('a blocked release names its obstacle next to the badge, even when a review is pending', () => {
  const d = fixture();
  d.items[0].status = 'du';
  d.items.push({...d.items[0], id:'stop', titel:'Testfreigabe', status:'gesperrt',
    erklaerung:'Die Anzeige flackert beim Ziehen. Der Test läuft.'});
  const {html} = view('',d);
  assert.match(html,/Blockiert/);
  const app = html.split('data-project="app"')[1].split('class="step-button"')[0];
  assert.ok(app.includes('Die Anzeige flackert beim Ziehen.'));
  assert.ok(!app.includes('Der Test läuft.'));
});
test('a fulfilled milestone does not show obsolete tasks as release conditions', () => {
  const {html} = view('#portal/timeline');
  assert.match(html,/Stand unbestätigt/);
  assert.doesNotMatch(html,/class="steps"/);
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
  assert.doesNotMatch(html,/1 Agent aktiv/);
  const fresh = fixture();
  fresh.sync.laptop.fehler = true;
  assert.doesNotMatch(view('',fresh).html,/1 Agent aktiv/);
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
  assert.doesNotMatch(html,/class="goal-detail panel reached"/);
});
