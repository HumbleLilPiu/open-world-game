// One shader for every modelled thing: planks, plaster, sails, brass, coral, people. Detail is procedural.
'use strict';

const BONE_SLOTS = 20;

const PROP_VERTEX = `
layout(location=0) in vec3 aPosition; layout(location=1) in vec3 aNormal; layout(location=2) in vec4 aColor;
layout(location=3) in vec4 aMisc; layout(location=4) in vec2 aUv;
layout(location=5) in vec4 iRow0; layout(location=6) in vec4 iRow1; layout(location=7) in vec4 iRow2; layout(location=8) in vec4 iTint;
uniform mat4 uViewProj,uModel,uBones[${BONE_SLOTS}]; uniform bool uSkinned; uniform float uGrow; uniform vec4 uWind;
${GLSL_NOISE}
#ifndef DEPTH_ONLY
uniform vec3 uEye;
#endif
uniform float uTimeV;
${GLSL_WATER_FIELD}
out vec3 vWorld,vNormal,vLocal; out vec4 vColor; out vec2 vUv; flat out int vSurface; out float vLife,vSeed;
void main(){
  vec4 p=vec4(aPosition,1.); vec3 n=aNormal;
  if(uSkinned){ mat4 b=uBones[int(aMisc.y+.5)]; p=b*p; n=mat3(b)*n; }
  p=uModel*p; n=mat3(uModel)*n;
  vec3 origin=vec3(iRow0.w,iRow1.w,iRow2.w);
  float life=1.;
  if(uGrow>2.5) p.xyz*=1.-step(.22,iTint.w)*smoothstep(-.015,.03,waterField(origin.xz).x); // dry-land scrub drowns when the sea comes home
  else if(uGrow>.5){ life=waterField(origin.xz).y; if(uGrow>1.5) p.xyz*=smoothstep(iTint.w*.5,iTint.w*.5+.45,life); }
  vec3 w=vec3(dot(iRow0,p),dot(iRow1,p),dot(iRow2,p));
  n=vec3(dot(iRow0.xyz,n),dot(iRow1.xyz,n),dot(iRow2.xyz,n));
  float sway=aMisc.z/255.;
  if(sway>0.){
    float gust=.55+.45*sin(uTimeV*.9+dot(w.xz,vec2(.021,.017)));
    float flutter=sin(uTimeV*5.2+w.x*.9+w.z*.7+w.y*1.3)*.35+sin(uTimeV*2.1+w.x*.23+w.z*.31)*.65;
    w.xz+=uWind.xy*sway*(gust*.8+flutter*.5)*uWind.z; w.y+=flutter*sway*.18*uWind.z;
  }
  vWorld=w; vNormal=n; vLocal=aPosition; vColor=vec4(aColor.rgb*iTint.rgb,aColor.a); vUv=aUv; vSurface=int(aMisc.x+.5); vLife=life; vSeed=iTint.w;
  gl_Position=uViewProj*vec4(w,1.);
}`;

