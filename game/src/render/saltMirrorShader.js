// The dry sea floor: salt polygons, red shell road, strata cliffs, and water that turns the plain into a mirror.
'use strict';

const GROUND_VERTEX = `
layout(location=0) in vec3 aPosition; layout(location=1) in vec3 aNormal;
uniform mat4 uViewProj; out vec3 vWorld,vNormal;
void main(){ vWorld=aPosition; vNormal=aNormal; gl_Position=uViewProj*vec4(aPosition,1.); }`;

const GROUND_FRAGMENT = `
in vec3 vWorld,vNormal; out vec4 outColor;
uniform float uMirror; uniform sampler2D uReflection; uniform vec2 uViewport; uniform vec4 uWind,uCart;
${GLSL_NOISE}${GLSL_ATMOSPHERE}${GLSL_SHADOW}${GLSL_LIGHTING}${GLSL_WATER_FIELD}
// Distance to the nearest edge of a jittered cell pattern, a per-cell random value, and the way to that edge.
vec4 saltCells(vec2 p){
  vec2 n=floor(p),f=fract(p),mg,mr,way=vec2(0.); float md=8.,id=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=hash22(n+g)*.8+.1,r=g+o-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; id=hash12(n+g+7.1); } }
  md=8.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j),o=hash22(n+g)*.8+.1,r=g+o-f; vec2 gap=r-mr; float g2=dot(gap,gap); if(g2>.0001){ gap*=inversesqrt(g2); float e=dot(.5*(mr+r),gap); if(e<md){ md=e; way=gap; } } }
  return vec4(md,id,way);
}
vec3 cliffColor(vec3 p){
  float bend=fbm2(p.xz*.012)*9.,y=p.y*.34+bend,band=noise2(vec2(y*1.5,2.)),lines=noise2(vec2(y*6.,5.));
  float side=dot(p.xz,vec2(.7,.72)),streak=fbm2(vec2(side*.21,p.y*.028+side*.013)),fall=smoothstep(.38,.7,streak);
  vec3 c=mix(vec3(.36,.105,.065),vec3(.60,.215,.105),smoothstep(.2,.65,band)); c=mix(c,vec3(.76,.42,.25),smoothstep(.62,.84,band)*(.25+.55*fbm2(p.xz*.018+3.)));
  c=mix(c,c*vec3(.55,.50,.55),fall*.55); return c*(.84+.20*lines)*(.62+.72*fbm2(p.xz*.11+p.y*.09));
}
void main(){
  if(uMirror>.5&&vWorld.y<.03) discard;
  vec2 xz=vWorld.xz; float dist=distance(uEye,vWorld); vec3 view=(uEye-vWorld)/dist;
  vec3 n=normalize(vNormal); float flatness=smoothstep(.72,.93,n.y);
  vec4 mask=texture(uGroundMask,worldUv(xz)); float grain=noise2(xz*9.),broad=fbm2(xz*.011),mid=fbm2(xz*.09);

  // salt pavement with raised pink-white ridges
  vec3 salt=mix(vec3(.80,.755,.72),vec3(.86,.70,.655),smoothstep(.42,.72,broad)); salt=mix(salt,vec3(.70,.755,.735),smoothstep(.52,.3,broad)*.55);
  salt*=.88+.2*mid; float ridge=0.,sparkle=0.; vec3 bump=vec3(0.);
  float nearCells=uMirror>.5?0.:1.-smoothstep(70.,190.,dist); // the mirror image is too soft to show them
  if(nearCells>0.&&vWorld.y<2.5){
    vec2 warp=xz+vec2(noise2(xz*.7),noise2(xz.yx*.7+9.))*.8; vec4 cell=saltCells(warp/2.7); float e=cell.x;
    ridge=(1.-smoothstep(.0,.13,e))*nearCells; float crack=(1.-smoothstep(.0,.022,e))*nearCells;
    salt=mix(salt*(.90+.16*cell.y),vec3(.93,.875,.85),ridge*.75); salt*=1.-.42*crack;
    float ex=e-cell.z*.052,ez=e-cell.w*.052; // a step towards the edge shortens the distance to it
    bump=vec3(smoothstep(0.,.13,ex)-smoothstep(0.,.13,e),0.,smoothstep(0.,.13,ez)-smoothstep(0.,.13,e))*nearCells*.55;
    sparkle=step(.9975,hash12(floor(xz*34.)))*(1.-smoothstep(12.,45.,dist));
  }
  // higher ground: sand, then red soil and dry gold grass
  float rise=smoothstep(.15,2.6,vWorld.y+mid*1.6-.8);
  vec3 sand=mix(vec3(.60,.39,.235),vec3(.70,.50,.30),mid)*(.86+.24*grain);
  vec3 turf=mix(vec3(.50,.33,.115),vec3(.36,.33,.13),smoothstep(.4,.7,fbm2(xz*.03+5.)))*(.75+.45*fbm2(xz*.8));
  vec3 upland=mix(sand,turf,smoothstep(3.,16.,vWorld.y+mid*9.)*.85);
  vec3 c=mix(salt,upland,rise); c=mix(cliffColor(vWorld),c,flatness);
  if(flatness<.98){ float t=vWorld.y*.34+fbm2(xz*.012)*9.; vec2 e=vec2(.05,0.); float ledge=noise2(vec2(t*6.+.4,5.))-noise2(vec2(t*6.,5.)); float along=dot(xz,vec2(.7,.72)),gully=fbm2(vec2((along+.8)*.21,vWorld.y*.03))-fbm2(vec2(along*.21,vWorld.y*.03));
    n=normalize(n+(vec3(0.,ledge*.9,0.)+vec3(-.7,0.,-.72)*gully*3.4)*(1.-flatness)); }
  n=normalize(n+bump*(1.-rise)*flatness+vec3(grain-.5,0.,noise2(xz.yx*9.)-.5)*.12*flatness*(1.-smoothstep(20.,80.,dist)));

  salt=vec3(.90,.86,.80)*(.86+.2*mid); float lime=texture(uGroundMask,worldUv(xz)).a; c=mix(c,salt*(.82+.3*smoothstep(.3,.7,noise2(vec2(xz.x*.22+mid*4.,vWorld.y*1.7)))),lime);
  // town paving, trodden soil
  float soil=mask.b*flatness; c=mix(c,vec3(.50,.36,.26)*(.8+.35*grain)*(.85+.3*mid),soil*.8);
  // the Pilot's Line: crushed red shell with two wheel ruts
  float edge=(noise2(xz*1.3)-.5)*.22+(noise2(xz*5.)-.5)*.12; float road=smoothstep(.40,.58,mask.r+edge);
  vec3 shell=mix(vec3(.62,.135,.075),vec3(.80,.30,.18),noise2(xz*6.5))*(.78+.4*hash12(floor(xz*11.)));
  float lane=(1.-mask.r)*12.8+(noise2(xz*.4)-.5)*.5,rut=exp(-pow((lane-1.75)*2.1,2.))*nearCells; shell*=1.-.30*rut; float crumb=(1.-smoothstep(14.,55.,dist))*step(.01,road); if(crumb>0.){ vec4 bit=saltCells(xz*2.6+noise2(xz*3.)*.4); shell=mix(shell,mix(shell*(.72+.5*bit.y),vec3(.93,.80,.70),step(.88,bit.y)*.6)*(.70+.30*smoothstep(.02,.16,bit.x)),crumb); } shell*=.80+.4*fbm2(xz*.55);
  float worn=smoothstep(.80,.97,mask.r)*.22; c=mix(c,mix(shell,vec3(.80,.55,.46),worn),road*.90*flatness);

  // water: signed depth past the shoreline, broken up by noise
  vec2 water=waterField(xz); float depth=water.x+(noise2(xz*.32)-.5)*.045+(noise2(xz*1.4)-.5)*.014;
  float low=1.-smoothstep(.12,.4,vWorld.y); float wet=smoothstep(0.,.012,depth)*low,damp=smoothstep(-.07,.0,depth)*low;
  c*=mix(1.,.62,damp*(1.-wet));
  // new growth along the banks
  float moss=water.y*(1.-wet)*smoothstep(.46,.62,fbm2(xz*.35)+water.y*.12)*(1.-road)*flatness*smoothstep(-.16,-.02,depth+.02); c=mix(c,vec3(.25,.34,.09)*(.7+.6*grain),moss*.72);

  float shadow=sunShadow(vWorld,n);
  vec3 color=litSurface(c,n,view,shadow,mix(.16,.42,damp),0.,.06,vWorld); color+=uSunColor*sparkle*shadow*1.6*(1.-rise);
  if(wet>.001&&uMirror<.5){
    vec2 flow=uWind.xy*uTime; float calm=1.-smoothstep(30.,260.,dist)*.75;
    vec2 rip=vec2(noise2(xz*1.7-flow*.8)-.5,noise2(xz.yx*1.7+3.-flow.yx*.8)-.5)*.6+vec2(noise2(xz*6.3-flow*1.7)-.5,noise2(xz.yx*6.3-flow.yx*1.7)-.5)*.4;
    // wake behind the sail-cart
    vec2 away=xz-uCart.xy; float ring=length(away); rip+=normalize(away+.001)*sin(ring*3.2-uTime*9.)*exp(-ring*.22)*uCart.z*.35;
    vec3 wn=normalize(vec3(rip.x*.085*calm,1.,rip.y*.085*calm));
    vec2 suv=gl_FragCoord.xy/uViewport+wn.xz*vec2(.55,.75)*min(1.,14./dist+.10);
    vec3 mirror=texture(uReflection,clamp(suv,.002,.998)).rgb;
    float facing=max(dot(wn,view),0.),fres=.10+.90*pow(1.-facing,3.2);
    float deep=smoothstep(.0,.34,depth); vec3 brine=mix(c*.62,mix(vec3(.10,.46,.44),vec3(.03,.26,.33),deep),smoothstep(0.,.12,depth)*.82);
    vec3 bed=brine*(uSunColor*max(uSunDir.y,0.)*.55*mix(.55,1.,shadow)+uAmbientUp*.95);
    float glint=pow(max(dot(reflect(-view,wn),uSunDir),0.),500.)*7.*shadow;
    vec3 surface=mix(bed,mirror,clamp(fres,0.,1.))+uSunColor*glint;
    float lace=(1.-smoothstep(.0,.020,depth))*smoothstep(.4,.6,noise2(xz*3.+uTime*.25)); surface=mix(surface,uSunColor*.32+uAmbientUp*.8,lace*.55);
    color=mix(color,surface,wet);
  }
  outColor=vec4(applyHaze(color,vWorld),1.);
}`;

