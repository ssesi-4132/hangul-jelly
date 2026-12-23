'use strict';
/* 젤리 렌더러 (WebGL2). 좌표는 전부 화면 CSS 픽셀, y는 아래로. */
const PAD = .15, SPAN = 1.3, EXT = .25;             // 글자 칸 [0,1] 바깥 여백
const hex = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16)/255);

const R = (() => {
  let gl, cv, dpr = 1, W = 1, H = 1, gen = 0, progs = {}, vbo, ibo = {}, quad, instBuf, T = 0;
  const touches = [];                                // 누른 자리의 말랑 자국 {x,y,s,v,t}

  const VS_BODY = `#version 300 es
  layout(location=0) in vec2 aP; layout(location=1) in vec2 aU; layout(location=2) in float aB;
  uniform vec2 uRes,uOff; out vec2 vP,vX; out float vB;
  void main(){ vP=aU; vB=aB; vec2 p=aP+uOff; vX=p; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
  const VS_QUAD = `#version 300 es
  layout(location=0) in vec2 aQ; uniform vec2 uRes; uniform vec4 uBox; uniform float uRot; uniform vec2 uScl; out vec2 vQ,vX;
  void main(){ vQ=aQ; vec2 q=aQ*uBox.zw*uScl; float c=cos(uRot),s=sin(uRot); vec2 p=uBox.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c); vX=p;
  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
  const HEAD = `#version 300 es
  precision highp float; out vec4 o; const vec3 L=vec3(-.42,-.66,.62);
  float ss(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
  vec2 ss(vec2 a,vec2 b,vec2 x){ vec2 t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
  float sq(float x){ return x*x; }
  float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 fruit(float t){ vec3 c=.5+.5*cos(6.2832*(t+vec3(0.,.36,.67))); return mix(c,vec3(1.),.12); }
  `;
  const DIMPLE = `uniform vec4 uTouch[6];
  vec2 dimple(vec2 x){ vec2 g=vec2(0.); for(int i=0;i<6;i++){ vec4 t=uTouch[i]; if(abs(t.z)<.002) continue; vec2 d=(x-t.xy)/t.w; g+=t.z*d*exp(-dot(d,d))*1.6; } return g; }`;

  const FS = {
  bg: [VS_QUAD, HEAD + DIMPLE + `in vec2 vQ,vX; uniform vec2 uRes; uniform float uT,uHill; uniform vec3 uA,uB,uH[3];
  void main(){ vec2 uv=vX/uRes; float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp,uv.y);
    vec3 c=mix(uA,uB,ss(0.,1.05,uv.y));
    float mn=min(uRes.x,uRes.y);
    for(int i=0;i<7;i++){ float f=float(i); vec2 q=vec2(fract(f*.381+.07+sin(uT*.05+f)*.02)*asp, fract(f*.618-uT*.006*(1.+f*.15))*1.4-.2);
      float r=.07+.09*fract(f*.77); vec2 e=(p-q)/r; float d=length(e); float a=ss(1.,.97,d);
      float lit=dot(e,L.xy)*.5+.5; c=mix(c,mix(uB,vec3(1.),.35+.4*lit),a*(.16+.22*ss(.55,1.,d))); }
    for(int i=0;i<3;i++){ float f=float(i); float b=1.-uHill*(.40-.125*f);
      float x=p.x; float y=b+uHill*(.055*sin(x*(1.9+f*.7)+f*2.3+uT*.03*(f+1.))+.022*sin(x*(4.7-f)+f*1.7));
      float dy=uHill*(.055*(1.9+f*.7)*cos(x*(1.9+f*.7)+f*2.3+uT*.03*(f+1.))+.022*(4.7-f)*cos(x*(4.7-f)+f*1.7));
      float d=(uv.y-y)/sqrt(1.+dy*dy); float in_=ss(0.,1.6/uRes.y,d);
      c=mix(c,uH[i]*.8,(1.-in_)*.20*exp(d*22.)*step(.001,uHill));
      vec2 n=normalize(vec2(dy,-1.)); float lit=dot(n,normalize(L.xy))*.5+.5;
      vec3 h=mix(uH[i]*vec3(.93,.9,.95),uH[i],ss(.3,0.,d)); h=mix(h,vec3(1.),exp(-d*17.)*.62*lit); h+=exp(-sq((d-.028)/.012))*.10*lit;
      c=mix(c,h,in_); }
    vec2 g=dimple(vX); float l=dot(g,-L.xy); c=mix(c,vec3(1.),clamp(-l*.38,0.,.6)); c*=1.-clamp(l*.16,0.,.35)*vec3(.6,1.,.8);
    o=vec4(c,1.); }`],

  slab: [VS_BODY, HEAD + DIMPLE + `in vec2 vP,vX; in float vB; uniform sampler2D uF; uniform float uR,uHas,uActive,uT,uAlpha,uGuide,uDone; uniform vec3 uS,uD,uJ;
  float box(vec2 p){ vec2 q=abs(p-.5)-.43; return length(max(q,0.))+min(max(q.x,q.y),0.)-.22; }
  vec4 F(vec2 p){ return texture(uF,(p+${PAD})/${SPAN}); }
  void main(){ float sd=box(vP); float aa=fwidth(sd); float al=ss(aa,-aa,sd); if(al<.003) discard;
    vec2 e=vec2(.004,0.); vec2 gs=vec2(box(vP+e.xy)-box(vP-e.xy),box(vP+e.yx)-box(vP-e.yx))/(2.*e.x);
    float b=clamp(-sd/.13,0.,1.); vec2 n=gs*pow(max(1.-b,1e-4),1.7)*1.5; vec3 base=uS; float sh=0.,gr=0.;
    vec4 f=vec4(1.); float Rg=uR*1.1;
    if(uHas>.5){ f=F(vP); vec2 h=vec2(${SPAN}/256.*1.2,0.); vec2 gd=vec2(F(vP+h.xy).r-F(vP-h.xy).r,F(vP+h.yx).r-F(vP-h.yx).r)/(2.*h.x);
      float t=f.r/Rg; float q=clamp(t,0.,1.); gr=ss(1.02,.93,t);
      n-=gd*pow(max(q,1e-4),2.2)*1.25*gr; n+=gd*exp(-sq((t-1.12)/.12))*.55*(1.-gr);
      n-=gd*exp(-sq((t-1.42)/.16))*.16;
      sh=ss(Rg*.86,Rg*1.12,F(vP+L.xy*.055).r)*gr; }
    vec2 dm=dimple(vX); n+=dm*.55;
    vec3 N=normalize(vec3(n,1.)); float lam=dot(N,normalize(L)); float k=ss(.12,.86,lam);
    base=mix(base,mix(uD,uS,.45),gr*.62); vec3 c=mix(mix(uD,base,.35),base,k); c=mix(c,uD*.93,sh*.42);
    c+=pow(max(lam,1e-4),14.)*.10*(1.-gr); c=mix(c,vec3(1.),ss(.5,1.,dot(n,normalize(L.xy)))*.55*(1.-gr));
    c=mix(c,uJ,.16*ss(-.02,-.0,sd));
    if(uHas>.5 && uActive>0.){ float ga=ss(Rg,Rg*.72,f.g); float pulse=.5+.5*sin(uT*4.2);
      c=mix(c,uJ,ga*uActive*(.58+.16*pulse));
      float ph=(f.b+f.g*.9)*8.5-uT*1.9; float w=fwidth(ph); float ch=ss(.5-w,.5+w,abs(fract(ph)-.5)*2.*1.); ch*=ss(Rg*.74,Rg*.6,f.g)*ss(.30,.14,w);
      c=mix(c,vec3(1.),ch*ga*uActive*uGuide*.62); }
    c+=vB*.25; o=vec4(c,1.)*al*uAlpha; }`],

  jelly: [VS_BODY, HEAD + `in vec2 vP,vX; in float vB; uniform sampler2D uF,uX; uniform float uSz,uR,uT,uAlpha,uMat,uArt,uNow,uFlash,uWet; uniform vec3 uC0,uC1,uC2; uniform vec4 uHead; uniform vec2 uHS;
  vec4 F(vec2 p){ return texture(uF,(p+${PAD})/${SPAN}); }
  float D(vec2 p){ vec4 f=F(p); float d=f.r; if(uWet>.5){ float a=max(uNow-f.g,0.); d-=uR*(.34*exp(-a*4.2)*sin(min(a,4.)*15.))*ss(.165,.09,f.r); }
    if(uHead.z>0.){ vec2 q=p-uHead.xy; float s=length(uHS); if(s>.001){ vec2 u=uHS/s; float a=dot(q,u); vec2 w=q-u*a; a=a>0.?a/(1.+s*1.5):a/(1.+s*.35); q=u*a+w*(1.+s*.45); }
      d=smin(d,length(q)-(uHead.z-uR),.055); } return d; }
  void main(){ if(vP.x<-${PAD}||vP.y<-${PAD}||vP.x>1.+${PAD}||vP.y>1.+${PAD}) discard;
    float d=D(vP); float aa=max(fwidth(d),.0008); float al=ss(aa,-aa,d-uR+aa); if(al<.003) discard;
    vec2 h=vec2(${SPAN}/256.*1.25,0.); vec2 g=vec2(D(vP+h.xy)-D(vP-h.xy),D(vP+h.yx)-D(vP-h.yx))/(2.*h.x);
    float q=clamp(d/uR,0.,.985); float qp=pow(max(q,1e-4),2.5); float z=pow(1.-qp,.4);
    float sl=pow(max(q,1e-4),1.5)*pow(max(1.-qp,.004),-.6);
    float wob=sin(vP.x*23.+uT*1.3)*sin(vP.y*19.-uT*1.1)*.05;
    vec3 N=normalize(vec3(g*sl*.95+wob*vec2(1.,-.6),1.));
    if(uArt>.5){ vec2 a=vec2(F(vP+h.xy).g-F(vP-h.xy).g,F(vP+h.yx).g-F(vP-h.yx).g)/(2.*h.x); N=normalize(vec3(-a*1.25,1.)); z=clamp(F(vP).g*4.,0.,1.); q=1.-z; }
    vec3 c0=uC0,c1=uC1,c2=uC2; vec4 f=F(vP);
    if(uMat>1.5){ float u=f.b*.95+(vP.x+vP.y)*.12-uT*.10; c0=fruit(u); c1=c0*c0*.72; c2=mix(c0,vec3(1.),.55); }
    vec3 c; float tr=ss(-.35,.95,dot(N.xy,-normalize(L.xy)));
    if(uArt>.5){ vec4 t=texture(uX,(vP+${PAD})/${SPAN}); c=t.rgb/max(t.a,.02); c1=c*c*.8; c=mix(c,c1,.34*ss(.25,.9,length(N.xy))*(1.-tr)); c*=.95+.07*z; c=mix(c,mix(c,vec3(1.),.42),tr*tr*.75*ss(.15,.6,length(N.xy))); }
    else { c=mix(c1,c0,.30+.55*tr+.25*z); c=mix(c,c2,tr*tr*.78*ss(.1,.75,q)); c=mix(c,c0*1.06,.25*z);
      c=mix(c,c1,.42*ss(.62,1.,q)*(1.-tr)); 
      vec2 bp=(vP+N.xy*.022)*11.; vec2 id=floor(bp); float r=h21(id); if(r>.60){ vec2 bc=vec2(.3+.4*h21(id+7.),.3+.4*h21(id+3.))+vec2(0.,sin(uT*.6+r*20.)*.08); float br=.07+.15*fract(r*17.); vec2 be=fract(bp)-bc; float bd=length(be)/br;
        float bi=ss(1.,.85,bd); c=mix(c,c2,bi*(.10+.55*ss(.45,1.,bd))*z); c+=ss(.34,.12,length(be/br+vec2(.32,.38)))*.5*z; } }
    if(uMat>.5&&uMat<1.5){ for(int i=0;i<2;i++){ float k=float(i); vec2 gp=(vP+N.xy*(.02+.02*k)+k*.37)*clamp(uSz/11.,11.,42.)*(1.-k*.38); vec2 id=floor(gp); float r=h21(id+k*31.); vec2 cc=fract(gp)-.5-(vec2(h21(id+1.),h21(id+2.))-.5)*.5;
        float tw=pow(.5001+.5*sin(uT*(1.5+r*3.)+r*40.+N.x*9.+N.y*7.),7.); float s=ss(.34,.05,length(cc))*step(.55,r); c+=mix(vec3(1.,.95,.75),fruit(r*3.),.35)*s*(.13+1.4*tw)*z; } }
    float fr=pow(max(1.-N.z,1e-4),2.6); c=mix(c,mix(c2,vec3(1.),.45),fr*.42*(uArt>.5?.4:1.));
    vec2 m=N.xy-vec2(-.33,-.55); m=vec2(m.x*.86-m.y*.5,m.x*.5+m.y*.86); float sp=ss(.215,.165,length(m*vec2(.62,1.25)));
    c=mix(c,vec3(1.),sp*(uArt>.5?.62:.88)); vec2 m2=N.xy-vec2(.42,.60); c+=ss(.30,.0,length(m2))*.22*c2;
    float sp2=ss(.07,.04,length(N.xy-vec2(-.62,-.22))); c=mix(c,vec3(1.),sp2*.6);
    if(uWet>.5){ float a=max(uNow-f.g,0.); c=mix(c,vec3(1.),.40*exp(-a*5.)*ss(.16,.07,f.r)); }
    c+=vB*.35; c=mix(c,vec3(1.),uFlash); o=vec4(clamp(c,0.,1.),1.)*al*uAlpha; }`],

  shadow: [VS_BODY, HEAD + `in vec2 vP,vX; in float vB; uniform sampler2D uF; uniform float uR,uSoft,uAlpha; uniform vec3 uD,uC2;
  void main(){ if(vP.x<-${PAD}||vP.y<-${PAD}||vP.x>1.+${PAD}||vP.y>1.+${PAD}) discard; float d=texture(uF,(vP+${PAD})/${SPAN}).r;
    float a=ss(uR+uSoft,uR-uSoft,d); vec3 c=mix(uD,uC2,ss(uR*.95,0.,d)*.55); vec2 ed=ss(vec2(-${PAD}),vec2(-.06),vP)*ss(vec2(1.+${PAD}),vec2(1.06),vP);
    o=vec4(c,1.)*a*uAlpha*ed.x*ed.y; }`],

  soft: [VS_QUAD, HEAD + `in vec2 vQ,vX; uniform vec3 uD; uniform float uAlpha,uRad;
  void main(){ vec2 q=abs(vQ)-(.72-uRad); float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad; o=vec4(uD,1.)*uAlpha*ss(.28,-.2,d); }`],

  face: [VS_QUAD, HEAD + `in vec2 vQ,vX; uniform vec4 uE; uniform vec2 uLook; uniform vec3 uBl; uniform float uAlpha;
  /* uE: x=눈뜬정도, y=기분(0 미소,1 활짝,2 오,3 졸림), z=눈크기 */
  float arc(vec2 p,float r,float w){ float a=abs(length(p)-r)-w; return max(a,-p.y+.02); }
  void main(){ vec2 p=vQ*1.15; float px=fwidth(p.x)*1.2; vec3 ink=vec3(.20,.08,.13); vec4 c=vec4(0.);
    #define PUT(kol,cov) { float A=(cov); c=mix(c,vec4(kol,1.),A); }
    float ck=min(length((p-vec2(-.70,.30))/vec2(.21,.14)),length((p-vec2(.70,.30))/vec2(.21,.14))); { float A=ss(1.,.4,ck)*.80; c=mix(c,vec4(uBl,1.),A); }
    for(int i=0;i<2;i++){ float sx=i==0?-1.:1.; vec2 q=p-vec2(sx*.40,-.10)-uLook*.07;
      if(uE.x>1.5){ vec2 a=q*vec2(1.,-1.)+vec2(0.,-.02); PUT(ink,ss(px,-px,arc(a+vec2(0.,.10),.17,.05))) }
      else if(uE.y>2.5){ PUT(ink,ss(px,-px,arc(q+vec2(0.,.04),.17,.045))) }
      else { float op=clamp(uE.x,.08,1.); vec2 e=q/vec2(.185*uE.z,.25*uE.z*op); float d=(length(e)-1.)*.18; PUT(ink,ss(px,-px,d))
        if(op>.4){ vec2 hq=q-vec2(-.055,-.10)*uE.z; PUT(vec3(1.),ss(px,-px,length(hq)-.078*uE.z)) hq=q-vec2(.065,.09)*uE.z; PUT(vec3(1.),ss(px,-px,length(hq)-.036*uE.z)*.9) } } }
    vec2 m=p-vec2(0.,.20)-uLook*.05;
    if(uE.y<.5){ PUT(ink,ss(px,-px,arc(m+vec2(0.,.05),.135,.042))) }
    else if(uE.y<1.5){ vec2 q=m-vec2(0.,-.02); float d=max(length(q/vec2(1.,1.15))-.24,-q.y); PUT(ink,ss(px,-px,d)) float t=max(length((q-vec2(0.,.25))/vec2(1.,.8))-.16,d+.03); PUT(vec3(1.,.45,.5),ss(px,-px,t)) }
    else if(uE.y<2.5){ PUT(ink,ss(px,-px,length((m-vec2(0.,.06))/vec2(1.,1.25))-.095)) }
    else { PUT(ink,ss(px,-px,length((m-vec2(0.,.05))/vec2(1.3,1.))-.05)) }
    o=c*uAlpha; }`],

  sprite: [`#version 300 es
  layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iC; layout(location=3) in vec2 iT; uniform vec2 uRes; out vec2 vQ; out vec4 vC; flat out float vT;
  void main(){ vQ=aQ; vC=iC; vT=iT.x; float c=cos(iA.w),s=sin(iA.w); vec2 q=aQ*iA.z*vec2(1.+iT.y,1.-iT.y); vec2 p=iA.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c); gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`,
  HEAD + `in vec2 vQ; in vec4 vC; flat in float vT;
  float star(vec2 p,float r,float k){ float a=atan(p.x,-p.y); float s=6.28318/5.; a=mod(a+s*.5,s)-s*.5; float l=length(p); vec2 q=l*vec2(cos(a),abs(sin(a))); vec2 A=vec2(r,0.),B=r*k*vec2(cos(s*.5),sin(s*.5)); vec2 e=B-A,w=q-A; float t=clamp(dot(w,e)/dot(e,e),0.,1.); float d=length(w-e*t); return (e.x*w.y-e.y*w.x)>0.?-d:d; }
  float heart(vec2 p){ p.y=-p.y+.42; p.x=abs(p.x); p/=.92; if(p.y+p.x>1.) return (length(p-vec2(.25,.75))-.3535)*.92; vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y)*.92; }
  float shape(vec2 p){ if(vT<.5) return length(p)-.8; if(vT<1.5) return star(p,.62,.56)-.20; if(vT<2.5) return abs(length(p)-.8)-.07; if(vT<3.5) return heart(p*.95)-.05; if(vT<5.5){ vec2 q=abs(p)-vec2(.58,.32); return length(max(q,0.))+min(max(q.x,q.y),0.)-.18; } return length(p)-.85; }
  void main(){ if(vT>3.5&&vT<4.5){ vec2 a=abs(vQ); float s=max(0.,1.-length(vQ)); float g=s*s*s*.5+ss(.10*s,0.,a.x*1.1)*s+ss(.10*s,0.,a.y*1.1)*s; g=min(g*1.3,1.); o=vec4(vC.rgb,0.)*g*vC.a+vec4(vec3(g*g*vC.a),0.); return; }
    if(vT>5.5){ float l=length(vQ); float r=ss(.98,.9,l); float e=ss(.55,.92,l); vec3 c=mix(vC.rgb,vec3(1.),.4); float a=r*(.10+.55*e); a=max(a,ss(.2,.12,length((vQ-vec2(-.4,-.45))*vec2(1.,1.4)))*.95); o=vec4(c,1.)*a*vC.a; return; }
    float d=shape(vQ),aa=fwidth(d); float a=ss(aa,-aa,d); if(a<.004) discard; vec2 e=vec2(.03,0.);
    vec2 g=vec2(shape(vQ+e.xy)-shape(vQ-e.xy),shape(vQ+e.yx)-shape(vQ-e.yx))/.06; float in_=clamp(1.+d/.42,0.,1.); vec3 N=normalize(vec3(g*pow(max(in_,1e-4),1.6)*1.7,1.));
    float tr=ss(-.3,.9,dot(N.xy,-normalize(L.xy))); vec3 c=mix(vC.rgb*vC.rgb*.92,vC.rgb,.66+.34*tr); c=mix(c,mix(vC.rgb,vec3(1.),.55),tr*tr*.6);
    c=mix(c,vec3(1.),ss(.28,.2,length((N.xy-vec2(-.36,-.5))*vec2(.8,1.2)))*.9); o=vec4(c,1.)*a*vC.a; }`],

  wipe: [VS_QUAD, HEAD + `in vec2 vQ,vX; uniform vec2 uRes; uniform vec4 uC; uniform float uT; uniform vec3 uC0,uC1,uC2;
  void main(){ vec2 p=vX-uC.xy; float a=atan(p.y,p.x); float r=uC.z*(1.+.05*sin(a*5.+uT*5.)+.035*sin(a*9.-uT*7.)); float d=length(p)-r; float al=ss(1.,-1.,d); if(al<.003) discard;
    float w=max(uC.z*.22,30.); float q=clamp(1.+d/w,0.,1.); vec2 n=normalize(p)*q*q; float tr=dot(n,-normalize(L.xy))*.5+.5; vec3 c=mix(uC0,uC1,q*q*(1.-tr)*.8); c=mix(c,uC2,q*q*tr*.8); c=mix(c,vec3(1.),ss(.22,.12,length(n-vec2(-.42,-.55)))*.8);
    o=vec4(c,1.)*al*uC.w; }`],
  };

  function build(name) {
    const [vs, fs] = FS[name], p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s.trim()); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + ' link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size }; }
    return { p, u };
  }
  function setup() {
    gen++; progs = {}; ibo = {};
    for (const k in FS) progs[k] = build(k);
    vbo = gl.createBuffer(); quad = gl.createBuffer(); instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }
  function init(canvas) {
    cv = canvas;
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false;
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    cv.addEventListener('webglcontextrestored', setup);
    setup(); return true;
  }
  let scale = 1;
  function resize(w, h) { W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2) * scale; cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); }
  function setScale(s) { scale = s; resize(W, H); }

  let cur = null;
  function use(n, U) {
    const P = progs[n]; if (cur !== P) { gl.useProgram(P.p); cur = P; }
    set('uRes', [W, H]); for (const k in U) set(k, U[k]);
    return P;
  }
  function set(k, val) {
    const u = cur.u[k]; if (!u) return;
    if (u.t === gl.SAMPLER_2D) { const un = k === 'uX' ? 1 : 0; gl.activeTexture(gl.TEXTURE0 + un); bind(val); gl.uniform1i(u.l, un); }
    else if (u.t === gl.FLOAT) gl.uniform1f(u.l, val);
    else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, val);
    else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, val);
    else if (u.t === gl.FLOAT_VEC4) gl.uniform4fv(u.l, val);
  }
  /* 텍스처: CPU 사본을 갖고 있어서 iPad가 화면을 껐다 켜도 다시 만들 수 있다 */
  function bind(t) {
    if (t.gen !== gen) {
      t.gl = gl.createTexture(); t.gen = gen; gl.bindTexture(gl.TEXTURE_2D, t.gl);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      t.dirty = null; upload(t);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, t.gl);
      if (t.dirty) { upload(t, t.dirty); t.dirty = null; }
    }
  }
  function upload(t, d) {
    if (t.img) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return; }
    if (d) {
      const [x0, y0, x1, y1] = d;
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, t.n); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1-x0+1, y1-y0+1, gl.RGBA, gl.FLOAT, t.data);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, t.n, t.n, 0, gl.RGBA, gl.FLOAT, t.data);
  }
  function freeTex(t) { if (t && t.gl && t.gen === gen) gl.deleteTexture(t.gl); if (t) t.gen = -1; }

  function begin(time) { T = time; gl.viewport(0, 0, cv.width, cv.height); cur = null; }
  const touchArr = new Float32Array(24);
  function touchUniform() { for (let i = 0; i < 6; i++) { const t = touches[i]; touchArr.set(t ? [t.x, t.y, t.s, t.r] : [0,0,0,1], i*4); } return touchArr; }
  function quadDraw() { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  const FULL = () => ({ uBox: [W/2, H/2, W/2, H/2], uRot: 0, uScl: [1,1] });
  function bg(o) { use('bg', { ...FULL(), uT: T, uHill: o.hill, uA: o.a, uB: o.b, uH: o.h, uTouch: touchUniform() }); quadDraw(); }

  function meshIbo(n) {
    if (ibo[n]) return ibo[n];
    const a = new Uint16Array(n*n*6); let k = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y*(n+1)+x; a.set([i, i+1, i+n+1, i+1, i+n+2, i+n+1], k); k += 6; }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW);
    return ibo[n] = { b, c: a.length };
  }
  function bodyDraw(B) {
    const m = meshIbo(B.n); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, B.verts(), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.disableVertexAttribArray(3);
    gl.drawElements(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, 0);
  }
  const NO = [0,0];
  function slab(B, o) {
    use('slab', { uF: o.tex || white, uHas: o.tex ? 1 : 0, uR: o.r || .08, uActive: o.active || 0, uGuide: o.guide || 0, uT: T, uAlpha: o.alpha ?? 1, uS: o.s, uD: o.d, uJ: o.j || o.s, uOff: NO, uTouch: touchUniform() }); bodyDraw(B);
  }
  function jelly(B, o) {
    const c = o.col || WHITE3;
    use('jelly', { uF: o.tex, uX: o.art || white, uArt: o.art ? 1 : 0, uR: o.r, uSz: B.size*B.scl, uT: T + (B.seed||0), uAlpha: o.alpha ?? 1, uMat: o.mat || 0, uNow: o.now || 0, uWet: o.wet ? 1 : 0, uFlash: o.flash || 0,
      uC0: c[0], uC1: c[1], uC2: c[2], uHead: o.head || [0,0,0,0], uHS: o.hs || NO, uOff: NO }); bodyDraw(B);
  }
  function shadow(B, o) { use('shadow', { uF: o.tex, uR: o.r, uSoft: o.soft || .05, uAlpha: o.alpha ?? .35, uD: o.d, uC2: o.c || o.d, uOff: o.off || [0, 12] }); bodyDraw(B); }
  function soft(x, y, w, h, d, a, rot = 0, rad = .35) { use('soft', { uBox: [x, y, w, h], uRot: rot, uScl: [1,1], uD: d, uAlpha: a, uRad: rad }); quadDraw(); }
  function face(x, y, s, o) { use('face', { uBox: [x, y, s, s], uRot: o.rot || 0, uScl: o.scl || [1,1], uE: [o.open ?? 1, o.mood || 0, o.big || 1, 0], uLook: o.look || NO, uBl: o.blush || [1,.60,.68], uAlpha: o.alpha ?? 1 }); quadDraw(); }
  function wipe(x, y, r, col, a = 1) { use('wipe', { ...FULL(), uC: [x, y, r, a], uT: T, uC0: col[0], uC1: col[1], uC2: col[2] }); quadDraw(); }

  const ISZ = 10, inst = new Float32Array(1400*ISZ); let ni = 0;
  function sprite(x, y, size, type, col, a = 1, rot = 0, sq = 0) { if (ni >= 1400) return; inst.set([x, y, size, rot, col[0], col[1], col[2], a, type, sq], ni*ISZ); ni++; }
  function flush() {
    if (!ni) return; use('sprite', {});
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, ni*ISZ), gl.DYNAMIC_DRAW);
    for (const [i, n, off] of [[1,4,0],[2,4,16],[3,2,32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, ISZ*4, off); gl.vertexAttribDivisor(i, 1); }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ni);
    for (let i = 1; i < 4; i++) gl.vertexAttribDivisor(i, 0); ni = 0;
  }
  const white = { n: 1, data: new Float32Array([1,1,1,1]) }, WHITE3 = [[1,1,1],[.8,.8,.8],[1,1,1]];
  return { init, resize, setScale, begin, bg, slab, jelly, shadow, soft, face, sprite, flush, wipe, freeTex, touches, get scale() { return scale; }, get gl() { return gl; } };
})();
