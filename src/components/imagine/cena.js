/**
 * O motion EMT Imagine desenhado ao vivo. A modelagem (mesh.h, raster.h) e o sombreamento (shade()) são os
 * do filme, portados para WebGL; cada cena repete a composição do seu arquivo (soda.h, ocean.h, forma.h, aura.h).
 * Espaço do filme: x para a direita, y para BAIXO, z na direção da câmera, origem no centro do quadro, foco 2450.
 */
import * as THREE from 'three'
import { E, TAU, e, fast, lin, rand01, suave, tint } from './tempo'

const PI = Math.PI
const FOCO = 2450
let DENS = 1 // malha mais leve em aparelho fraco

/* ── rotações e objetos do filme (Rot e Obj em mesh.h): colunas X, Y, Z ── */
function rot(rx = 0, ry = 0, rz = 0) {
  const c = Math.cos(rx), s = Math.sin(rx), u = Math.cos(ry), v = Math.sin(ry), l = Math.cos(rz), m = Math.sin(rz)
  return [u * l, u * m, -v, s * v * l - c * m, s * v * m + c * l, s * u, c * v * l + s * m, c * v * m - s * l, c * u]
}
const girar = (R, x, y, z) => [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z]
const vezes = (A, B) => [...girar(A, B[0], B[1], B[2]), ...girar(A, B[3], B[4], B[5]), ...girar(A, B[6], B[7], B[8])]
const IDENT = rot()
const obj = (p = [0, 0, 0], r = IDENT, s = 1) => ({ p, r, s })
const em = (o, x, y, z) => { const g = girar(o.r, x, y, z); return [o.p[0] + g[0] * o.s, o.p[1] + g[1] * o.s, o.p[2] + g[2] * o.s] }
const sub = (o, x = [0, 0, 0], r = IDENT, k = 1) => ({ p: em(o, x[0], x[1], x[2]), r: vezes(o.r, r), s: o.s * k })
const spow = (x, n) => Math.sign(x) * Math.abs(x) ** n
const dens = (n) => Math.max(4, Math.round(n * DENS))

/* ── materiais do filme (enum em mesh.h) ── */
const M = { paint: 0, chrome: 1, can: 2, citrus: 3, skin: 4, berry: 5, leaf: 6, fishskin: 7, fin: 8, eye: 9, velvet: 10, walnut: 11, mesh: 12, satin: 13, leather: 14, glass: 15 }
const CROMO = { m: M.chrome }

/* ── a malha de um objeto: todas as peças numa geometria só, com material e cor por vértice ── */
const S = new Float64Array(9)
class Malha {
  constructor(comEixo = false) {
    Object.assign(this, { pos: [], nor: [], uv: [], info: [], cor: [], eixo: comEixo ? [] : null, idx: [], n: 0, pronta: false })
  }

  // grade (U+1)×(L+1): fn(u, v, S) escreve o ponto em S[0..2], a normal em S[3..5] e o uv em S[6..8]
  grade(o, U, L, mt, fn, daGrade = false, fechaV = false) {
    const ini = this.n, col = U + 1, R = o.r, es = o.s, p = o.p
    const c = mt.cor ?? 0xffffff
    for (let j = 0; j <= L; j++) for (let i = 0; i <= U; i++) {
      fn(i / U, j / L, S)
      const x = p[0] + (R[0] * S[0] + R[3] * S[1] + R[6] * S[2]) * es
      const y = p[1] + (R[1] * S[0] + R[4] * S[1] + R[7] * S[2]) * es
      const z = p[2] + (R[2] * S[0] + R[5] * S[1] + R[8] * S[2]) * es
      const k = this.n * 3
      if (this.pronta) {
        this.P[k] = x; this.P[k + 1] = y; this.P[k + 2] = z
        if (!daGrade) { this.N[k] = R[0] * S[3] + R[3] * S[4] + R[6] * S[5]; this.N[k + 1] = R[1] * S[3] + R[4] * S[4] + R[7] * S[5]; this.N[k + 2] = R[2] * S[3] + R[5] * S[4] + R[8] * S[5] }
      } else {
        this.pos.push(x, y, z)
        this.nor.push(R[0] * S[3] + R[3] * S[4] + R[6] * S[5], R[1] * S[3] + R[4] * S[4] + R[7] * S[5], R[2] * S[3] + R[5] * S[4] + R[8] * S[5])
        this.uv.push(S[6], S[7], S[8])
        this.info.push(mt.m, mt.ao ?? 1, mt.din ?? -1, mt.mist ?? 0)
        this.cor.push((c >> 16) & 255, (c >> 8) & 255, c & 255)
        if (this.eixo) this.eixo.push(...(mt.eixo ?? [0, 0, 0]))
      }
      this.n++
    }
    if (daGrade) this.normais(ini, U, L, fechaV)
    if (!this.pronta) for (let j = 1; j <= L; j++) for (let i = 1; i <= U; i++) {
      const a = ini + (j - 1) * col + i - 1
      this.idx.push(a, a + 1, a + col + 1, a, a + col + 1, a + col)
    }
  }

  // normal pelos vizinhos da grade (no lugar das diferenças finitas do filme)
  normais(ini, U, L, fechaV) {
    const col = U + 1, A = this.pronta ? this.P : this.pos, B = this.pronta ? this.N : this.nor
    for (let j = 0; j <= L; j++) for (let i = 0; i <= U; i++) {
      const a = (ini + j * col + Math.max(i - 1, 0)) * 3, b = (ini + j * col + Math.min(i + 1, U)) * 3
      const j0 = fechaV ? (j === 0 ? L - 1 : j - 1) : Math.max(j - 1, 0), j1 = fechaV ? (j === L ? 1 : j + 1) : Math.min(j + 1, L)
      const c = (ini + j0 * col + i) * 3, d = (ini + j1 * col + i) * 3
      const ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2]
      const vx = A[d] - A[c], vy = A[d + 1] - A[c + 1], vz = A[d + 2] - A[c + 2]
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      let t = Math.hypot(nx, ny, nz)
      if (t < 1e-9) { nx = ux + vx; ny = uy + vy; nz = uz + vz; t = Math.hypot(nx, ny, nz) || 1 } // ponta: a normal segue o eixo
      const k = (ini + j * col + i) * 3
      B[k] = nx / t; B[k + 1] = ny / t; B[k + 2] = nz / t
    }
  }

  geometria() {
    const g = new THREE.BufferGeometry()
    this.P = new Float32Array(this.pos)
    this.N = new Float32Array(this.nor)
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3))
    g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(this.uv), 3))
    g.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(this.info), 4))
    g.setAttribute('aCor', new THREE.BufferAttribute(new Uint8Array(this.cor), 3))
    if (this.eixo) g.setAttribute('aEixo', new THREE.BufferAttribute(new Float32Array(this.eixo), 3))
    g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1))
    this.pos = this.nor = this.uv = this.info = this.cor = this.eixo = this.idx = null
    this.pronta = true
    this.geo = g
    return g
  }

  // objeto que se deforma (o peixe): mesmas peças na mesma ordem, só pontos e normais mudam
  refazer(construir) {
    this.n = 0
    construir(this)
    this.geo.attributes.position.needsUpdate = true
    this.geo.attributes.normal.needsUpdate = true
  }
}

