import { gameStorage as localStorage } from './preview-storage.js';
/** A continuous expedition through authored Fernworld regions; only its visible chapter owns GPU resources. */
import { THREE, createRenderer, addLights, studioEnvironment, applyIbl, LOW_GPU, compileReady } from './three-kit.js';
import { islandJournal } from './island-journal.js';
import { prepareSkin } from './skin-detail.js';
import { islandFinish } from './world/island-finish.js';
import { mileposts } from './world/route-fittings.js';
import { RouteTerrain } from './overworld-terrain.js';
import { createShading, shadeFromUrl } from './cel-shading.js';
import { bindLoadingStatus, loadingBarHTML } from './loading-status.js';
import { WorldLibrary, fitWorldCamera } from '../../games-assets/fernworld/runtime/world-library.js';
import { ChannelLibrary } from '../../games-assets/fernworld/runtime/channel-library.js';
import { gradeRegion } from './world/fernhaven-landscape.js';
import { paintBackdrop } from './world/backdrops.js';
import { styleOf, layoutOf } from './world/world-styles.js';
import { createSea } from './world/sea.js';
import { createArchipelago } from './world/archipelago.js';
import { perspectiveFit } from './world/perspective-fit.js';
import { createWayfindingPlan } from './overworld-wayfinding.js';
import { fitRouteOverview, separateBadgeCenters } from './overworld-overview.js';
import { prepareOcclusionGeometries } from './overworld-occlusion.js';
import { figure } from './world/figure.js';
import { icon } from '../../../assets/kit/icons.js';

const REGIONS = ['viridis', 'sahrun', 'hibern', 'vulkara', 'sturmbastion'];
const NAMES = ['Viridis', 'Sahrun', 'Hibern', 'Vulkara', 'Sturmbastion'];
const MAPS = {
  'fern-rangers': { family: 'rangers', hero: 'CAPTAIN_HAZEL' },
  'pips-tower': { family: 'pip', hero: 'PIP_KESSEL', companion: 'BISCUIT_GLEAMPUP' },
  momo: { family: 'momo', hero: 'GLIMMO' },
  tanks: { family: 'bounce', hero: 'TOY_HAZEL' },
};
const WORLD_THETA=Math.PI/4,FOV=30,TAN=Math.tan(FOV*Math.PI/360),BADGE_SIZE=.85,SKY_FRACTION=.21;
/** Region centres, heights and sea bounds for a map laid out for a wide or a tall screen (chosen once, when the map is mounted). */
function archLayout(style,portrait){
  const l=layoutOf(style,portrait),b=l.bounds;
  return{...l,slabBounds:b,bounds:{x0:b.x0-90,x1:b.x1+90,z0:b.z0-90,z1:b.z1+90}};
}
/** The authored regions of some games are modelled in toy scale (Bounce Brigade: 1:20); the map wants them at the size of the others, so scale the loaded region up in place. */
function normaliseScale(w){
  const k=1/w.unitScale;if(Math.abs(k-1)<1e-6)return;
  w.root.scale.multiplyScalar(k);w.root.updateMatrixWorld(true);w.bounds.min.multiplyScalar(k);w.bounds.max.multiplyScalar(k);
  for(const v of [...w.nodePositions,...w.route,w.cameraPosition,w.cameraTarget])v.multiplyScalar(k);
  w.nodeDistances=w.nodeDistances.map(d=>d*k);w.routeLength*=k;w.minimumCameraSpan*=k;
  const at=w.pointAtDistance;w.pointAtDistance=(d,t)=>at(d/k,t);w.unitScale=1;
}
const REVEALED_KEY=id=>`fw:games:${id}:regions-revealed`,ease01=k=>k*k*(3-2*k);
const JOURNEYS={rangers:['Forest trails & outposts','Dunes & caravans','Snow passes & fortresses','Basalt paths & machines'],pip:['The green fossil vault','The sunken archive','The frost gallery','The basalt crown'],momo:['Clearings & Fernlings','Oases & Fernlings','Snowfields & Fernlings','Glowlight & Fernlings'],bounce:['The forest cup','The dune tournament','The winter cup','The crater final']};
const escapeText = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const BADGE = {
  open:   ['#176966','#0a3543','#fff7de'],
  done:   ['#479344','#115444','#fff9da'],
  here:   ['#ffda5f','#ee9131','#412e28'],
  boss:   ['#e96250','#932143','#fff5dc'],
  locked: ['#82909a','#506070','#fff7e2'],
  medal:  ['#1a6557','#0d3d4c','#fff0ad'],
};

/** Make only the stamps the player has actually seen on this island. */
function badge(node,look) {
  if(node.maps[look])return node.maps[look];
  const text=node.lv.boss?'★':String(node.index+1);
  const [hi,lo,fg]=BADGE[look],gold=look==='here'||look==='medal';
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');
  const disc=(y,r,paint)=>{
    g.fillStyle=paint;g.beginPath();g.arc(64,y,r,0,Math.PI*2);g.fill();
  };
  const glaze=(...colors)=>{
    const fill=g.createLinearGradient(64,7,64,117);
    for(let i=0;i<colors.length;i++)fill.addColorStop(i/(colors.length-1),colors[i]);
    return fill;
  };
  disc(68,54,'rgba(6,23,36,.38)');
  disc(62,56,gold?'#633b23':'#1c3442');
  disc(61,53,gold?glaze('#fff9dc','#ffc657','#fff2ab','#cb7a28'):glaze('#fffef3','#dddacb','#fffdf0'));
  disc(62,47,lo);
  disc(60,45,glaze(hi,lo));
  g.strokeStyle='rgba(255,255,255,.32)';g.lineCap='round';g.lineWidth=4;
  g.beginPath();g.arc(64,60,41,3.54,4.52);g.stroke();
  if (look==='medal') {
    g.fillStyle='#ffdc6b';
    for(let i=0;i<20;i++) {
      const t=i*Math.PI/10;
      g.beginPath();g.arc(64+40*Math.sin(t),62+40*Math.cos(t),2.6,0,Math.PI*2);g.fill();
    }
  }
  g.font=`850 ${text.length>1?49:61}px Geist, system-ui, sans-serif`;
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=gold?'#f8cf78':'#153344';g.fillText(text,64,68);
  g.fillStyle=fg;g.fillText(text,64,65);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  return node.maps[look]=t;
}

/** Resolve opaque environment visibility before its unchanged PBR colour pass.
 * Children inherit the exact source transforms, including authored moving pivots.
 * Live figures, sprites and blended water are deliberately outside this layer. */
function opaqueDepthLayer(roots) {
  const sources = [], meshes = [], materials = new Map();
  for (const root of roots) root.traverse(node => {
    if (node.isMesh && !node.userData.owDepthOnly) sources.push(node);
  });
  const depthMaterial = original => {
    if (materials.has(original)) return materials.get(original);
    const material = new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: true, depthTest: original.depthTest,
      depthFunc: original.depthFunc, side: original.side,
      map: original.map, alphaMap: original.alphaMap, alphaTest: original.alphaTest,
      opacity: original.opacity, vertexColors: original.vertexColors,
      alphaToCoverage: original.alphaToCoverage,
      polygonOffset: original.polygonOffset,
      polygonOffsetFactor: original.polygonOffsetFactor,
      polygonOffsetUnits: original.polygonOffsetUnits,
      clippingPlanes: original.clippingPlanes,
      clipIntersection: original.clipIntersection,
    });
    // A disabled material preserves mixed opaque/transparent geometry groups.
    material.visible = original.visible && !original.transparent && original.depthWrite;
    materials.set(original, material); return material;
  };
  for (const source of sources) {
    // Authored environment exports are static meshes. Unsupported vertex deformation
    // stays on the original path instead of writing an approximate depth surface.
    if (source.isSkinnedMesh || source.morphTargetInfluences || source.material?.displacementMap) continue;
    const originals = Array.isArray(source.material) ? source.material : [source.material];
    if (!originals.some(m => m.visible && !m.transparent && m.depthWrite)) continue;
    const mapped = originals.map(depthMaterial), material = Array.isArray(source.material) ? mapped : mapped[0];
    let mesh;
    if (source.isInstancedMesh) {
      mesh = new THREE.InstancedMesh(source.geometry, material, source.count);
      mesh.instanceMatrix.array.set(source.instanceMatrix.array.subarray(0, source.count * 16));
      mesh.instanceMatrix.needsUpdate = true;
    } else mesh = new THREE.Mesh(source.geometry, material);
    mesh.name = `DepthOnly_${source.name}`; mesh.userData.owDepthOnly = true;
    mesh.renderOrder = -100; mesh.frustumCulled = source.frustumCulled;
    mesh.layers.mask = source.layers.mask;
    source.add(mesh); meshes.push(mesh);
  }
  return { release() {
    for (const mesh of meshes) { mesh.removeFromParent(); if (mesh.isInstancedMesh) mesh.dispose(); }
    for (const material of materials.values()) material.dispose();
    meshes.length = 0; materials.clear();
  }};
}

