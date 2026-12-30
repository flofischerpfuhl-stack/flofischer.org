/**
 * The 3D route menu often sits idle while the player studies the next level.
 * Retain only the opaque, unmoving terrain at the exact settled camera pose.
 * Keep the original scene and layers intact between calls for picks, route
 * searches and shadows. The first moving frame goes straight back to 3D.
 */
import * as T from 'three';
import { surfaceQuad, surfaceTarget } from './still-surface.js';

const STATIC = 23;
const opaque = m => !m.transparent && m.depthWrite && !m.isShaderMaterial && !m.userData.sea;

function collect(node, pivots, skip, list) {
  if (!node.visible || skip.has(node) || pivots.has(node.name) || node.isSkinnedMesh || node.morphTargetInfluences) return;
  if (node.isMesh && node.layers.isEnabled(0)) {
    if (!(Array.isArray(node.material) ? node.material.every(opaque) : opaque(node.material))) return;
    list.push({node,mask:node.layers.mask});
  }
  for (const child of node.children) collect(child,pivots,skip,list);
}

export class RouteTerrain {
  constructor(scene,renderer) {
    const aa=renderer.getContext().getContextAttributes()?.antialias;
    this.target=surfaceTarget(aa ? Math.min(renderer.capabilities.maxSamples,4) : 0);
    this.quad=surfaceQuad(this.target.texture,this.target.depthTexture);
    this.size=new T.Vector2();
    this.pose=new T.Matrix4();
    this.projection=new T.Matrix4();
    this.objects=[];
    this.frames=0;
    this.hits=0;
    scene.add(this.quad);
  }
  invalidate() {
    this.frames=0;
    this.objects.length=0;
  }
  clear() {
    this.invalidate();
    this.target.dispose();
  }
  dispose() {
    this.clear();
    this.quad.removeFromParent();
    this.quad.geometry.dispose();this.quad.material.dispose();
  }
  capture(renderer,scene,camera,region,arch,visuals) {
    const pivots=new Set((region.layout.motionRecipes || []).map(r=>r.node));
    const skip=new Set();
    for (const e of arch.entries) {
      skip.add(e.bank.group);
      skip.add(e.sign.group);
    }
    const list=this.objects;
    collect(region.root,pivots,skip,list);
    collect(arch.group,pivots,skip,list);
    // Fittings, gates and star scores change only with paintNodes.
    // Keep sprites and the moving selection ring live for hover and zoom.
    if(visuals) {
      for(const root of [visuals.context.group,visuals.pads,visuals.gates,visuals.posts,visuals.stars]) {
        collect(root,pivots,skip,list);
      }
    }
    const lights=[];
    scene.traverse(o=>{if(o.isLight && o.layers.isEnabled(0)) lights.push({node:o,mask:o.layers.mask});});
    const mask=camera.layers.mask, prev=renderer.getRenderTarget();
    renderer.getDrawingBufferSize(this.size);
    this.target.setSize(this.size.x,this.size.y);
    try {
      for (const {node} of list) node.layers.enable(STATIC);
      for (const {node} of lights) node.layers.enable(STATIC);
      camera.layers.set(STATIC);
      renderer.setRenderTarget(this.target);
      renderer.render(scene,camera);
    } finally {
      renderer.setRenderTarget(prev);
      camera.layers.mask=mask;
      for (const entry of list) entry.node.layers.mask=entry.mask;
      for (const entry of lights) entry.node.layers.mask=entry.mask;
    }
  }
  render(renderer,scene,camera,region,arch,ready,visuals) {
    if (!ready || !arch?.built || region.detail!=='full' ||
        (renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate) ||
        !this.pose.equals(camera.matrixWorld) || !this.projection.equals(camera.projectionMatrix)) {
      this.pose.copy(camera.matrixWorld);this.projection.copy(camera.projectionMatrix);
      this.invalidate();
      renderer.render(scene,camera);
      return;
    }
    // A single repeated frame during a pan shouldn't trigger a bake.
    if (++this.frames<4) { renderer.render(scene,camera); return; }
    if (!this.objects.length) this.capture(renderer,scene,camera,region,arch,visuals);
    const sky=scene.background;
    try {
      for (const e of this.objects) e.node.layers.mask=0;
      scene.background=null;
      this.quad.visible=true;
      renderer.render(scene,camera);
      this.hits++;
    } finally {
      this.quad.visible=false;
      scene.background=sky;
      for (const e of this.objects) e.node.layers.mask=e.mask;
    }
  }
}
