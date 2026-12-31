'use strict';
{
// ---------- Zeit: t=300 ist Mitternacht, davor laeuft die echte Uhr des Geraets ----------
const ZIEL=new Date(2027,0,1).getTime(), $=i=>document.getElementById(i);
let versatz=0;
const jetzt=()=>300+(Date.now()+versatz-ZIEL)/1000;
const ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMBED=window.EMBED||{};
const asset=async n=>{
  if(EMBED[n]){const b=atob(EMBED[n]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:n.endsWith('mp3')?'audio/mpeg':'image/webp'}));}
  const r=await fetch(n);if(!r.ok)throw Error(n);return URL.createObjectURL(await r.blob());};

// ---------- Hilfen (gleiche Zufallsfolge wie im Film) ----------
const PI=Math.PI,{sin,cos,exp,sqrt,floor,max,min,abs,pow}=Math;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x, sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}, fr=x=>x-floor(x), mod=(a,b)=>((a%b)+b)%b;
const hs=x=>{x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);x^=x>>>16;return x>>>0};
const rn=(a,b=0)=>(hs((Math.imul(a,2654435761)+hs(b+77))>>>0)>>>8)/16777216;
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const GOLD=[1,.6,.17],WHT=[1,.92,.8],SIL=[.8,.88,1],HZ=760;
const PAL=[[GOLD,WHT,GOLD,SIL],[[.12,.9,.95],[.2,.45,1],SIL,GOLD],[[1,.16,.12],GOLD,[1,.3,.62],WHT],[[.68,.25,1],[1,.3,.62],[.12,.9,.95],SIL],[[.2,1,.35],GOLD,[.12,.9,.95],WHT],[[.2,.45,1],SIL,[.68,.25,1],[.12,.9,.95]]];
const RC=[[.45,.7,1],[.3,.95,.95],[.75,.5,1],[1,.45,.6],[1,.72,.3]];
const MINE=8,DAUER=ty=>ty==3?4.8:ty==4?3.4:ty==1?2.9:ty==MINE?2.2:2.4;
const D=window.SHOW,raw=(()=>{const b=atob(D.pts),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)})();
const FORM=[];{let o=0;D.len.forEach((n,k)=>{const f=new Float32Array(n*2),q=k==10?3.6:k<10?3.9:0;for(let i=0;i<n;i++){f[i*2]=raw[o++]/8+(rn(i,k+200)-.5)*2*q;f[i*2+1]=raw[o++]/8+(rn(i,k+300)-.5)*2*q;}FORM.push(f)});}
const START=[];for(let i=0;i<D.start.length;i+=2)START.push([D.start[i],D.start[i+1]]);
const SCHUSS=D.shells.map((s,i)=>({t:s[0],x:s[1],y:s[2],R:s[3],ty:s[4],a:s.slice(5,8),b:s.slice(8,11),L:DAUER(s[4]),s:i*7919+13,h:rn(i,900)})).sort((a,b)=>a.t-b.t);