const PROP_FRAGMENT = `
in vec3 vWorld,vNormal,vLocal; in vec4 vColor; in vec2 vUv; flat in int vSurface; in float vLife,vSeed; out vec4 outColor;
uniform float uMirror,uGrow; uniform vec4 uWind;
${GLSL_NOISE}${GLSL_ATMOSPHERE}${GLSL_SHADOW}${GLSL_LIGHTING}
void main(){
  if(uMirror>.5&&vWorld.y<.02) discard;
  vec3 view=normalize(uEye-vWorld),n=normalize(vNormal); if(dot(n,view)<-.2) n=-n;
  vec3 c=pow(vColor.rgb,vec3(2.2)); float gloss=vColor.a,metal=0.,wrap=.12,thin=0.; vec3 glow=vec3(0.);
  float dist=distance(uEye,vWorld),fine=1.-smoothstep(25.,90.,dist);
  if(vSurface==4||vSurface==9){ // planks: seams across the grain, streaks along it
    float row=vUv.y/.26,id=floor(row),seam=smoothstep(.0,.09,abs(fract(row)-.5)*-1.+.5);
    float grain=noise2(vec2(vUv.x*1.3+id*7.,vUv.y*34.)),tone=hash12(vec2(id,3.7));
    float butt=smoothstep(.0,.02,abs(fract(vUv.x/2.6+tone)-.5)*-1.+.5);
    c*=mix(1.,(.45+.55*seam)*(.7+.3*butt),.35+.65*fine)*(.78+.3*tone)*(.86+.28*grain);
    if(vSurface==9){ float wear=smoothstep(.56,.74,fbm2(vUv*vec2(1.1,2.6)+id)); c=mix(c,vec3(.36,.29,.22)*(.6+.5*grain),wear*.65); gloss=.25*(1.-wear); }
  } else if(vSurface==1){ // cloth
    float weave=.93+.07*sin(vUv.x*420.)*sin(vUv.y*420.)*fine; c*=weave*(.9+.18*fbm2(vUv*7.+vSeed*9.)); wrap=.35; thin=.55;
  } else if(vSurface==2){ c*=.75+.4*fbm2(vLocal.xz*6.+vLocal.y*4.); c=mix(c,vec3(.13,.32,.27),smoothstep(.55,.75,fbm2(vLocal.xy*2.3+vLocal.z))*.45); gloss=max(gloss,.55); metal=.85; }
  else if(vSurface==3){ // window panes: sky by day, lamplight at dusk
    vec2 pane=abs(fract(vUv*vec2(2.,2.)/.9)-.5); float frame=step(.43,max(pane.x,pane.y));
    c=mix(vec3(.05,.09,.11),vec3(.30,.20,.12),frame); gloss=frame>.5?.1:.9; glow=(1.-frame)*vec3(1.,.52,.17)*2.6*uNight*(.6+.4*sin(vWorld.x*3.+vWorld.z*5.));
  } else if(vSurface==5){ // layered red rock
    float bend=fbm2(vWorld.xz*.045)*5.; float y=vWorld.y*.62+bend; float band=noise2(vec2(y*1.7,1.)),thinBand=noise2(vec2(y*7.,9.));
    vec3 deep=vec3(.38,.11,.06),mid=vec3(.62,.22,.105),pale=vec3(.78,.44,.27); float streak=fbm2(vec2(dot(vWorld.xz,vec2(.7,.72))*.8,vWorld.y*.07));
    c*=mix(mix(deep,mid,smoothstep(.2,.65,band)),pale,smoothstep(.62,.84,band)*.55)*(.8+.32*thinBand)*(.62+.7*fbm2(vWorld.xz*.45+vWorld.y*.25)); c*=mix(vec3(1.),vec3(.58,.52,.56),smoothstep(.4,.72,streak)*.6);
    float e=.35; n=normalize(n+vec3(0.,(noise2(vec2((y+e)*7.,9.))-thinBand)*.9,0.)*fine);
    c=mix(c,vec3(.80,.74,.70),smoothstep(3.5,0.,vWorld.y+fbm2(vWorld.xz*.4)*3.-1.)*.75);
  } else if(vSurface==6){ wrap=.5; thin=.6; c*=.8+.4*noise2(vWorld.xz*.6+vSeed*20.); }
  else if(vSurface==7){ // plaster over shell-brick
    float stain=fbm2(vWorld.xy*.55+vWorld.z*.5),chip=smoothstep(.62,.68,fbm2(vWorld.xy*.9+vWorld.zx*.8+4.));
    vec2 b=vec2(vUv.x/.62+floor(vUv.y/.26)*.5,vUv.y/.26); float mortar=step(.07,fract(b.x))*step(.1,fract(b.y));
    c*=.82+.3*stain; c=mix(c,vec3(.44,.26,.19)*(.55+.45*mortar)*(.8+.4*hash12(floor(b))),chip*.85); c*=.82+.18*smoothstep(0.,1.6,vWorld.y);
  } else if(vSurface==8){ c*=.7+.45*step(.5,fract(vUv.x*5.+vUv.y*9.)); }
  else if(vSurface==10){ wrap=.45; c*=vec3(1.04,.98,.96); }
  else if(vSurface==11){ glow=c*(.10+5.5*uNight); c*=.75; }
  else if(vSurface==12){ float s=fbm2(vUv*vec2(.7,5.)); c*=.72+.42*s; c=mix(c,c*vec3(.80,.68,.55),smoothstep(5.,0.,vWorld.y)*.5); wrap=.3; }
  else if(vSurface==13){ // still brine in the terraces
    vec2 rip=vec2(noise2(vWorld.xz*2.6+uTime*.6),noise2(vWorld.zx*2.6-uTime*.5))-.5; n=normalize(vec3(rip.x*.06,1.,rip.y*.06));
    float f=.06+.94*pow(1.-max(dot(n,view),0.),4.); float sh=sunShadow(vWorld,vec3(0.,1.,0.));
    vec3 deepWater=c*(uSunColor*.32*max(uSunDir.y,0.)*mix(.45,1.,sh)+uAmbientUp*.9);
    vec3 sky=skyGradient(reflect(-view,n)); float glint=pow(max(dot(reflect(-view,n),uSunDir),0.),420.)*9.*sh;
    outColor=vec4(applyHaze(mix(deepWater,sky,f)+uSunColor*glint,vWorld),1.); return;
  } else if(vSurface==14){ // coral: bleached until water comes back
    vec3 bleached=mix(vec3(.80,.70,.68),c,.26); c=mix(bleached,c*1.12,smoothstep(.1,.75,vLife)); c*=.62+.55*fbm2(vLocal.xy*3.1+vLocal.z*2.7); c*=.55+.45*smoothstep(-.2,1.1,vLocal.y); wrap=.35; thin=.25;
  } else if(vSurface==15){ // falling water
    float fall=noise2(vec2(vUv.x*26.,vUv.y*3.2+uTime*3.4))*.6+noise2(vec2(vUv.x*60.,vUv.y*7.+uTime*6.))*.4;
    c=mix(vec3(.12,.46,.50),vec3(.95),smoothstep(.35,.8,fall)); wrap=.8; glow=c*uAmbientUp*.3;
  } else if(vSurface==16){ // snow range, seen through miles of air
    float crag=fbm2(vWorld.xz*.013+vWorld.y*.01),snow=smoothstep(-.04,.10,(vWorld.y-300.)/560.+(crag-.5)*.55+(n.y-.55)*.35);
    vec3 rock=mix(vec3(.23,.17,.22),vec3(.42,.27,.24),crag); c=mix(rock,vec3(.93,.94,.98),snow); vec3 lit=c*(uSunColor*max(dot(n,uSunDir),0.)*.85+mix(uAmbientDown,uAmbientUp,.75));
    vec3 far=normalize(vWorld-uEye); float veil=mix(.84,.50,smoothstep(40.,430.,vWorld.y)); outColor=vec4(stormOver(mix(lit,skyGradient(vec3(far.x,max(far.y,.05),far.z)),veil),far,9000.),1.); return;
  } else { c*=.88+.2*fbm2(vLocal.xz*2.+vLocal.y*1.7); }
  float shadow=sunShadow(vWorld,n);
  vec3 color=litSurface(c,n,view,shadow,gloss,metal,wrap,vWorld);
  if(thin>0.){ float through=max(dot(-n,uSunDir),0.)*.75+pow(max(dot(-view,uSunDir),0.),6.)*.5; color+=c*uSunColor*through*thin*shadow; }
  outColor=vec4(applyHaze(color+glow,vWorld),1.);
}`;

const PROP_DEPTH_FRAGMENT = `
in vec3 vWorld; flat in int vSurface; out vec4 outColor;
void main(){ if(vSurface==13||vSurface>14) discard; outColor=vec4(1.); }`;

function createPropPrograms(device) {
  return {
    lit: device.createProgram('prop', PROP_VERTEX, PROP_FRAGMENT),
    depth: device.createProgram('propDepth', '#define DEPTH_ONLY\n' + PROP_VERTEX, PROP_DEPTH_FRAGMENT),
  };
}
