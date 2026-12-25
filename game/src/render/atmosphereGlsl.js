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

// The walking salt storm: a ray is marched only where it passes through the storm's column.
const GLSL_STORM_VEIL = `
uniform vec4 uStorm;
vec3 stormOver(vec3 color,vec3 dir,float far){
  if(uStorm.w<.01) return color;
  vec2 o=uEye.xz-uStorm.xy; float reach=uStorm.z*1.12,a=max(dot(dir.xz,dir.xz),1e-5),b=dot(o,dir.xz),k=b*b-a*(dot(o,o)-reach*reach);
  if(k<=0.) return color; k=sqrt(k); float t0=max((-b-k)/a,0.),t1=min((-b+k)/a,far); if(dir.y>.001) t1=min(t1,(uStorm.z*1.25-uEye.y)/dir.y); if(t1<=t0) return color;
  float gap=(t1-t0)/22.,t=t0+gap*hash12(gl_FragCoord.xy),clear=1.; vec3 dust=vec3(0.); vec3 warm=uSunColor*vec3(.47,.31,.17)+uAmbientUp*vec3(.50,.36,.26),cool=uSunColor*vec3(.085,.022,.006)+uAmbientUp*vec3(.20,.085,.065);
  for(int i=0;i<22&&clear>.03;i++,t+=gap){
    vec3 p=uEye+dir*t; vec2 q=(p.xz-uStorm.xy)/uStorm.z; float y=abs(p.y)/uStorm.z,r=length(q),lift=uTime*.10;
    float roll=noise2(q*3.1+vec2(y*3.4-lift,y*2.3+3.))*.62+noise2(q*7.3+vec2(y*8.-lift*2.,-y*6.5))*.38,curl=noise2(q*17.+vec2(y*19.-lift*5.,-y*15.));
    float body=1.02-r*r*(.70+.35*y)-y*1.30+(roll-.5)*1.20+(curl-.5)*.30; float thick=smoothstep(.02,.22,body); if(thick<=0.) continue;
    float lit=clamp(.30+dot(normalize(vec3(q.x,y*.9+.15,q.y)),uSunDir)*.42+(roll-.5)*2.6+(curl-.5)*1.1+y*.60-body*.40,0.,1.);
    float stop=1.-exp(-thick*gap*mix(.030,.16,smoothstep(30.,140.,t0))*uStorm.w); dust+=clear*stop*mix(cool,warm,lit); clear*=1.-stop;
  }
  vec3 air=skyGradient(normalize(vec3(dir.x,max(dir.y,.03),dir.z))); float miles=1.-exp(-t0*uHaze*.35);
  return color*clear+mix(dust,air*(1.-clear),miles);
}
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
${GLSL_STORM_VEIL}
vec3 applyHaze(vec3 color,vec3 world){
  vec3 v=world-uEye; float d=length(v); vec3 n=v/max(d,.001);
  float thick=uHaze*(.35+.65*exp(-max(world.y,0.)*.016));
  float f=1.-exp(-pow(d*thick,1.25));
  vec3 haze=skyGradient(normalize(vec3(n.x,max(n.y,.03),n.z)));
  return stormOver(mix(color,haze,clamp(f,0.,.96)),n,d);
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