/* ── as formas de mesh.h ── */
// superfície paramétrica: fn(u, v, S) escreve só o ponto
function param(m, o, U, L, mt, fn) {
  m.grade(o, U, L, mt, (u, v, s) => { fn(u, v, s); s[6] = u; s[7] = v; s[8] = 0 }, true)
}
function bola(m, o, sz, mt, exp = 1, U = 48, L = 26) {
  const k = 2 - exp
  m.grade(o, dens(U), dens(L), mt, (u, v, s) => {
    const a = (u - 0.5) * TAU, b = (v - 0.5) * PI, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b)
    const dx = spow(sa, exp) * spow(cb, exp), dy = spow(sb, exp), dz = spow(ca, exp) * spow(cb, exp)
    const nx = spow(sa, k) * spow(cb, k) / sz[0], ny = spow(sb, k) / sz[1], nz = spow(ca, k) * spow(cb, k) / sz[2], t = Math.hypot(nx, ny, nz) || 1
    s[0] = sz[0] * dx; s[1] = sz[1] * dy; s[2] = sz[2] * dz
    s[3] = nx / t; s[4] = ny / t; s[5] = nz / t
    s[6] = dx; s[7] = dy; s[8] = dz
  })
}
function tubo(m, o, raio, h, parede, tampa, fim = -1, passos = 80) {
  if (fim < 0) fim = raio
  const n = dens(passos), incl = (raio - fim) / h, t = Math.hypot(1, incl)
  m.grade(o, n, 1, parede, (u, y, s) => {
    const a = u * TAU, r = raio + (fim - raio) * y, ca = Math.cos(a), sa = Math.sin(a)
    s[0] = r * ca; s[1] = r * sa; s[2] = y * h - h * 0.5
    s[3] = ca / t; s[4] = sa / t; s[5] = incl / t
    s[6] = ca; s[7] = sa; s[8] = y
  })
  for (const lado of [-1, 1]) m.grade(o, n, 1, tampa, (u, v, s) => {
    const a = u * TAU, r = (lado === 1 ? fim : raio) * v, ca = Math.cos(a), sa = Math.sin(a)
    s[0] = r * ca; s[1] = r * sa; s[2] = h * 0.5 * lado
    s[3] = 0; s[4] = 0; s[5] = lado
    s[6] = ca * v; s[7] = sa * v; s[8] = lado
  })
}
function aro(m, o, R, r, mt, razao = 1, passos = 84, grosso = 1) {
  m.grade(o, dens(passos), dens(22), mt, (u, v, s) => {
    const a = u * TAU, b = v * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
    const nz = sb / grosso, t = Math.hypot(cb, nz)
    s[0] = (R + r * cb) * ca; s[1] = (R * razao + r * cb) * sa; s[2] = r * sb * grosso
    s[3] = cb * ca / t; s[4] = cb * sa / t; s[5] = nz / t
    s[6] = u; s[7] = v; s[8] = 1
  })
}
// caixa de cantos redondos: solid() em raster.h, sem o afunilamento que nenhuma peça usa
function bloco(m, o, centro, meio, raio, mt, passos = 6) {
  const oc = { p: em(o, centro[0], centro[1], centro[2]), r: o.r, s: 1 }
  const tam = [meio[0] * o.s, meio[1] * o.s, meio[2] * o.s]
  raio = Math.min(raio * o.s, Math.min(tam[0], tam[1], tam[2]) * 0.995)
  const dentro = tam.map((v) => v - raio), n = 2 * passos + 1
  const par = (i, ax) => (i <= passos ? -tam[ax] + (raio * i) / passos : tam[ax] - (raio * (n - i)) / passos)
  const a = [0, 0, 0]
  for (let k = 0; k < 3; k++) for (const lado of [-1, 1]) {
    const u = (k + 1) % 3, v = (k + 2) % 3
    m.grade(oc, n, n, mt, (fu, fv, s) => {
      a[k] = tam[k] * lado; a[u] = par(Math.round(fu * n), u); a[v] = par(Math.round(fv * n), v)
      const q0 = Math.max(-dentro[0], Math.min(dentro[0], a[0])), q1 = Math.max(-dentro[1], Math.min(dentro[1], a[1])), q2 = Math.max(-dentro[2], Math.min(dentro[2], a[2]))
      let nx = a[0] - q0, ny = a[1] - q1, nz = a[2] - q2
      const t = Math.hypot(nx, ny, nz) || 1
      nx /= t; ny /= t; nz /= t
      s[0] = q0 + nx * raio; s[1] = q1 + ny * raio; s[2] = q2 + nz * raio
      s[3] = nx; s[4] = ny; s[5] = nz
      s[6] = s[0] / tam[0]; s[7] = s[1] / tam[1]; s[8] = s[2] / tam[2]
    })
  }
}

