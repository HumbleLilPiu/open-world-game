// GLSL shared by every surface: sky gradient, haze, sun shadows, lamps and the returning water field.
'use strict';

const WORLD_SPAN = 2400, LAMP_SLOTS = 10;

const GLSL_NOISE = `
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
// Smooth value noise read from one small table: the texture unit does the blending between corners.
uniform sampler2D uNoiseTable;
float noise2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNoiseTable,(i+f+.5)/256.,0.).r; }
float fbm2(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise2(p); p=mat2(1.62,1.18,-1.18,1.62)*p+7.3; a*=.5; } return s; }
`;

const GLSL_ATMOSPHERE = `
uniform vec3 uEye,uSunDir,uSunColor,uZenith,uHorizon,uGlow,uAmbientUp,uAmbientDown;
uniform float uTime,uNight,uHaze;
vec3 skyGradient(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uZenith,uHorizon,exp(-h*4.6));
  float low=exp(-h*3.);
  c+=uGlow*(pow(s,5.)*.30*low+pow(s,24.)*.35+pow(s,240.)*.5);
  return c;
}
vec3 applyHaze(vec3 color,vec3 world){
  vec3 v=world-uEye; float d=length(v); vec3 n=v/max(d,.001);
  float thick=uHaze*(.35+.65*exp(-max(world.y,0.)*.016));
  float f=1.-exp(-pow(d*thick,1.25));
  vec3 haze=skyGradient(normalize(vec3(n.x,max(n.y,.03),n.z)));
  return mix(color,haze,clamp(f,0.,.96));
}
`;

const GLSL_SHADOW = `
uniform sampler2DArrayShadow uShadowMap; uniform mat4 uShadowMatrix[3]; uniform vec3 uShadowReach;
float sampleCascade(int c,vec3 p,float spread){
  vec4 q=uShadowMatrix[c]*vec4(p,1.); vec3 s=q.xyz*.5+.5;
  if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998)))) return 1.;
  float sum=0.; float r=spread/2048.; float turn=hash12(gl_FragCoord.xy)*6.283;
  for(int i=0;i<8;i++){ float a=turn+float(i)*2.399; float k=sqrt((float(i)+.5)/8.); sum+=texture(uShadowMap,vec4(s.xy+vec2(cos(a),sin(a))*k*r,float(c),s.z)); }
  return sum/8.;
}
float sunShadow(vec3 p,vec3 n){
  float d=distance(p,uEye);
  if(d<uShadowReach.x) { float near=sampleCascade(0,p+n*.05,2.2); float edge=smoothstep(uShadowReach.x*.8,uShadowReach.x,d); return edge>0.?mix(near,sampleCascade(1,p+n*.2,1.8),edge):near; }
  if(d<uShadowReach.y) { float mid=sampleCascade(1,p+n*.2,1.8); float edge=smoothstep(uShadowReach.y*.8,uShadowReach.y,d); return edge>0.?mix(mid,sampleCascade(2,p+n*.8,1.4),edge):mid; }
  if(d<uShadowReach.z) return mix(sampleCascade(2,p+n*.8,1.4),1.,smoothstep(uShadowReach.z*.8,uShadowReach.z,d));
  return 1.;
}
`;

const GLSL_LIGHTING = `
uniform vec4 uLamps[${LAMP_SLOTS}];
vec3 lampLight(vec3 p,vec3 n){
  vec3 sum=vec3(0.);
  if(uNight<.02) return sum;
  for(int i=0;i<${LAMP_SLOTS};i++){ vec3 v=uLamps[i].xyz-p; float d=length(v),r=uLamps[i].w; if(d<r){ float k=1.-d/r; sum+=(dot(n,v/d)*.5+.5)*k*k/(1.+d*d*.06); } }
  return sum*vec3(1.,.55,.2)*4.5*uNight;
}
vec3 litSurface(vec3 albedo,vec3 n,vec3 v,float shadow,float gloss,float metal,float wrap,vec3 p){
  float ndl=dot(n,uSunDir); float diff=clamp((ndl+wrap)/(1.+wrap),0.,1.);
  vec3 h=normalize(uSunDir+v); float ndh=max(dot(n,h),0.); float power=mix(8.,220.,gloss*gloss);
  float fres=pow(1.-max(dot(n,v),0.),5.);
  vec3 f0=mix(vec3(.04),albedo,metal);
  vec3 ambient=mix(uAmbientDown,uAmbientUp,n.y*.5+.5);
  vec3 lamp=lampLight(p,n);
  vec3 c=albedo*(1.-metal*.75)*(uSunColor*diff*shadow+ambient+lamp);
  c+=uSunColor*shadow*step(0.,ndl)*f0*pow(ndh,power)*(power+8.)*.045*gloss;
  c+=mix(f0,vec3(1.),fres*.6)*skyGradient(reflect(-v,n)*vec3(1.,sign(n.y+.2),1.))*gloss*(metal*.9+.18);
  return c;
}
`;

// Seven sluices plus the great flood. Each channel holds "how soon this spot is reached" (1 = first).
const GLSL_WATER_FIELD = `
uniform sampler2D uWaterA,uWaterB,uGroundMask; uniform vec4 uFillA,uFillB;
vec2 worldUv(vec2 xz){ return xz/${WORLD_SPAN}.+.5; }
vec4 fillLine(vec4 fill){ return 1.02-.87*fill; }
// x: signed depth past the waterline, y: how much life has come back here
vec2 waterField(vec2 xz){
  vec2 uv=worldUv(xz); vec4 a=texture(uWaterA,uv)-fillLine(uFillA),b=texture(uWaterB,uv)-fillLine(uFillB);
  float natural=texture(uGroundMask,uv).g-.5;
  float wet=max(max(max(a.x,a.y),max(a.z,a.w)),max(max(b.x,b.y),max(b.z,b.w))); wet=max(wet,natural);
  vec4 la=smoothstep(-.15,.02,a)*min(uFillA*4.,1.),lb=smoothstep(-.15,.02,b)*min(uFillB*4.,1.);
  float life=max(max(max(la.x,la.y),max(la.z,la.w)),max(max(lb.x,lb.y),max(lb.z,lb.w*.8)));
  return vec2(wet,max(life,smoothstep(-.3,.05,natural)*.55));
}
`;