// ---------- WebGL ----------
const cv=$('c');let gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const NZ=`uint hs(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float rn(uint a,uint b){return float(hs(a*2654435761u+hs(b+77u))>>8)/16777216.;}
float nz(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec2 k=ivec2(i)+ivec2(900000);uvec2 u=uvec2(k);return mix(mix(rn(u.x,u.y),rn(u.x+1u,u.y),f.x),mix(rn(u.x,u.y+1u),rn(u.x+1u,u.y+1u),f.x),f.y);}
`;
const KOPF=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
float ok1(float v){return v>=0.&&v<1e3?v:0.;}vec3 ok(vec3 c){return min(vec3(ok1(c.r),ok1(c.g),ok1(c.b)),vec3(200.));}
`;
const VQ=KOPF+`uniform vec4 uV;out vec2 w,uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);uv=p;w=vec2(uV.x+uV.z*p.x,uV.y+uV.w*(1.-p.y));gl_Position=vec4(p*2.-1.,0,1);}`;
const FQ=KOPF+`in vec2 w,uv;out vec4 o;uniform float uT;\n`;
const P={};
const prog=(n,v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(n+': '+gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(n+': '+gl.getProgramInfoLog(p));const u={};for(let i=0,c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<c;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k);}P[n]={p,u};};
function bauen(){
// Polarlicht, beleuchteter Rauch und Bodennebel (Alpha) in kleiner Aufloesung
prog('tief',VQ,FQ+NZ+`uniform float uA,uS,uH,uE;uniform vec4 uF[8];uniform vec3 uC[8];void main(){float X=w.x/16.*.05,Y=(w.y-uH)/16.;
 float base=20.+7.*sin(X*1.1+uT*.07)+5.*nz(vec2(X*1.3+uT*.05,3.)),d=base-Y;float v=d<0.?exp(d*.45):exp(-d*.075);v*=(.45+.9*nz(vec2(X*5.+uT*.22,uT*.12)))*uA;vec3 c=mix(vec3(.08,1,.55),vec3(.55,.2,1),clamp(d/26.,0.,1.))*v;
 vec2 g=w/16.;float n=nz(vec2(g.x*.09-uT*.035,g.y*.16))*.6+nz(vec2(g.x*.22-uT*.06,g.y*.35+uT*.02))*.4;float ds=uS*pow(max(n,1e-4),1.5)*1.5;for(int i=0;i<8;i++){vec2 q=w-uF[i].xy;c+=uC[i]*uF[i].z/(1.+dot(q,q)/22000.)*(.018+.13*ds);}
 if(uE>0.)for(int i=0;i<8;i++){float f=float(i),an=sin(uT*.785+f*1.35)*.55+(f-3.5)*.09;vec2 q=w-vec2(330.+f*180.,742.);float l=-q.y*cos(an)+q.x*sin(an),z=abs(q.x*cos(an)+q.y*sin(an))/(5.+max(l,0.)*.05);if(l>0.)c+=mix(vec3(1.,.62,.2),mod(f,2.)<1.?vec3(.25,.6,1.):vec3(1.,.3,.7),.5+.5*sin(uT*.4+f))*exp(-z*z)*exp(-l/620.)*.34*uE;}
 float fn=nz(vec2(g.x*.10-uT*.05,(w.y-520.)/16.*.5+uT*.015))*.6+nz(vec2(g.x*.27-uT*.09,(w.y-520.)/16.*1.1))*.4;float fd=w.y<742.?exp(-(742.-w.y)/62.):exp(-(w.y-742.)/45.);
 o=vec4(c,clamp(fd*(.2+2.*fn*fn),0.,.8));}`);
// Lichtpunkte
prog('punkt',KOPF+`layout(location=0)in vec3 a;layout(location=1)in vec3 c;uniform vec4 uV;uniform float uK;out vec3 k;void main(){vec2 p=(a.xy-uV.xy)/uV.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);float s=a.z*4.*uK,m=max(s,2.2);gl_PointSize=m;k=c*(s/m)*(s/m);}`,
 KOPF+`in vec3 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=max(0.,1.-dot(q,q));o=vec4(k*d*d,0);}`);
// Raketen: Flugbahn komplett auf der Grafikkarte, Spur als durchgehendes Band (Bewegungsunschaerfe)
prog('rakete',KOPF+NZ+`uniform vec4 uV,uB,uP;uniform vec3 uA,uC;uniform float uK,uL,uT;uniform int uTy,uN,uTr,uKopf;uniform uint uS;out vec3 k;out float s;
 const float PI=3.14159265;vec2 ort(vec2 d,float b){float e=(1.-exp(-uP.x*b))/uP.x;return uB.xy+d*uB.z*uP.x*e*uP.z+vec2(0,uP.y*(b-e));}
 void main(){int i=uKopf==1?gl_VertexID:gl_InstanceID;uint u=uint(i);float a=uB.w,r1=rn(uS,u*4u+10u),r2=rn(uS,u*4u+11u),r3=rn(uS,u*4u+12u),tl=rn(uS,1u)*6.28,inc=.35+.5*rn(uS,2u);vec3 c=uA;vec2 d;float n=float(uN),f=float(i);mat2 M=mat2(cos(tl),sin(tl),-sin(tl),cos(tl));bool ring=uTy==2||(uTy==7&&i<60);
 if(ring){float h=f*2.*PI/(uTy==2?70.:60.);d=M*vec2(cos(h),sin(h)*inc);if(uTy==7){d*=1.35;c=uC;}}
 else if(uTy==5){float h=f*2.*PI/n;d=vec2(sin(h)*sin(h)*sin(h),-(13.*cos(h)-5.*cos(2.*h)-2.*cos(3.*h)-cos(4.*h))/16.);}
 else if(uTy==8){float h=-PI/2.+(r1-.5)*.42;d=vec2(cos(h),sin(h))*(.5+.5*r2);}
 else{float z=1.-2.*(f+.5)/n,h=f*2.399963+r1*.3,q=sqrt(max(0.,1.-z*z)),v=.93+.1*r2;d=vec2(q*cos(h),z)*v;if(uTy==7)d*=.62;if(uTy==0&&i%3==0){d*=.55;c=uC;}if(uTy==1)c=mix(uA,uC,smoothstep(.5,1.4,a));d=M*d;}
 float L=uL*(.78+.22*r3),li=a>L?0.:pow(max(1.-a/L,1e-4),uTy==3?1.:1.25);uint tk=uint(max(0.,floor(uT*30.)+4000000.));
 if(uTy==6&&a>.7)li*=rn(uS+u,tk/2u)>.68?2.6:.12;else if(a>L*.55)li*=.55+.9*rn(uS+u,tk);
 c=mix(vec3(1.3,1.196,1.04),c,smoothstep(0.,.3,a))*(.45+1.25*smoothstep(0.,.28,a));vec2 p;s=0.;
 if(uKopf==1){p=ort(d,a);float z=6.4*uK,m=max(z,2.2);gl_PointSize=m;k=c*li*1.5*(z/m)*(z/m);}
 else{int j=gl_VertexID/2;s=float(gl_VertexID&1)*2.-1.;float b=max(0.,a-float(j)*uP.w);p=ort(d,b);vec2 g=ort(d,b+.01)-ort(d,max(0.,b-.01));float l=length(g);g=l>1e-5?g/l:vec2(0,1);float hw=max(1.7,1.1/uK);p+=vec2(-g.y,g.x)*s*hw;k=c*li*pow(max(1.-float(j)/float(uTr-1),1e-4),1.6)*.44*(1.7/hw);if(j==0)k*=.9;}
 vec2 q=(p-uV.xy)/uV.zw;gl_Position=li<=0.?vec4(2,2,2,1):vec4(q.x*2.-1.,1.-q.y*2.,0,1);}`,
 KOPF+`in vec3 k;in float s;uniform int uKopf;out vec4 o;void main(){float d;if(uKopf==1){vec2 q=gl_PointCoord*2.-1.;d=max(0.,1.-dot(q,q));}else d=1.-s*s;o=vec4(ok(k*d*d),0);}`);
const VR=KOPF+`uniform vec4 uV,uR;out vec2 w,uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);uv=p;w=uR.xy+uR.zw*p;vec2 q=(w-uV.xy)/uV.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1);}`;
prog('text',VR,FQ+`uniform sampler2D a;uniform vec4 uC;void main(){float k=texture(a,uv).a*uC.a;o=vec4(uC.rgb*k,k);}`);
// Sektglaeser: gewoelbtes Glas mit Klarlack-Reflexen
prog('glas',VR,FQ+`uniform vec2 uM;uniform float uW,uA,uD;uniform vec3 uE,uG;void main(){vec2 d=w-uM;float ca=cos(uW),sa=sin(uW);float X=(d.x*ca+d.y*sa)/.86,Y=(-d.x*sa+d.y*ca)/.86,q=(Y+232.)/300.;if(q<0.||q>=.995)discard;float hw=(62.+10.*sin(q*2.6))*sqrt(max(0.,1.-pow(max(q,1e-4),3.2))),e=hw-abs(X);if(e<=0.)discard;
 float nx=X/hw,n=sqrt(max(0.,1.-nx*nx)),aa=clamp(e/1.5,0.,1.),lq=.235+.006*sin(X*.08+uT*3.)-X*tan(uW)/300.,fi=smoothstep(lq-.004,lq+.004,q);
 vec3 b=mix(vec3(.40,.17,.012),vec3(.62,.33,.045),clamp(1.-q,0.,1.)*.9)*(.1+.42*n*n)+vec3(.1,.055,.008)*pow(clamp(1.-abs(nx+.25*(q-.5))*1.3,0.,1.),2.);float al=(fi*.8+(1.-fi)*.05)*aa*uA;
 float F=.04+.96*pow(max(1.-n,1e-4),4.);vec3 E=mix(uE,uG,smoothstep(-.5,.5,nx));float s1=exp(-pow(abs(nx+.62)/.075+1e-5,2.))*smoothstep(.05,.12,q)*(1.-smoothstep(.72,.86,q)),s2=exp(-pow(abs(nx-.74)/.045,2.))*smoothstep(.1,.2,q)*(1.-smoothstep(.55,.7,q)),m=exp(-pow(abs(q-lq)/.007,2.))*.5;
 vec3 c=E*F*.8+(vec3(1,.92,.8)*.42+uE*.8)*s1+(vec3(.8,.88,1)*.25+uG*.8)*s2+vec3(.8,.5,.15)*m;o=vec4(b*al+c*aa*uA,al);}`);
prog('konfetti',KOPF+NZ+`uniform vec4 uV;uniform float uT,uK;uniform int uN;out vec3 k;out float al;const float PI=3.14159265;
 void main(){uint u=uint(gl_InstanceID);int st=gl_InstanceID;float r1=rn(u,1u),r2=rn(u,2u),r3=rn(u,3u),r4=rn(u,4u),r5=rn(u,5u),a;vec2 p;bool sch=st%14==0;float n=float(st)/float(uN);
  if(n<.6){float w=floor(r5*5.),s=st%2==0?-1.:1.,t0=w<1.?.15:4.+(w-1.)*8.;a=uT-t0-r4*.35;float h=PI*.5-(.12+.62*r1)*s*-1.,v=(.55+.75*r2)*uV.w*1.55,e=(1.-exp(-1.9*a))/1.9;p=vec2(s<0.?uV.x-10.:uV.x+uV.z+10.,uV.y+uV.w*.93)+vec2(-s*abs(cos(h))*uV.z*.9*(.4+r2)*1.9*e*.62,-sin(h)*v*e)+vec2(0.,(95.+70.*r3)*(a-e)*1.25);}
  else{a=uT-1.5-r5*27.;p=vec2(uV.x+uV.z*r1,uV.y-30.+(115.+75.*r3)*a);}
  p.x+=sin(a*(1.3+r2*1.6)+r4*6.3)*26.;al=a<0.?0.:1.;float dr=a*(1.6+3.*r3)*(r1<.5?1.:-1.)+r4*6.3,ki=cos(a*(4.+6.*r2)+r1*6.3);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)-.5,g=sch?vec2(46.,5.):vec2(15.,9.);g*=.95+.75*r4;g=max(g,vec2(1.6/uK));q*=g*vec2(1.,sch?1.:abs(ki)*.9+.1);if(sch)q.y+=sin(q.x*.2+a*7.)*4.;p+=mat2(cos(dr),sin(dr),-sin(dr),cos(dr))*q;
  int f=int(r3*6.);k=f==0?vec3(1.,.8,.3):f==1?vec3(1.,.3,.42):f==2?vec3(.25,.75,1.):f==3?vec3(.45,.95,.5):f==4?vec3(.8,.45,1.):vec3(1.,.95,.85);k*=.5+.5*abs(ki)+(ki>.93?.5:0.);
  vec2 z=(p-uV.xy)/uV.zw;gl_Position=al<=0.?vec4(2,2,2,1):vec4(z.x*2.-1.,1.-z.y*2.,0,1);}`,KOPF+`in vec3 k;in float al;uniform float uD;out vec4 o;void main(){o=vec4(min(k,vec3(1))*uD,uD);}`);
// Bloom nur aus hellen Pixeln
prog('hell',VQ,FQ+`uniform sampler2D a;uniform vec2 uD;void main(){vec3 s=vec3(0);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=ok(texture(a,uv+(vec2(i,j)-1.5)*.25*uD).rgb);float l=max(c.r,max(c.g,c.b));s+=c*(l>.35?(l-.35)/l*1.45:0.);}o=vec4(s/16.,1);}`);
prog('weich',VQ,FQ+`uniform sampler2D a;uniform vec2 uD;void main(){vec3 s=vec3(0);float g=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/12.);s+=ok(texture(a,uv+uD*float(i)).rgb)*k;g+=k;}o=vec4(s/g,1);}`);
const LICHT=`uniform vec3 uL,uR_,uM,uAm,uAu;uniform float uW_;vec3 qu(vec3 c,float m){return c*c*m;}vec3 lit(vec3 k,float s,float g){return uM*k.r+uAu*(k.g+k.b)+uL*1.5*(1.-.7*s)*k.g*g+uR_*1.5*(.3+.7*s)*k.b*g;}
`;
// Himmel + Berge + Nebel + Dorf
prog('oben',VQ,FQ+LICHT+`uniform sampler2D a,q1,q2,lo,tb,td;uniform float uDim,uStr;uniform vec2 uZ;void main(){vec3 p=ok(texture(a,uv).rgb)+texture(q1,uv).rgb*.95+texture(q2,uv).rgb;vec4 l=texture(lo,uv);p+=l.rgb;
 if(uStr>0.){vec3 r=vec3(0);float k=1.;vec2 st=(uZ-uv)*.85/20.;vec2 u=uv+st*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);for(int i=0;i<20;i++){r+=texture(q1,u).rgb*k;u+=st;k*=.94;}p+=r/20.*uStr;}
 float v=clamp(w.y/760.,0.,1.);p+=mix(vec3(.0035,.007,.020),vec3(.012,.052,.085),v*v)*uDim;float s=clamp(w.x/1920.,0.,1.);vec3 gsum=uL*(1.-s)+uR_*s;vec3 fc=uM*.24+uAu*1.6+gsum*.06+vec3(.03,.017,.007)*uW_*exp(-pow(abs(w.x-960.)/480.,2.));
 if(w.y>400.){vec2 t=vec2(w.x/1920.,(w.y-400.)/720.);vec4 z=texture(tb,vec2(t.x,min(max(t.y,.001)+.5,.9985)));vec3 m=qu(texture(tb,vec2(t.x,min(t.y,.4985))).rgb,1.5);
  vec3 c=lit(m,s,.115)+uAm*.4;c=mix(c,vec3(.010,.026,.046)*uDim+uAu*.8+gsum*.022,z.r);p=mix(p,mix(c,fc,l.a),z.g);
  if(w.y>600.){float y=(w.y-600.)/480.;y=clamp(y,.002,.3313);vec3 al=texture(td,vec2(t.x,y)).rgb;al*=al;vec3 g=lit(qu(texture(td,vec2(t.x,y+1./3.)).rgb,1.5),s,.17)+uAm;p=mix(p,mix(al*g,fc,l.a*.3),z.b);p+=qu(texture(td,vec2(t.x,y+2./3.)).rgb,2.)*uW_*1.05*vec3(1.1,.72,.42);}}
 o=vec4(ok(p),1);}`);
// See, Vordergrund, ACES
prog('ende',VQ,FQ+LICHT+`uniform sampler2D a,te,tv;uniform vec4 uO;uniform float uK,uDim,uFl,uSeed;uniform vec2 uB;
 vec3 sp(float x,float y,float r){return textureLod(a,vec2((x-uO.x)/uO.z,1.-(clamp(y,uO.y+2.,758.)-uO.y)/uO.w),max(0.,log2(max(r*uK,1.)))).rgb;}
 void main(){vec2 p=w+uB;float s=clamp(p.x/1920.,0.,1.);vec3 g=uL*(1.-s)+uR_*s,q;
 if(p.y<760.)q=sp(p.x,p.y,0.);else{float d=clamp((p.y-760.)/320.,0.,1.),ps=1./(.06+d),x=p.x;vec2 rr=texture(te,vec2(x/1920.,clamp(d,.002,.998))).rg;float ice=rr.r,ro=rr.g*255./180.;
  float v=sin(ps*9.+x*.004*ps*.5+uT*1.3)+.7*sin(ps*17.-x*.011*ps*.3+uT*1.9)+.5*sin(x*.021+ps*31.+uT*2.3)+.4*sin(x*.06*(.4+ps*.12)-ps*47.+uT*2.9),am=(1.2+d*11.)*(1.-ice*.93),b=758.-(p.y-760.)*2.05;float rg=.1+.1*d+ice*.75*ro;
  q=min(sp(x+v*am*.35,b+v*am*.9,rg*rg*46.+rg*4.),vec3(2.6))*(.74-.36*d)*(1.-ice*.42);if(ice>0.)q+=min(sp(x+v*.8,b+v*1.3,0.),vec3(3))*ice*(.16+.3*pow(max(1.-d,1e-4),2.5));
  q+=(uM*.2+uAu*.8+g*.03)*ice*ro*.8+vec3(.0004,.0016,.0032)*uDim;q=mix(q,uM*.24+uAu*1.6+g*.06,.3*exp(-(p.y-742.)/45.));}
 if(p.y>480.){float y=clamp((p.y-480.)/1800.,.001,.3328),X=p.x/1920.;float k=texture(tv,vec2(X,y+2./3.)).r;k=smoothstep(.04,.96,k);if(k>0.){vec3 al=texture(tv,vec2(X,y)).rgb;al*=al;q=mix(q,al*(lit(qu(texture(tv,vec2(X,y+1./3.)).rgb,1.5),s,.12)*.85+uAm*.7),k);}}
 q=(q+uFl)*1.12;q=clamp(q*(2.51*q+.03)/(q*(2.43*q+.59)+.14),0.,1.);q=pow(max(q,vec3(1e-5)),vec3(1./2.2));q=ok(q)+(fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(q,1);}`);
}
let nah=true,W=0,H=0,vx,vy,vw,vh,SH,KX,K,Z={},halb,guete=1,bilder={},LIN;
const ziel=(n,w,h,mip)=>{w=max(2,w|0);h=max(2,h|0);if(Z[n]){gl.deleteTexture(Z[n].t);gl.deleteFramebuffer(Z[n].f);}const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const lv=mip?floor(Math.log2(max(w,h)))+1:1;gl.texStorage2D(gl.TEXTURE_2D,lv,halb?gl.RGBA16F:gl.RGBA8,w,h);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);Z[n]={t,f,w,h};};
function groesse(){
  const cw=innerWidth,ch=innerHeight,dpr=min(devicePixelRatio||1,2),s=min(1,sqrt(2.1e6*guete/(cw*ch*dpr*dpr)));W=max(2,cw*dpr*s|0);H=max(2,ch*dpr*s|0);cv.width=W;cv.height=H;
  const a=W/H;if(a>=16/9){vw=1920;vh=1920/a;vx=vy=0;}else{vw=max(nah?860:1240,1080*a);vh=vw/a;vx=960-vw/2;vy=1080-vh;}
  SH=vy*.42;KX=min(1,vw/1920+.03);K=W/vw;const hs_=760-vy,ph=H*hs_/vh;ziel('sky',W,ph);ziel('oben',W,ph,true);ziel('q',vw/4,hs_/4);ziel('q_',vw/4,hs_/4);ziel('s',vw/16,hs_/16);ziel('s_',vw/16,hs_/16);ziel('lo',vw/10,hs_/10);}
const an=(n,z,v)=>{const p=P[n];gl.useProgram(p.p);if(z!==undefined){gl.bindFramebuffer(gl.FRAMEBUFFER,z?z.f:null);gl.viewport(0,0,z?z.w:W,z?z.h:H);}if(v)gl.uniform4f(p.u.uV,...v);return p.u;};
const tex=(u,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i);};
const quad=()=>gl.drawArrays(gl.TRIANGLE_STRIP,0,4);

// ---------- Punktpuffer ----------
const MAXP=24000,buf=new Float32Array(MAXP*6);let np=0,vbo,vao,leer;
const dot=(x,y,r,c,k)=>{if(np>=MAXP||k<=0)return;const o=np++*6;buf[o]=x;buf[o+1]=y;buf[o+2]=r;buf[o+3]=c[0]*k;buf[o+4]=c[1]*k;buf[o+5]=c[2]*k;};
const punkte=v=>{if(!np)return;const u=an('punkt',undefined,v);gl.uniform1f(u.uK,K);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,np*6);gl.drawArrays(gl.POINTS,0,np);gl.bindVertexArray(leer);np=0;};
const STERN=[];for(let i=0;i<900;i++)STERN.push([rn(i,1),rn(i,2),pow(rn(i,3),6)*1.3+.05,.75+.5*rn(i,5),1+2*rn(i,4),mix([.7,.82,1],[1,.85,.7],rn(i,6))]);

// ---------- Texte ----------
const texte=new Map();
function schrift(s,gr,ge,zellen){const id=s+gr+ge;let e=texte.get(id);if(e){return e;}
  const c=document.createElement('canvas'),x=c.getContext('2d'),f=`${ge} ${gr*2}px Nye,system-ui,sans-serif`;x.font=f;const br=zellen?[...s].reduce((a,z)=>a+(z==':'?.288:.644)*gr,0):x.measureText(s).width/2+8;c.width=Math.ceil(br*2);c.height=Math.ceil(gr*2.6);x.font=f;x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';
  if(zellen){let p=0;for(const z of s){const b=(z==':'?.288:.644)*gr*2;x.fillText(z,p+b/2,c.height/2-(z==':'?gr*.15:0));p+=b;}}else x.fillText(s,c.width/2,c.height/2);
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  e={t,b:br,h:gr*1.3};texte.set(id,e);if(texte.size>40){const k=texte.keys().next().value;gl.deleteTexture(texte.get(k).t);texte.delete(k);}return e;}
// Schrift liegt scharf in voller Bildschirmaufloesung ueber dem Bild; in der Szene bleibt sie fuer Spiegelung und Schein
const sv=$('schrift'),sx=sv.getContext('2d');let zeilen=[],stand='';
const farbe=c=>c.map(x=>{x*=1.12;return Math.round(255*pow(cl(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)),1/2.2));}).join();
function scharfzeichnen(){
  const d=min(devicePixelRatio||1,3),w=Math.round(innerWidth*d),h=Math.round(innerHeight*d),neu=w+'x'+h+'|'+vx+'|'+vy+'|'+vw+JSON.stringify(zeilen);
  if(neu!==stand){stand=neu;if(sv.width!==w||sv.height!==h){sv.width=w;sv.height=h;}else sx.clearRect(0,0,w,h);const e=w/vw;sx.textBaseline='middle';sx.textAlign='center';
    for(const[s,gr,ge,y,c,al,zellen]of zeilen){sx.font=`${ge} ${gr*e}px Nye,system-ui,sans-serif`;sx.fillStyle=`rgba(${farbe(c)},${al})`;const X=(960-vx)*e,Y=(y+SH-vy)*e;
      if(zellen){const br=z=>(z==':'?.288:.644)*gr*e;let x=X-[...s].reduce((a,z)=>a+br(z),0)/2;for(const z of s){sx.fillText(z,x+br(z)/2,Y-(z==':'?gr*e*.075:0));x+=br(z);}}else sx.fillText(s,X,Y);}}
  zeilen=[];
}
const text=(v,s,gr,ge,y,c,al,zellen)=>{if(al<=0)return;zeilen.push([s,gr,ge,+y.toFixed(2),c.map(x=>+x.toFixed(2)),+al.toFixed(3),!!zellen]);al*=.6;const e=schrift(s,gr,ge,zellen),u=an('text',undefined,v);gl.uniform4f(u.uR,960-e.b/2,y+SH-e.h/2,e.b,e.h);gl.uniform4f(u.uC,c[0],c[1],c[2],al);tex(u.a,0,e.t);quad();};

// ---------- Szene ----------
const zwei=n=>String(n).padStart(2,'0');
const sitz=(i,t)=>{const r=i/60|0,a=-PI/2+(i%60)*2*PI/60,b=t>240?1+.012*exp(-fr(t)*5)*sm(240,285,t):1,R=(178+r*33)*b;return[960+R*cos(a),345+SH+R*sin(a)];};
const kreis=(R,i,n)=>{const a=-PI/2+i*2*PI/n;return[960+R*cos(a),345+SH+R*sin(a)];};
function flug(i,a,X,Y,c){const h=START[hs(i+5)%START.length],hx=960+(h[0]-960)*KX;for(let j=0;j<20;j++){const u=cl((a-j*.028)/6),e=u*u*(3-2*u),sw=sin(u*PI)*(rn(i,8)-.5)*260;dot(hx+(X-hx)*e+sw,h[1]+(Y-h[1])*(.55*u+.45*e),j?1.2:2.3,mix(GOLD,c,e*e),(j?.32:1.7)*(1-j/20)*sm(0,.05,u));}}
function ankunft(X,Y,c,b,i){if(b>=.8)return;for(let q=0;q<8;q++){const n=q*PI/4+i;dot(X+cos(n)*b*32,Y+sin(n)*b*32,1,c,.9*(1-b/.8));}}
// Wartezeit: Sternenuhr zeigt die echte Uhrzeit (aussen Sekunden, dann Minuten, innen Stunden)
function warten(t){
  const aus=1-sm(-1,.8,t),d=new Date(Date.now()+versatz),h=d.getHours(),m=d.getMinutes(),sek=mod(t,60),n=floor(t);
  for(let i=0;i<60;i++){const[X,Y]=kreis(310,i,60),b=sek-i;if(b>=0&&(b>0||i))dot(X,Y,2.1+1.5*exp(-b*3),RC[4],aus*(.95+.2*sin(t*1.7+i*1.3)+3.5*exp(-b*3.5)));else dot(X,Y,.95,SIL,.12*aus);
    if(b>=0)ankunft(X,Y,RC[4],b,i);
    if(sek<1.2&&n>-50000){const q=sek/1.2,a=-PI/2+i*PI/30,R=310+120*q*(2-q);dot(960+cos(a)*R,345+SH+sin(a)*R+30*q*q,1.8,RC[4],aus*1.1*(1-q));}
    const[U,V]=kreis(277,i,60),neu=i==m?exp(-sek*1.5)*3:0;dot(U,V,i<=m?2.1:.95,i<=m?RC[1]:SIL,aus*(i<=m?.9+.2*sin(t*1.3+i)+neu:.12));}
  for(let i=0;i<24;i++){const[X,Y]=kreis(244,i,24),s=i<=h;dot(X,Y,s?2.7:1.1,s?RC[2]:SIL,aus*(s?1.15+.2*sin(t+i*2):.14));}
  for(let q=1;q<=6;q++){const ar=n+q;if(ar>0)continue;const s=mod(ar,60),[X,Y]=kreis(310,s,60);flug(ar&0xffff,t-(ar-6),X,Y,RC[4]);}
}
let MINI={k:null,l:[]};
function gruss(t){ // zu jeder vollen Minute ein kleiner Salut, zur vollen Stunde ein Feuerwerk
  const k=floor((t+3)/60);if(MINI.k!==k){const l=[],gross=mod(k,60)==0,n=gross?44:3+k%2;for(let i=0;i<abs(n);i++){const s=i%2?1:-1,p=PAL[mod(k+(gross?i>>3:0),6)],r=rn(i,k+3e6);l.push({t:k*60+(gross?i*.42:i*.55),x:960+s*(640+240*rn(i,k+1e6)),y:170+170*rn(i,k+2e6),R:130+70*rn(i,k+4e6),ty:gross?(r<.3?1:r<.45?3:r<.6?2:r<.7?4:0):mod(k,4)==0?3:i%2,a:p[i%4],b:p[(i+1)%4],s:hs(k*97+i+1e6)>>>1,h:rn(i,k+5e6)});}l.forEach(s=>s.L=DAUER(s.ty));MINI={k,l};}
  return MINI.l;}
const SCHRIFT=t=>t<340||(t>362&&t<384)||(t>446&&t<466)||(t>518&&t<556);
const NACH=t=>t<600?t:336+(t-600)%224;
function bild(tw){
  const n_=tw<299.8;if(n_!==nah){nah=n_;groesse();} // Zoomwechsel im Hochformat passiert im Dunkeln
  const t=NACH(tw),V=[vx,vy,vw,760-vy],full=[vx,vy,vw,vh];
  const schwarz=t<300?sm(299.45,299.78,t):0,dim=1-.85*schwarz,win=1-schwarz,licht=[];np=0;
  // --- Punkte sammeln ---
  for(let i=0;i<900;i++){const s=STERN[i],x=vx-50+mod(s[0]*(vw+100)+t*.55,vw+100),y=vy+s[1]*(690-vy);dot(x,y,s[3],s[5],s[2]*(.75+.25*sin(t*s[4]+i))*(1-schwarz)*(t<300?1:.6)*(vy<0?1.25:1));}
  if(t<1)warten(t);
  if(t>=-5&&t<300){
    for(let i=0;i<300;i++){const a=t-(i-5);if(a<0)break;const c=RC[i/60|0];let[X,Y]=sitz(i,t);if(i>=290){X=960;Y=345+SH;}
      if(a<6)flug(i,a,X,Y,c);else if(t<289.4&&i<290){const b=a-6,wv=t>60&&(i/60|0)<(t/60|0)?exp(-pow((t%60-2-(i%60)/60*1.6)*2.2,2)):0;dot(X,Y,2.1+1.5*exp(-b*3),c,1.05*(.78+.22*sin(t*1.7+i*1.3))+3.5*exp(-b*3.5)+1.6*wv);ankunft(X,Y,c,b,i);}}
    if(t<289.4)for(let i=max(0,floor(t));i<300;i++){const[X,Y]=sitz(i,t);dot(X,Y,.95,SIL,.10*sm(0,2,t));}
    if(t>=289.4){const q0=t-290,cz=sm(299.45,299.82,t),sub=(q0<.45||fr(q0)<.45||cz>0)?3:1;
      for(let sb=0;sb<sub;sb++){const tt=max(289.4,t-sb/100),q=tt-290,k=cl(floor(q),0,9),u=q<0?sm(0,1,(tt-289.4)/.6):k==0?1:sm(0,.42,q-k),T=FORM[k],A=FORM[max(0,k-1)],hot=q>=0?exp(-fr(q)*5):0,cc=RC.map(c=>mix(mix(c,GOLD,k/9*.8+.2),WHT,.08+.5*hot));if(tt>299.86)break;
        for(let i=0,n=T.length/2;i<n;i++){let x0,y0;if(k==0)[x0,y0]=sitz(i%290,tt);else{x0=A[i*2];y0=A[i*2+1]+SH;}
          const sw=sin(u*PI)*38;let x=x0+(T[i*2]-x0)*u+sw*cos(i*2.4),y=y0+(T[i*2+1]+SH-y0)*u+sw*sin(i*2.4);
          if(cz>0){const dx=x-960,dy=y-345-SH,an_=cz*2.6*(1+rn(i,3)*.4),s=1-cz;x=960+(dx*cos(an_)-dy*sin(an_))*s;y=345+SH+(dx*sin(an_)+dy*cos(an_))*s;}
          dot(x,y,1.9,cc[(i%290)/60|0],(.62+.9*hot)*(.8+.2*sin(t*9+i))*(1-.75*cz)/sub);}}
      if(cz>0&&t<299.9)dot(960,345+SH,3+7*cz,WHT,5*cz);
      if(q0>0){const f=fr(q0);for(let j=0;j<150;j++){const a=j*2*PI/150,R=190+f*420;dot(960+cos(a)*R,345+SH+sin(a)*R*.8,1.4,GOLD,.55*pow(1-f,2.5)*(1-cz));}}}
  }
  const fest=tw>=300&&tw<337?sm(300.2,301.5,tw)*(1-sm(332,336.5,tw)):0,takt=fest&&tw>=304?exp(-fr((t-304)*2)*4)*fest:0;
  let glas=null;
  if(t>=300){
    if(tw<600||t>400)licht.push({x:960,y:345+SH,c:mix(WHT,GOLD,.45),i:tw<600?1.1*exp(-(t-300)*2.2):0});
    const form=(t0,halt,erst)=>{const a=t-t0;if(a<0||a>halt+4)return;const T=FORM[10],G=mix(WHT,GOLD,.9*sm(.1,1.8,a)),Rz=erst?620:300,R0=Rz*(1-exp(-2.6*a)),cy=(erst?345:330)+SH;
      for(let i=0,n=T.length/2;i<n;i++){const h=rn(i,60)*2*PI,z=rn(i,61)*2-1,q=sqrt(1-z*z),v=.55+.45*rn(i,62),bx=960+cos(h)*q*R0*v*1.25,by=cy+z*R0*v*.85,u=sm(erst?.75:.5,erst?2.1:1.7,a+(rn(i,63)-.5)*.35),sw=sin(u*PI)*60;let x=bx+(T[i*2]-bx)*u+sw*cos(h*3),y=by+(T[i*2+1]+SH-by)*u+sw*sin(h*3),al=1;const o=a-halt-rn(i,64)*.9;
        if(o>0){y+=22*o*o+14*o;x+=sin(o*3+i)*6*o;al=1-o/2.6;if(al<=0)continue;al*=.5+rn(i,floor(t*20));}
        dot(x,y,a<1.5?1.9:1.75,G,al*(rn(i,floor(t*12))>.965?2.4:1)*(.95+1.1*exp(-a*1.6)+(ruhig?0:.75*takt)));
        if(a<1.4)for(let j=1;j<4;j++){const R=Rz*(1-exp(-2.6*max(0,a-j*.035)))*v;dot(960+cos(h)*q*R*1.25,cy+z*R*.85,1,G,.42*(1-sm(.7,1.4,a)));}}};
    if(tw<600)form(300,13,true);form(449,12,false);form(539,12,false);
    const g=t-364.5;if(g>0&&g<18){const u=sm(0,1.7,g),wk=g>1.7?exp(-(g-1.7)*3)*sin((g-1.7)*16)*5:0,out=cl((g-14)/3);glas={u,wk,A:(1-out)*sm(0,.8,g)};
      for(const s of[-1,1])for(let p=0;p<2;p++){const T=FORM[11];const n=p?234:T.length/2,wi=s<0?.2*u:-.2*u,ca=cos(wi),sa=sin(wi),cx=960+s*(101+(1-u)*700*KX-wk);
        for(let i=0;i<n;i++){let X,Y;if(p){const b=fr(rn(i,71)+t*.16*(.5+rn(i,72)));Y=52-b*176;const q=(Y/.86+232)/300;X=(rn(i,74)-.5)*1.45*(62+10*sin(q*2.6))*sqrt(max(0,1-pow(q,3.2)));}else{X=T[i*2]*.86;Y=T[i*2+1]*.86;}
          dot(cx+X*ca-Y*sa,300+SH+X*sa+Y*ca+out*out*160*rn(i,73),p?1.5:1.6,p?GOLD:SIL,(1-out)*(.8+.3*rn(i,floor(t*10)))*sm(0,.6,g)*(p?.62:.3));}}
      const b=g-1.7;if(b>0&&b<2.2){licht.push({x:960,y:130+SH,c:GOLD,i:1.2*exp(-b*4)});for(let i=0;i<220;i++){const h=rn(i,80)*2*PI,v=80+300*rn(i,81),e=(1-exp(-1.8*b))/1.8;dot(960+cos(h)*v*e,118+SH+sin(h)*v*e*.8-60*e+140*(b-e),1.5,mix(WHT,GOLD,cl(b)),1.5*(1-b/2.2));}}}
  }
  // --- Raketen dieses Augenblicks ---
  const aktiv=[],liste=t<30?gruss(t):SCHUSS,E=[[.1,.13,.2],[.1,.13,.2]];
  for(const s of liste){const a=t-s.t;if(a<-1.25)break;if(a>s.L)continue;const x=960+(s.x-960)*(s.ty==MINE?1:KX);let y=s.ty==MINE?s.y:s.y+SH*(.45+1.1*s.h);
    if(vy<-250&&s.ty!=MINE&&SCHRIFT(s.t)){const m=335+SH,o=s.t<300?430:400;if(abs(y-m)<o)y=m+(s.h<.65||s.t<300?-1:1)*(o+90*rn(s.s,5));}
    if(a<0){if(s.ty==MINE||(s.t>300&&s.t<301.4))continue;const sx=x+(960-x)*.12;for(let j=0;j<16;j++){const u=(a-j*.018+1.25)/1.25;if(u<0)break;const e=1-(1-u)*(1-u);dot(sx+(x-sx)*e+sin(u*30+s.s)*1.2,740+(y-740)*e,1.1,WHT,.9*(1-j/16)*(1-.4*u));}continue;}
    let I=exp(-a*(s.ty==3?1.6:3.2))*s.R/200;if(s.ty==MINE)I*=.25;licht.push({x,y,c:mix(s.a,WHT,.25),i:I});if(a<.09)dot(x,y,9*(1-a*7),WHT,3);aktiv.push([s,x,y,a]);
    if(a<1.6&&s.ty!=MINE){const e=E[x>960?1:0],k=.9*exp(-a*2.4)*s.R/200,c=mix(s.a,WHT,.2);for(let j=0;j<3;j++)e[j]+=c[j]*k;}}
  // --- Lichtsummen ---
  let L=[0,0,0],R=[0,0,0],sum=0;for(const l of licht){const s=cl(l.x/1920);for(let j=0;j<3;j++){L[j]+=l.c[j]*l.i*(1-s);R[j]+=l.c[j]*l.i*s;sum+=l.c[j]*l.i;}}
  const kk=1/(1+sum*.1);L=L.map(x=>x*kk);R=R.map(x=>x*kk);licht.sort((a,b)=>b.i-a.i);
  const vor=t<300?pow(cl(t/300),1.5):0,auG=(t<300?.004+.014*vor:.004)*(1-schwarz);
  const beleuchten=u=>{gl.uniform3fv(u.uL,L);gl.uniform3fv(u.uR_,R);gl.uniform3f(u.uM,.115*dim,.165*dim,.27*dim);gl.uniform3f(u.uAm,.012*dim,.02*dim,.036*dim);gl.uniform3f(u.uAu,auG*.3,auG,auG*.75);if(u.uW_)gl.uniform1f(u.uW_,win);if(u.uDim)gl.uniform1f(u.uDim,dim);if(u.uT)gl.uniform1f(u.uT,t);};
  gl.bindVertexArray(leer);gl.disable(gl.BLEND);
  let u=an('tief',Z.lo,V);gl.uniform1f(u.uT,t);gl.uniform1f(u.uH,SH);gl.uniform1f(u.uE,fest*(.6+(ruhig?0:.7*takt)));gl.uniform1f(u.uA,(t<300?.045+.07*vor:.018+(tw<600?.09*sm(590,597,t):0))*(1-schwarz));gl.uniform1f(u.uS,t>300?.35+.65*sm(300,330,t):.18);
  const F=new Float32Array(32),C=new Float32Array(24);licht.slice(0,8).forEach((l,i)=>{F.set([l.x,l.y,l.i,0],i*4);C.set(l.c,i*3)});gl.uniform4fv(u.uF,F);gl.uniform3fv(u.uC,C);quad();
  // Himmel
  gl.bindFramebuffer(gl.FRAMEBUFFER,Z.sky.f);gl.viewport(0,0,Z.sky.w,Z.sky.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);
  if(glas){u=an('glas',undefined,V);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.uT,t);gl.uniform1f(u.uA,glas.A);gl.uniform3fv(u.uE,E[0]);gl.uniform3fv(u.uG,E[1]);for(const s of[-1,1]){const cx=960+s*(101+(1-glas.u)*700*KX-glas.wk);gl.uniform4f(u.uR,cx-150,40+SH,300,400);gl.uniform2f(u.uM,cx,300+SH);gl.uniform1f(u.uW,(s<0?.2:-.2)*glas.u);quad();}}
  gl.blendFunc(gl.ONE,gl.ONE);
  if(aktiv.length){u=an('rakete',undefined,V);gl.uniform1f(u.uK,K);gl.uniform1f(u.uT,mod(t,3600));
    for(const[s,x,y,a]of aktiv){const y_=s.ty,n=y_==3?130:y_==4?26:y_==2?70:y_==5?84:y_==MINE?26:y_==1?170:150,tr=y_==3?16:y_==4?14:y_==1?11:y_==MINE?9:6,dt=(y_==3?.045*20:y_==4?.03*18:y_==1?.36:y_==MINE?.27:.18)/tr;
      gl.uniform4f(u.uB,x,y,s.R,a);gl.uniform4f(u.uP,y_==3?1.15:y_==MINE?1.3:1.9,y_==3?70:y_==4?85:y_==MINE?170:48,y_==MINE?2.5:1,dt);gl.uniform3fv(u.uA,s.a);gl.uniform3fv(u.uC,s.b);gl.uniform1f(u.uL,s.L);gl.uniform1i(u.uTy,y_);gl.uniform1i(u.uN,n);gl.uniform1i(u.uTr,tr);gl.uniform1ui(u.uS,s.s);
      gl.uniform1i(u.uKopf,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,tr*2,n);gl.uniform1i(u.uKopf,1);gl.drawArrays(gl.POINTS,0,n);}}
  punkte(V);gl.disable(gl.BLEND);
  // Bloom
  const weich=(von,zu,ueber,k)=>{for(const[a,b,x,y]of[[von,ueber,1,0],[ueber,zu,0,1]]){const u=an('weich',b,V);tex(u.a,0,a.t);gl.uniform2f(u.uD,x*k/a.w,y*k/a.h);quad();}};
  u=an('hell',Z.q,V);tex(u.a,0,Z.sky.t);gl.uniform2f(u.uD,1/Z.q.w,1/Z.q.h);quad();
  u=an('hell',Z.s,V);u=an('weich',Z.s,V);tex(u.a,0,Z.q.t);gl.uniform2f(u.uD,.6/Z.s.w/4,.6/Z.s.h/4);quad();
  weich(Z.q,Z.q,Z.q_,1);weich(Z.s,Z.s,Z.s_,1);weich(Z.s,Z.s,Z.s_,1.1);
  // Texte
  gl.bindFramebuffer(gl.FRAMEBUFFER,Z.sky.f);gl.viewport(0,0,Z.sky.w,Z.sky.h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const HELL=[.8,.88,1],WARM=[1.5,1.05,.45],CREME=[1.35,1.2,1];
  if(t<289.6){const rest=max(1,Math.ceil(300-t-1e-3)),p=exp(-fr(t)*4)*sm(200,280,t),al=1-sm(289.2,289.6,t);
    if(rest>300){const h=rest/3600|0;text(V,`${h}:${zwei((rest/60|0)%60)}:${zwei(rest%60)}`,h>99?80:h>9?98:108,300,338,HELL,1,true);}else text(V,`${rest/60|0}:${zwei(rest%60)}`,118,300,338,mix(HELL,[1.5,1.25,.9],p),al,true);
    text(V,'bis Mitternacht',28,500,424,[.5,.6,.72],al*(1-sm(239,239.8,t)));text(V,'Gläser bereit?',28,500,424,GOLD.map(x=>x*1.1),al*sm(240,240.8,t));}
  const tt=(s,gr,ge,a,b,y,c)=>{if(t<a||t>b)return;text(V,s,gr,ge,y+(1-sm(a,a+1.2,t))*18,c,sm(a,a+.9,t)*(1-sm(b-.9,b,t)));};
  if(tw<600){tt('Frohes neues Jahr!',vw<1300?118:96,700,301.9,314.5,vw<1300?578:562,WARM);tt('Mach’s gut, 2026.',92,300,317.5,328,250,HELL);tt('Mach’s besser, 2027!',112,700,320,328,385,WARM);}
  if(tw<600||t>400){tt('Frohes neues Jahr!',118,700,329.5,339,330,CREME);tt('Frohes neues Jahr!',118,700,520,532,330,CREME);tt('Frohes neues Jahr!',118,700,594,601.5,330,CREME);}
  tt('Prost!',118,700,367.5,379,578,WARM);
  gl.disable(gl.BLEND);
  // Zusammensetzen
  u=an('oben',Z.oben,V);beleuchten(u);tex(u.a,0,Z.sky.t);tex(u.q1,1,Z.q.t);tex(u.q2,2,Z.s.t);tex(u.lo,3,Z.lo.t);tex(u.tb,4,bilder.berge);tex(u.td,5,bilder.dorf);
  gl.uniform1f(u.uStr,tw>=300&&tw<304.5?1.6*exp(-(t-300)*.8)*(1-sm(303.5,304.5,t)):0);gl.uniform2f(u.uZ,(960-vx)/vw,1-(345+SH-vy)/(760-vy));quad();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,Z.oben.t);gl.generateMipmap(gl.TEXTURE_2D);
  u=an('ende',null,full);beleuchten(u);tex(u.a,0,Z.oben.t);tex(u.te,1,bilder.eis);tex(u.tv,2,bilder.vorn);gl.uniform4f(u.uO,vx,vy,vw,760-vy);gl.uniform1f(u.uK,K);gl.uniform1f(u.uSeed,fr(t)*61);
  const beb=!ruhig&&tw>=300&&tw<301.6?11*exp(-(t-300)*2.8):0;gl.uniform2f(u.uB,beb*sin(t*71),beb*cos(t*93));gl.uniform1f(u.uFl,!ruhig&&tw>=300&&tw<302?1.6*exp(-(t-300)*11):0);quad();
  scharfzeichnen();
  // Schneeflocken
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);const sl=[.3*dim+sum*kk*.02,.36*dim+sum*kk*.02,.42*dim+sum*kk*.02];
  for(let i=0;i<150;i++){const z=.4+rn(i,90);dot(vx-40+mod(rn(i,92)*(vw+80)+t*9*z+sin(t*.6+i)*18,vw+80),vy-10+mod(rn(i,91)*(vh+20)+t*34*z,vh+20),1.1*z+.5,sl,z);}
  punkte(full);
  if(tw>=300&&tw<342){const n=ruhig?200:guete<.5?700:1500;u=an('konfetti',undefined,full);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.uT,tw-300);gl.uniform1f(u.uK,K);gl.uniform1i(u.uN,n);gl.uniform1f(u.uD,.95*(1-sm(336,342,tw)));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);}
  gl.disable(gl.BLEND);
}

// ---------- Ton ----------
const ton=new Audio();ton.preload='auto';let scharf=false,sperre=0;
function klang(){const t=jetzt(),soll=scharf&&t>=0&&t<599.5;
  if(!soll){if(!ton.paused&&t>0)ton.pause();else if(!ton.paused&&scharf&&t<0&&!ton.muted)ton.pause();return;}
  ton.muted=false;if(ton.paused){if(Date.now()<sperre)return;sperre=Date.now()+1500;ton.currentTime=t;ton.play().catch(()=>{scharf=false;knopf();zeigen();});return;}
  if(abs(ton.currentTime-t)>.15&&Date.now()>sperre){sperre=Date.now()+3000;ton.currentTime=t+.03;}}
const knopf=()=>{const b=$('ton');b.disabled=!ton.src;b.className=scharf?'an':'';b.textContent=!ton.src?'Ton lädt …':scharf?'Ton ist an':'Ton einschalten';
  $('info').textContent=versatz?'Probelauf. Danach geht es automatisch zurück zur echten Uhr.':jetzt()>=600?'Frohes neues Jahr! Das Feuerwerk läuft weiter, die Musik kommt jetzt wieder von eurer Playlist.':scharf?'Alles bereit. Seite offen lassen: Um 23:55 Uhr startet die Show von allein. Läuft Spotify dann weiter, bitte pausieren.':'Ton einmal antippen und die Seite offen lassen. Um 23:55 Uhr startet die Show von allein.';
  $('test').textContent=versatz?'Zurück zur echten Uhr':'Mitternacht testen';};
async function wach(){try{const l=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{});}catch{}}
async function einschalten(){if(!ton.src)return;scharf=true;wach();const t=jetzt();if(t<0||t>=599){ton.muted=true;try{await ton.play();ton.pause();}catch{}ton.muted=false;}else klang();knopf();}
$('ton').onclick=()=>{if(scharf){scharf=false;ton.pause();knopf();}else einschalten();};
// Vollbild: nur die Uhr. Knoepfe, Songtitel und Mauszeiger verschwinden, bis man die Maus bewegt oder tippt.
const wurzel=document.documentElement;let ersatz=false;
const istVoll=()=>!!document.fullscreenElement||ersatz;
const vollStand=()=>{wurzel.classList.toggle('voll',istVoll());$('voll').textContent=istVoll()?'Vollbild beenden':'Vollbild';zeigen();};
document.addEventListener('fullscreenchange',vollStand);
$('voll').onclick=async()=>{wach();$('voll').blur();scrollTo(0,0);
  if(istVoll()){ersatz=false;if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});return vollStand();}
  try{await wurzel.requestFullscreen({navigationUI:'hide'});}catch{ersatz=true;}vollStand();}; // z. B. iPhone: wenigstens alles ausblenden
$('test').onclick=()=>{if(versatz)versatz=0;else{versatz=ZIEL-15500-Date.now();if(!scharf){scharf=true;wach();}}ton.pause();sperre=0;klang();knopf();};
let ruhe;const pult=$('pult'),zeigen=()=>{pult.className='';wurzel.classList.remove('ruhig');clearTimeout(ruhe);ruhe=setTimeout(()=>{const v=istVoll();if((v||scharf)&&!pult.matches(':focus-within:has(:focus-visible)')){pult.className='weg';if(v&&scrollY<20)wurzel.classList.add('ruhig');}},istVoll()?2500:5000);};
for(const e of['pointermove','pointerdown','keydown'])addEventListener(e,zeigen,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){klang();if(scharf)wach();}});
setInterval(()=>{if(versatz&&jetzt()>345){versatz=0;ton.pause();}klang();knopf();},250);
asset('show.mp3').then(u=>{ton.src=u;knopf();}).catch(()=>{$('ton').textContent='Ton nicht verfügbar';});
zeigen();knopf();
window.SHOWZEIT=jetzt;window.TONAN=()=>{if(!scharf)return einschalten();};

// ---------- Start ----------
const notuhr=()=>{cv.hidden=true;const u=$('uhr');u.style.display='grid';const f=()=>{const r=Math.ceil(300-jetzt());u.innerHTML=r>0?`<div>${r/3600|0}:${zwei((r/60|0)%60)}:${zwei(r%60)}<small>bis Mitternacht</small></div>`:'<div>2027<small>Frohes neues Jahr!</small></div>';};f();setInterval(f,250);};
const lade=async n=>{const i=new Image();i.src=await asset(n+'.webp');await i.decode();const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);bilder[n]=t;};
async function start(){
  if(!gl)return notuhr();
  halb=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
  bauen();vbo=gl.createBuffer();vao=gl.createVertexArray();leer=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindVertexArray(leer);
  await Promise.all(['berge','dorf','vorn','eis'].map(lade));await Promise.all([300,500,700].map(w=>document.fonts.load(w+' 40px Nye','0ä')));
  groesse();addEventListener('resize',groesse);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),1500);});
  if(window.PRUEF){window.PRUEF.bild=t=>{bild(t);gl.finish();};window.PRUEF.bereit=true;return;}
  // Aufloesung passt sich langsamen Geraeten an
  let l=performance.now(),mittel=16,n=0;const lauf=z=>{const d=z-l;l=z;if(d<250){mittel+=(d-mittel)*.04;if(++n>90&&mittel>30&&guete>.2){guete*=.7;n=0;mittel=16;groesse();}}bild(jetzt());requestAnimationFrame(lauf);};requestAnimationFrame(lauf);
}
start().catch(e=>{console.error(e);notuhr();});
}