/* ── o sombreamento do filme: shade() em mesh.h, ponto a ponto ── */
const VS = /* glsl */ `
attribute vec3 aUv; attribute vec4 aInfo; attribute vec3 aCor; attribute vec3 aEixo;
uniform mat4 uM; uniform vec2 uEsc; uniform float uF;
varying vec3 vP, vN, vUv, vCor; varying vec4 vInfo;
void main() {
  vec4 w = uM * vec4(position + aEixo * uF, 1.);
  vP = w.xyz; vN = mat3(uM) * normal; vUv = aUv; vInfo = aInfo; vCor = aCor;
  // a projeção do filme: foco 2450, o centro do quadro no centro da tela
  float q = (${FOCO}. - w.z) / ${FOCO}.;
  gl_Position = vec4(w.x * uEsc.x, -w.y * uEsc.y, 1.0361 * q - .1246, q);
}`
const FS = /* glsl */ `
precision highp float;
uniform vec3 uDin[4]; uniform sampler2D uRotulo;
varying vec3 vP, vN, vUv, vCor; varying vec4 vInfo;
float lamp(float x, float w) { return w / (w + x * x); }
float sm(float a) { a = clamp(a, 0., 1.); return a * a * (3. - 2. * a); }
float sq(float x) { return x * x; }
uint h32(uint a) { a ^= a >> 16; a *= 0x7feb352du; a ^= a >> 15; a *= 0x846ca68bu; a ^= a >> 16; return a; }
void main() {
  vec3 n = normalize(vN), v = normalize(vec3(0., 0., ${FOCO}.) - vP);
  if (dot(n, v) < 0.) n = -n;
  vec3 r = n * (2. * dot(n, v)) - v;
  float wrap = .64 - .37 * n.y - .31 * n.x + .25 * n.z;
  float side = .43 + .62 * min(1.12, max(.025, wrap)), fres = sq(1. - dot(n, v));
  float rim = lamp(r.x - .82, .021) + .43 * lamp(r.y + .75, .04);
  float light = lamp(r.x + .66, .033) * sm(.7 - r.y) + lamp(r.y + .62, .008) * .51;
  int m = int(vInfo.x + .5); float ao = vInfo.y;
  vec3 base = vInfo.z < -.5 ? vCor : mix(uDin[int(vInfo.z + .5)], vCor, vInfo.w);
  vec3 lit = vec3(1., .99, .975), sky = vec3(.82, .91, 1.), spec = lit * light + sky * rim;
  float u = vUv.x, y = vUv.y, z = vUv.z;
  uint hh = h32(uint(int(u * 724.5 + 1217.) + int(y * 658. + 1012.) * 2311 + int(z * 336. + 607.) * 317));
  float noise = (float(int(hh >> 24)) - 128.) * .0078125;
  vec3 c;
  if (m == ${M.chrome}) {
    float a = r.x + .15 * r.y, b = .38 * r.x - r.y;
    float j = 35. + 140. * lamp(a - .43, .031) + 153. * lamp(b - .58, .044) + 101. * lamp(a + .51, .001) + 94. * lamp(b + .86, .00051) + 63. * rim + 6. * noise;
    c = (vec3(.96, .98, 1.) * j + base * .11) * ao;
  } else if (m == ${M.can}) {
    base = texture2D(uRotulo, vec2((960. + u * 1900.) / 1920., (540. + y * 1040.) / 1080.)).rgb * 255.;
    float k = lamp(r.x + .54, .024) * sm(.85 - r.y) + .65 * lamp(r.x - .89, .006) + .45 * lamp(r.y + .45, .03);
    c = (base * (.57 + .46 * min(1.12, wrap)) + lit * (58. * k + 28. * fres + noise * 2.)) * ao;
  } else if (m == ${M.citrus}) {
    float d = sqrt(u * u + y * y), th = atan(y, u);
    float setor = fract(th * 1.59155 + .005 * sin(4. * d));
    float linha = 1. - sm((min(setor, 1. - setor) * d - .005) * 80.);
    float polpa = sin(150. * th + 7. * sin(7. * th) + 3. * d) * sin(220. * d + sin(th * 13.));
    vec3 val = base * (.92 + .068 * polpa + noise * .14 + .12 * sin(th * 53.));
    if (d > .835 || d < .085 || linha > .01) val = mix(val, vec3(255., 245., 194.), max(max(sm((d - .828) * 80.), 1. - sm((d - .062) * 42.)), linha) * .87);
    if (d > .932) val = base * .97;
    c = val * (.8 + .22 * wrap) + lit * light * 26.;
  } else if (m == ${M.skin}) {
    c = base * side + spec * 17. + lit * noise * 14.;
  } else if (m == ${M.leaf}) {
    c = base * (side + .14 * cos(36. * (y + abs(u) * .6))) + spec * 19. + lit * (50. * lamp(u, .0005));
  } else if (m == ${M.berry}) {
    c = base * (side * .91) + spec * 22. + lit * (28. * fres + 14. * noise);
  } else if (m == ${M.fishskin}) {
    float p = u + .024 * sin(7. * y) + .017 * sin(10. * u + y * 4.);
    float d = min(min(abs(p - .218) - .04, abs(p - .532) - .058 - .042 * exp(-sq(y) * 13.)), abs(p - .79) - .046);
    base = mix(vec3(255., 100. + 65. * (-y) + 30. * sin(5. * u), 9.), vec3(32., 22., 26.), 1. - sm((d - .006) * 78.));
    base = mix(base, vec3(255., 249., 222.), 1. - sm((d + .008) * 128.));
    float escamas = sin(348. * u + cos(63. * y) * 1.3) * cos(68. * y);
    c = base * (.62 + .4 * min(1.04, wrap) - .08 * y + .018 * escamas) + sky * (18. * rim + 15. * light + 27. * fres + noise * 4.);
  } else if (m == ${M.fin}) {
    vec3 cor = mix(base, vec3(34., 21., 31.), sm((y - .65) * 13.));
    cor = mix(cor, vec3(255., 238., 201.), sm((y - .935) * 27.));
    c = cor * (.81 + .18 * wrap + .11 * cos(u * 108.)) + sky * (11. * rim);
  } else if (m == ${M.eye}) {
    c = base * side + lit * (132. * lamp(r.x + .5, .018) * lamp(r.y + .44, .02) + 24. * fres);
  } else if (m == ${M.velvet} || m == ${M.leather}) {
    float pano = m == ${M.velvet} ? 1. : .4, fio = cos(u * 925.) * cos(y * 916.);
    float sombra = ao * (m == ${M.velvet} && z > 0. && z <= 1. && u >= 0. && y >= 0. && ao > .999 ? z : 1.);
    c = (base * (side * .96 + pano * (.074 * noise + .029 * fio)) + vec3(255., 244., 223.) * (.18 * fres + .045 * light + .017 * rim)) * sombra;
  } else if (m == ${M.walnut}) {
    c = base * (side + .079 * sin(u * 135. + 11. * sin(y * 6.)) + noise * .025) + spec * 8.;
  } else if (m == ${M.mesh}) {
    float a = fract(u * 40.), b = fract(y * 53.);
    c = base * (.62 + .35 * sm((sq(a - .5) + sq(b - .5)) * 10.)) * side + spec * 11.;
  } else if (m == ${M.satin}) {
    c = (base * (side * .91) + spec * 36. + sky * (36. * fres + 3. * noise)) * ao;
  } else if (m == ${M.glass}) {
    c = base * side + spec * 63. + sky * (82. * fres);
  } else {
    c = (base * side + spec * 13. + sky * 18. * fres) * ao;
  }
  gl_FragColor = vec4(c / 255., 1.);
}`

// glow() do filme: um brilho (ou sombra) elíptico no plano da tela. Centro e raio em unidades do quadro.
const VS_LUZ = /* glsl */ `
uniform vec2 uEsc, uC; uniform vec2 uR; varying vec2 vL;
void main() { vL = position.xy; vec2 p = uC + position.xy * uR; gl_Position = vec4(p.x * uEsc.x, -p.y * uEsc.y, 0., 1.); }`
const FS_LUZ = /* glsl */ `
uniform vec3 uCor; uniform float uA; varying vec2 vL;
void main() { float d = length(vL); if (d > 1.) discard; gl_FragColor = vec4(uCor, uA * (d < .5 ? mix(1., .4, d * 2.) : mix(.4, 0., d * 2. - 1.))); }`

/* ── peças comuns às cenas ── */
function oficina(esc) {
  const lixo = []
  const guarda = (x) => { lixo.push(x); return x }
  const plano = guarda(new THREE.PlaneGeometry(2, 2))
  return {
    lixo,
    guarda,
    // uma peça com o material do filme; `o` posiciona, gira e dimensiona
    peca(geo) {
      const mat = guarda(new THREE.ShaderMaterial({
        vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
        uniforms: { uM: { value: new THREE.Matrix4() }, uEsc: { value: esc }, uF: { value: 0 }, uDin: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uRotulo: { value: null } },
      }))
      const mesh = new THREE.Mesh(geo, mat)
      mesh.frustumCulled = false
      return mesh
    },
    luz(ordem = -1) {
      const mat = guarda(new THREE.ShaderMaterial({
        vertexShader: VS_LUZ, fragmentShader: FS_LUZ, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uEsc: { value: esc }, uC: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2() }, uCor: { value: new THREE.Vector3() }, uA: { value: 0 } },
      }))
      const mesh = new THREE.Mesh(plano, mat)
      mesh.frustumCulled = false
      mesh.renderOrder = ordem
      return mesh
    },
  }
}
const por = (mesh, o) => {
  const R = o.r, s = o.s, p = o.p
  mesh.material.uniforms.uM.value.set(R[0] * s, R[3] * s, R[6] * s, p[0], R[1] * s, R[4] * s, R[7] * s, p[1], R[2] * s, R[5] * s, R[8] * s, p[2], 0, 0, 0, 1)
}
const pintar = (mesh, i, k) => mesh.material.uniforms.uDin.value[i].set((k >> 16) & 255, (k >> 8) & 255, k & 255)
// glow(x, y, r, cor, a, sy) com x e y já relativos ao centro do quadro
function acender(mesh, x, y, r, cor, a, sy = 1) {
  const u = mesh.material.uniforms
  u.uC.value.set(x, y); u.uR.value.set(r, r * sy); u.uCor.value.set(((cor >> 16) & 255) / 255, ((cor >> 8) & 255) / 255, (cor & 255) / 255); u.uA.value = a
}

