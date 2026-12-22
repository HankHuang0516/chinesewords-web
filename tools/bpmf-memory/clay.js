// 黏土意象圖算圖器：場景用 800×800 的平面座標（跟注音字形同一張座標紙），每個零件是膠囊、橢球或圓角方塊，
// 同一組的零件會黏成一塊（像捏在一起的黏土），不同組之間有清楚的接縫。用 WebGL2 逐點算光線、軟陰影、環境遮蔽。
const C = { red: '#d9463f', blue: '#2f69b8', sky: '#7db7e8', yellow: '#f3b230', gold: '#e2a02f', green: '#58a548', lime: '#a9cf5a', leaf: '#3f8f45', brown: '#8a5832', wood: '#b9793f', tan: '#dca86a', skin: '#f3bd92', dark: '#33291f', black: '#241f1e', white: '#fbf5ea', orange: '#f0852b', pink: '#f08c98', rose: '#e8697a', teal: '#35a398', steel: '#8297ad', navy: '#2b4270', gray: '#6d6f78', cream: '#f0dcc0', purple: '#8664b8', choc: '#5d3a22' };
const hex = h => { const n = parseInt((C[h] || h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
class Scene {
  constructor(o = {}) { this.p = []; this.g = {}; this.floor = o.floor ?? 690; this.wall = o.wall ?? -150; }
  gid(g, k = 14) { if (!(g in this.g)) this.g[g] = { i: Object.keys(this.g).length, k }; return this.g[g].i; }
  push(t, a, b, ex, col, g, k) { this.p.push({ t, a, b, ex, c: hex(col), g: this.gid(g, k) }); return this; }
  // 膠囊鏈：pts=[[x,y,r?,z?]...]；s=1 先用平滑曲線加點
  T(pts, r, col, g, o = {}) {
    let q = pts.map(p => [p[0], p[1], p[2] ?? r, (p[3] ?? 0) + (o.z ?? 0)]);
    if (o.s !== 0 && q.length > 2) { const out = [], n = o.n ?? 4; for (let i = 0; i < q.length - 1; i++) { const a = q[i - 1] || q[i], b = q[i], c = q[i + 1], d = q[i + 2] || c; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3))); } } out.push(q[q.length - 1]); q = out; }
    if (o.seg) q = q.map((v, i) => [v[0], v[1], v[2] * (i % 2 ? 1.05 : .9), v[3]]);
    if (q.length === 1) q.push(q[0]);
    for (let i = 0; i < q.length - 1; i++) this.push(0, [q[i][0], q[i][1], q[i][3], q[i][2]], [q[i + 1][0], q[i + 1][1], q[i + 1][3], q[i + 1][2]], [o.flat ?? 1, i ? 1 : 0, 0, 0], col, g, o.k);
    return this;
  }
  E(x, y, z, rx, ry, rz, col, g, o = {}) { return this.push(1, [x, y, z, (o.rot ?? 0) * Math.PI / 180], [rx, ry, rz, 0], [0, 0, 0, 0], col, g, o.k); }
  B(x, y, z, hx, hy, hz, rd, col, g, o = {}) { return this.push(2, [x, y, z, (o.rot ?? 0) * Math.PI / 180], [hx, hy, hz, rd], [0, 0, 0, 0], col, g, o.k); }
  eye(x, y, z, r = 10, g = 'eye') { this.E(x, y, z, r, r * 1.12, r * .7, 'black', g + x + y, { k: 1 }); return this.E(x - r * .3, y - r * .38, z + r * .62, r * .3, r * .3, r * .2, 'white', g + x + y + 'h', { k: 1 }); }
  smile(x, y, z, w = 18, col = 'dark', r = 3.2) { return this.T([[x - w, y - w * .25], [x - w * .5, y + w * .2], [x, y + w * .36], [x + w * .5, y + w * .2], [x + w, y - w * .25]], r, col, 'sm' + x + y, { z, n: 2, k: 2 }); }
  cheek(x, y, z, r = 12) { return this.E(x, y, z, r, r * .75, r * .35, 'pink', 'ck' + x, { k: 1 }); }
}
const VS = `#version 300 es
in vec2 q;void main(){gl_Position=vec4(q,0.,1.);}`;
const FS = n => `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
uniform sampler2D D;uniform vec2 R,J;uniform float FL,WA;
#define N ${n}
vec4 F(int i,int c){return texelFetch(D,ivec2(c,i),0);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float prim(vec3 p,vec4 a,vec4 b,vec4 e,float t){
 if(t<.5){vec3 q=p-a.xyz,ba=b.xyz-a.xyz;float d=dot(ba,ba);float h=d<1e-4?0.:clamp(dot(q,ba)/d,0.,1.);vec3 w=q-ba*h;w.z/=e.x;return (length(w)-mix(a.w,b.w,h))*min(1.,e.x);}
 float cs=cos(a.w),sn=sin(a.w);vec3 q=p-a.xyz;q.xy=mat2(cs,-sn,sn,cs)*q.xy;
 if(t<1.5){float k0=length(q/b.xyz),k1=length(q/(b.xyz*b.xyz));return k0<1e-3?-min(b.x,min(b.y,b.z)):k0*(k0-1.)/k1;}
 vec3 w=abs(q)-(b.xyz-b.w);return length(max(w,0.))+min(max(w.x,max(w.y,w.z)),0.)-b.w;}
float mapo(vec3 p,out vec3 col){float best=1e5;col=vec3(1);float gd=1e5,cd=1e5,ck=1.;vec3 gc=vec3(1),cc=vec3(1);float cg=-1.;
 // 同一條膠囊鏈的各節直接取最近（不會一節一節凸起），整條再跟同組其他零件黏合
 for(int i=0;i<=N;i++){bool end=i==N;vec4 c=end?vec4(0.,0.,0.,-9.):F(i,3),e=end?vec4(0.):F(i,2);float g=floor(c.w);bool cont=!end&&e.y>.5&&g==cg;
  if(cont){cd=min(cd,prim(p,F(i,0),F(i,1),e,e.w));continue;}
  if(i>0){if(gd>9e4){gd=cd;gc=cc;}else{float h=clamp(.5+.5*(gd-cd)/ck,0.,1.);gd=mix(gd,cd,h)-ck*h*(1.-h);gc=mix(gc,cc,smoothstep(.35,.65,h));}}
  if(end||g!=cg){if(gd<best){best=gd;col=gc;}gd=1e5;cg=g;}
  if(end)break;cd=prim(p,F(i,0),F(i,1),e,e.w);ck=e.z;cc=c.rgb;}
 return best;}
float bg(vec3 p){float f=FL-p.y,w=p.z-WA,r=210.;return f<r&&w<r?r-length(vec2(r-f,r-w)):min(f,w);}
float dent(vec3 p){return (ns(p*.022)-.5)*3.2+(ns(p*.075)-.5)*1.1;}
float map(vec3 p){vec3 c;return min(mapo(p,c)+dent(p),bg(p));}
float mapq(vec3 p){vec3 c;return mapo(p,c);}
vec3 nor(vec3 p,bool ob){vec2 e=vec2(.7,-.7);vec3 c;
 if(!ob){return normalize(e.xyy*bg(p+e.xyy)+e.yyx*bg(p+e.yyx)+e.yxy*bg(p+e.yxy)+e.xxx*bg(p+e.xxx));}
 #define M(v) (mapo(v,c)+dent(v)+(ns(v*.33)-.5)*.32)
 return normalize(e.xyy*M(p+e.xyy)+e.yyx*M(p+e.yyx)+e.yxy*M(p+e.yxy)+e.xxx*M(p+e.xxx));}
float shad(vec3 p,vec3 l,float w){float r=1.,t=6.;for(int i=0;i<44;i++){float d=mapq(p+l*t);r=min(r,.5+.5*d/(w*t));if(r<0.)break;t+=clamp(d,5.,34.);if(t>620.)break;}r=max(r,0.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float s=0.,k=1.;for(int i=1;i<=5;i++){float h=9.*float(i);s+=(h-min(mapq(p+n*h),bg(p+n*h)))*k;k*=.72;}return clamp(1.-s*.0125,0.,1.);}
void main(){vec2 u=(gl_FragCoord.xy+J)/R;u.y=1.-u.y;float a=.105;vec3 rd=normalize(vec3(0.,sin(a),-cos(a))),up=vec3(0.,cos(a),sin(a));
 vec3 ro=vec3(400.,400.,0.)+vec3((u.x-.5)*800.,0.,0.)+up*(u.y-.5)*800.-rd*520.;
 float t=min(300.,(FL-6.-ro.y)/rd.y);bool hit=false,ob=false;vec3 c=vec3(1);
 for(int i=0;i<230;i++){vec3 p=ro+rd*t;float d1=mapo(p,c)+dent(p),d2=bg(p),d=min(d1,d2);if(d<.35){hit=true;ob=d1<d2;break;}t+=d*.82;if(t>1700.)break;}
 vec3 p=ro+rd*t,n=nor(p,ob);if(ob)mapo(p,c);
 vec3 l=normalize(vec3(-.52,-.78,.78)),v=-rd;vec3 base=ob?c:vec3(.905,.795,.655);
 if(ob)base*=.95+.1*ns(p*.05);
 float nl=dot(n,l),df=ob?clamp((nl+.32)/1.32,0.,1.):clamp(nl,0.,1.);df=ob?pow(df,1.15):.55+.45*df;
 float sh=shad(p+n*2.5,l,ob?.16:.24),A=ao(p,n);sh=mix(ob?.12:.42,1.,sh);
 vec3 sky=mix(vec3(.92,.80,.70),vec3(1.,.99,.96),.5-.5*n.y);float bk=clamp(dot(n,normalize(vec3(.8,.1,.35))),0.,1.);
 vec3 L=vec3(1.16,1.09,.98)*df*sh*1.02+sky*.46*A+vec3(1.,.86,.7)*bk*.10*A;
 vec3 r=base*L;
 if(ob){vec3 h=normalize(l+v);float s=pow(max(dot(n,h),0.),26.)*.17*sh+pow(max(dot(n,h),0.),90.)*.07*sh;r+=s;float fr=pow(1.-max(dot(n,v),0.),3.);r+=base*fr*.22*A+.02*fr;}
 else{r=base*(vec3(1.06,1.03,.99)*(.52+.5*sh)*mix(.74,1.,A))*1.03;vec2 q=u-.5;r*=1.-.16*dot(q,q);}
 r=r/(1.+max(r-.82,0.)*.55);o=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1.);}`;
