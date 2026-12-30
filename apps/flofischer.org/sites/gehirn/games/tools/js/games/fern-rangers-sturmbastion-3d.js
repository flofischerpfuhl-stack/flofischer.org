import { THREE as T, addLights, applyIbl, projector, Particles } from './three-kit.js';
import { Harbour } from './fern-rangers-harbour.js';
import { RangersArt, transform } from './fern-rangers-art.js';
import { propClips } from './fern-rangers-props.js';
import { gateX } from './fern-rangers-sturmbastion.js';
import { Batch, mtx } from './world/decor.js';
/** A fixed corridor shares the game's WebGL context. Logical group strength is
 * independent of this 160-person visual sample. All source scales are metres. */
export class Sturmbastion3D {
    constructor(renderer, env, postAA = null) { this.renderer = renderer; this.postAA = postAA; this.env = env; this.scene = new T.Scene(); this.scene.background = new T.Color(0xa3c4ce); this.scene.fog = new T.Fog(0xa3c4ce, 65, 100); this.camera = new T.PerspectiveCamera(54, 1, .1, 140); this.camera.position.set(0, 22, 15); this.camera.lookAt(0, 0, -17); addLights(this.scene, { shadowBox: 20, mapSize: 1024 }); this.art = new RangersArt(this.scene, env); this.props = new Map(); this.labels = []; this.cells = new Map(); this.groups = [];
        this.static = new T.Group(); this.scene.add(this.static); this.w = 1; this.h = 1; }
    async prepare(s,{onProgress,signal}={}) {
        const started=performance.now(),warm=!!this.loaded,check=()=>signal?.throwIfAborted();check();this.art.library.setProgressListener(onProgress,signal);
        try {onProgress?.({phase:'prepare',stage:'Sturmbastion vorbereiten …',done:false});
        if (!this.loaded) {
            await this.art.prepareTroops();
            for (const id of ['KLONK', 'HULK'])
                await this.art.batch(id, 160, 'far');
            for (const id of ['STURMBASTION_CORRIDOR_TILE', 'STURMBASTION_GATE_FRAME', 'STURMBASTION_DEFLECTOR', 'ROAD_BLOCK']) {
                check();const t = await this.art.template(id, 'lo');
                this.props.set(id, await this.art.batch(id, 60, 'lo', propClips(t)));
            }
            this.sender = await this.art.actor('STURMBASTION_SENDER', 'lo');
            this.barrier = await this.art.actor('STURMBASTION_NUMBER_BARRIER', 'lo');
            this.core = await this.art.actor('STURMBASTION_NUMBER_BARRIER', 'lo');
            const base = new Batch(), glow = new Batch();
            // Harbour wall, quay lamps and vegetation are shared authored channel assets.
            for (const id of ['fw_wall_stone_straight', 'fw_street_light_sporecell', 'fw_basalt_columns', 'meadow_reed', 'fw_bridge_wood']) {
                check();const groups = await this.art.library.model(id, 'lo');
                for (let k = 0; k < (id === 'fw_bridge_wood' ? 2 : 5); k++)
                    for (const side of [-1, 1]) {
                        const x = side * ({ fw_wall_stone_straight: 8, fw_street_light_sporecell: 6.2, fw_basalt_columns: 14, meadow_reed: 10.5, fw_bridge_wood: 9 }[id]), z = -k * (id === 'fw_bridge_wood' ? 28 : 12) - 4;
                        for (const g of groups)
                            (g.mat === 'glow' ? glow : base).add(g.geometry, mtx([x, id === 'fw_basalt_columns' ? -.45 : -.05, z], [0, id === 'fw_wall_stone_straight' ? Math.PI / 2 : side * .3, 0], 1));
                    }
            }
            this.static.add(base.mesh(), glow.mesh({ glow: true }));
            for (const side of [-1, 1]) {
                const quay = new T.Mesh(new T.BoxGeometry(6, 1.2, 64), new T.MeshStandardMaterial({ color: 0x657879, roughness: .9 }));
                quay.position.set(side * 8, -.65, -28);
                this.static.add(quay);
            }
            this.harbour = new Harbour(this.scene, this.static, this.props.get('STURMBASTION_CORRIDOR_TILE').root);
            this.head = this.sender.scene.getObjectByName('HeadPivot');
            this.transport = new Particles(this.scene, 24, new T.OctahedronGeometry(.14), new T.MeshBasicMaterial({ color: 0x85e4ff }));
            this.tempo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x53d8da, transparent: true, opacity: .32, depthWrite: false }));
            this.tempo.rotation.x = -Math.PI / 2;
            this.scene.add(this.tempo);
            applyIbl(this.scene, this.env, .55);
            this.loaded = true;
        }
        check();this.art.reset();this.resultAt=null;this.session=s;this.labelCount=0;this.transport.begin();this.transport.end();
        this.render(s);if(!warm){onProgress?.({phase:'compile',done:false});const t=performance.now();await this.renderer.compileAsync(this.scene,this.camera);check();onProgress?.({phase:'compile',done:true,milliseconds:performance.now()-t});}
        this.prepareMetrics={milliseconds:performance.now()-started,reused:warm,batches:this.art.batches.size,actors:this.art.actors.length};onProgress?.({phase:'prepare',stage:'Sturmbastion bereit',done:true,cache:warm?'bonus':'cold'});
        }finally{this.art.library.setProgressListener(null);}
    }
    resize(w, h) {
        if(w===this.w && h===this.h && this.projection) return;
        this.w=w;this.h=h;
        // Put both endpoints inside the visible interval between the score
        // and the controls. Leave more space at the edges in portrait.
        const cam=this.camera,top=Math.min(.22,(h<460?58:112)/h),bottom=Math.min(.26,(h<490?59:100)/h);
        cam.aspect=w/h;
        const low=Math.atan2(22,14.4),high=Math.atan2(18.8,69);
        const mid=(low+high)*.5;
        const tan=Math.max(.238/cam.aspect,Math.tan((low-high)/2)/(1-top-bottom));
        cam.fov=2*Math.atan(tan)*180/Math.PI;
        cam.lookAt(0,0,15-22/Math.tan(mid));
        cam.updateProjectionMatrix();
        cam.projectionMatrix.elements[9]=top-bottom;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        cam.updateMatrixWorld(true);
        const pr=projector(cam,w,h);
        this.projection=(x,z,y=0)=>{
            const a=pr(x,y,-z),b=pr(x+1,y,-z);
            a.s=b.x-a.x;return a;
        };
        const a=this.projection(0,0);
        this.layout={ppu:a.s,cx:a.x,toWorldX:x=>(x-a.x)/a.s};
    }
    put(id, x, z, { y = 0, clip = 'Rest', time = 0, yaw = 0, width = 1 } = {}) { const m = transform(x, y, -z, yaw).clone(); m.scale(new T.Vector3(width, 1, 1)); this.props.get(id).add(m, clip, time, { loop: false }); }
    text(text,x,y,z,fill) {
        const label=this.labels[this.labelCount]??={};
        label.text=text;label.x=x;label.y=y;label.z=z;label.fill=fill;this.labelCount++;
    }
    render(s,view={}) {
        if (!this.loaded) return;
        this.art.begin();
        this.labelCount = 0;
        for (let z = 0; z <= 56; z += 8)
            this.put('STURMBASTION_CORRIDOR_TILE', 0, z);
        for (const [i, g] of s.L.gates.entries()) {
            const x = gateX(g, s.t);
            this.put('STURMBASTION_GATE_FRAME', x, g.z, { width: g.width / 2.2 });
        }
        for (const b of s.L.blocks || [])
            this.put('ROAD_BLOCK', gateX(b, s.t), b.z, { width: b.width / 2.01 });
        this.barrier.scene.visible = !!s.barrier;
        if (s.barrier) {
            const b = s.barrier;
            this.barrier.scene.position.set(b.x, 0, -b.z);
            this.barrier.pose(b.hp ? 'Idle' : 'Deplete', b.hp ? 0 : s.t - b.openedAt);
            if (b.hp > 0) this.text(String(b.hp), b.x, 2.65, b.z, '#ffe4aa');
        }
        this.core.scene.visible = true;
        this.core.scene.position.set(0, 0, -s.L.length - 1);
        this.core.scene.scale.set(2, 1, 1);
        this.core.pose(s.core ? 'Idle' : 'Deplete', s.result ? s.t - (this.resultAt ?? s.t) : 0);
        if (s.result && this.resultAt == null)
            this.resultAt = s.t;
        if (!s.result)
            this.resultAt = null;
        if (s.L.deflector) {
            const d = s.L.deflector, phase = Math.sin(s.t * d.speed);
            this.put('STURMBASTION_DEFLECTOR', -2, d.z, { clip: phase < 0 ? 'MotionLeft' : 'MotionRight', time: Math.abs(phase) * .5 });
        }
        this.sender.scene.visible = true;
        this.sender.scene.position.set(s.px, 0, 0);
        this.sender.scene.rotation.y = Math.PI;
        this.sender.pose(s.reserve > 0 ? 'Release' : 'Idle', s.reserve > 0 ? (s.t % s.L.emitEvery) / s.L.emitEvery * .4 : 0, false);
        const head = this.head;
        if (head)
            head.rotation.y = Math.max(-.349, Math.min(.349, (s.tx - s.px) * .12));
        this.tempo.visible = !!s.L.tempo;
        if (s.L.tempo) {
            const t = s.L.tempo;
            this.tempo.position.set(t.x, .035, -t.z - t.length / 2);
            this.tempo.scale.set(t.width, t.length, 1);
        }
        // Sample across the full front, instead of truncating the first groups. Labels
        // expose exact aggregate strength even when one figure represents many people.
        const cells = this.cells,alive=this.groups;
        cells.clear();
        let count=0;
        for (const g of s.groups) {
            if (g.n <= 0) continue;
            const key=((Math.round(g.x*2)*128+Math.floor(g.z/1.5))*2+(g.side===1?1:0))*2+(g.heavy?1:0);
            let c=cells.get(key);
            if(!c){
                c=alive[count++]??={};
                c.n=g.n;c.x=g.x;c.z=g.z;c.side=g.side;c.id=g.id;c.heavy=g.heavy;
                cells.set(key,c);
            }else c.n+=g.n;
        }
        const budget=128,per=Math.max(1,Math.floor(budget/Math.max(1,count))),stride=Math.max(1,Math.ceil(count/budget));
        let used = 0;
        for (let k = 0; k < count && used < budget; k += stride) {
            const g = alive[k], n = Math.min(g.n, per, budget - used, 6);
            for (let i = 0; i < n; i++) {
                const x = g.x + (i % 3 - 1) * .56, z = g.z - Math.floor(i / 3) * .45;
                if (g.side === 1) {
                    let species = (g.id + i) % 15 + 1;
                    this.art.troop(species, x, -z, s.t, { yaw: Math.PI });
                }
                else
                    this.art.machine(g.heavy ? 'blorb' : 'zorbling', x, -z, s.t, { active: true, speed: s.L.speed, phase: g.id * .1 });
                used++;
            }
            if (g.n > 6 && this.labelCount < 33 && k % Math.max(1, Math.ceil(count / 10)) === 0)
                this.text(String(g.n), g.x, 2.1, g.z, g.side === 1 ? '#d7f7ff' : '#ffca95');
        }
        this.art.troop(0, Math.min(4.2, s.px + 1.1), -.6, s.t, { yaw: Math.PI });
        this.transport.begin();
        for (let i=Math.max(0,s.visualEvents.length-20); i<s.visualEvents.length; i++) {
            const e=s.visualEvents[i];
            const age = s.t - e.time;
            if (age < .5)
                this.transport.add(e.x, 1 + age * 3, -e.z, .4, e.type==='echo'?0xffd849:0x8ff0ff, age * 6);
        }
        this.transport.end();
        this.art.end();
        this.harbour.capture(this.renderer,this.scene,this.camera,!!view.dark);
        this.harbour.signal(s,view.reduced);
        if(this.postAA)this.postAA.render(this.renderer,this.scene,this.camera);
        else this.renderer.render(this.scene,this.camera);
    }
    projectFn() { return this.projection; }
    layoutFor() { return this.layout; }
    dispose() { this.harbour?.dispose(); this.art.dispose(); const geometries = new Set(), materials = new Set(); this.scene.traverse(o => { if (o.geometry)
        geometries.add(o.geometry); for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [])
        materials.add(m); }); for (const g of geometries)
        g.dispose(); for (const m of materials) {
        m.map?.dispose();
        m.dispose();
    } }
}