/* ───────────── Soda (soda.h) ───────────── */

const LATAS = [0xff6522, 0x79bf10, 0xef235d], SABOR_ESCURO = [0x9e2b10, 0x245925, 0x991539], SABORES = ['Laranja', 'Limão', 'Framboesa']
const css = (k, a = 1) => `rgba(${(k >> 16) & 255},${(k >> 8) & 255},${k & 255},${a})`

// wrapArt(): o rótulo que dá a volta na lata, desenhado num canvas 2D e usado como textura
function rotulo(tela, f) {
  const g = tela.getContext('2d')
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = css(LATAS[f])
  g.fillRect(0, 0, 1920, 1080)
  g.lineCap = 'round'
  g.lineWidth = 53
  g.strokeStyle = css([0xffac13, 0xbde84d, 0xff7b9c][f], 0.68)
  for (let j = -2; j <= 2; j++) {
    g.save()
    g.translate(960 + j * 950, 620)
    for (let i = 0; i < 26; i++) { g.rotate(TAU / 26); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 790); g.stroke() }
    g.restore()
  }
  // txt() do filme: y é o topo da linha; a Schibsted é ~7% mais larga que a SF, daí o 0.93
  const escreve = (s, x, y, tam, cor, peso, kern = 0) => {
    g.font = `${peso} ${tam * 0.93}px "Schibsted Grotesk", system-ui, sans-serif`
    g.letterSpacing = `${kern}px`
    g.textAlign = 'center'
    g.fillStyle = cor
    g.fillText(s, x, y + 0.955 * tam)
  }
  for (const x of [0, 960, 1920]) {
    g.save()
    g.translate(x, 480)
    g.rotate(-0.165)
    escreve('SODA.', 0, -222, 246, '#fff', 900, -19)
    escreve('SODA.', 0, -22, 246, '#fff', 900, -19)
    g.restore()
    g.fillStyle = '#fff'
    g.beginPath(); g.roundRect(x - 202, 727, 404, 94, 47); g.fill()
    escreve(SABORES[f], x, 732, 63, css(SABOR_ESCURO[f]), 700, -2)
    escreve('ÁGUA COM GÁS   •   350 ml', x, 882, 33, '#fff', 700, 1.4)
    g.save()
    g.translate(x, 159)
    g.strokeStyle = '#fff'; g.lineWidth = 10.7
    for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(0, -62); g.lineTo(0, 62); g.stroke() }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 43.4, 0, TAU); g.fill()
    g.restore()
    g.lineWidth = 53
    g.strokeStyle = css([0xffac13, 0xbde84d, 0xff7b9c][f], 0.68)
  }
}

function malhaLata() {
  const m = new Malha(), o = obj()
  const perfil = [[124, -290], [122, -281], [124, -270], [137, -246], [141, -234], [141, 239], [138, 249], [122, 269], [119, 278], [118, 281]]
  m.grade(o, 168, 9, { m: M.can }, (u, v, s) => {
    const j = Math.round(v * 9), i = Math.max(0, j - 1), l = Math.min(9, j + 1), a = (u - 0.5) * TAU, r = perfil[j][0], y = perfil[j][1]
    const incl = j === 4 || j === 5 ? 0 : (perfil[l][0] - perfil[i][0]) / (perfil[l][1] - perfil[i][1])
    const sa = Math.sin(a), ca = Math.cos(a), t = Math.hypot(1, incl)
    s[0] = r * sa; s[1] = y; s[2] = r * ca
    s[3] = sa / t; s[4] = -incl / t; s[5] = ca / t
    s[6] = u - 0.5; s[7] = y / 575; s[8] = 0
  })
  for (const i of [-1, 1]) {
    const topo = sub(o, [0, i < 0 ? -292 : 282, 0], rot(i < 0 ? PI / 2 : -PI / 2)), r = i < 0 ? 124 : 118
    tubo(m, topo, r, 7, CROMO, CROMO)
    aro(m, topo, r, 6, CROMO)
    aro(m, sub(topo, [0, 0, 5]), r - 16, 3, CROMO)
    if (i < 0) { aro(m, sub(topo, [0, -8, 10]), 26, 9, CROMO, 1.55, 48); bloco(m, topo, [0, 19, 12], [25, 17, 7], 6, CROMO) }
  }
  // as gotinhas, que giram junto com o rótulo
  for (let j = 0; j < 224; j++) {
    const a = rand01(j + 401) * TAU, r = 1 + 4 * rand01(j + 180) ** 3
    const d = sub(o, [141 * Math.sin(a), 470 * (rand01(j * 3 + 40) - 0.5), 141 * Math.cos(a)], rot(0, a, 0))
    bola(m, d, [r, 1.19 * r, 0.8 * r], { m: M.glass, din: 3, mist: 0.18 }, 1, 7, 5)
  }
  return m.geometria()
}
function malhaFatia() {
  const m = new Malha(), o = obj()
  tubo(m, o, 94, 34, { m: M.skin, din: 0 }, { m: M.citrus, din: 1 }, 94, 96)
  for (const j of [-1, 1]) aro(m, sub(o, [0, 0, 15 * j]), 91, 4, { m: M.skin, din: 2 })
  return m.geometria()
}
function malhaFramboesa() {
  const m = new Malha(), o = obj()
  for (let j = 0; j < 5; j++) {
    const n = 12 - j * 2, r = 54 - j * 8
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + j * 0.4
      bola(m, sub(o, [r * Math.sin(a), j * 23 - 47, r * Math.cos(a)]), [19, 20, 19], { m: M.berry, cor: tint(0xb40832, 0xff3054, rand01(j * 40 + i)) }, 1, 12, 9)
    }
  }
  return m.geometria()
}
function malhaFolha() {
  const m = new Malha()
  param(m, obj(), 33, 21, { m: M.leaf, cor: 0x569c29 }, (u, y, s) => {
    const w = Math.sin(PI * y), x = 2 * u - 1
    s[0] = x * 45 * w; s[1] = 179 * (y - 0.5); s[2] = 36 * w + 20 * Math.abs(x) * w - 40 * y * y
  })
  return m.geometria()
}

