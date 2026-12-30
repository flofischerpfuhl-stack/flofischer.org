/** The tournament is played on a tabletop. This module owns only Bounce scenery. */
import { THREE as T, applyIbl } from './three-kit.js';
import { cabinet } from './tanks-grandstand.js';
import { GameCrowd } from './crowd-motion.js';
import { bakeCrowd } from '../../games-assets/fernworld/runtime/baked-crowd.js';
import { ToyInstances } from './tanks-art.js';
export const TABLETOP_FOLIAGE=[['ALPINE_FERN','ALPINE_BLOOM'],['SUCCULENT_ROSETTE','DESERT_BLOOM'],['ALPINE_DWARF_PINE','SNOWCAP_SHRUB'],['BASALT_ROOT_SHRUB','EMBER_BLOOM']];
const mx=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
const pose=(x,y,z,scale=1,yaw=0)=>mx.compose(p.set(x,y,z),q.setFromAxisAngle(up,yaw),s.setScalar(scale));
// Native humans face +Z. Aim them into the tournament, with small individual
// deviations and irregular breathing phases rather than a drilled straight row.
const spectatorPhase=i=>(i*.7639320225)%2;
const spectatorTime=(i,time)=>time*(.92+(i%5)*.04)+spectatorPhase(i);
export class TabletopWorld {
  static async create(library,world,env){
    const [a,b,spectator]=await Promise.all([...TABLETOP_FOLIAGE[world].map(id=>library.template(id,'lo')),library.template('MINER_HUMAN','far')]);
    const table=new TabletopWorld(world);
    try{
      for(const [k,template]of [a,b].entries()){
        const batch=new ToyInstances(template,table.root,20);table.batches.push(batch);batch.begin();
        for(let i=0;i<14;i++){
          const side=i%2?1:-1, along=-5.98+Math.floor(i/2)*1.98;
          const size=(k?.7:.85)+Math.sin(i*3.1+1.23*k)*.11;
          batch.add(pose(side*(11.82+k*.115),.37,along-.073*k,size,Math.sin(i*3)*2));
        }
        batch.end();
      }
      // Repeated living spectators stay outside the toy field: one GPU crowd,
      // no mixers and no full-resolution crowd shadows.
      table.atlas=bakeCrowd(spectator,{fps:12,clipNames:['Idle','Rescue_Cheer']});
      table.crowd=new GameCrowd(table.atlas,12);table.root.add(table.crowd.root);
      for(let i=0;i<12;i++){
        const x=(i-5.5)*1.6,yaw=Math.atan2(-x,7.95)+Math.sin(i*2.4)*.14;
        table.crowd.setMatrix(i,pose(x,.75,-7.95+.054*Math.sin(i),.94+.072*Math.cos(i*2.65),yaw));
        table.crowd.setPose(i,'Idle',spectatorTime(i,0));
      }
      table.crowd.setCount(12);table.crowd.flush();
      applyIbl(table.root,env,.65);return table;
    }catch(e){table.dispose();throw e;}
  }
  constructor(world){
    this.textures=[];this.root=new T.Group();this.root.name='Concordia tournament tabletop';this.batches=[];this.owned=new T.Group();this.root.add(this.owned);
    cabinet(this,world);
  }
  update(time,won=false){
    if (!this.crowd) return;
    const pose = won ? 'Rescue_Cheer' : 'Idle', { motion } = this.crowd;
    let changed = false;
    for (let i=0; i<12; i++) {
      const frame = this.crowd.frame(pose,spectatorTime(i,time),true);
      if (motion.getX(i) === frame) continue;
      motion.setXYZ(i,frame,frame,0); changed = true;
    }
    if (changed) motion.needsUpdate = true;
  }
  dispose(){this.root.removeFromParent();this.crowd?.dispose();this.atlas?.dispose();for(const b of this.batches)b.dispose();const geo=new Set(),mats=new Set();this.owned.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);});for(const g of geo)g.dispose();for(const m of mats)m.dispose();for(const t of this.textures)t.dispose();}
}
