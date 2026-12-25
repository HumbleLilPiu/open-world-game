// Soft billboards: salt dust, spray, wind ribbons, petals and sparks, all drawn in one instanced call.
'use strict';

const PUFF_VERTEX = `
layout(location=0) in vec4 aPlace; layout(location=1) in vec4 aTint; layout(location=2) in vec4 aShape;
uniform mat4 uViewProj; uniform vec3 uRight,uUp; out vec2 vUv; out vec4 vTint; flat out float vKind;
void main(){
  vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);
  vec3 p; if(aShape.w>1.5){ vec3 along=vec3(aShape.x,0.,aShape.y); p=aPlace.xyz+along*q.x*aPlace.w+vec3(0.,q.y*aShape.z,0.); }
  else { float c=cos(aShape.x),s=sin(aShape.x); vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c); p=aPlace.xyz+(uRight*r.x+uUp*r.y*aShape.z)*aPlace.w; }
  vUv=q; vTint=aTint; vKind=aShape.w; gl_Position=uViewProj*vec4(p,1.); }`;

const PUFF_FRAGMENT = `
in vec2 vUv; in vec4 vTint; flat in float vKind; out vec4 outColor;
${GLSL_NOISE}
uniform vec3 uSunColor,uAmbientUp; uniform float uTime;
void main(){
  float r=length(vUv),a; vec3 c=vTint.rgb;
  if(vKind<.5){ a=smoothstep(1.,.1,r+(noise2(vUv*2.3+vTint.a*9.)-.5)*.7); c*=uSunColor*.42+uAmbientUp; }
  else if(vKind<1.5){ a=smoothstep(1.,.2,r); }
  else { float wave=sin(vUv.x*4.+uTime*2.)*.35; a=smoothstep(.55,0.,abs(vUv.y-wave))*smoothstep(1.,.2,abs(vUv.x)); c*=uSunColor*.25+uAmbientUp; }
  a*=vTint.a; if(a<.004) discard; outColor=vec4(c*a,a*(vKind>.5&&vKind<1.5?.15:1.));
}`;

const PUFF_LIMIT = 900, PUFF_FLOATS = 12;

class DustAndSpray {
  constructor(device) {
    this.device = device; this.program = device.createProgram('puffs', PUFF_VERTEX, PUFF_FRAGMENT);
    this.list = []; this.rows = new Float32Array(PUFF_LIMIT * PUFF_FLOATS); this.random = seededRandom(991);
    const gl = device.gl; this.vao = gl.createVertexArray(); this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, this.rows, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, PUFF_FLOATS * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  // kind: 'dust' | 'spark' | 'ribbon'
  emit({ at, velocity = [0, 0, 0], life = 1, size = 0.4, grow = 1, color = [1, 1, 1], alpha = 0.5, kind = 'dust', gravity = 0, drag = 0.6, heading = 0, squash = 1 }) {
    if (this.list.length >= PUFF_LIMIT) this.list.shift();
    this.list.push({ p: at.slice(), v: velocity.slice(), age: 0, life, size, grow, color, alpha, kind, gravity, drag, heading, squash, spin: this.random() * TAU });
  }
  trail(position, heading, speed, wet, dt) {
    const r = this.random, rate = clamp(speed * (wet ? 7 : 2.6), 0, 150) * dt;
    for (let i = Math.floor(rate + r()); i > 0; i--) {
      const side = r.sign() * 1.25, back = -1.4 - r() * 0.8;
      const at = [position[0] + Math.cos(heading) * side + Math.sin(heading) * back, position[1] + 0.12, position[2] - Math.sin(heading) * side + Math.cos(heading) * back];
      const out = [Math.cos(heading) * side * (0.5 + r()), wet ? 1.4 + r() * 2.2 : 0.35 + r() * 0.6, -Math.sin(heading) * side * (0.5 + r())];
      if (wet) this.emit({ at, velocity: out, life: 0.45 + r() * 0.35, size: 0.05 + r() * r() * 0.16, grow: 1.6, color: [1, 1, 1], alpha: 0.5, gravity: 7, squash: 1 + r() });
      else this.emit({ at, velocity: out, life: 1.4 + r() * 1.5, size: 0.3 + r() * 0.35, grow: 4.2, color: [0.95, 0.86, 0.80], alpha: 0.2 });
    }
  }
  windRibbons(eye, forward, wind, dt) {
    if (this.random() > dt * 2.6 * wind.strength) return;
    const r = this.random, ahead = 12 + r() * 60, side = (r() - 0.5) * 70;
    this.emit({ at: [eye[0] + forward[0] * ahead + forward[2] * side, 1.6 + r() * 9, eye[2] + forward[2] * ahead - forward[0] * side], velocity: [wind.x * 13, 0.2, wind.z * 13], life: 1.7, size: 5 + r() * 5, grow: 0.3, color: [1, 0.98, 0.94], alpha: 0.26, kind: 'ribbon', drag: 0, heading: Math.atan2(wind.x, wind.z), squash: 0.22 });
  }
  update(dt) {
    for (const q of this.list) {
      q.age += dt; const k = Math.exp(-q.drag * dt);
      q.v[0] *= k; q.v[2] *= k; q.v[1] = q.v[1] * k - q.gravity * dt;
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      if (q.gravity && q.p[1] < 0.02) q.age = q.life;
    }
    this.list = this.list.filter((q) => q.age < q.life);
  }
  draw(frame) {
    if (!this.list.length) return;
    const eye = frame.eye, gl = this.device.gl;
    this.list.sort((a, b) => Math.hypot(b.p[0] - eye[0], b.p[2] - eye[2]) - Math.hypot(a.p[0] - eye[0], a.p[2] - eye[2]));
    this.list.forEach((q, i) => {
      const t = q.age / q.life, fade = Math.sin(Math.min(1, t * 6) * Math.PI / 2) * (1 - t), kind = q.kind === 'dust' ? 0 : q.kind === 'spark' ? 1 : 2;
      const ribbon = kind === 2;
      this.rows.set([q.p[0], q.p[1], q.p[2], q.size * (1 + q.grow * t), ...q.color, q.alpha * fade, ribbon ? Math.sin(q.heading) : q.spin + t, ribbon ? Math.cos(q.heading) : 0, q.squash, kind], i * PUFF_FLOATS);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.rows.subarray(0, this.list.length * PUFF_FLOATS));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.device.use(this.program, { uNoiseTable: frame.noise, uViewProj: frame.viewProj, uRight: frame.right, uUp: frame.up, uSunColor: frame.sky.uSunColor, uAmbientUp: frame.sky.uAmbientUp, uTime: frame.time });
    gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.list.length);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
