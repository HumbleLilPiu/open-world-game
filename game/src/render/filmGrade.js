// Everything after the scene is drawn: contact shade, bloom, light shafts, tone curve and colour grade.
'use strict';

const SCREEN_VERTEX = `out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const CONTACT_SHADE_FRAGMENT = `
in vec2 vUv; out vec4 outColor; uniform sampler2D uDepth; uniform vec2 uTexel; uniform mat4 uInverseProj,uProj;
vec3 at(vec2 uv){ vec4 p=uInverseProj*vec4(vec3(uv,texture(uDepth,uv).r)*2.-1.,1.); return p.xyz/p.w; }
void main(){
  float raw=texture(uDepth,vUv).r; if(raw>=.99999){ outColor=vec4(1.); return; }
  vec3 p=at(vUv); vec3 dx=at(vUv+vec2(uTexel.x,0.))-p,dx2=p-at(vUv-vec2(uTexel.x,0.)); if(abs(dx2.z)<abs(dx.z)) dx=dx2;
  vec3 dy=at(vUv+vec2(0.,uTexel.y))-p,dy2=p-at(vUv-vec2(0.,uTexel.y)); if(abs(dy2.z)<abs(dy.z)) dy=dy2;
  vec3 n=normalize(cross(dx,dy)); float reach=clamp(-p.z*.045,.45,5.); float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
  float sum=0.;
  for(int i=0;i<14;i++){ float k=(float(i)+.5)/14.,a=turn+float(i)*2.399; vec2 o=vec2(cos(a),sin(a))*sqrt(k)*reach*vec2(uProj[0][0],uProj[1][1])*.5/max(-p.z,.1);
    vec3 v=at(vUv+o)-p; float d=length(v); sum+=max(dot(n,v/max(d,.001))-.10,0.)*smoothstep(reach*2.,reach*.4,d); }
  outColor=vec4(vec3(1.-clamp(sum/14.*2.1,0.,1.)),1.);
}`;

const BLOOM_DOWN_FRAGMENT = `
in vec2 vUv; out vec4 outColor; uniform sampler2D uSource; uniform vec2 uTexel; uniform float uThreshold;
vec3 tap(vec2 o){ vec3 c=min(texture(uSource,vUv+o*uTexel).rgb,vec3(24.)); if(uThreshold>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-uThreshold,0.)/max(l,.001); c/=1.+l*.10; } return c; }
void main(){ vec3 c=tap(vec2(0.))*.25; for(int i=0;i<4;i++){ vec2 s=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=tap(s)*.125+tap(s*2.)*.0625; } outColor=vec4(c,1.); }`;

const BLOOM_UP_FRAGMENT = `
in vec2 vUv; out vec4 outColor; uniform sampler2D uSource; uniform vec2 uTexel; uniform float uGain;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture(uSource,vUv+vec2(x,y)*uTexel).rgb*float((2-abs(x))*(2-abs(y)))/16.; outColor=vec4(c*uGain,1.); }`;

const SHAFT_FRAGMENT = `
in vec2 vUv; out vec4 outColor; uniform sampler2D uSource,uDepth; uniform vec2 uSunUv; uniform float uGain;
void main(){ vec2 step=(uSunUv-vUv)/28.; vec2 uv=vUv+step*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 c=vec3(0.); float w=1.;
  for(int i=0;i<28;i++){ if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&texture(uDepth,uv).r>.9999) c+=min(texture(uSource,uv).rgb,vec3(4.))*w; uv+=step; w*=.955; }
  float near=1.-smoothstep(.1,.95,distance(vUv,uSunUv)); outColor=vec4(c/28.*uGain*near,1.); }`;

const GRADE_FRAGMENT = `
in vec2 vUv; out vec4 outColor;
uniform sampler2D uScene,uBloom,uShade,uShafts,uDepth; uniform float uExposure,uTime,uNight,uFade,uHazeLift; uniform vec2 uShadeTexel; uniform mat4 uInverseProj;
vec3 filmCurve(vec3 x){ x=max(vec3(0.),x-.003); return (x*(6.2*x+.5))/(x*(6.2*x+1.7)+.06); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec3 c=texture(uScene,vUv).rgb; float raw=texture(uDepth,vUv).r; vec4 q=uInverseProj*vec4(0.,0.,raw*2.-1.,1.); float dist=-q.z/q.w;
  float ao=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++) ao+=texture(uShade,vUv+(vec2(x,y)-.5)*uShadeTexel).r; ao/=16.;
  c*=mix(vec3(1.),mix(vec3(.36,.30,.40),vec3(1.),ao),1.-smoothstep(60.,420.,dist));
  c+=texture(uBloom,vUv).rgb*.10+texture(uShafts,vUv).rgb*.32;
  c*=uExposure; vec2 v=vUv-.5; c*=1.-dot(v,v)*.62;
  c=filmCurve(c*.62); // curve already returns display-referred values
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.26); c=pow(max(c,vec3(0.)),vec3(1.16)); // deeper middle tones, so pale salt keeps its shape against the sky
  c=mix(c,c*vec3(.93,1.,1.07),(1.-l)*.35); c=mix(c,c*vec3(1.05,1.,.94),l*.5);
  c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014; outColor=vec4(c*uFade,1.);
}`;

class FilmGrade {
  constructor(device) {
    this.device = device;
    const make = (name, body) => device.createProgram(name, SCREEN_VERTEX, body);
    this.shade = make('contactShade', CONTACT_SHADE_FRAGMENT); this.down = make('bloomDown', BLOOM_DOWN_FRAGMENT); this.up = make('bloomUp', BLOOM_UP_FRAGMENT);
    this.shaft = make('lightShafts', SHAFT_FRAGMENT); this.grade = make('grade', GRADE_FRAGMENT);
    this.bloom = [];
  }
  resize(width, height) {
    const d = this.device;
    for (const t of [this.shadeTarget, this.shaftTarget, ...this.bloom]) d.releaseTarget(t);
    this.shadeTarget = d.createTarget(width >> 1, height >> 1); this.shaftTarget = d.createTarget(width >> 2, height >> 2);
    this.bloom = []; let w = width >> 1, h = height >> 1;
    for (let i = 0; i < 6 && w > 8 && h > 8; i++) { this.bloom.push(d.createTarget(w, h)); w >>= 1; h >>= 1; }
  }
  run(scene, view, output) {
    const d = this.device, gl = d.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    d.bindTarget(this.shadeTarget); d.use(this.shade, { uDepth: scene.depthMap, uTexel: [1 / scene.width, 1 / scene.height], uInverseProj: view.inverseProj, uProj: view.proj }); d.fullscreen();
    let source = scene.color;
    d.use(this.down);
    this.bloom.forEach((level, i) => { d.bindTarget(level); d.set({ uSource: source, uTexel: [1 / source.width, 1 / source.height], uThreshold: i ? 0 : 1.05 }); d.fullscreen(); source = level.color; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); d.use(this.up);
    for (let i = this.bloom.length - 1; i > 0; i--) { d.bindTarget(this.bloom[i - 1]); const s = this.bloom[i].color; d.set({ uSource: s, uTexel: [1 / s.width, 1 / s.height], uGain: 0.85 }); d.fullscreen(); }
    gl.disable(gl.BLEND);
    d.bindTarget(this.shaftTarget); d.use(this.shaft, { uSource: scene.color, uDepth: scene.depthMap, uSunUv: view.sunUv, uGain: view.sunVisible }); d.fullscreen();
    d.bindTarget(null, output.width, output.height);
    d.use(this.grade, { uScene: scene.color, uBloom: this.bloom[0].color, uShade: this.shadeTarget.color, uShafts: this.shaftTarget.color, uDepth: scene.depthMap,
      uExposure: view.exposure, uTime: view.time, uNight: view.night, uFade: view.fade, uShadeTexel: [2 / scene.width, 2 / scene.height], uInverseProj: view.inverseProj });
    d.fullscreen(); gl.enable(gl.DEPTH_TEST);
  }
}