function soda({ cena, of, leve }) {
  const telas = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }))
  const rotulos = telas.map((t, f) => {
    rotulo(t, f)
    const tx = of.guarda(new THREE.CanvasTexture(t))
    tx.flipY = false
    tx.anisotropy = leve ? 2 : 8
    return tx
  })
  // o rótulo é redesenhado quando a fonte de verdade chega
  let vivo = true
  document.fonts.load('900 200px "Schibsted Grotesk"').then(() => vivo && telas.forEach((t, f) => { rotulo(t, f); rotulos[f].needsUpdate = true }))
  of.guarda({ dispose() { vivo = false } })

  const sombra = of.luz()
  const lata = of.peca(of.guarda(malhaLata()))
  const fatia = of.guarda(malhaFatia()), framboesa = of.guarda(malhaFramboesa()), folha = of.guarda(malhaFolha())
  const frutas = [0, 1, 2].map(() => of.peca(fatia))
  const folhas = [0, 1].map(() => of.peca(folha))
  cena.add(sombra, lata, ...frutas, ...folhas)

  return ({ T, rel: t, soda: s, retrato, arrasto, mx, my }) => {
    const q = 1 - fast(T, 4.01, 0.83)
    const peso = Math.sin(PI * s.k), pulo = Math.sin(t * 2.48)
    const f = s.k < 0.46 ? s.de : s.para
    acender(sombra, retrato ? -20 : 362, retrato ? 362 : 422, retrato ? 352 : 359, tint(SABOR_ESCURO[s.de], SABOR_ESCURO[s.para], s.k), 0.31, 0.115)

    const g = (retrato ? 1.052 : 1.114) + 0.06 * pulo - 0.08 * peso
    const lugar = retrato ? [-14 + 732 * q, 10 + 26 * pulo - 28 * peso, 0] : [365 + 750 * q, 4 + 32 * pulo - 64 * peso, 0]
    por(lata, obj(lugar, rot(-0.18 + 0.11 * Math.sin(t * 2.2) - my * 0.07, -3.4 * q + s.giro + 0.15 * Math.sin(1.6 * t) + arrasto + mx * 0.12, -0.25 - 0.096 * Math.sin(t * 1.81) + peso * 0.39), g))
    lata.material.uniforms.uRotulo.value = rotulos[f]
    pintar(lata, 3, LATAS[f])

    const sw = peso * 4.1
    const onde = retrato
      ? [[309 + 360 * q + 142 * peso, -201 + 48 * Math.sin(3 * t), -115], [-308 + 40 * Math.sin(t * 2) - 104 * peso, 168 + 260 * q - 30 * Math.cos(t * 2), 224], [371 + 555 * q, 329 - 33 * Math.sin(t * 3), 147]]
      : [[715 + 360 * q + 172 * peso, -197 + 48 * Math.sin(3 * t), -115], [81 + 40 * Math.sin(t * 2) - 104 * peso, 211 + 260 * q - 30 * Math.cos(t * 2), 224], [812 + 555 * q, 392 - 33 * Math.sin(t * 3), 147]]
    const giros = [rot(-0.37, -0.72 + sw, t * 0.79), rot(-0.46, 0.61 + sw, 0.74 * t), rot(0.74 + sw, 0.43, t)]
    frutas.forEach((fr, i) => {
      fr.geometry = f === 2 ? framboesa : fatia
      por(fr, obj(onde[i], giros[i], [1.44, 1.29, 0.87][i]))
      pintar(fr, 0, f === 0 ? 0xff7717 : 0x79ae10)
      pintar(fr, 1, f === 0 ? 0xff9616 : 0xdcf052)
      pintar(fr, 2, f === 0 ? 0xff8817 : 0x8cbd19)
    })
    por(folhas[0], obj(retrato ? [-330, -254 + 40 * Math.cos(t * 2), 0] : [74, -303 + 40 * Math.cos(t * 2), 0], rot(-0.27, 0.57 + sw, -0.86 + 0.25 * Math.sin(t)), 0.94))
    por(folhas[1], obj(retrato ? [275, 155 + 22 * pulo, 87] : [644, 190 + 22 * pulo, 87], rot(0.66, 0.44 + sw, 0.89), 0.96))
  }
}

/* ───────────── Ocean (ocean.h) ───────────── */