const GROUND_DEPTH_FRAGMENT = 'out vec4 outColor; void main(){ outColor=vec4(1.); }';

const SKY_VERTEX = `
uniform mat4 uInverseViewProj; uniform float uMirror; uniform vec3 uRayEye; out vec3 vRay;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; vec4 far=uInverseViewProj*vec4(p,1.,1.); vRay=far.xyz/far.w-uRayEye; if(uMirror>.5) vRay.y=-vRay.y; gl_Position=vec4(p,1.,1.); }`;

const SKY_FRAGMENT = `
in vec3 vRay; out vec4 outColor;
${GLSL_NOISE}${GLSL_ATMOSPHERE}
uniform vec4 uWind; uniform vec3 uMoonDir;
// Fair-weather cumulus standing along the horizon: how far inside a cloud this bearing and height lie.
float cumulus(float bearing,float h){
  float drift=uTime*.0016,x=bearing*2.2+drift,tower=noise2(vec2(x*1.25,4.))*.65+noise2(vec2(x*3.4,9.))*.35;
  float puff=noise2(vec2(x*6.5,h*21.-drift*3.))*.55+noise2(vec2(x*15.,h*46.))*.30+noise2(vec2(x*34.,h*100.))*.15;
  return .015+.36*pow(max(tower-.20,0.),1.45)-abs(h-.035)*(h<.035?1.9:.92)+(puff-.5)*.105;
}
float cloudShape(vec2 p){ float a=fbm2(p),b=fbm2(p*2.7+a*1.4+3.); return a*.68+b*.32; }
void main(){
  vec3 d=normalize(vRay); vec3 c=skyGradient(d); float s=max(dot(d,uSunDir),0.);
  c+=uSunColor*(smoothstep(.99955,.99978,s)*7.+pow(s,900.)*1.2)*step(-.02,d.y);
  if(uNight>.02&&d.y>0.){
    vec3 g=d*140.; vec3 cell=floor(g); float h=hash12(cell.xy+cell.z*31.7); vec3 star=fract(g)-.5; float twinkle=.7+.3*sin(uTime*3.+h*90.);
    c+=step(.972,h)*exp(-dot(star,star)*38.)*uNight*twinkle*1.5*smoothstep(.02,.25,d.y);
    float band=exp(-pow(dot(d,normalize(vec3(.55,.35,-.75))),2.)*14.); c+=band*fbm2(d.xz*6.+d.y*3.)*vec3(.16,.17,.30)*uNight*.8;
    float m=dot(d,uMoonDir); c+=smoothstep(.9993,.99945,m)*vec3(1.,.95,.84)*1.6*uNight+pow(max(m,0.),220.)*vec3(.35,.42,.6)*.5*uNight;
  }
  if(d.y>.0){
    float bearing=atan(d.x,-d.z),side=sign(uSunDir.x*d.z-uSunDir.z*d.x),body=cumulus(bearing,d.y); // the seam lies due south and is faded away
    float cover=smoothstep(.0,.020,body)*smoothstep(3.10,2.85,abs(bearing))*smoothstep(.0,.03,d.y)*(1.-uNight*.7);
    if(cover>.0){ float toward=cumulus(bearing+side*.028,d.y+.016),lit=clamp(.62+(body-toward)*13.+d.y*.9,0.,1.);
      vec3 low=mix(uZenith*.45+uHorizon*.42,uHorizon,.35),high=uSunColor*.40+uAmbientUp*.62+uGlow*pow(s,6.)*.6; vec3 heap=mix(low,high,lit); c=mix(c,mix(heap,skyGradient(d),exp(-d.y*17.)*.80),cover*.94); }
  }
  if(d.y>.012){
    vec2 p=d.xz/(d.y+.10)*.62+uWind.xy*uTime*.0035; float body=cloudShape(p),toward=cloudShape(p+uSunDir.xz*.09);
    float streak=fbm2(vec2(dot(p,vec2(.8,.6))*.55,dot(p,vec2(-.6,.8))*3.1)+11.);
    float cover=smoothstep(.50,.72,body)*.92,wisp=smoothstep(.50,.80,streak)*.30; float lit=clamp(.55+(body-toward)*4.2,0.,1.);
    vec3 shade=mix(uZenith*.55+uHorizon*.35,uHorizon*.55+uAmbientUp*.4,.5); vec3 bright=uSunColor*.36+uAmbientUp*.75+uGlow*pow(s,4.)*.7;
    vec3 cloud=mix(shade,bright,lit); float fade=smoothstep(.012,.16,d.y);
    c=mix(c,cloud,cover*fade); c=mix(c,bright,wisp*fade*(1.-cover)*.6);
  }
  outColor=vec4(stormOver(c,d,9000.),1.);
}`;

function createLandAndSkyPrograms(device) {
  return {
    ground: device.createProgram('ground', GROUND_VERTEX, GROUND_FRAGMENT),
    groundDepth: device.createProgram('groundDepth', GROUND_VERTEX, GROUND_DEPTH_FRAGMENT),
    sky: device.createProgram('sky', SKY_VERTEX, SKY_FRAGMENT),
  };
}
