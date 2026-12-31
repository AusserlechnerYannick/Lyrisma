// WebGL: randloses, bewegtes Cover und der Leuchtrand
const KOPF = `#version 300 es
precision highp float;
in vec2 v; out vec4 aus;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
`;
const BILD = KOPF + `
uniform sampler2D ta, tb;
uniform vec2 mass; uniform float aa, ab, misch, zeit, karte, weich, hell, puls, energie, beweg, farbig, ga, gb, hinter, fuell, boden;
uniform vec2 ort;
uniform vec3 f1, f2;
vec3 probe(sampler2D t, vec2 q, float l){
  if(l<.3) return texture(t,q).rgb;
  vec2 e=exp2(l)*2.3/vec2(textureSize(t,0)); vec3 s=vec3(0);
  for(int i=0;i<14;i++){ float w=float(i)*2.39996; s+=textureLod(t,q+vec2(cos(w),sin(w))*sqrt((float(i)+.5)/14.)*e,max(l-1.4,0.)).rgb; }
  return s/14.;
}
vec3 szene(sampler2D t, float a, float gr, vec2 p){
  vec3 grund=hinter>.004?probe(t,p*.5+.5+.05*vec2(n(p+zeit*.05),n(p+9.-zeit*.04)),6.8)*hinter:vec3(0);
  p-=ort*karte;
  float hoch=a<.8?1.:0.;   // Canvas-Videos sind hochkant
  vec2 hb=vec2(a,1.)*mix(mix(1.03,1.2,hoch)*mix(1.,max(1.,mass.x/mass.y/a),fuell),gr,karte)*.5; // fuell: Bild deckt die ganze Breite
  vec2 q=p/hb*.5;
  float b=beweg*(1.-karte);
  q*=1.-b*(.02+.016*sin(zeit*.13)+.013*puls);
  q+=b*.012*(vec2(n(p*2.3+zeit*.09),n(p*2.3+40.-zeit*.07))-.5)*(1.+energie);
  // "Lebendig": feine Bildzeilen reißen im Takt zu Strichen auf
  float z=floor((q.y+.5)*300.), r=h(vec2(z,floor(zeit*5.)));
  float s=step(1.5,beweg)*(1.-karte)*step(.97-.2*puls,r)*step(weich,.3)*(1.-hoch);
  q.x=mix(q.x,(floor(q.x*70.+r*9.)+.5-r*9.)/70.+(h(vec2(z,7.))-.5)*.012,s);
  float x=abs(p.x)/hb.x;
  vec3 c=x<1.02?probe(t,q+.5,weich):vec3(0);
  vec3 seite=x>.5?probe(t,q*vec2(.8,1.)+.5,6.6)*exp(-max(x-.7,0.)*2.1)*.5:vec3(0);
  vec3 voll=mix(seite,c,mix(smoothstep(1.,.52,x),1.,fuell));
  vec2 d=abs(p)-hb+.022; float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.022;
  return mix(voll,mix(grund,c,smoothstep(.0012,-.0012,sd)),smoothstep(.1,.9,karte));
}
void main(){
  vec2 p=vec2((v.x-.5)*mass.x/mass.y, v.y-.5);
  float m=smoothstep(0.,1.,misch*1.7-n(p*2.6+3.)*.7);
  vec3 c=m>.999?szene(ta,aa,ga,p):m<.001?szene(tb,ab,gb,p):mix(szene(tb,ab,gb,p),szene(ta,aa,ga,p),m);
  c*=hell;
  c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.35*fuell),0.); // abgedunkelt wirken Farben sonst grau
  c*=mix(1.-boden*smoothstep(.10,.50,p.y)-.25*smoothstep(-.3,-.5,p.y),1.,karte);
  c+=farbig*(f1*n(p*1.3+vec2(zeit*.05,1.))*n(p*.8-zeit*.03)+f2*n(p*1.1+vec2(5.,-zeit*.04))*n(p*.9+9.+zeit*.02))*.32;
  aus=vec4(c+(h(gl_FragCoord.xy+fract(zeit))-.5)/170.,1.);
}`;
const RAND = KOPF + `
uniform vec2 mass; uniform float zeit, dicke, glut, puls, energie, stark, radius; uniform vec3 f1, f2;
float fbm(vec2 p){return n(p)*.6+n(p*2.1+7.)*.4;}
void main(){
  vec2 p=(v-.5)*mass, q=abs(p)-mass*.5+radius;
  float d=radius-length(max(q,0.))-min(max(q.x,q.y),0.);
  float weit=dicke*3.+glut*5.;
  if(d<0.||d>weit){aus=vec4(0);return;}
  vec2 k=normalize(p/mass);
  float a=fbm(k*1.7+vec2(zeit*.24,-zeit*.17)), b=n(k*3.1-vec2(zeit*.33,zeit*.14)+7.);
  float da=smoothstep(.26,.66,a)*(.55+.5*energie)+puls*.4;
  float breit=dicke*(.3+1.25*b)*(.75+.5*energie+.55*puls);
  float kern=smoothstep(breit,breit*.2,d), schein=exp(-d/(glut*(.3+.7*da)+.001));
  vec3 c=mix(f1,f2,smoothstep(.3,.7,n(k*1.4+vec2(zeit*.21,3.))));
  float i=(kern*.85+schein*.5)*da*stark*smoothstep(weit,weit*.55,d);
  c=mix(c,vec3(1.),kern*kern*.16)*min(i,1.)+(h(gl_FragCoord.xy)-.5)/420.*step(.004,i);
  aus=vec4(c,min(i,1.)*.85);
}`;