export function mountOverworld(host, { gameId, levels, state, onPlay, onSelect, onProgress, hero:heroId, getHero, starters = [], onStarter, getSound, onSound, title = '' }) {
  const config = MAPS[gameId];
  if (!config) throw new Error(`No authored world family for ${gameId}`);
  host.classList.add('gm-ow');host.classList.add('gm-ow--map');
  host.innerHTML = `
    <canvas class="gm-ow__canvas" aria-label="Journey through the 3D world. Arrow keys: next stop. Enter: play. Page up and down: region. Home: overview." tabindex="0"></canvas>
    <div class="gm-ow__top"><div class="gm-ow__world"><span class="gm-ow__kicker" data-ow="kicker"></span><strong data-ow="world"></strong><span class="gm-ow__levelcompact" data-ow="level-name"></span><span class="gm-ow__context" data-ow="context"></span></div><div class="gm-ow__stars">${icon('star',{size:16})}<span class="fw-num" data-ow="stars"></span></div></div>
    <div class="gm-ow__nav gm-ow__sr"><button type="button" class="fw-iconbtn gm-hud__btn" data-ow="prev" aria-label="Previous region">${icon('chevron-left',{size:22})}</button><button type="button" class="fw-iconbtn gm-hud__btn" data-ow="next" aria-label="Next region">${icon('chevron-right',{size:22})}</button></div>
    <nav class="gm-ow__journey gm-ow__sr" data-ow="journey" aria-label="Your journey through Fernworld"></nav>
    <nav class="gm-ow__compass" data-ow="compass" aria-label="Islands" hidden></nav>
    <div class="gm-ow__tools"><button type="button" class="fw-iconbtn gm-hud__btn" data-ow="sound" aria-pressed="true" aria-label="Sound on" title="Sound">${icon('volume-2',{size:20})}</button><button type="button" class="fw-iconbtn gm-hud__btn" data-ow="reset" aria-label="Overview of this region" title="Overview of this region">${icon('compass',{size:20})}</button><button type="button" class="fw-iconbtn gm-hud__btn" data-ow="levels" aria-label="Choose level from the island journal" aria-keyshortcuts="J" aria-expanded="false" aria-haspopup="dialog" title="Island journal · J">${icon('book-open',{size:20})}</button></div>
    <p class="gm-ow__hint" data-ow="hint" hidden></p>
    <div class="gm-ow__lock" data-ow="lock" hidden></div>
    <section class="gm-ow__card" data-ow="card" aria-live="polite" hidden></section>
    ${loadingBarHTML()}
    <dialog class="gm-book" aria-label="Island journal · choose a gate" data-ow="book">
      <div class="gm-book__cover">
        ${icon('book-open',{size:36})}
        <div><h2 data-journal-label></h2><p data-journal-total></p></div>
        <button type="button" aria-label="Close journal" data-journal-close>${icon('x',{size:20})}</button>
      </div>
      <ol class="gm-book__pages" data-ow="list" aria-label="${escapeText(title)} – levels"></ol>
    </dialog>`;
  const $ = key => host.querySelector(`[data-ow="${key}"]`), canvas = host.querySelector('canvas');
  const journal = islandJournal($, state, escapeText, kick);
  const renderer = createRenderer(canvas), scene = new THREE.Scene();
  renderer.shadowMap.autoUpdate = false;
  const terrain = new RouteTerrain(scene,renderer);
  const finish = islandFinish(config.family);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .5, 4000), fitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 200);
  const style = styleOf(config.family), layout = archLayout(style, innerWidth < innerHeight * .85), ARCH_CENTERS = layout.centers, ARCH_LEVELS = layout.levels, ARCH_BOUNDS = layout.bounds, WORLD_PHI = style.view?.phi ?? 1;
  const sea = createSea({ ...ARCH_BOUNDS, flavour: style.sea.flavour, palette: style.sea.palette, level: style.sea.level, rug: { x: 0, z: 0, rx: 1e4, rz: 1e4 } });
  scene.add(sea.mesh);
  let mapStarted = false, horizonReady = !sea; // the map is built after the first region is on screen
  const env = studioEnvironment(renderer), lights = addLights(scene, { dir: [-12, 24, 15], shadowBox: 18, mapSize: 2048, intensity: 2.4, ambient: 1.1 });
  // shared Wind Waker cel look on every world map (?shade=none turns it off); applyIbl converts through env.userData.shading
  const shading = shadeFromUrl() ? createShading(shadeFromUrl(), { ambient: .7, compactContours: true }) : null; if (shading) env.userData.shading = shading;
  const worlds = [...new Set(levels.map(l => l.world ?? 0))].sort((a,b)=>a-b).map(index => ({ index, levels: levels.map((lv,i)=>({...lv,i})).filter(l=>(l.world??0)===index) }));
  const loadingStatus=bindLoadingStatus(host);
  // Neighbouring regions are fetched as bytes only (low priority) while the player looks at this one,
  // so travelling is instant. Navigating aborts every prefetch except the one for the destination.
  const prefetches=new Map();let prefetchTimer=0;
  function cancelPrefetch(except=-1){clearTimeout(prefetchTimer);for(const [index,controller] of prefetches)if(index!==except){controller.abort();prefetches.delete(index);}}
  function prefetchNeighbours(){
    clearTimeout(prefetchTimer);
    prefetchTimer=setTimeout(()=>{
      if(destroyed||pending||region?.detail==='far')return;const at=worlds.findIndex(w=>w.index===regionIndex);if(at<0)return;
      for(const neighbour of [worlds[at-1],worlds[at+1]]){
        if(!neighbour||!state.worldOpen(neighbour.index)||regionCache.has(neighbour.index)||prefetches.has(neighbour.index))continue;
        const controller=new AbortController(),index=neighbour.index;prefetches.set(index,controller);
        library.prefetchRegion(index===4?'sturmbastion':config.family,REGIONS[index],{signal:controller.signal}).catch(()=>{}).finally(()=>{if(prefetches.get(index)===controller)prefetches.delete(index);});
      }
    },400);
  }
  const retryLoad=()=>versionMismatch?location.reload():setWorld(world,{keepSel:true,force:true});
  const loadProgress=event=>{onProgress?.(event);loadingStatus.update(event);};
  const library = new WorldLibrary({onProgress:loadProgress}), actors = new ChannelLibrary({onProgress:loadProgress});
  const view = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panZ: 0, tYaw: 0, tPitch: 0, tZoom: 1, tPanX: 0, tPanZ: 0 };
  let world = 0, sel = 0, active = false, raf = 0, last = 0, hop = null, drag = null;
  let region = null, regionIndex = -1, visuals = null, serial = 0, pendingIndex = -1, pending = null, destroyed = false, versionMismatch=false;
  let initialized=false,lastCurrent=-1,entryAt=0,entryDirection=1,skyTexture=null,regionSpacing=0,travelMs=850,travelDistance=0,departing=null,travelHold=null,horizonTimer=0;const regionCache=new Map(),arrivalFrom=new THREE.Vector3();
  let arch=null,worldView=false,worldTarget=0,worldK=0,worldDist=200,lastH=0,departH=0,autoTour=false,revealing=false,revealed=null,tourTimer=0,departingIndex=-1,pxScale=10,veilAt=0;const lastLook=new THREE.Vector3(),worldLook=new THREE.Vector3();
  let starterPicking=false,starterPickerVersion=0;let travelView=true, wayfindingDirty=true, wayfindingReport=null, wayfindingTask=null, wayfindingGeneration=0;const canceledWayfinding=[];
  let hero = null, companion = null, span = 30, aspect = 1, width = 1, height = 1;
  const look = new THREE.Vector3(), ahead = new THREE.Vector3(), offset = new THREE.Vector3(), spherical = new THREE.Spherical();
  const pointers = new Map(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const debugView = { renderer, scene, camera, get running(){return !!raf;},
    // Route planning can finish before the horizon and companion arrive.
    get sceneryReady(){return horizonReady && !companionLoad && region?.detail==='full';},
    get retainedFrames(){return terrain.hits;}, get wayfinding(){return wayfindingReport}, get region() { return region?.definition; },get regionBox(){return region&&{unit:region.unitScale,min:region.bounds.min.toArray(),max:region.bounds.max.toArray(),camera:region.cameraPosition.toArray(),target:region.cameraTarget.toArray()}},get hero(){return loadedHero},get heroPosition(){return hero?.root.position.toArray()},get choosingStarter(){return starterPicking},get starters(){return starterActors.map(a=>({id:a.id,visible:a.root.visible,position:a.root.position.toArray()}))},get targets(){return visuals?{nodes:visuals.nodes.map(n=>({i:n.lv.i,open:state.open(n.lv.i),position:n.label.position.toArray()})),actions:visuals.actions.filter(a=>a.root.visible).map(a=>({action:a.action,position:a.face.getWorldPosition(new THREE.Vector3()).toArray(),size:a.face.getWorldScale(new THREE.Vector3()).toArray()}))}:{}},get selected(){return sel},get world(){return world},get cachedRegions(){return [...regionCache.keys()]},get archipelago(){return arch?.debug()},get worldView(){return worldView},get worldK(){return worldK},get distance(){return lastH/TAN},get joins(){return arch?.joinPoints()??[]},get look(){return lastLook.toArray()},get hud(){return{hint:!$('hint').hidden,sign:visuals?.actions.filter(a=>a.root.visible).length??0}},enterWorld:()=>enterWorld(),leaveWorld:()=>leaveWorld(),get islands(){return [...regionCache.entries()].map(([i,h])=>({region:i,...(h.visuals.context.state||{})}))} };
  const themeMedia=matchMedia('(prefers-color-scheme: dark)');
  function background(){
    terrain.invalidate();
    const dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':themeMedia.matches;
    const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d');
    shading?.setDark(dark);sea?.setDark(dark);paintBackdrop(g,style.backdrop,{world,dark,sky:style.sky[world]??style.sky[0],horizon:SKY_FRACTION});
    skyTexture?.dispose();skyTexture=new THREE.CanvasTexture(c);skyTexture.colorSpace=THREE.SRGBColorSpace;scene.background=skyTexture;kick();
  }
  const themeObserver=new MutationObserver(background);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});themeMedia.addEventListener('change',background);background();

  async function makeActor(id, targetHeight) {
    const { entry, definition } = await actors.definition(id);
    const placement = new THREE.Group();
    let animate, clipName = '', mixer, actor;
    if (entry.pipeline === 'channel-mesh-v1') {
      const model = await actors.model(id, 'lo'), fig = figure(model);
      placement.add(fig.root);
      animate = (dt, moving, time) => {
        fig.body.position.y = moving ? Math.abs(Math.sin(time * 12)) * .035 : Math.sin(time * 2) * .008;
        for (const limb of fig.legs) limb.pivot.rotation.x = moving ? Math.sin(time * 12) * .45 * limb.side : 0;
      };
    } else {
      const lod = definition.lods?.lo ? 'lo' : (definition.defaultLod ?? 'hi');
      actor = await actors.create(id, lod);
      placement.add(actor.scene);
      mixer = new THREE.AnimationMixer(actor.scene);
      const idle = actor.animations.find(c => /^(Idle|Ground_Idle)$/i.test(c.name)) ?? actor.animations[0];
      const walk = actor.animations.find(c => /^(Walk|Locomotion|Travel)$/i.test(c.name)) ?? idle;
      animate = (dt, moving) => {
        const clip = moving ? walk : idle;
        if (clip && clip.name !== clipName) {
          mixer.stopAllAction(); mixer.clipAction(clip).reset().play(); clipName = clip.name;
        }
        mixer.update(dt);
      };
      animate(.2, false, 0);
    }
    placement.updateMatrixWorld(true);
    // Measure the marker on the full rig. The later contour and distant
    // drawing ranges leave its anchor, skeleton and world height unchanged.
    const bounds = new THREE.Box3().setFromObject(placement), bodyHeight = bounds.max.y - bounds.min.y;
    if (!(bodyHeight > 0)) throw new Error(`Empty map character: ${id}`);
    const model = placement.children[0];
    model.scale.multiplyScalar(targetHeight / bodyHeight);
    model.position.y -= bounds.min.y * targetHeight / bodyHeight;
    placement.visible = false;
    applyIbl(placement, env, .7); shading?.apply(placement, { outline: 'skinned' });
    const restoreSkin=prepareSkin(placement,{cells:42,depth:renderer.shadowMap.enabled});
    scene.add(placement);
    return { root: placement, animate, release() {
      mixer?.stopAllAction(); mixer?.uncacheRoot(actor.scene); placement.removeFromParent();
      restoreSkin();
      shading?.release(placement);
      if (actor) actor.release();
      else placement.traverse(n => { if (n.isMesh) n.material.dispose(); });
    }};
  }
  let companionLoad = null, heroLoad = null, loadedHero = null, requestedHero = null, heroVersion = 0, starterActors = [], starterLoad = null;
  function ensureActors() {
    const wanted=getHero?.()??heroId??config.hero;
    if(hero&&loadedHero===wanted){if(heroLoad&&requestedHero!==wanted){heroVersion++;requestedHero=wanted;heroLoad=null;}return Promise.resolve();}
    if(heroLoad&&requestedHero===wanted)return heroLoad;
    requestedHero=wanted;const request=++heroVersion;
    // the map is usable with the hero alone; the companion follows without holding the screen back
    const job=makeActor(wanted,1.4).then(next=>{
      if(destroyed||request!==heroVersion){next.release();return;}
      hero?.release();hero=next;loadedHero=wanted;placeHero();
      if(!companion&&config.companion&&!companionLoad)companionLoad=makeActor(config.companion,.65).then(c=>{if(destroyed){c.release();return;}companion=c;placeHero();invalidateWayfinding();kick();},error=>console.error('[games] companion failed',error)).finally(()=>{companionLoad=null;});
    }).finally(()=>{if(request===heroVersion)heroLoad=null;});
    heroLoad=job;return job;
  }
  function ensureStarters(){
    if(!starters.length||starterLoad)return starterLoad??Promise.resolve();
    starterLoad=Promise.allSettled(starters.map(async(s)=>({id:s.id,label:s.label,...await makeActor(s.id.toUpperCase(),1.1)}))).then(results=>{
      for(const r of results){if(r.status==='fulfilled'){if(destroyed)r.value.release();else starterActors.push(r.value);}else console.error('[games] starter model failed',r.reason);}
      placeStarters();
    });return starterLoad;
  }
  function placeStarters(anchor=visuals?.nodes.find(n=>n.lv.i===sel)?.pos){
    if(!anchor||!region)return;
    for(let i=0;i<starterActors.length;i++){
      const a=starterActors[i];a.root.visible=starterPicking&&regionIndex===world;
      const facing=region.cameraPosition.clone().sub(region.cameraTarget).setY(0).normalize(),right=new THREE.Vector3(facing.z,0,-facing.x),spacing=Math.max(1.8*region.unitScale,90/ppm(anchor));a.root.scale.setScalar(region.unitScale);a.root.position.copy(anchor).addScaledVector(facing,2*region.unitScale).addScaledVector(right,(i-1)*spacing);a.root.rotation.y=.45;
      const sign=visuals?.actions.find(sign=>sign.action.starter===a.id);
      if(sign){sign.root.visible=a.root.visible;sign.root.position.copy(anchor).addScaledVector(facing,2.9*region.unitScale).addScaledVector(right,(i-1)*spacing).add(new THREE.Vector3(0,-region.unitScale,0));}
    }
  }

  let hintTimer=0;
  function showHint(text,ms=0){clearTimeout(hintTimer);const el=$('hint');el.textContent=text;el.hidden=!text;if(text&&ms)hintTimer=setTimeout(()=>{el.hidden=true;},ms);}
  /** The first visit to a game's map gets one short line; it never comes back. */
  function firstVisitHint(){const key=`fw:games:${gameId}:map-hint`;try{if(localStorage.getItem(key)||JSON.parse(localStorage.getItem('fw:games:help')||'{}').off)return;localStorage.setItem(key,'1');}catch{return;}showHint('Tap a gate to travel there, a signpost or bridge to go to another region.',5200);}
  function pickerVisibility(){
    host.classList.toggle('is-choosing-starter',starterPicking);
    for(const a of visuals?.actions??[])a.root.visible=a.action.starter?starterPicking:false;
    placeHero();placeStarters();
    showHint(starterPicking?'Pick your Fernling right in the scene.':'');
  }
  async function openStarterPicker(){
    if(!starters.length||starterPicking)return;const version=++starterPickerVersion;
    if(!starterActors.length)loadingStatus.begin('Companions');
    await ensureStarters();if(destroyed||!active||version!==starterPickerVersion)return;
    starterPicking=true;invalidateWayfinding();wayfindingDirty=false;loadingStatus.finish();pickerVisibility();
    wayfindingReport={complete:true,phase:'starter-choice',world,selected:sel,width,height,posts:[],milliseconds:0,maxSliceMilliseconds:0};kick();
  }
  function closeStarterPicker(){
    starterPickerVersion++;starterPicking=false;pickerVisibility();invalidateWayfinding();kick();
  }

  function releaseVisuals(held=visuals) {
    if (!held) return;
    held.group.removeFromParent();held.depth?.release();held.context?.release();
    held.group.traverse(n=>{if(n.userData.owOwned){n.dispose?.();n.geometry?.dispose();n.material?.map?.dispose();n.material?.dispose();}});
    for (const n of held.nodes) { for (const map of Object.values(n.maps)) map.dispose(); n.label.material.dispose(); }
    for (const mesh of [held.pads, held.stars, held.ring, held.gates, held.posts]) { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); }
    if(held===visuals)visuals = null;
  }
  /** Per-region look that belongs to the model itself; runs on the twin first and again on the full scene. */
  async function styleRegion(root,index,pause=null){
    finish.apply(root);
    if(config.family!=='rangers')return;
    if(index===0)await gradeRegion(root,{pause});
    if(index===0||index===4)root.traverse(m=>{if(m.isMesh&&m.material?.name==='water'){m.material.dispose();m.material=sea.material();}});
  }
  const idle=()=>new Promise(resolve=>setTimeout(resolve,0));
  /** Link the shaders of everything in the scene without holding the main thread (KHR_parallel_shader_compile); a render would do it synchronously. */
  const precompile=()=>compileReady(renderer,scene,camera);
  /** The map is usable on the reduced twin; the full model is fetched, prepared off-graph (look, shaders) and swapped in at the same pose. */
  function upgradeRegion(held){
    const w=held.region;
    if(w.detail!=='far')return Promise.resolve();
    if(held.upgrade)return held.upgrade;
    const alive=()=>!destroyed&&regionCache.get(held.index)===held;
    held.upgrade=(async()=>{
      const full=await w.fetchFull();
      if(!full||!alive())return;
      await idle();await styleRegion(full,held.index,idle);if(!alive())return;await idle();
      applyIbl(full,env,.55);if(shading)shading.apply(full,{outline:false});await idle();
      await compileReady(renderer,full,camera,scene);
      if(!alive())return;
      held.visuals.depth?.release();
      if(!w.swapFull(full))return;
      held.visuals.depth=opaqueDepthLayer([w.root,held.visuals.context.group]);
      if(held.index===regionIndex){renderer.shadowMap.needsUpdate=true;invalidateWayfinding();kick();}
      else if(held.visuals===departing)kick();
    })().catch(error=>{
      if(error?.name==='AbortError'||destroyed)return;
      held.upgrade=null;console.warn('[games] full region model failed; the reduced model stays',error);
      if(error.code==='ASSET_VERSION_MISMATCH'&&alive()){versionMismatch=true;loadingStatus.fail('The game was updated. Reload the page.',{action:retryLoad,label:'Reload'});}
    }).finally(()=>{if(alive()&&held.index===regionIndex)prefetchNeighbours();});
    return held.upgrade;
  }
  function makeNodes(w, wd) {
    const unit = w.unitScale, group = new THREE.Group(), nodes = [];
    const pads = new THREE.InstancedMesh(new THREE.CylinderGeometry(.43*unit,.48*unit,.065*unit,24), new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72}), wd.levels.length);
    pads.receiveShadow = true;
    const stars = new THREE.InstancedMesh(STAR_GEO.clone(), new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4,metalness:.15}), wd.levels.length*3);
    const gates=new THREE.InstancedMesh(new THREE.TorusGeometry(.80*unit,.09*unit,8,28,Math.PI),new THREE.MeshStandardMaterial({color:0x77bca4,emissive:0x315d43,emissiveIntensity:.5,roughness:.6}),wd.levels.length);
    const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09*unit,.12*unit,.75*unit,7),new THREE.MeshStandardMaterial({color:0x77bca4,roughness:.8}),wd.levels.length*2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.65*unit,.045*unit,8,36),new THREE.MeshBasicMaterial({color:0xffdf83,transparent:true,opacity:.85}));
    ring.rotation.x = -Math.PI/2;
    const dummy = new THREE.Object3D();
    wd.levels.forEach((lv,k)=>{
      const p=w.nodePositions[k].clone();
      dummy.position.copy(p); dummy.position.y+=.04*unit; dummy.scale.setScalar(lv.boss?1.25:1);dummy.updateMatrix();pads.setMatrixAt(k,dummy.matrix);
      const node={lv,pos:p,maps:{},index:k,distance:w.nodeDistances[k]};
      const ink=state.open(lv.i)?lv.i===sel?'here':'open':'locked';
      const label=new THREE.Sprite(new THREE.SpriteMaterial({map:badge(node,ink),depthTest:false,transparent:true}));
      label.position.copy(p);label.position.y+=1.65*unit;label.renderOrder=2;group.add(label);
      dummy.position.copy(p);dummy.position.y+=.75*unit;dummy.rotation.set(0,Math.atan2(w.nodeTangents[k].x,w.nodeTangents[k].z),0);dummy.scale.setScalar(1);dummy.updateMatrix();gates.setMatrixAt(k,dummy.matrix);const yaw=dummy.rotation.y;for(let side=0;side<2;side++){dummy.position.copy(p).add(new THREE.Vector3(Math.cos(yaw)*(side?1:-1)*.8,.375,-Math.sin(yaw)*(side?1:-1)*.8).multiplyScalar(unit));dummy.updateMatrix();posts.setMatrixAt(k*2+side,dummy.matrix);}dummy.rotation.set(0,0,0);
      node.label=label;nodes.push(node);
    });
    group.add(pads,stars,ring,gates,posts);scene.add(group);
    styleRegion(w.root,world);
    const context=mileposts(w,config.family,world);
    scene.add(context.group);
    const actions=[];
    function sign(action,text,pos,color=0x8e6540) {
      const root=new THREE.Group();root.position.copy(pos);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055*unit,.07*unit,1.1*unit,6),new THREE.MeshStandardMaterial({color:0x66533a}));pole.position.y=.55*unit;pole.userData.owOwned=true;root.add(pole);
      const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');const paint=value=>{ctx.clearRect(0,0,512,128);ctx.fillStyle='#'+new THREE.Color(color).getHexString();ctx.fillRect(0,0,512,128);ctx.strokeStyle='#d6bc7b';ctx.lineWidth=10;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#fff6d8';ctx.font=`700 ${action.starter?88:72}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,256,65,480);};paint(text);
      const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;root.userData.setLabel=value=>{paint(value);texture.needsUpdate=true;};
      const face=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true}));face.position.y=1.22*unit;face.scale.set(1.9*unit,.64*unit,1);face.userData.owOwned=true;root.add(face);group.add(root);actions.push({action,root,face,pos:face.position.clone().add(pos),routePosition:pos.clone()});return root;
    }
    const first=nodes[0].pos;
    for(let i=0;i<starters.length;i++){const a=starters[i],facing=w.cameraPosition.clone().sub(w.cameraTarget).setY(0).normalize(),right=new THREE.Vector3(facing.z,0,-facing.x),tag=sign({starter:a.id},a.label,first.clone().addScaledVector(facing,2.9*unit).addScaledVector(right,(i-1)*1.8*unit).add(new THREE.Vector3(0,-unit,0)),0x596d50);tag.children[1].scale.set(1.7*unit,.5*unit,1);tag.children[1].material.depthTest=false;tag.children[1].renderOrder=3;tag.visible=false;}
    const depth=opaqueDepthLayer([w.root,context.group]);
    return {group,pads,stars,ring,gates,posts,nodes,unit,context,actions,depth};
  }
  function syncSound(enabled=getSound?.()??true){const b=$('sound');b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label',enabled?'Sound on':'Sound off');b.innerHTML=icon(enabled?'volume-2':'volume-x',{size:20});}
  function toggleSound(){const enabled=onSound?.();syncSound(typeof enabled==='boolean'?enabled:(getSound?.()??true));}
  function paintNodes() {
    terrain.invalidate();
    invalidateWayfinding();
    if (!visuals || regionIndex!==world) return;
    const dummy=new THREE.Object3D(),colour=new THREE.Color();let count=0;
    for(const n of visuals.nodes){
      const open=state.open(n.lv.i),score=state.stars(n.lv.i),look=!open?'locked':n.lv.i===sel?'here':score?'done':n.lv.boss?'boss':'open';
      const medal = score && state.medal?.(n.lv.i)?.earned;
      visuals.context.set(n.index,open,n.lv.i===sel);
      visuals.pads.setColorAt(n.index,colour.set(!open?0x87908f:medal?0xffcc66:score?0x9cbb7a:n.lv.boss?0xbe735d:0xeadbb8));
      n.label.material.map = badge(n,medal && look === 'done' ? 'medal' : look);
      visuals.gates.setColorAt(n.index,colour.set(!open?0x6d7470:n.lv.i===sel||medal?0xffd077:score?0x8ed09b:0x7bc4bd));
      visuals.posts.setColorAt(n.index*2,colour);visuals.posts.setColorAt(n.index*2+1,colour);
      for(let k=0;k<score;k++){dummy.position.copy(n.pos);dummy.position.x+=(k-(score-1)/2)*.27*visuals.unit;dummy.position.y+=.48*visuals.unit;dummy.rotation.set(0,0,0);dummy.scale.setScalar(.10*visuals.unit);dummy.updateMatrix();visuals.stars.setMatrixAt(count,dummy.matrix);visuals.stars.setColorAt(count++,colour.set(0xffce55));}
    }
    visuals.posts.instanceColor.needsUpdate=true;visuals.gates.instanceColor.needsUpdate=true;visuals.pads.instanceColor.needsUpdate=true;visuals.stars.count=count;visuals.stars.instanceMatrix.needsUpdate=true;if(visuals.stars.instanceColor)visuals.stars.instanceColor.needsUpdate=true;
    const selected=visuals.nodes.find(n=>n.lv.i===sel);visuals.ring.visible=!!selected;
    if(selected){visuals.ring.position.copy(selected.pos);visuals.ring.position.y+=.09*visuals.unit;}
  }
  function syncDom() {
    state.region?.(world);
    const wd=worlds.find(w=>w.index===world);
    const chapter = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', '★'][world];
    if (host.dataset.island !== String(world)) {
      host.dataset.island = String(world);
      $('world').dataset.chapter = chapter;
    }
    $('kicker').textContent=`${title} · ${world===4?'Bonus':`${world+1} / ${worlds.length}`}`;
    $('level-name').textContent=levels[sel]?.name??'';$('level-name').title=levels[sel]?.name??'';
    $('context').textContent = world===4 ? 'The Sturmbastion' : JOURNEYS[config.family][world];
    const journeyKey=worlds.map(w=>`${w.index}:${state.worldOpen(w.index)}:${w.levels.reduce((n,l)=>n+state.stars(l.i),0)}`).join('|')+`/${world}`;
    if($('journey').dataset.key!==journeyKey){$('journey').dataset.key=journeyKey;$('journey').innerHTML=worlds.map(w=>`<button type="button" data-region="${w.index}" aria-current="${world===w.index?'step':'false'}" aria-label="${NAMES[w.index]}${state.worldOpen(w.index)?'':', locked'}" style="--region:${style.sky[w.index]??style.sky[0]}"><span class="gm-ow__regionmark">${state.worldOpen(w.index)?w.index+1:icon('lock',{size:13})}</span><span>${NAMES[w.index]}<small>${w.levels.reduce((n,l)=>n+state.stars(l.i),0)} / ${w.levels.length*3} ★</small></span></button>`).join('');}
    $('world').textContent=NAMES[world];$('world').title=regionIndex===world?(region.layout.title??NAMES[world]):NAMES[world];
    $('stars').textContent=`${levels.reduce((n,_,i)=>n+state.stars(i),0)} / ${levels.length*3}`;
    $('prev').disabled=world===worlds[0].index;$('next').disabled=world===worlds.at(-1).index;
    $('lock').hidden=state.worldOpen(world);$('lock').textContent=state.worldOpen(world)?'':state.need(world);
    const lv=levels[sel],card=$('card');card.hidden=!lv || (lv.world??0)!==world || !state.worldOpen(world) || worldView;
    if(!card.hidden){const n=wd.levels.findIndex(l=>l.i===sel)+1,st=state.stars(sel),best=state.best(sel),open=state.open(sel);
      const medal=open&&state.medal?.(sel);
      const award=medal?`<small class="gm-medal${medal.earned?' is-earned':''}" title="${escapeText(medal.goal)}"
        aria-label="${medal.earned?'Medal won':'Medal'}. ${escapeText(medal.goal)}">${escapeText(medal.label)}</small>`:'';
      card.innerHTML=`<div class="gm-ow__cardhead"><span class="gm-ow__kicker">${lv.boss?'Boss':`Level ${world+1}-${n}`}</span><strong>${escapeText(lv.name)}</strong></div><div class="gm-ow__cardstars" aria-label="${st} of 3 stars">${[0,1,2].map(k=>`<span class="${k<st?'is-on':''}">${icon('star',{size:18})}</span>`).join('')}${award}</div>${best?`<div class="gm-ow__best">Best <span class="fw-num">${best.toLocaleString('en')}</span></div>`:''}<button type="button" class="fw-btn fw-btn--primary gm-ow__play" data-ow="play" ${open?'':'disabled'}>${icon(open?'play':'lock',{size:16})}${open?(st?'Play again':'Play'):'Locked'}</button>`;
    }
    journal.sync(NAMES[world]+' · '+(state.route?.()??title),wd.levels,sel);
    syncArchipelago();syncCompass();syncSound();
  }
  function syncArchipelago(){
    terrain.invalidate();
    if(!arch)return;
    for(const w of worlds)arch.setIsland(w.index,{open:state.worldOpen(w.index),revealed:readRevealed().has(w.index),stars:w.levels.reduce((n,l)=>n+state.stars(l.i),0),total:w.levels.length*3});
    arch.setCurrent(world);
  }
  /** Which islands the player has already seen unlocked; an island that is open but not in the set still sits under its clouds. */
  function readRevealed(){
    if(revealed)return revealed;
    let list=null;try{list=JSON.parse(localStorage.getItem(REVEALED_KEY(state.profileId?.() ?? gameId)));}catch{/* storage may be unavailable */}
    if(!Array.isArray(list)){
      // first run with this feature: whatever was already unlocked has been seen, except a fresh, untouched newest island
      const open=worlds.map(w=>w.index).filter(i=>state.worldOpen(i)),newest=open.at(-1),fresh=newest>0&&worlds.find(w=>w.index===newest).levels.every(l=>!state.stars(l.i));
      list=open.filter(i=>!(fresh&&i===newest));try{localStorage.setItem(REVEALED_KEY(state.profileId?.() ?? gameId),JSON.stringify(list));}catch{/* ignore */}
    }
    return revealed=new Set(list);
  }
  function markRevealed(index){readRevealed().add(index);try{localStorage.setItem(REVEALED_KEY(state.profileId?.() ?? gameId),JSON.stringify([...revealed]));}catch{/* ignore */}}
  /** Islands unlocked since the player last looked: pull back to the world view, part their clouds once, fly back. */
  function playReveals(){
    if(!arch||revealing||!active||destroyed||pending||regionIndex!==world||starterPicking)return;
    const fresh=worlds.map(w=>w.index).filter(i=>state.worldOpen(i)&&!readRevealed().has(i));if(!fresh.length)return;
    const reduced=motionPreference.matches;revealing=true;
    if(reduced){kick();for(const i of fresh){markRevealed(i);arch.reveal(i,{reduced:true});}syncArchipelago();revealing=false;return;}
    const wasWorld=worldView;if(!wasWorld)enterWorld(true);let left=fresh.length;
    tourTimer=setTimeout(()=>{if(destroyed)return;fresh.forEach((i,k)=>setTimeout(()=>{if(destroyed)return;markRevealed(i);arch.reveal(i,{done:()=>{if(--left>0)return;tourTimer=setTimeout(()=>{revealing=false;if(autoTour&&worldView)leaveWorld();playReveals();},800);}});syncArchipelago();},k*450));},wasWorld?200:1100);
  }
  function finishVeil(){arch?.unveil(regionIndex,{reduced:motionPreference.matches});}
  function buildMap(){
    if(mapStarted||destroyed)return;mapStarted=true;
    const count=style.biomes.length,keys=Array.from({length:count},(_,i)=>[i===4?'sturmbastion':config.family,REGIONS[i]]);
    arch=createArchipelago({layout,names:NAMES,keys,sea,style,mobile:matchMedia('(max-width:639px)').matches,prepare:(i,root)=>{
      if(config.family==='rangers'&&(i===0||i===4))root.traverse(m=>{if(m.isMesh&&m.material?.name==='water'){m.material.dispose();m.material=sea.material();}});
    }});
    scene.add(arch.group);
    arch.ready.then(()=>{
      if(destroyed)return;
      finish.apply(arch.group);
      applyIbl(arch.group,env,.55);
      shading?.apply(arch.group,{outline:false});
      horizonReady=true;
      renderer.shadowMap.needsUpdate=true;
      invalidateWayfinding();
      kick();
    });
    for(const [index,held] of regionCache)arch.setFull(index,index===regionIndex||(!!departing&&held.visuals===departing));
    syncArchipelago();pickerVisibility();syncCompass();worldFit();kick();setTimeout(playReveals,300);
  }
  function worldFit(){
    if(!region||!arch)return;
    const points=[];
    ARCH_CENTERS.forEach(([x,z],i)=>{const y=ARCH_LEVELS[i],[hx,hz]=layout.halves[i],pad=style.fitPad??0,top=style.ground==='mountain'?y+10:y+9;for(const dx of [-1,1])for(const dz of [-1,1]){points.push(new THREE.Vector3(x+dx*(hx+pad),(style.base??y)-1,z+dz*(hz+pad)));points.push(new THREE.Vector3(x+dx*hx,top,z+dz*hz));}});
    points.push(...arch.fitPoints());
    const r=perspectiveFit({fov:FOV,aspect,points,phi:WORLD_PHI,theta:WORLD_THETA,width,height,topInset:Math.max(height<=400?60:84,0),bottomInset:height<=400?64:width<640?170:130,side:width<640?10:30});
    worldLook.copy(r.look);worldDist=r.distance;
  }
  function enterWorld(auto=false){
    if(!arch||!region||worldView||destroyed)return;
    if(starterPicking)closeStarterPicker();
    invalidateWayfinding();hop=null;worldView=true;travelView=false;autoTour=auto;$('lock').hidden=true;worldFit();worldTarget=1;pickerVisibility();syncDom();kick();
  }
  function leaveWorld(){
    if(!worldView)return;
    worldView=false;autoTour=false;worldTarget=0;pickerVisibility();focusNode();syncDom();kick();
  }
  function pickIsland(e){
    if(!arch)return -1;const rect=canvas.getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,camera);
    return arch.pick(ray,{except:worldView?-1:world});
  }
  function goIsland(k){
    if(!worlds.some(w=>w.index===k))return;
    if(k===world&&regionIndex===world){if(worldView)leaveWorld();return;}
    setWorld(k);
  }
  /** The always-visible way around: both neighbours and the world map (or the way back out of it). */
  function syncCompass(){
    const el=$('compass');if(!arch){el.hidden=true;return;}
    const at=worlds.findIndex(w=>w.index===world),prev=worlds[at-1],next=worlds[at+1],key=`${world}|${worldView}|${worlds.map(w=>state.worldOpen(w.index)?1:0).join('')}`;
    if(el.dataset.key===key)return;el.dataset.key=key;el.hidden=false;
    const chip=(w,dir)=>{const locked=!state.worldOpen(w.index);return `<button type="button" class="gm-ow__chip${locked?' is-locked':''}" data-region="${w.index}" aria-label="${dir<0?'Back to':style.verb} ${NAMES[w.index]}${locked?', locked':''}">${dir<0?icon('chevron-left',{size:18}):''}${locked?icon('lock',{size:14}):''}<span>${NAMES[w.index]}</span>${dir>0?icon('chevron-right',{size:18}):''}</button>`;};
    el.innerHTML=worldView?`<button type="button" class="gm-ow__chip gm-ow__chip--main" data-region="${world}" aria-label="Back to ${NAMES[world]}">${icon('chevron-left',{size:18})}<span>Back to ${NAMES[world]}</span></button>`:`${prev?chip(prev,-1):''}<button type="button" class="gm-ow__chip gm-ow__chip--world" data-ow="worldview" aria-label="Show the whole world map">${icon('globe',{size:16})}<span>World map</span></button>${next?chip(next,1):''}`;
  }
  function fit() {
    if(!region)return;
    span=fitWorldCamera(fitCam,region,aspect,1.08);camera.aspect=aspect;camera.updateProjectionMatrix();
    offset.copy(region.cameraPosition).sub(region.cameraTarget);spherical.setFromVector3(offset);
  }
  function placeHero() {
    const n=visuals?.nodes.find(n=>n.lv.i===sel), visible=!!n&&!starterPicking&&regionIndex===world&&state.worldOpen(world);
    if(hero)hero.root.visible=visible;if(companion)companion.root.visible=visible;
    if(!visible)return;
    hero.root.scale.setScalar(region.unitScale);hero.root.position.copy(n.pos);hero.root.position.y+=.07*region.unitScale;
    const tangent=region.nodeTangents[n.index];hero.root.rotation.y=Math.atan2(tangent.x,tangent.z);
    if(companion){companion.root.scale.setScalar(region.unitScale);companion.root.position.copy(hero.root.position).addScaledVector(new THREE.Vector3(-tangent.z,0,tangent.x),.65*region.unitScale);companion.root.rotation.y=hero.root.rotation.y;}
  }
  function setWorld(value,{keepSel=false,force=false}={}) {
    const destination=Math.max(worlds[0].index,Math.min(worlds.at(-1).index,value));if(!state.worldOpen(destination)){$('lock').hidden=false;$('lock').textContent=state.need(destination);return Promise.resolve();}
    starterPicking=false;starterPickerVersion++;const previous=world;world=destination;entryDirection=world>=previous?1:-1;
    journal.close();
    const wd=worlds.find(w=>w.index===world),current=state.current();
    if(!keepSel || (levels[sel]?.world??0)!==world)sel=wd.levels.some(l=>l.i===current)?current:wd.levels[0].i;
    hop=null;syncDom();
    if(!force&&regionIndex===world){++serial;pendingIndex=-1;pending=null;loadingStatus.finish();if(worldView)leaveWorld();paintNodes();placeHero();kick();return Promise.resolve();}
    if(!force&&pendingIndex===world&&pending)return pending;
    invalidateWayfinding();cancelPrefetch(world);const request=++serial,target=world;pendingIndex=target;versionMismatch=false;
    loadingStatus.begin(NAMES[target]);host.classList.toggle('is-travelling',!!region);veilAt=arch&&regionIndex>=0&&!regionCache.has(target)&&arch.veil(target,{reduced:motionPreference.matches})?performance.now():0;
    if(hero)hero.root.visible=false;if(companion)companion.root.visible=false;for(const a of starterActors)a.root.visible=false;
    pending=(async()=>{
      let next, reuse=false;
      try{
        const cached=regionCache.get(target);reuse=!!cached;const actorsReady=ensureActors();actorsReady.catch(()=>{});next=cached?.region??await library.region(target===4?'sturmbastion':config.family,REGIONS[target],{progressive:true});await actorsReady;if(target===0)setTimeout(()=>{if(!destroyed)ensureStarters().catch(()=>{});},1500);
        if(veilAt&&performance.now()<veilAt+360)await new Promise(r=>setTimeout(r,veilAt+360-performance.now()));
        if(request!==serial||destroyed){if(!cached)next.release();arch?.unveil(target,{reduced:true});return;}
        const hadRegion=!!region;arrivalFrom.copy(region?look:next.cameraTarget);
        const reducedNow=motionPreference.matches,leaving=visuals,leavingIndex=regionIndex;
        if(leaving&&!(sea&&hadRegion&&!reducedNow&&regionIndex!==target)){leaving.group.visible=false;leaving.context.group.visible=false;arch?.setFull(leavingIndex,false);}
        const travelling=!!(sea&&hadRegion&&!reducedNow&&leaving&&regionIndex!==target);if(departing&&departing!==leaving){departing.group.visible=false;departing.context.group.visible=false;arch?.setFull(departingIndex,false);}
        departing=travelling?leaving:null;departingIndex=travelling?leavingIndex:-1;if(travelling){arrivalFrom.copy(lastLook);departH=lastH;}else departH=0;worldView=false;worldTarget=0;worldK=0;autoTour=false;
        region=next;regionIndex=target;
        if(!cached){
          normaliseScale(region);
          if(!regionSpacing)regionSpacing=Math.max(region.bounds.getSize(new THREE.Vector3()).x,region.bounds.getSize(new THREE.Vector3()).z)*1.13;
          if(sea&&!mapStarted&&!horizonTimer)horizonTimer=setTimeout(()=>{horizonTimer=0;if(destroyed||mapStarted)return;buildMap();},400);
          const shift=new THREE.Vector3(ARCH_CENTERS[target][0],ARCH_LEVELS[target],ARCH_CENTERS[target][1]);
          region.root.position.add(shift);region.bounds.translate(shift);region.cameraPosition.add(shift);region.cameraTarget.add(shift);for(const v of [...region.nodePositions,...region.route])v.add(shift);
          scene.add(region.root);visuals=makeNodes(region,wd);
        }else{visuals=cached.visuals;visuals.group.visible=true;visuals.context.group.visible=true;}
        arch?.setFull(target,true);
        if(!hadRegion)arrivalFrom.copy(region.cameraTarget);
        regionCache.delete(target);const held=cached??{region,visuals,index:target,upgrade:null};regionCache.set(target,held);
        while(regionCache.size>2){const [index,held]=regionCache.entries().next().value;regionCache.delete(index);releaseVisuals(held.visuals);held.region.release();}
        travelMs=travelling?2100:850;travelHold=travelling?{context:visuals.context,since:performance.now()}:null;travelDistance=travelling?arrivalFrom.distanceTo(region.cameraTarget):0;
        background();entryAt=performance.now();Object.assign(view,{yaw:0,pitch:0,zoom:1,panX:0,panZ:0,tYaw:0,tPitch:0,tZoom:1,tPanX:0,tPanZ:0});
        const box=region.bounds,size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
        const radius=Math.max(size.x,size.z)*.55;
        lights.light.position.copy(center).add(new THREE.Vector3(-radius*.8,radius*1.5,radius));lights.light.target.position.copy(center);lights.light.target.updateMatrixWorld();
        Object.assign(lights.light.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:Math.max(.001,radius*.02),far:radius*6});lights.light.shadow.camera.updateProjectionMatrix();
        applyIbl(region.root,env,.55);if(shading){shading.apply(region.root,{outline:false});shading.apply(visuals.context.group,{outline:false});shading.apply(visuals.group,{outline:false});}fit();worldFit();paintNodes();placeHero();placeStarters();pickerVisibility();const flightFrom=arrivalFrom.clone();focusNode(true);if(travelling)arrivalFrom.copy(flightFrom);syncArchipelago();renderer.shadowMap.needsUpdate=true;
        if(!hadRegion){await precompile();if(request!==serial||destroyed)return;}
        host.classList.remove('is-travelling');syncDom();if(!hadRegion)firstVisitHint();if(state.open(sel))onSelect?.(sel);kick();upgradeRegion(regionCache.get(target));if(!travelHold)finishVeil();setTimeout(playReveals,700);
      }catch(error){arch?.unveil(target,{reduced:true});if(next&&!reuse&&region!==next)next.release();if(request!==serial||destroyed)return;console.error('[games] map load failed',error);versionMismatch=error.code==='ASSET_VERSION_MISMATCH';loadingStatus.fail(versionMismatch?'The game was updated. Reload the page.':'This region could not be loaded.',{action:retryLoad,label:versionMismatch?'Reload':'Retry'});}
      finally{if(request===serial){pendingIndex=-1;pending=null;}}
    })();return pending;
  }
  function moveTo(i) {
    if(starterPicking)closeStarterPicker();
    if(!levels[i])return;
    if((levels[i].world??0)!==world){sel=i;return setWorld(levels[i].world??0,{keepSel:true});}
    if(i===sel)return;
    const from=visuals?.nodes.find(n=>n.lv.i===sel),to=visuals?.nodes.find(n=>n.lv.i===i);sel=i;
    if(from&&to&&hero&&!motionPreference.matches){let distance=from.distance;if(hop){const k=Math.min(1,(performance.now()-hop.start)/hop.duration);distance=THREE.MathUtils.lerp(hop.from,hop.to,k*k*(3-2*k));}hop={start:performance.now(),from:distance,to:to.distance,duration:Math.min(2200,500+Math.abs(to.distance-distance)/region.unitScale*70)};}
    else {hop=null;placeHero();}paintNodes();syncDom();focusNode();if(state.open(sel)&&regionIndex===world)onSelect?.(sel);kick();
  }
  function invalidateWayfinding(){
    if(wayfindingTask){
      wayfindingTask.prep?.return();wayfindingTask.search?.return();
      if(wayfindingTask.cpuMilliseconds)canceledWayfinding.push({generation:wayfindingTask.generation,cpuMilliseconds:wayfindingTask.cpuMilliseconds,world:wayfindingTask.world,selected:wayfindingTask.selected});
      if(canceledWayfinding.length>12)canceledWayfinding.shift();
    }
    wayfindingTask=null;wayfindingGeneration++;wayfindingDirty=true;
    if(wayfindingReport)wayfindingReport={...wayfindingReport,complete:false,phase:'waiting'};
  }
  function advanceWayfinding(settled){
    if(!visuals||!region)return;
    if(!wayfindingTask){
      const startedAt=performance.now(),geometries=new Set();
      // Only world-space signs need triangle-by-triangle line-of-sight
      // queries. The permanent Play button and the island journal are DOM.
      if(visuals.actions.some(a=>a.root.visible)) {
        for(const root of [region.root,visuals.context.group,visuals.gates,visuals.posts]){
          root.traverseVisible(mesh=>{
            if(mesh.isMesh&&!mesh.userData.owDepthOnly)geometries.add(mesh.geometry);
          });
        }
      }
      const preparation={buildMilliseconds:0,builds:0};
      wayfindingTask={generation:wayfindingGeneration,world,selected:sel,width,height,startedAt,preparation,prep:prepareOcclusionGeometries(geometries,preparation),search:null,cpuMilliseconds:performance.now()-startedAt,maxSliceMilliseconds:0,slices:[]};
      loadingStatus.ensure(NAMES[world]);
      wayfindingReport={complete:false,phase:'index',world,selected:sel,width,height,startedAt};
    }
    const task=wayfindingTask;
    if(task.generation!==wayfindingGeneration||task.world!==world||task.selected!==sel||task.width!==width||task.height!==height){invalidateWayfinding();return;}
    const sliceStart=performance.now();let result=null;
    if(task.prep){const step=task.prep.next();if(step.done)task.prep=null;}
    if(!task.prep&&settled){
      if(!task.search){
        const selected=visuals.nodes.find(n=>n.lv.i===sel);if(!selected)return;
        placeStarters();scene.updateMatrixWorld(true);
        const canvasRect=canvas.getBoundingClientRect(),hudRects=[...host.querySelectorAll('.gm-ow__top')].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height),bottomRects=[$('card'),$('compass')].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
        const topInset=Math.max(8,...hudRects.map(r=>r.bottom-canvasRect.top+8)),bottomInset=bottomRects.length?Math.max(8,...bottomRects.map(r=>canvasRect.bottom-r.top+8)):8;
        task.search=createWayfindingPlan({actions:visuals.actions.filter(a=>a.root.visible),selected:selected.pos,camera:camera.clone(),width,height,unit:region.unitScale,pixelsPerMetre:ppm(selected.pos),topInset,bottomInset,occluders:[region.root,visuals.context.group],groundOccluders:[region.root],groundFloors:visuals.context.group.children.filter(n=>n.isMesh&&n.visible&&['CircleGeometry','PlaneGeometry'].includes(n.geometry.type)&&!n.material.transparent),groundPath:region.route,fineOccluders:[visuals.gates,visuals.posts],protectedLabels:visuals.nodes.map(n=>n.label),protectedActors:[hero?.root,companion?.root,...starterActors.filter(a=>a.root.visible).map(a=>a.root)].filter(Boolean)});
        wayfindingReport.phase='placement';
      }
      do{const step=task.search.next();if(step.done){result=step.value;break;}}while(performance.now()-sliceStart<5);
    }
    const elapsed=performance.now()-sliceStart;task.cpuMilliseconds+=elapsed;wayfindingReport.workCpuMilliseconds=task.cpuMilliseconds;task.maxSliceMilliseconds=Math.max(task.maxSliceMilliseconds,elapsed);wayfindingReport.maxSliceMilliseconds=task.maxSliceMilliseconds;
    if(elapsed>.05)task.slices.push({at:sliceStart,milliseconds:elapsed});
    if(result){
      const finishedAt=performance.now();wayfindingReport={...result,complete:true,phase:'ready',world,selected:sel,width,height,startedAt:task.startedAt,finishedAt,milliseconds:task.cpuMilliseconds,totalMilliseconds:task.cpuMilliseconds,durationMilliseconds:finishedAt-task.startedAt,maxSliceMilliseconds:task.maxSliceMilliseconds,slices:task.slices,preparation:task.preparation,canceled:canceledWayfinding.slice()};
      wayfindingTask=null;wayfindingDirty=false;loadingStatus.finish();renderer.shadowMap.needsUpdate=true;
    }
  }
  function focusNode(immediate=false){kick();$('lock').hidden=true;travelView=true;invalidateWayfinding();const n=visuals?.nodes.find(n=>n.lv.i===sel);if(!n||!region)return;const target=n.pos.clone();if(aspect<.9){const next=visuals.nodes[n.index+1];if(config.family==='pip'&&next)target.lerp(next.pos,.35);}view.tPanX=(target.x-region.cameraTarget.x)/region.unitScale;view.tPanZ=(target.z-region.cameraTarget.z)/region.unitScale;view.tZoom=Math.min(.62,Math.max(5.5,Math.min(aspect<.9?(config.family==='pip'?12:16):11,height/42))*region.unitScale/span);if(immediate){view.panX=view.tPanX;view.panZ=view.tPanZ;view.zoom=view.tZoom;arrivalFrom.copy(n.pos);}}
  function overviewTarget(){
    if(!region||!visuals)return{zoom:1,panX:0,panZ:0};
    const base=fitCam.clone(),s=spherical.clone();s.phi=THREE.MathUtils.clamp(s.phi,.22,1.36);base.position.copy(region.cameraTarget).add(new THREE.Vector3().setFromSpherical(s));base.lookAt(region.cameraTarget);base.updateMatrixWorld(true);
    return fitRouteOverview({camera:base,points:visuals.nodes.map(n=>n.pos),target:region.cameraTarget,width,height,unit:region.unitScale,span});
  }
  function resetView(){kick();if(wayfindingTask)invalidateWayfinding();$('lock').hidden=true;if(worldView){worldView=false;worldTarget=0;pickerVisibility();}travelView=false;const target=overviewTarget();Object.assign(view,{tYaw:0,tPitch:0,tZoom:target.zoom,tPanX:target.panX,tPanZ:target.panZ});}
  /** Pixels per metre at a world point, for the perspective camera. */
  function ppm(point){return height/(2*TAN*Math.max(.5,camera.position.distanceTo(point)));}
  function resize(){terrain.invalidate();invalidateWayfinding();const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);aspect=width/height;renderer.setPixelRatio(LOW_GPU?.6:Math.min(1.5,devicePixelRatio||1));renderer.setSize(width,height,false);fit();worldFit();if(worldView){/* the frame follows worldFit */}else if(travelView)focusNode();else if(region){const target=overviewTarget();Object.assign(view,{tZoom:target.zoom,tPanX:target.panX,tPanZ:target.panZ});}kick();}
  function kick(){if(active&&!raf&&!destroyed){last=0;raf=requestAnimationFrame(frame);}}
  motionPreference.addEventListener('change',kick);
  /** Level numbers hang over their gates at a fixed size in the world, so they grow and shrink with the camera like everything else. */
  function placeBadges(){
    if(!visuals)return;
    const size=BADGE_SIZE*region.unitScale;
    for(const n of visuals.nodes){n.label.position.copy(n.pos);n.label.position.y+=1.65*region.unitScale;n.label.scale.setScalar(size);n.label.visible=worldK<.5;}
  }
  function frame(t){
    raf=0;if(!active||destroyed)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;const time=t/1000,reduced=motionPreference.matches;
    if(journal.open)return;
    if(region){
      const smooth=reduced?1:1-Math.exp(-dt*8);
      for(const key of ['yaw','pitch','zoom','panX','panZ']) {
        const target=view['t'+key[0].toUpperCase()+key.slice(1)],delta=target-view[key];
        view[key]=Math.abs(delta)<1e-6 ? target : view[key]+delta*smooth;
      }
      worldK+=(worldTarget-worldK)*(reduced?1:1-Math.exp(-dt*3.4));if(Math.abs(worldTarget-worldK)<.003)worldK=worldTarget;
      look.copy(region.cameraTarget);look.x+=view.panX*region.unitScale;look.z+=view.panZ*region.unitScale;if(travelHold){if(travelHold.context.state?.ready!==false||t-travelHold.since>900){travelHold=null;finishVeil();}else entryAt=t;}
      const travelLength=reduced?0:travelMs,progress=travelLength?Math.min(1,(t-entryAt)/travelLength):1,arrival=1-progress;if(arrival>0)look.lerp(arrivalFrom,arrival*arrival*(3-2*arrival));if(departing&&progress>=1){departing.group.visible=false;departing.context.group.visible=false;arch?.setFull(departingIndex,false);departing=null;departingIndex=-1;}look.y=travelView?(hero?.root.position.y??region.cameraTarget.y)+(aspect<.9?1.5:.7)*region.unitScale:region.cameraTarget.y;
      if(hop&&hero){look.x=hero.root.position.x;look.z=hero.root.position.z;}
      const we=ease01(worldK);if(we>0)look.lerp(worldLook,we);
      const phi0=THREE.MathUtils.clamp(spherical.phi-view.pitch,.22,1.36),theta0=spherical.theta+view.yaw,phi=we>0?THREE.MathUtils.lerp(phi0,WORLD_PHI,we):phi0,theta=we>0?theta0+(((WORLD_THETA-theta0+Math.PI*3)%(Math.PI*2))-Math.PI)*we:theta0;
      let h=span*.5*view.zoom;if(departH&&progress<1)h=THREE.MathUtils.lerp(departH,h,ease01(progress));if(travelDistance&&progress<1){const peak=Math.max(1,travelDistance*.62/aspect/h);h*=1+(peak-1)*Math.sin(Math.PI*progress);}
      let distance=h/TAN;if(we>0)distance=THREE.MathUtils.lerp(distance,worldDist,we);lastH=distance*TAN;lastLook.copy(look);
      offset.setFromSphericalCoords(distance,phi,theta);camera.position.copy(look).add(offset);camera.lookAt(look);camera.updateMatrixWorld(true);
      placeBadges();arch?.update(time,{showCurrent:worldK>.25});
      if(sea)sea.setSky(1e5,1,0);
      if(wayfindingDirty&&!starterPicking&&travelView&&regionIndex===world){
        const settled=!hop&&worldK<.01&&t-entryAt>travelLength&&Math.abs(view.zoom-view.tZoom)<.0002&&Math.abs(view.panX-view.tPanX)+Math.abs(view.panZ-view.tPanZ)<.002&&Math.abs(view.yaw-view.tYaw)+Math.abs(view.pitch-view.tPitch)<.002;
        advanceWayfinding(settled);
      }
      if(!travelView&&regionIndex===world&&(wayfindingReport?.phase!=='overview'||wayfindingReport.width!==width||wayfindingReport.height!==height)){
        if(wayfindingTask)invalidateWayfinding();wayfindingDirty=false;wayfindingReport={complete:true,phase:'overview',world,selected:sel,width,height};loadingStatus.finish();
      }
      for (const held of regionCache.values()) {
        // A cached region already has a reduced twin beyond the route.
        const visible = held.region===region || held.visuals===departing;
        held.region.root.visible=visible;
        if (visible) held.region.update(time,reduced);
      }
      if(sea){sea.update(reduced?0:time,look);}
      if(hop&&hero){const k=Math.min(1,(t-hop.start)/hop.duration),e=k*k*(3-2*k),d=THREE.MathUtils.lerp(hop.from,hop.to,e);region.pointAtDistance(d,hero.root.position);hero.root.position.y+=(.07+(reduced?0:Math.abs(Math.sin(k*Math.PI*6))*.06))*region.unitScale;region.pointAtDistance(d+Math.sign(hop.to-hop.from)*.04*region.unitScale,ahead);hero.root.rotation.y=Math.atan2(ahead.x-hero.root.position.x,ahead.z-hero.root.position.z);if(companion){companion.root.position.copy(hero.root.position);companion.root.position.x-=.6*region.unitScale;companion.root.rotation.y=hero.root.rotation.y;}renderer.shadowMap.needsUpdate=true;if(k===1){hop=null;placeHero();}}
      if(hop&&hero)placeStarters(hero.root.position);else if(starterPicking){placeStarters();for(const a of visuals.actions.filter(a=>a.action.starter)){const scale=ppm(a.root.position);a.face.scale.set(85/scale,25/scale,1);}wayfindingReport={...wayfindingReport,complete:true,phase:'starter-choice',world,selected:sel,width,height};}
      for(const a of starterActors)if(a.root.visible)a.animate(reduced?0:dt,!!hop,time);
      hero?.animate(reduced?0:dt,!!hop,time);companion?.animate(reduced?0:dt,!!hop,time);
      if(visuals){visuals.ring.material.opacity=reduced?.8:.72+Math.sin(time*3)*.15;}
      terrain.render(renderer,scene,camera,region,arch,!hop&&!departing&&!revealing&&!pending&&!wayfindingTask&&progress===1,visuals);
    }else renderer.render(scene,camera);
    // The full-resolution map can rest indefinitely with reduced motion.
    // Uploads, camera input, route planning and island changes all wake it.
    if(reduced && !hop && !travelHold && !pending && !revealing &&
       !departing && !wayfindingTask && !(wayfindingDirty&&travelView&&!starterPicking&&region))return;
    if(active && !destroyed && !raf)raf=requestAnimationFrame(frame);
  }
  function pick(e){
    if(!visuals||regionIndex!==world)return -1;const rect=canvas.getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ndc,camera);
    for(const a of starterActors){if(a.root.visible&&ray.intersectObject(a.root,true).length)return {starter:a.id};}
    if(starters.length&&hero?.root.visible&&ray.intersectObject(hero.root,true).length)return{starterMenu:true};
    // Sprite raycasts hit the whole square, including its transparent corners.
    // Respect the painted badge so a nearer empty corner cannot steal a tap
    // from the visible neighbouring level (especially in the full overview).
    const badgeHit=ray.intersectObjects(visuals.nodes.map(n=>n.label),false).find(hit=>{
      const image=hit.object.material.map.image,uv=hit.uv;
      if(!uv)return false;
      const x=Math.max(0,Math.min(image.width-1,Math.floor(uv.x*image.width))),y=Math.max(0,Math.min(image.height-1,Math.floor((1-uv.y)*image.height)));
      return image.getContext('2d').getImageData(x,y,1,1).data[3]>=128;
    });if(badgeHit)return visuals.nodes.find(n=>n.label===badgeHit.object).lv.i;
    const actions=visuals.actions.filter(a=>a.root.visible),faceHit=ray.intersectObjects(actions.map(a=>a.face),false)[0];if(faceHit){const action=actions.find(a=>a.face===faceHit.object).action;if(!wayfindingTask||action.starter||action.overview)return action;}
    const hit=ray.intersectObjects([visuals.pads,visuals.gates,visuals.posts],false)[0];if(hit)return visuals.nodes[hit.object===visuals.posts?Math.floor(hit.instanceId/2):hit.instanceId].lv.i;
    let nearAction=null,nearDistance=24;for(const a of actions){const p=a.face.getWorldPosition(new THREE.Vector3()).project(camera),distance=Math.hypot((p.x*.5+.5)*rect.width-(e.clientX-rect.left),(-p.y*.5+.5)*rect.height-(e.clientY-rect.top));if(distance<nearDistance){nearDistance=distance;nearAction=a.action;}}if(nearAction&&(!wayfindingTask||nearAction.overview))return nearAction;
    let best=-1,distance=24;
    for(const n of visuals.nodes){const p=n.label.position.clone().project(camera),d=Math.hypot((p.x*.5+.5)*rect.width-(e.clientX-rect.left),(-p.y*.5+.5)*rect.height-(e.clientY-rect.top));if(d<distance){distance=d;best=n.lv.i;}}
    return best;
  }
  const pinch=()=>{const[a,b]=[...pointers.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
  const panBy=(dx,dy)=>{const k=span/(region?.unitScale??1)/height*view.zoom;view.tPanX=THREE.MathUtils.clamp(view.tPanX-dx*k,-12,12);view.tPanZ=THREE.MathUtils.clamp(view.tPanZ-dy*k,-12,12);};
  canvas.addEventListener('pointerdown',e=>{try{canvas.setPointerCapture(e.pointerId);}catch{/* synthetic or already released pointer */}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:pointers.size>1?99:0,pan:e.button===2||e.shiftKey,pinch:pointers.size===2?pinch():null};});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!drag||worldView)return;kick();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){if(wayfindingTask)invalidateWayfinding();const p=pinch();if(drag.pinch&&arch&&view.tZoom*drag.pinch.d/Math.max(1,p.d)>1.75&&view.tZoom>=1.6){enterWorld();drag.pinch=p;return;}if(drag.pinch){view.tZoom=THREE.MathUtils.clamp(view.tZoom*drag.pinch.d/Math.max(1,p.d),.14,1.7);panBy(p.x-drag.pinch.x,p.y-drag.pinch.y);}drag.pinch=p;return;}const dx=e.clientX-drag.lx,dy=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY;drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));if(drag.moved<6)return;if(wayfindingTask)invalidateWayfinding();if(drag.pan)panBy(dx,dy);else{view.tYaw-=dx*.006;view.tPitch=THREE.MathUtils.clamp(view.tPitch+dy*.004,-.4,.6);}});
  canvas.addEventListener('pointerup',e=>{kick();pointers.delete(e.pointerId);if(!drag)return;const moved=drag.moved;if(pointers.size){const remaining=pointers.values().next().value;drag.pinch=null;drag.x=drag.lx=remaining.x;drag.y=drag.ly=remaining.y;drag.moved=99;return;}drag=null;if(moved<8&&worldView){const k=pickIsland(e);if(k>=0)goIsland(k);return;}if(moved<8&&state.worldOpen(world)){const i=pick(e);if(i===-1&&arch){const k=pickIsland(e);if(k>=0){goIsland(k);return;}}if(i&&typeof i==='object'){if(i.starterMenu){openStarterPicker();}else if(i.starter){closeStarterPicker();onStarter?.(i.starter);}else if(i.sound){toggleSound();}else if(i.overview){if(travelView)resetView();else focusNode();}else if(i.play&&state.open(sel)&&!hop)onPlay(sel);else if(i.region!==undefined){if(state.worldOpen(i.region))setWorld(i.region);else{$('lock').textContent=state.need(i.region);$('lock').hidden=false;}}return;}if(i>=0&&state.open(i)){if(i===sel&&!hop){if(travelView)onPlay(i);else focusNode();}else moveTo(i);}else if(i>=0){sel=i;paintNodes();syncDom();}}});
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);drag=null;});canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{kick();if(wayfindingTask)invalidateWayfinding();e.preventDefault();if(worldView){if(e.deltaY<0)leaveWorld();return;}if(arch&&e.deltaY>0&&view.tZoom>=1.6){enterWorld();return;}view.tZoom=THREE.MathUtils.clamp(view.tZoom*Math.exp(e.deltaY*.0012),.14,1.7);},{passive:false});
  canvas.addEventListener('dblclick',resetView);canvas.style.touchAction='none';
  host.addEventListener('click',e=>{
    const b=e.target.closest('[data-ow],[data-ow-level],[data-region]');
    if(!b)return;
    if(b.dataset.region!==undefined){setWorld(Number(b.dataset.region));return;}
    if(b.dataset.owLevel!==undefined){
      const index=Number(b.dataset.owLevel);
      if(!state.open(index))return;
      journal.close();
      if(worldView)leaveWorld();
      if(sel!==index)moveTo(index);
      else {if(starterPicking)closeStarterPicker();focusNode();kick();}
      $('play')?.focus({preventScroll:true});
      return;
    }
    const action=b.dataset.ow;
    if(action==='levels')journal.show();
    else if(action==='sound')toggleSound();
    else if(action==='reset')resetView();
    else if(action==='worldview')worldView?leaveWorld():enterWorld();
    else if(action==='prev')setWorld(world-1);
    else if(action==='next')setWorld(world+1);
    else if(action==='play'&&state.open(sel)){cancelPrefetch();onPlay(sel);}
  });
  function key(e){
    if(!active||e.target.closest?.('input,textarea,select,dialog'))return false;
    if(e.code==='KeyJ'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){journal.show();return true;}
    if(starterPicking&&e.key==='Escape'){closeStarterPicker();return true;}
    if(arch&&(e.key==='w'||e.key==='W')&&!e.ctrlKey&&!e.metaKey){worldView?leaveWorld():enterWorld();return true;}if(worldView&&e.key==='Escape'){leaveWorld();return true;}if(e.key==='Home'){if(worldView)leaveWorld();else resetView();return true;}const open=worlds.find(w=>w.index===world).levels.filter(l=>state.open(l.i)),k=open.findIndex(l=>l.i===sel);if(e.key==='PageDown'||(e.key==='ArrowRight'&&e.shiftKey))setWorld(world+1);else if(e.key==='PageUp'||(e.key==='ArrowLeft'&&e.shiftKey))setWorld(world-1);else if(e.key==='ArrowRight'&&k>=0&&k<open.length-1)moveTo(open[k+1].i);else if(e.key==='ArrowLeft'&&k>0)moveTo(open[k-1].i);else if((e.key==='Enter'||e.key===' ')&&state.open(sel)&&!e.target.closest?.('button'))onPlay(sel);else return false;return true;}
  const observer=new ResizeObserver(()=>{if(active)resize();});observer.observe(canvas);
  return {
    syncSound,
    changeCup() {
      // Only the profile and level descriptions change. Keep the four
      // authored islands, the hero and the renderer resident.
      for (const w of worlds) for (const lv of w.levels) lv.name = levels[lv.i].name;
      journal.close(); delete $('journey').dataset.key;
      revealed = null; lastCurrent = -1;
      if (active) this.refresh();
    },
    activate(){window.__owView=debugView;if(active)return;active=true;resize();if(regionIndex>=0)prefetchNeighbours();if(!initialized){initialized=true;lastCurrent=state.current();sel=lastCurrent;setWorld(levels[sel]?.world??0,{keepSel:true});}else{syncDom();kick();setTimeout(playReveals,500);}},
    deactivate(){journal.close();terrain.clear();cancelPrefetch();if(starterPicking)closeStarterPicker();if(wayfindingTask)invalidateWayfinding();active=false;if(raf)cancelAnimationFrame(raf);raf=0;},
    refresh(){const current=state.current();if(!initialized||current!==lastCurrent){lastCurrent=current;sel=current;setWorld(levels[sel]?.world??0,{keepSel:true});}else{paintNodes();syncDom();placeHero();kick();setTimeout(playReveals,500);}},key,
    async refreshHero(){try{await ensureActors();placeHero();placeStarters();invalidateWayfinding();kick();}catch(error){console.error('[games] companion change failed',error);versionMismatch=error.code==='ASSET_VERSION_MISMATCH';loadingStatus.fail(versionMismatch?'The game was updated. Reload the page.':'Your companion could not be loaded.',{action:retryLoad,label:versionMismatch?'Reload':'Retry'});}},
    get selected(){return sel;},get world(){return world;},get interactive(){return regionIndex===world&&!pending;},get loaded(){return regionIndex===world&&!pending&&region?.detail==='full';},get ready(){return pending??Promise.resolve();},get fullyLoaded(){return (pending??Promise.resolve()).then(()=>regionCache.get(regionIndex)?.upgrade);},
    destroy(){journal.close();motionPreference.removeEventListener('change',kick);terrain.dispose();finish.dispose();clearTimeout(horizonTimer);clearTimeout(tourTimer);cancelPrefetch();wayfindingTask?.prep?.return();wayfindingTask?.search?.return();loadingStatus.finish();destroyed=true;serial++;active=false;cancelAnimationFrame(raf);observer.disconnect();themeObserver.disconnect();themeMedia.removeEventListener('change',background);skyTexture?.dispose();for(const held of regionCache.values()){releaseVisuals(held.visuals);held.region.release();}regionCache.clear();heroVersion++;hero?.release();companion?.release();for(const a of starterActors)a.release();shading?.dispose();library.dispose();actors.dispose();env.dispose();arch?.dispose();sea?.dispose();renderer.dispose();}
  };
}

// a soft five-point star for the node star rows
const STAR_GEO = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 });
  g.center();
  return g;
})();
