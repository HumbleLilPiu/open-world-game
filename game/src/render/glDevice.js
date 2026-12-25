// Thin WebGL2 layer: programs with cached uniforms, meshes, instance sets, textures and render targets.
'use strict';

const VERTEX_STRIDE = 32, INSTANCE_FLOATS = 16;

class GlDevice {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('Whitewake needs WebGL2. Please open it in a current desktop browser.');
    this.gl = gl; this.canvas = canvas; this.drawCalls = 0; this.triangles = 0;
    this.floatTargets = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.maxSamples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.emptyVao = gl.createVertexArray();
    this.resetInstanceDefaults();
  }

  // With no instance buffer bound, these constant attributes act as an identity instance.
  resetInstanceDefaults() {
    const gl = this.gl;
    gl.vertexAttrib4f(5, 1, 0, 0, 0); gl.vertexAttrib4f(6, 0, 1, 0, 0); gl.vertexAttrib4f(7, 0, 0, 1, 0); gl.vertexAttrib4f(8, 1, 1, 1, 0);
  }

  // Compiling starts here but is only waited for when a program is first used, so drivers can work on all of them at once.
  createProgram(name, vertex, fragment) {
    const gl = this.gl, program = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, body]) => {
      const shader = gl.createShader(type); gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArrayShadow;\n' + body); gl.compileShader(shader); gl.attachShader(program, shader); return shader;
    });
    gl.linkProgram(program); const entry = { name, program, shaders, uniforms: null }; (this.programs ||= []).push(entry); return entry;
  }
  programsReady() { const parallel = this.gl.getExtension('KHR_parallel_shader_compile'); return !parallel || this.programs.every((p) => this.gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)); }
  finishProgram(entry) {
    const gl = this.gl, program = entry.program; if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${entry.name}: ${entry.shaders.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(program)}`);
    entry.uniforms = {}; const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); let unit = 0;
    for (let i = 0; i < total; i++) { const info = gl.getActiveUniform(program, i), sampler = info.type === gl.SAMPLER_2D || info.type === gl.SAMPLER_2D_ARRAY_SHADOW; entry.uniforms[info.name.replace('[0]', '')] = { location: gl.getUniformLocation(program, info.name), type: info.type, unit: sampler ? unit++ : -1 }; }
  }

  use(program, values) {
    if (!program.uniforms) this.finishProgram(program); this.gl.useProgram(program.program); this.current = program;
    if (values) this.set(values);
  }

  set(values) {
    const gl = this.gl, uniforms = this.current.uniforms;
    for (const key in values) {
      const u = uniforms[key], v = values[key];
      if (!u || v === undefined || v === null) continue;
      switch (u.type) {
        case gl.FLOAT: v.length === undefined ? gl.uniform1f(u.location, v) : gl.uniform1fv(u.location, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(u.location, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.location, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.location, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.location, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.location, false, v); break;
        default:
          gl.activeTexture(gl.TEXTURE0 + u.unit);
          gl.bindTexture(v.target, v.handle); gl.uniform1i(u.location, u.unit);
      }
    }
  }

  // --- geometry ------------------------------------------------------------------
  bindVertexLayout(vertexBuffer, indexBuffer) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    const attributes = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, false, 20], [4, 2, gl.FLOAT, false, 24]];
    for (const [slot, size, type, norm, offset] of attributes) { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, type, norm, VERTEX_STRIDE, offset); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  }
  createMesh(vertexData, indices, bounds) {
    const gl = this.gl, vao = gl.createVertexArray(), vertexBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer); gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    this.bindVertexLayout(vertexBuffer, indexBuffer);
    gl.bindVertexArray(null);
    return { vao, vertexBuffer, indexBuffer, count: indices.length, instances: 1, ...bounds };
  }
  // rows: Float32Array of INSTANCE_FLOATS per copy (three matrix rows, then tint rgb + seed).
  createInstances(mesh, rows) {
    const gl = this.gl, vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao); this.bindVertexLayout(mesh.vertexBuffer, mesh.indexBuffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, rows, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, INSTANCE_FLOATS * 4, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
    gl.bindVertexArray(null);
    return { ...mesh, vao, instanceBuffer: buffer, instances: rows.length / INSTANCE_FLOATS };
  }
  updateInstances(set, rows, copies) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, set.instanceBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rows.subarray(0, copies * INSTANCE_FLOATS)); set.instances = copies;
  }
  draw(mesh) {
    if (!mesh.instances) return;
    const gl = this.gl;
    gl.bindVertexArray(mesh.vao);
    if (mesh.instanceBuffer) gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, mesh.instances);
    else gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    this.drawCalls++; this.triangles += mesh.count / 3 * mesh.instances;
  }
  fullscreen() { const gl = this.gl; gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); this.drawCalls++; }

  // --- textures and targets ----------------------------------------------------------
  createTexture(width, height, internal, format, type, { data = null, filter = this.gl.LINEAR, wrap = this.gl.CLAMP_TO_EDGE, mips = false } = {}) {
    const gl = this.gl, handle = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return { handle, target: gl.TEXTURE_2D, width, height };
  }
  createDataTexture(size, bytes) { const gl = this.gl; return this.createTexture(size, size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, { data: bytes, mips: true }); }
  // Random greys that repeat every `size` steps, so shaders can look noise up instead of working it out.
  createNoiseTable(size) {
    const gl = this.gl, random = seededRandom(4177), bytes = new Uint8Array(size * size); for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(random() * 256);
    return this.createTexture(size, size, gl.R8, gl.RED, gl.UNSIGNED_BYTE, { data: bytes, wrap: gl.REPEAT });
  }
  hdrTexture(w, h) { const gl = this.gl; return this.floatTargets ? this.createTexture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : this.createTexture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); }
  depthTexture(w, h) { const gl = this.gl; return this.createTexture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, { filter: gl.NEAREST }); }

  createTarget(width, height, { depth = false } = {}) {
    const gl = this.gl, fbo = gl.createFramebuffer(), color = this.hdrTexture(width, height), depthMap = depth ? this.depthTexture(width, height) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color.handle, 0);
    if (depthMap) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthMap.handle, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, color, depthMap, width, height };
  }
  createMultisampleTarget(width, height, samples) {
    const gl = this.gl, fbo = gl.createFramebuffer(), color = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, this.floatTargets ? gl.RGBA16F : gl.RGBA8, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, color, depth, width, height, renderbuffers: true };
  }
  createShadowArray(size, layers) {
    const gl = this.gl, handle = gl.createTexture(), fbos = [];
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, handle);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, size, size, layers);
    const params = [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]];
    for (const [k, v] of params) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    for (let i = 0; i < layers; i++) {
      const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, handle, 0, i); gl.drawBuffers([gl.NONE]); fbos.push(fbo);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { handle, target: gl.TEXTURE_2D_ARRAY, fbos, size };
  }
  resolve(from, to, withDepth) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
    gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (withDepth) gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bindTarget(target, width, height) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, width || target.width, height || target.height);
  }
  releaseTarget(target) {
    if (!target) return;
    const gl = this.gl; gl.deleteFramebuffer(target.fbo);
    if (target.renderbuffers) { gl.deleteRenderbuffer(target.color); gl.deleteRenderbuffer(target.depth); return; }
    gl.deleteTexture(target.color.handle); if (target.depthMap) gl.deleteTexture(target.depthMap.handle);
  }
}
