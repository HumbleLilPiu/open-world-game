// Draws one frame of the dry sea: sun shadows, the mirror image, the world itself, then film grade.
'use strict';

const SHADOW_SIZE = 2048, SHADOW_REACH = [26, 110, 460], MIRROR_SCALE = 0.5;

class SeaRenderer {
  constructor(canvas) {
    this.canvas = canvas; this.device = new GlDevice(canvas); this.prop = createPropPrograms(this.device); this.land = createLandAndSkyPrograms(this.device);
    this.grade = new FilmGrade(this.device); this.puffs = new DustAndSpray(this.device); this.shadow = this.device.createShadowArray(SHADOW_SIZE, 3); this.identity = M4.identity(); this.renderScale = 1; this.restBones = new Float32Array(16 * BONE_SLOTS); this.width = 0; this.mirrorIsLive = true;
    this.statics = []; this.chunks = []; this.noise = this.device.createNoiseTable(256);
  }
  resize(cssWidth, cssHeight, pixelRatio) {
    const outW = Math.max(16, Math.round(cssWidth * pixelRatio)), outH = Math.max(16, Math.round(cssHeight * pixelRatio)), w = Math.round(outW * this.renderScale) & ~1, h = Math.round(outH * this.renderScale) & ~1;
    if (this.width === w && this.height === h && this.canvas.width === outW && this.canvas.height === outH) return;
    this.canvas.width = outW; this.canvas.height = outH; this.width = w; this.height = h; const d = this.device; for (const t of [this.multi, this.scene, this.mirror]) d.releaseTarget(t);
    this.multi = d.createMultisampleTarget(w, h, d.maxSamples); this.scene = d.createTarget(w, h, { depth: true }); this.mirror = d.createTarget(Math.round(w * MIRROR_SCALE), Math.round(h * MIRROR_SCALE), { depth: true }); this.grade.resize(w, h);
  }

  // --- what gets drawn ---------------------------------------------------------------
  // item: { mesh, model?, bones?, grow?, at:[x,y,z], radius, reach?, shadows? }
  eachVisible(items, planes, eye, visit, cut = 1, onlyShadows = false) {
    for (const it of items) {
      if (onlyShadows && it.shadows === false) continue; const at = it.at, far = Math.hypot(at[0] - eye[0], at[2] - eye[2]) - it.radius; if (it.reach && far > it.reach * cut) continue;
      if (sphereInFrustum(planes, at[0], at[1], at[2], it.radius)) visit(it);
    }
  }
  drawProps(items, program, planes, eye, cut, onlyShadows) {
    const d = this.device; d.resetInstanceDefaults(); let grow = -1, skinned = -1, model = null; d.set({ uGrow: 0, uSkinned: 0, uModel: this.identity });
    this.eachVisible(items, planes, eye, (it) => {
      const g = it.grow || 0, s = it.bones ? 1 : 0, m = it.model || this.identity; if (g !== grow) d.set({ uGrow: grow = g }); if (s !== skinned) d.set({ uSkinned: skinned = s }); if (s) d.set({ uBones: it.bones }); if (m !== model) d.set({ uModel: model = m }); d.draw(it.far && Math.hypot(it.at[0] - eye[0], it.at[2] - eye[2]) - it.radius > it.farFrom * cut ? it.far : it.mesh);
    }, cut, onlyShadows);
  }
  drawLand(planes, eye, coarse = 0) { for (const c of this.chunks) { if (!sphereInFrustum(planes, c.x, c.y, c.z, c.radius)) continue; const far = Math.hypot(c.x - eye[0], c.z - eye[2]) - 85, level = c.flat ? 0 : Math.min(c.levels.length - 1, (far > 520 ? 2 : far > 200 ? 1 : 0) + coarse); this.device.draw(c.levels[level]); } }

