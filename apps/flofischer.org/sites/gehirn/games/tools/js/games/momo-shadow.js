/** A hero has many triangles smaller than one shadow texel. Keep a
 * dedicated short range for shadow depth, independent of screen zoom. */
import { prepareSkin } from './skin-detail.js';

export function prepareShadows(actor, {cells=0,depth=true}={}) {
  return prepareSkin(actor.scene,{cells,depth});
}

// No other caster in a regular survival round. A 384px map close to the
// hero has the same world texel size as a 1024px map spanning a boss fight.
export function focusShadow(light,session) {
  const shadow=light.shadow,c=shadow.camera;
  const wide=!!(session.L.boss||session.gen||session.night);
  const size=wide?1024:384;
  if(shadow.mapSize.x===size)return;
  shadow.map?.dispose();
  shadow.map=null;
  shadow.mapSize.set(size,size);
  c.right=c.top=11*size/1024;
  c.left=c.bottom=-c.right;
  c.updateProjectionMatrix();
  shadow.needsUpdate=true;
}