class Gl {
  constructor(flaeche, schatten, opt) {
    this.c = flaeche;
    const g = this.g = flaeche.getContext('webgl2', { antialias: false, powerPreference: 'low-power', ...opt });
    if (!g) throw new Error('WebGL2 fehlt');
    const prog = this.p = g.createProgram();
    for (const [art, text] of [[g.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'], [g.FRAGMENT_SHADER, schatten]]) {
      const s = g.createShader(art); g.shaderSource(s, text); g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
      g.attachShader(prog, s);
    }
    g.linkProgram(prog); g.useProgram(prog); g.bindVertexArray(g.createVertexArray());
    this.ort = new Map();
  }
  groesse(b, h) { if (this.c.width === b && this.c.height === h) return false; this.c.width = b; this.c.height = h; this.g.viewport(0, 0, b, h); return true; }
  setze(werte) {
    for (const [k, w] of Object.entries(werte)) {
      if (!this.ort.has(k)) this.ort.set(k, this.g.getUniformLocation(this.p, k));
      const o = this.ort.get(k);
      if (Array.isArray(w)) this.g[`uniform${w.length}fv`](o, w); else this.g.uniform1f(o, w);
    }
  }
  male() { this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
  // Textur aus Bild oder laufendem Video, immer mit Verkleinerungsstufen für die Unschärfe
  textur(alt) {
    const g = this.g, t = alt || g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    if (!alt) {
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      for (const [k, w] of [[g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT], [g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, w);
    }
    return t;
  }
  fuelle(t, bild) { const g = this.g; this.textur(t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, bild); g.generateMipmap(g.TEXTURE_2D); }
}

class Bildflaeche {
  constructor(flaeche) {
    this.gl = new Gl(flaeche, BILD, { alpha: false });
    this.gl.g.uniform1i(this.gl.g.getUniformLocation(this.gl.p, 'tb'), 1);
    this.a = { t: this.gl.textur(), v: 1 }; this.b = { t: this.gl.textur(), v: 1 };
    this.misch = 1; this.karte = 1; this.hell = 0; this.weich = 0; this.farbig = 0; this.hinter = 0; this.fuell = 0; this.boden = 0.93; this.ox = 0; this.oy = -0.135;
  }
  // Neues Motiv einblenden; tausche = gleiches Motiv nur schärfer
  zeige(bild, tausche) {
    if (!tausche) { [this.a, this.b] = [this.b, this.a]; this.misch = 0; }
    this.video = bild instanceof HTMLVideoElement ? bild : null;
    this.gl.fuelle(this.a.t, bild); this.frisch = true;
    this.a.v = (bild.videoWidth || bild.width) / (bild.videoHeight || bild.height); this.a.k = null;
    if (this.video) this.folge(this.video);
  }
  folge(v) { v.requestVideoFrameCallback(() => { if (this.video !== v) return; this.neu = true; this.folge(v); }); }
  // Zeichnet nur, wenn man einen Unterschied sähe: takt = höchster Abstand in Sekunden, solange sonst alles steht
  male(dt, ziel, werte, takt) {
    let ruht = this.misch >= 1;
    const zu = (k, z, tempo, o = this) => { const d = z - o[k]; if (Math.abs(d) < 1e-4) o[k] = z; else { o[k] += d * (1 - Math.exp(-dt * tempo)); ruht = false; } };
    this.misch = Math.min(1, this.misch + dt / 1.3);
    zu('karte', ziel.karte, 5.5); zu('hell', ziel.hell, 3.2); zu('weich', ziel.weich, 3.2); zu('farbig', ziel.farbig, 2); zu('hinter', ziel.hinter, 3.2); zu('fuell', ziel.fuell, 3.2); zu('boden', ziel.boden, 3.2); zu('ox', ziel.ort[0], 5.5); zu('oy', ziel.ort[1], 5.5);
    for (const x of [this.a, this.b]) { const h = ziel.hoehe(x.v); if (x.k) zu('k', h, 5.5, x); else x.k = h; }
    this.ruht = ruht; this.seit = (this.seit || 0) + dt;
    if (ruht && !this.frisch && this.seit < takt && !(this.neu && this.weich < 1)) return;
    this.seit = 0; this.frisch = false;
    const g = this.gl.g;
    if (this.neu) { this.neu = false; this.gl.fuelle(this.a.t, this.video); }
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.b.t); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.a.t);
    this.gl.setze({ mass: [this.gl.c.width, this.gl.c.height], aa: this.a.v, ab: this.b.v, misch: this.misch, karte: this.karte, hell: this.hell, weich: this.weich, farbig: this.farbig, hinter: this.hinter, fuell: this.fuell, boden: this.boden, ort: [this.ox, this.oy], ga: this.a.k, gb: this.b.k, ...werte });
    this.gl.male();
  }
}