  // Each cascade is a sphere around a slice of the view, snapped to whole shadow texels so edges never crawl.
  fitCascades(camera, sun) {
    return SHADOW_REACH.map((reach) => {
      const radius = reach * 0.80, center = V3.add(camera.eye, V3.scale(camera.forward, reach * 0.62)), up = Math.abs(sun[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], turn = M4.lookAt([0, 0, 0], V3.scale(sun, -1), up), c = M4.point(turn, center), texel = radius * 2 / SHADOW_SIZE;
      c[0] = Math.round(c[0] / texel) * texel; c[1] = Math.round(c[1] / texel) * texel; const back = 620; return M4.multiply(M4.ortho(c[0] - radius, c[0] + radius, c[1] - radius, c[1] + radius, -c[2] - back, -c[2] + radius + 120), turn);
    });
  }

  render(frame) {
    const d = this.device, gl = d.gl, { camera, sky, wind, waters, time } = frame; d.drawCalls = 0; d.triangles = 0;
    const cascades = this.fitCascades(camera, sky.uSunDir), field = waters.uniforms(), items = [...this.statics, ...frame.items], packed = new Float32Array(48); cascades.forEach((m, i) => packed.set(m, i * 16));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    // 1. sun depth
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 2.5);
    cascades.forEach((vp, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fbos[i]); gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE); gl.clear(gl.DEPTH_BUFFER_BIT); const planes = frustumPlanes(vp);
      d.use(this.prop.depth, { uViewProj: vp, uWind: wind, uTimeV: time, ...field }); this.drawProps(items, this.prop.depth, planes, camera.eye, [0.35, 0.6, 0.8][i], true);
      if (i > 0) { d.use(this.land.groundDepth, { uViewProj: vp }); this.drawLand(planes, camera.eye, 1); }
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    const lamps = new Float32Array(LAMP_SLOTS * 4); frame.lamps.map((l) => [l, Math.hypot(l[0] - frame.focus[0], l[2] - frame.focus[2]) - l[3]]).sort((a, b) => a[1] - b[1]).slice(0, LAMP_SLOTS).forEach(([l], i) => lamps.set(l, i * 4));
    const shared = { uNoiseTable: this.noise, ...sky, ...field, uEye: camera.eye, uTime: time, uTimeV: time, uWind: wind, uLamps: lamps, uShadowMap: this.shadow, uShadowMatrix: packed, uShadowReach: SHADOW_REACH, uCart: frame.cart, uStorm: frame.storm, uInverseViewProj: M4.invert(camera.viewProj), uRayEye: camera.eye };
    // 2. the world seen in the brine
    const wetNearby = frame.mirrorWanted; if (wetNearby) {
      const flip = M4.scale(1, -1, 1), vp = M4.multiply(camera.viewProj, flip), eye = [camera.eye[0], -camera.eye[1], camera.eye[2]]; d.bindTarget(this.mirror); gl.clear(gl.DEPTH_BUFFER_BIT);
      this.paintWorld(items, { ...shared, uViewProj: vp, uEye: eye, uMirror: 1, uReflection: this.scene.color, uViewport: [this.mirror.width, this.mirror.height] }, frustumPlanes(vp), camera.eye, 0.55, 1);
    }
    // 3. the world
    d.bindTarget(this.multi); gl.clear(gl.DEPTH_BUFFER_BIT); this.paintWorld(items, { ...shared, uViewProj: camera.viewProj, uMirror: 0, uReflection: this.mirror.color, uViewport: [this.width, this.height] }, frustumPlanes(camera.viewProj), camera.eye, 1, 0);
    this.puffs.draw({ ...camera, sky, time, noise: this.noise }); d.resolve(this.multi, this.scene, true);
    // 4. film
    const sunAt = M4.project(camera.viewProj, V3.add(camera.eye, V3.scale(sky.uSunDir, 900))), front = sunAt[3] > 0, off = Math.max(Math.abs(sunAt[0]), Math.abs(sunAt[1]));
    this.grade.run(this.scene, { proj: camera.proj, inverseProj: M4.invert(camera.proj), sunUv: [sunAt[0] * 0.5 + 0.5, sunAt[1] * 0.5 + 0.5], sunVisible: front ? smoothstep(1.7, 0.7, off) * (1 - sky.uNight * 0.8) : 0, exposure: sky.exposure, time, night: sky.uNight, fade: frame.fade }, this.canvas);
  }
  paintWorld(items, values, planes, eye, cut, coarse) {
    const d = this.device, gl = d.gl; d.use(this.prop.lit, values); this.drawProps(items, this.prop.lit, planes, eye, cut, false);
    d.use(this.land.ground, values); this.drawLand(planes, eye, coarse); gl.depthFunc(gl.LEQUAL); d.use(this.land.sky, values); d.fullscreen(); gl.depthFunc(gl.LESS);
  }
}