// marine(): fachos de luz e cáusticas, calculados ponto a ponto como no filme
const VS_CHEIO = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0., 1.); }`
const FS_MAR = /* glsl */ `
precision highp float;
uniform vec2 uTela, uCentro, uDim; uniform float uPx, uT; uniform vec4 uLuzes;
float lamp(float x, float w) { return w / (w + x * x); }
vec3 brilho(vec3 c, vec2 p, vec2 centro, float r, vec3 cor, float a, float sy) {
  float d = length((p - centro) / vec2(1., sy)) / r;
  return mix(c, cor, a * (d < .5 ? mix(1., .4, d * 2.) : mix(.4, 0., clamp(d * 2. - 1., 0., 1.))));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x - uTela.x * .5, uTela.y * .5 - gl_FragCoord.y) / uPx + uCentro;
  float X = p.x / uDim.x, Y = p.y / uDim.y;
  float fade = max(0., 1. - Y); fade *= fade;
  float dep = 1. / (max(Y, -.03) + .078);
  float h = (X - .63) / (1.1 + .86 * Y), j = uT * .73;
  float facho = .56 + .23 * sin(49. * h + j) + .105 * sin(91. * h - j * 1.4) + .096 * sin(200. * h + .99 * j) + .05 * sin(363. * h - .47 * j);
  float cst = sin(28. * X + j * 1.36 + 4. * sin(dep * 3.2 - X * 5.)) + .66 * cos(24. * X - 2. * j + dep * 9.) + .48 * sin(52. * X - 3.5 * dep + j);
  float l = .39 * lamp(cst, .086) * fade * fade * fade * fade + .6 * lamp(h, .035) * (.2 + facho) * (.27 + .75 * fade);
  vec3 c = vec3(2. + 191. * l, 46. + 113. * fade + 134. * l + 35. * facho, 85. + 90. * fade + 87. * l + 25. * facho) / 255.;
  c = brilho(c, p, uLuzes.xy, 836., vec3(.737, 1., 1.), .28, .61);
  c = brilho(c, p, uLuzes.zw, 1093., vec3(.004, .282, .396), .72, .47);
  gl_FragColor = vec4(c, 1.);
}`
// algas, cardume e partículas: silhuetas no plano da tela, que balançam com o tempo e sobem no mergulho
const CABECA_2D = /* glsl */ `
uniform vec2 uEsc, uCentro; uniform float uT, uMerg;
vec4 naTela(vec2 p) { p -= uCentro; return vec4(p.x * uEsc.x, -p.y * uEsc.y, 0., 1.); }
vec2 gira(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }`
const VS_ALGA = /* glsl */ `${CABECA_2D}
attribute vec4 aLam; uniform vec4 uAlga; uniform float uChao; varying vec4 vCor;
void main() {
  float cx = mod(aLam.w * uAlga.x + uT * 4., uAlga.x) + uAlga.y;
  float cy = uChao - (100. + 125. * aLam.y) * (pow(abs(cx - uAlga.z) / uAlga.w, 1.6) + .36);
  vCor = vec4(aLam.y < .5 ? vec3(0., .165, .255) : aLam.y < 1.5 ? vec3(0., .251, .353) : vec3(.039, .4, .455), .35 - .083 * aLam.y);
  gl_Position = naTela(vec2(cx, cy - 120. * uMerg) + gira(position.xy, .33 * sin(uT + aLam.x) + aLam.z * .56 - .34));
}`
const VS_CARDUME = /* glsl */ `${CABECA_2D}
attribute vec3 aPeixe; uniform vec3 uCard; varying vec4 vCor;
void main() {
  float j = aPeixe.x;
  vec2 c = vec2(mod(840. + j * 337. + 108. * uT, uCard.x) + uCard.y, uCard.z + 101. * sin(j * .4) + aPeixe.y * 222. - 135. * uMerg + 31. * cos(2. * uT + j));
  vCor = vec4(.008, .165, .259, .35);
  gl_Position = naTela(c + gira(position.xy * aPeixe.z, sin(uT * 2. + j) * .18));
}`
const VS_PARTICULA = /* glsl */ `${CABECA_2D}
attribute vec4 aPart; attribute float aAlfa; uniform vec2 uPart, uDim; uniform float uPx; varying vec4 vCor;
void main() {
  vCor = vec4(1., 1., 1., aAlfa);
  gl_PointSize = max(1.5, (1. + 4. * aPart.w) * uPx);
  gl_Position = naTela(vec2(aPart.y * uDim.x + 19. * sin(aPart.x + uT), mod(5300. + aPart.z * uPart.x - uT * 47. - uMerg * 216., uPart.y)));
}`
const FS_CHAPA = /* glsl */ `varying vec4 vCor; void main() { gl_FragColor = vCor; }`
const FS_PONTO = /* glsl */ `varying vec4 vCor; void main() { if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vCor; }`

// curva de Bézier cúbica, como os caminhos do filme
const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d }
// uma forma fechada por duas curvas que saem da base e se encontram na ponta, costurada em tiras
function tiras(pos, extra, idx, c1, c2, valores, n = 12) {
  const ini = pos.length / 3
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pos.push(bez(c1[0], c1[2], c1[4], c1[6], t), bez(c1[1], c1[3], c1[5], c1[7], t), 0, bez(c2[6], c2[4], c2[2], c2[0], t), bez(c2[7], c2[5], c2[3], c2[1], t), 0)
    extra.push(...valores, ...valores)
    if (i) { const a = ini + (i - 1) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2) }
  }
}

// clown(): o peixe-palhaço. A coluna ondula com o tempo, então a malha é refeita a cada quadro.
const Q = new Float64Array(3)
function peixe(m, tm) {
  const o = obj()
  const P = (u, v, s) => {
    const a = v * TAU, q = Math.max(0, Math.sin(PI * Math.min(1, Math.max(0, u))))
    const rx = 33 * (1 - u) + 93 * q ** 0.61 * (0.41 + 0.98 * u), ry = 47 * (1 - u) + 142 * q ** 0.58 * (0.33 + 0.99 * u)
    s[0] = -276 + 539 * u; s[1] = ry * Math.cos(a) + 14 * Math.cos(u * TAU) - 8; s[2] = rx * Math.sin(a) + 49 * Math.sin(8 * tm + 5 * u) * (1 - u) ** 2
  }
  m.grade(o, dens(108), dens(66), { m: M.fishskin }, (u, v, s) => { P(u, v, s); s[6] = u; s[7] = Math.cos(v * TAU); s[8] = Math.sin(v * TAU) }, true, true)
  // a cauda e as nadadeiras de cima e de baixo, na mesma fase da coluna
  P(0, 0.25, Q)
  const zCauda = Q[2], f = tm * 8
  param(m, o, dens(42), dens(24), { m: M.fin, cor: 0xff7d1d }, (u, v, s) => {
    const k = 2 * u - 1
    s[0] = -245 - v * (167 - 46 * k ** 4) - 0.5 * k * k; s[1] = 4 + k * (30 + 49 * v); s[2] = zCauda - 33 + 83 * v * Math.sin(f - 0.78) + v * v * 23 * Math.cos(k * 3 + f)
  })
  for (let j = 0; j < 3; j++) {
    const x = j === 0 ? 0.085 : j === 1 ? 0.398 : 0.14, comp = j === 0 ? 0.32 : j === 1 ? 0.43 : 0.28, lado = j < 2 ? -1 : 1
    param(m, o, dens(51), dens(18), { m: M.fin, cor: 0xff8019 }, (u, v, s) => {
      const h = (j === 1 ? 84 : 60) * Math.max(0.00001, Math.sin(u * PI)) ** 0.48
      P(x + u * comp, j < 2 ? 0.5 : 0, s)
      s[0] -= (1 - u) * v * 36; s[1] += lado * (v * (h + 12) - 12); s[2] += v * h * 0.23 * Math.sin(tm * 7 + u * 3)
    })
  }
  for (const i of [-1, 1]) {
    const k = i === 1 ? 0.25 : 0.75
    P(0.858, k, Q)
    const O = sub(o, [Q[0] + 1, Q[1] - 27, Q[2] - 4 * i], rot(0.09, 0.37 * i, 0))
    bola(m, O, [29, 29, 16], { m: M.eye, cor: 0x902909 }, 1, 28, 16)
    bola(m, sub(O, [1, -1, i * 4]), [25, 25, 16], { m: M.eye, cor: 0x201015 }, 1, 30, 18)
    bola(m, sub(O, [-4, -10, i * 19]), [4.3, 4.5, 3], { m: M.paint, cor: 0xfffdfd }, 1, 12, 9)
    param(m, o, 25, 3, { m: M.paint, cor: 0x561c11 }, (u, v, s) => {
      P(0.938 + 0.062 * u, k, s)
      const h = 5 + 12 * Math.sin(u * 2.5) + v * 4
      s[1] += h; s[2] += i * (2.2 - (h * h) / (2 * Math.max(8, Math.abs(s[2]))))
    })
    param(m, o, dens(50), dens(19), { m: M.fin, cor: 0xff670c }, (u, v, s) => {
      P(0.697, k, s)
      const phi = u * 2.4 - 0.6, comp = v * (127 - 46 * (2 * u - 1) ** 4)
      s[0] += -12 - comp * Math.cos(phi * 0.72); s[1] += 26 + comp * Math.sin(phi * 0.69); s[2] += i * (-13 + v * (28 + 40 * Math.sin(tm * 5.3) * 0.55) + 19 * Math.sin(PI * v))
    })
    param(m, o, dens(30), dens(12), { m: M.fin, cor: 0xff7719 }, (u, v, s) => {
      P(0.58, i === 1 ? 0.094 : 0.906, s)
      s[0] += 28 * u - 92 * v; s[1] += (26 + 42 * u) * v; s[2] += v * i * (23 + 19 * Math.sin(tm * 6))
    })
  }
}

function ocean({ cena, of, medida }) {
  const plano = of.guarda(new THREE.PlaneGeometry(2, 2))
  // valores que mudam com o quadro, divididos pelos quatro materiais do fundo
  const u2 = { uT: { value: 0 }, uMerg: { value: 0 }, uEsc: { value: medida.esc }, uCentro: { value: new THREE.Vector2() }, uDim: { value: new THREE.Vector2() }, uPx: { value: 1 } }
  const chapa = (vertexShader, fragmentShader, uniforms, ordem, mistura = true) => of.guarda(new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms: { ...u2, ...uniforms }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    // o canvas do three sempre tem alfa: as silhuetas misturam só a cor, para não abrir buracos por onde a página vaza
    ...(mistura && { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
    userData: { ordem },
  }))
  const junta = (Tipo, geo, mat) => { const x = new Tipo(geo, mat); x.frustumCulled = false; x.renderOrder = mat.userData.ordem; cena.add(x); return x }

  const mar = junta(THREE.Mesh, plano, chapa(VS_CHEIO, FS_MAR, { uTela: { value: new THREE.Vector2() }, uLuzes: { value: new THREE.Vector4() } }, -10, false))

  // três camadas de 48 algas, da mais escura para a mais clara
  const pos = [], extra = [], idx = []
  for (let j = 0; j < 3; j++) for (let i = 0; i < 48; i++) {
    const k = rand01(i + j * 73)
    tiras(pos, extra, idx, [-47, 250, -31, -34, 9, -17, 50, -k * 210], [50, -k * 210, 38, -47, 100, 73, 55, 250], [i, j, k, rand01(i + 331)])
  }
  const gAlga = of.guarda(new THREE.BufferGeometry())
  gAlga.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  gAlga.setAttribute('aLam', new THREE.Float32BufferAttribute(extra, 4))
  gAlga.setIndex(idx)
  const algas = junta(THREE.Mesh, gAlga, chapa(VS_ALGA, FS_CHAPA, { uAlga: { value: new THREE.Vector4() }, uChao: { value: 0 } }, -9))

  const pos2 = [], extra2 = [], idx2 = []
  for (let j = 0; j < 46; j++) tiras(pos2, extra2, idx2, [-22, -7, -3, 13, 8, 7, 19, 0], [19, 0, 8, -9, -2, -12, -22, 7], [j, rand01(j + 34), (0.21 + 0.67 * rand01(j * 31)) * 1.4], 8)
  const gCard = of.guarda(new THREE.BufferGeometry())
  gCard.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3))
  gCard.setAttribute('aPeixe', new THREE.Float32BufferAttribute(extra2, 3))
  gCard.setIndex(idx2)
  const cardume = junta(THREE.Mesh, gCard, chapa(VS_CARDUME, FS_CHAPA, { uCard: { value: new THREE.Vector3() } }, -8))

  const gPart = of.guarda(new THREE.BufferGeometry())
  const n = 220
  gPart.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3))
  gPart.setAttribute('aPart', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [i, rand01(i * 9 + 140), rand01(710 + i), rand01(i + 40)]).flat(), 4))
  gPart.setAttribute('aAlfa', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => 0.17 + rand01(i + 353) * 0.33), 1))
  const particulas = junta(THREE.Points, gPart, chapa(VS_PARTICULA, FS_PONTO, { uPart: { value: new THREE.Vector2() } }, -7))

  const malha = new Malha()
  peixe(malha, 0)
  const palhaco = of.peca(of.guarda(malha.geometria()))
  malha.geo.attributes.position.setUsage(THREE.DynamicDrawUsage)
  malha.geo.attributes.normal.setUsage(THREE.DynamicDrawUsage)
  cena.add(palhaco)

  return ({ T, rel: t, retrato, mx, my }) => {
    const z = e(T, 12.64, 1.31), chega = e(T, 9.28, 2.01), f = e(T, 11.86, 2.12)
    const [cx, cy] = retrato ? [540, 960] : [960, 540]
    u2.uT.value = t
    u2.uMerg.value = z
    u2.uCentro.value.set(cx, cy)
    u2.uDim.value.set(cx * 2, cy * 2)
    u2.uPx.value = medida.u * medida.dpr
    mar.material.uniforms.uTela.value.set(medida.w * medida.dpr, medida.h * medida.dpr)
    if (retrato) {
      mar.material.uniforms.uLuzes.value.set(673, 14, 559, 78)
      algas.material.uniforms.uAlga.value.set(1290, -132, 534, 693); algas.material.uniforms.uChao.value = 2025
      cardume.material.uniforms.uCard.value.set(1230, -69, 1311)
      particulas.material.uniforms.uPart.value.set(1970, 1970)
    } else {
      mar.material.uniforms.uLuzes.value.set(1170, 14, 1010, -193)
      algas.material.uniforms.uAlga.value.set(2100, -71, 830, 1180); algas.material.uniforms.uChao.value = 1220
      cardume.material.uniforms.uCard.value.set(1650, 390, 700)
      particulas.material.uniforms.uPart.value.set(1100, 1160)
    }

    malha.refazer((m) => peixe(m, t))
    const x = retrato ? -347 + 964 * fast(T, 9.08, 3.09) + 863 * f : -475 + 1829 * fast(T, 9.13, 3.35) + 780 * f
    const y = retrato ? 1025 - 66 * Math.sin(t * 2.05) - 215 * z : 536 - 75 * Math.sin(t * 2.05) - 240 * z
    por(palhaco, obj([x - cx, y - cy, 0], rot(0.16 * Math.sin(3 * t) + my * 0.1, -0.1 - 0.22 * Math.sin(t * 3.74) - mx * 0.14, -0.09 * Math.cos(t * 2.1) + 0.19 * Math.sin(t * 1.62)), 0.38 + 0.79 * chega + 1.2 * f))
  }
}

/* ───────────── Forma (forma.h) ───────────── */

const TECIDOS = [0xe0c7a7, 0x82916a, 0xaa9fc3], MADEIRA = { m: M.walnut, cor: 0x794429 }

function malhaPoltrona() {
  const m = new Malha(), o = obj()
  for (const s of [-1, 1]) for (const j of [-1, 1]) {
    const pe = sub(o, [225 * s, 262, 178 * j], rot(-1.53, 0, -0.04 * s))
    tubo(m, pe, 48, 138, MADEIRA, MADEIRA, 55, 44)
    aro(m, sub(pe, [0, 0, -68]), 45, 3, MADEIRA)
  }
  bola(m, sub(o, [0, 165, 0]), [350, 87, 302], { m: M.velvet, cor: 0x5a402c, din: 0, mist: 0.14, ao: 0.91 }, 0.7, 92, 40)
  bola(m, sub(o, [0, 81, 65], rot(-0.02, 0, 0)), [280, 108, 262], { m: M.velvet, din: 0, ao: 0.975 }, 0.64, 94, 56)
  // a concha em ferradura, que desce do encosto até a frente dos dois braços
  m.grade(o, dens(150), dens(68), { m: M.velvet, din: 0 }, (u, v, s) => {
    const a = (u - 0.5) * 4.57, aa = Math.abs(a), h = E((aa - 0.56) / 1.42), sv = v * TAU
    const ponta = Math.max(1e-8, 1 - Math.max(0, (aa - 1.93) / 0.355) ** 2) ** 0.39
    const y = -49 + 112 * h + (256 - 114 * h) * ponta * spow(Math.sin(sv), 0.83)
    const r = (94 + 5 * h) * ponta * spow(Math.cos(sv), 0.83) - 0.084 * y
    s[0] = 291 * spow(Math.sin(a), 0.95) + r * Math.sin(a); s[1] = y; s[2] = -273 * spow(Math.cos(a), 0.95) + 13 - r * Math.cos(a)
    s[6] = u; s[7] = v; s[8] = 1 + 0.6 * Math.min(0, Math.cos(sv)) * suave((y + 142) / 148)
  }, true, true)
  bola(m, sub(o, [-23, -64, -106], rot(0.18, -0.055, 0.023)), [216, 118, 94], { m: M.velvet, cor: 0xfff0d5, din: 0, mist: 0.13, ao: 0.945 }, 0.73, 102, 50)
  return m.geometria()
}

function forma({ cena, of }) {
  const sombras = [0, 1, 2, 3, 4, 5].map(() => of.luz())
  const poltrona = of.peca(of.guarda(malhaPoltrona()))
  cena.add(...sombras, poltrona)

  return ({ T, rel: t, forma: s, retrato, arrasto, mx }) => {
    const q = fast(T, 13.92, 0.86), zoom = e(T, 18, 1.04), Z = 1 + zoom * 7.5
    const [cx, cy] = retrato ? [540, 960] : [960, 540]
    const az = -0.58 + 0.9 * lin(T, 14, 4.6) + 0.19 * Math.sin(t * 2.04) + 2.5 * (1 - q) + arrasto + mx * 0.1
    const tam = (retrato ? 0.861 : 1) + 0.025 * Math.cos(t * 2) + 0.06 * Math.sin(PI * s.k)
    const xx = (retrato ? 519 : 550) - 534 * (1 - q), yy = (retrato ? 986 : 547) + 34 * (1 - q)
    const giro = rot(-0.265 + 0.064 * Math.sin(1.7 * t), az, 0)

    // as sombras ficam no chão da página, que a câmera aproxima junto (Z)
    const chao = (i, x, y, r, cor, a, sy) => acender(sombras[i], (x - cx) * Z, (y - cy) * Z, r * Z, cor, a, sy)
    chao(0, xx + 48, retrato ? 1274 : 870, 566, 0x674530, 0.43, 0.179)
    chao(1, xx + 48, retrato ? 1255 : 854, 412, 0x452d22, 0.52, 0.115)
    let i = 2
    for (const lado of [-1, 1]) for (const j of [-1, 1]) {
      const p = girar(giro, 225 * lado, 331, 178 * j), f = (tam * FOCO) / (FOCO - tam * p[2])
      chao(i++, xx + f * p[0], yy + f * p[1], 118, 0x382210, 0.84, 0.162)
    }

    pintar(poltrona, 0, tint(TECIDOS[s.de], TECIDOS[s.para], s.k))
    const bx = xx + (cx - xx) * zoom
    por(poltrona, obj([bx - cx, yy - cy + 85 * zoom, 0], rot(-0.265 + 0.064 * Math.sin(1.7 * t), az * (1 - zoom), 0), tam * (1 + 3.95 * zoom)))
  }
}

/* ───────────── Aura (aura.h) ───────────── */

function malhaFone() {
  const m = new Malha(true), o = obj()
  const ameixa = 0x70698f, lilas = 0xb2a8df, palido = 0xd2c9f2
  // duas faixas formam o arco acolchoado
  for (const j of [0, 1]) param(m, o, dens(114), dens(36), { m: j ? M.satin : M.leather, cor: j ? lilas : ameixa }, (u, v, s) => {
    const th = (u - 0.5) * (j ? 3.37 : 2.58), b = v * TAU
    const raio = 245 + (j ? 0 : -20) + spow(Math.cos(b), 0.72) * (j ? 12 : 21)
    s[0] = raio * Math.sin(th); s[1] = -87 - 1.02 * raio * Math.cos(th); s[2] = spow(Math.sin(b), 0.7) * (j ? 63 : 58) * (1 - 0.46 * (2 * u - 1) ** 4)
  })
  for (const lado of [-1, 1]) {
    const garfo = sub(o, [lado * 245, -45, 0], rot(0, 0, lado * 0.074))
    tubo(m, sub(garfo, [0, -11, 0], rot(-PI / 2, 0, 0)), 24, 129, { m: M.satin, cor: ameixa }, CROMO)
    tubo(m, sub(garfo, [0, 62, 0], rot(-PI / 2, 0, 0)), 17, 81, CROMO, CROMO)
    bola(m, sub(garfo, [0, 90, 0]), [29, 28, 26], { m: M.satin, cor: lilas })
    const concha = sub(o, [215 * lado, 144, 0], vezes(rot(0, 0, 0.124 * lado), rot(0, (lado * PI) / 2, 0)))
    // cada camada anda um tanto ao longo do eixo da concha quando o fone se abre (uF no shader)
    const quanto = lado === 1 ? 1 : 0.62
    const eixo = (c) => [concha.r[6] * c * quanto, concha.r[7] * c * quanto, concha.r[8] * c * quanto]
    const ax = (z) => sub(concha, [0, 0, z])
    bola(m, ax(-54), [118, 147, 15], { m: M.mesh, cor: 0x393451, eixo: eixo(-63) }, 0.89, 68, 30)
    aro(m, ax(-77), 109, 36, { m: M.leather, cor: 0x7a709b, eixo: eixo(-84) }, 1.23, 96, 1.12)
    aro(m, ax(-62), 142, 2, { m: M.satin, cor: 0xaba4d8, eixo: eixo(-84) }, 1.179)
    bola(m, ax(-33), [151, 175, 17], { m: M.satin, cor: lilas, eixo: eixo(-44) }, 0.84, 66, 28)
    tubo(m, ax(-22), 115, 13, CROMO, { m: M.mesh, cor: 0x403957 })
    for (let i = 0; i < 4; i++) aro(m, ax(-9 + i * 4), 96 - 14 * i, 4, { m: M.satin, cor: 0x353348 })
    bola(m, ax(-2), [50, 50, 13], CROMO)
    aro(m, ax(4), 129, 11, { m: M.satin, cor: 0x9489cb, eixo: eixo(66) }, 1.16, 96, 0.58)
    aro(m, ax(13), 135, 7, { m: M.chrome, eixo: eixo(111) }, 1.16)
    const capa = ax(21), abre = eixo(186)
    bola(m, capa, [155, 179, 57], { m: M.satin, cor: lilas, eixo: abre }, 0.765, 88, 44)
    aro(m, capa, 155, 2.8, { m: M.chrome, eixo: abre }, 1.155)
    bola(m, sub(capa, [0, 0, 48]), [124, 147, 13], { m: M.satin, cor: palido, eixo: abre }, 0.88, 80, 32)
    for (let i = -2; i <= 2; i++) bloco(m, capa, [i * 13, 0, 61], [4.6, 10 + 9 * (2 - Math.abs(i)), 2.1], 2, { m: M.satin, cor: 0x645a9c, eixo: abre }, 3)
    for (let i = 0; i < 11; i++) bola(m, sub(capa, [76 + i * 6, -141 + 5.3 * i, 21]), [2.1, 2.1, 2.1], { m: M.paint, cor: 0x514777, eixo: abre }, 1, 8, 5)
    tubo(m, sub(capa, [-118, -121, 22], rot(0, -0.69, 0)), 19, 21, { m: M.satin, cor: ameixa, eixo: abre }, { m: M.chrome, eixo: abre })
    bola(m, sub(capa, [0, -171, 1]), [33, 11, 17], { m: M.satin, cor: ameixa, eixo: abre })
  }
  return m.geometria()
}

function aura({ cena, of }) {
  const sombra = of.luz()
  const fone = of.peca(of.guarda(malhaFone()))
  cena.add(sombra, fone)

  return ({ T, rel: t, aura: s, retrato, arrasto, mx, my }) => {
    const m = 1 - fast(T, 19, 0.93), f = s.f
    acender(sombra, retrato ? 5 : 380, retrato ? 330 : 424, 369, 0x493887, 0.24, 0.132)
    fone.material.uniforms.uF.value = f
    const lugar = retrato ? [-8 - 178 * m, -12 + 18 * Math.sin(2 * t) - 121 * m, 168 * m] : [344 - 375 * m, 8 + 18 * Math.sin(2 * t) - 121 * m, 168 * m]
    por(fone, obj(lugar, rot(0.19 + 0.145 * Math.cos(t * 1.67) - my * 0.08, -0.78 + 0.279 * Math.sin(t * 2.19) + 0.55 * f + 1.3 * m + arrasto + mx * 0.12, 0.257 + 0.05 * Math.sin(t * 2.47) - 0.47 * f), (retrato ? 0.995 - 0.207 * f : 1.09 - 0.156 * f) + 2.65 * m))
  }
}

const CENAS = { soda, ocean, forma, aura }

export function criar(canvas, tipo, { leve = false } = {}) {
  DENS = leve ? 0.62 : 1
  const gl = new THREE.WebGLRenderer({ canvas, alpha: tipo !== 'ocean', antialias: true, powerPreference: 'high-performance' })
  gl.setClearColor(0x000000, 0)
  const cena = new THREE.Scene()
  const camera = new THREE.Camera() // a projeção é a do filme, feita no shader
  const esc = new THREE.Vector2(1, 1)
  const of = oficina(esc)
  const medida = { w: 1, h: 1, u: 1, dpr: 1, esc }
  const quadro = CENAS[tipo]({ cena, of, leve, medida })
  return {
    tamanho(w, h, u) {
      const dpr = Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 2)
      Object.assign(medida, { w, h, u, dpr })
      gl.setPixelRatio(dpr)
      gl.setSize(w, h, false)
      esc.set((2 * u) / w, (2 * u) / h)
    },
    quadro(est) {
      quadro(est)
      gl.render(cena, camera)
    },
    destruir() {
      for (const x of of.lixo) x.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
  }
}