async function render(canvas, scene, size = 1024, aa = 4) {
  const P = scene.p.slice().sort((a, b) => a.g - b.g), ks = Object.values(scene.g).reduce((m, x) => (m[x.i] = x.k ?? 14, m), {});
  canvas.width = canvas.height = size; const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS(P.length))); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const d = new Float32Array(P.length * 16); P.forEach((x, i) => { d.set(x.a, i * 16); d.set(x.b, i * 16 + 4); d.set([x.ex[0] || 1, x.ex[1] || 0, Math.max(.5, ks[x.g]), x.t], i * 16 + 8); d.set([...x.c, x.g + .5], i * 16 + 12); });
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, P.length, 0, gl.RGBA, gl.FLOAT, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'q'); const q = gl.getAttribLocation(pr, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n); gl.uniform2f(U('R'), size, size); gl.uniform1f(U('FL'), scene.floor); gl.uniform1f(U('WA'), scene.wall); gl.viewport(0, 0, size, size); gl.enable(gl.SCISSOR_TEST);
  const J = [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]].slice(0, aa), tile = 128, sum = new Float32Array(size * size * 3), buf = new Uint8Array(size * size * 4);
  for (const j of J) { gl.uniform2f(U('J'), j[0], j[1]); for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) { gl.scissor(x, y, tile, tile); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, buf); for (let i = 0, k = 0; i < buf.length; i += 4) { sum[k++] += buf[i]; sum[k++] += buf[i + 1]; sum[k++] += buf[i + 2]; } }
  const im = new ImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const s = ((size - 1 - y) * size + x) * 3, t = (y * size + x) * 4; for (let c = 0; c < 3; c++) im.data[t + c] = Math.round(sum[s + c] / J.length); im.data[t + 3] = 255; }
  return im;
}
