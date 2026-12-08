// Space syntax della rete pedonale di Ascoli: integrazione angolare dei segmenti con raggio metrico.
// [F] Principio del "movimento naturale": la gente in giro si distribuisce sulle strade secondo la loro posizione
//     nella rete (integrazione), più che per le singole attrazioni (B. Hillier, Space is the Machine, 1996,
//     ed. elettronica 2007, cap. 4, pp. 119-125: a Barnsbury R² = 0,73 fra pedoni e integrazione a raggio 3).
// [F] Analisi per segmenti con peso angolare (prefazione all'ed. 2007, p. vi: Hillier & Iida 2005, Depthmap).
// [F] La rete va analizzata più grande della zona di studio, per evitare l'effetto bordo (ivi, p. 120).
// Scelte nostre [S]:
//   - rete: strade OSM percorribili a piedi (escluse autostrade, superstrade, accesso privato o vietato ai pedoni);
//     le piazze mappate come aree (highway=pedestrian, place=square) diventano attraversamenti in linea retta fra i
//     punti della rete sul loro bordo (lo spazio convesso si attraversa, ivi pp. 114-116);
//   - costo di una svolta = angolo / 90° (90° = 1, inversione = 2); raggio = distanza a piedi lungo il percorso
//     (400 e 800 m; per i pedoni Hillier usa una scala locale, raggio 3 nelle mappe assiali);
//   - pesi per lunghezza: N = metri di rete raggiunti, TD = Σ metri × profondità angolare; integrazione = N² / TD
//     (più alta = più facile da raggiungere con poche svolte). Il peso per lunghezza evita che una strada curva,
//     disegnata con tanti punti, conti più di una dritta.
// Fonte dei dati: OpenStreetMap (ODbL 1.0), estratto Geofabrik centro-latest.osm.pbf.
//
// Uso (dalla radice): node sound-lab/space_syntax.mjs <rete.geojson> <aree_pedonali.geojson> <uscita.geojson>
//   rete e aree da ogr2ogr (layer lines e multipolygons del pbf), vedi second-brain/strumenti.md.
import fs from 'fs';

const [fileRete, fileAree, fileUscita] = process.argv.slice(2);
const RAGGI = [400, 800];                       // [S] metri
const ESCLUSE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'construction', 'proposed', 'raceway', 'services', 'bus_guideway', 'platform']);
// Origini: solo i segmenti intorno ai quartieri (la rete intera resta nel grafo, così il bordo non pesa)
const ORIGINI = [13.540, 42.836, 13.618, 42.876];  // ovest, sud, est, nord: rettangolo dei quartieri + ~1 km
const LAT0 = 42.85, MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MY = 110570;
const t0 = Date.now(), log = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${s}`);

const tag = (ot, k) => { const m = (ot || '').match(new RegExp(`"${k.replace(':', '\\:')}"=>"([^"]*)"`)); return m ? m[1] : null; };
function percorribile(hw, ot) {
    if (ESCLUSE.has(hw)) return false;
    const foot = tag(ot, 'foot'), access = tag(ot, 'access');
    if (foot === 'no') return false;
    if ((access === 'private' || access === 'no') && !['yes', 'designated', 'permissive'].includes(foot)) return false;
    return true;
}

// --- Nodi e segmenti (un segmento = tratto dritto fra due punti consecutivi di una via) ---
const nodi = new Map(); const nx = [], ny = [], lonlat = [];
function nodo(c) {
    const k = c[0].toFixed(7) + ',' + c[1].toFixed(7);
    let i = nodi.get(k);
    if (i === undefined) { i = nx.length; nodi.set(k, i); nx.push(c[0] * MX); ny.push(c[1] * MY); lonlat.push(c); }
    return i;
}
const segA = [], segB = [], segTipo = [];
const aggiungi = (a, b, tipo) => { if (a !== b) { segA.push(a); segB.push(b); segTipo.push(tipo); } };
for (const f of JSON.parse(fs.readFileSync(fileRete, 'utf8')).features) {
    const { highway, other_tags } = f.properties;
    if (!percorribile(highway, other_tags)) continue;
    const linee = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const l of linee) for (let i = 1; i < l.length; i++) aggiungi(nodo(l[i - 1]), nodo(l[i]), highway);
}
const nStrade = segA.length;

// --- Piazze: attraversamenti fra i punti della rete sul bordo (o dentro) ---
function dentroPoly(x, y, anelli) { // anelli in metri; pari-dispari su tutti gli anelli
    let ins = false;
    for (const r of anelli) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
}
function distBordo(x, y, anelli) {
    let d = Infinity;
    for (const r of anelli) for (let i = 1; i < r.length; i++) {
        const [x1, y1] = r[i - 1], [x2, y2] = r[i], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
        const t = L ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)) : 0;
        d = Math.min(d, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
    }
    return d;
}
let piazze = 0, attraversamenti = 0;
for (const f of JSON.parse(fs.readFileSync(fileAree, 'utf8')).features) {
    const ot = f.properties.other_tags;
    if (tag(ot, 'access') === 'private') continue;
    const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const p of polys) {
        const anelli = p.map(r => r.map(c => [c[0] * MX, c[1] * MY]));
        const xs = anelli[0].map(c => c[0]), ys = anelli[0].map(c => c[1]);
        const [x0, x1, y0, y1] = [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...ys) - 2, Math.max(...ys) + 2];
        const sul = [];
        for (let i = 0; i < nx.length; i++)
            if (nx[i] >= x0 && nx[i] <= x1 && ny[i] >= y0 && ny[i] <= y1 && (distBordo(nx[i], ny[i], anelli) <= 1.5 || dentroPoly(nx[i], ny[i], anelli))) sul.push(i);
        if (sul.length < 2) continue;
        piazze++;
        for (let a = 0; a < sul.length; a++) for (let b = a + 1; b < sul.length; b++) {
            const i = sul[a], j = sul[b];
            // dentro la piazza: punto medio e quarti dentro (o sul bordo)
            const ok = [0.25, 0.5, 0.75].every(t => { const x = nx[i] + t * (nx[j] - nx[i]), y = ny[i] + t * (ny[j] - ny[i]); return dentroPoly(x, y, anelli) || distBordo(x, y, anelli) <= 1; });
            if (ok) { aggiungi(i, j, 'piazza'); attraversamenti++; }
        }
    }
}
const S = segA.length;
const len = new Float64Array(S), hx = new Float64Array(S), hy = new Float64Array(S);
for (let s = 0; s < S; s++) {
    const dx = nx[segB[s]] - nx[segA[s]], dy = ny[segB[s]] - ny[segA[s]];
    len[s] = Math.hypot(dx, dy); hx[s] = dx / len[s]; hy[s] = dy / len[s];
}
const adiac = Array.from({ length: nx.length }, () => []);
for (let s = 0; s < S; s++) { adiac[segA[s]].push(s); adiac[segB[s]].push(s); }
log(`rete: ${nStrade} segmenti di strada, ${piazze} piazze con ${attraversamenti} attraversamenti, ${nx.length} nodi, ${(len.reduce((a, b) => a + b, 0) / 1000).toFixed(0)} km`);

// --- Heap minimo su (costo, stato) ---
class Heap {
    constructor() { this.c = []; this.v = []; }
    push(c, v) { const C = this.c, V = this.v; let i = C.length; C.push(c); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (C[p] <= c) break; C[i] = C[p]; V[i] = V[p]; i = p; } C[i] = c; V[i] = v; }
    pop() { const C = this.c, V = this.v, top = V[0], last = C.length - 1, lc = C[last], lv = V[last]; C.pop(); V.pop();
        if (last > 0) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= last) break; if (k + 1 < last && C[k + 1] < C[k]) k++; if (C[k] >= lc) break; C[i] = C[k]; V[i] = V[k]; i = k; } C[i] = lc; V[i] = lv; }
        return top; }
    get size() { return this.c.length; }
}

// Stato = 2*s + verso (0: si esce da B, 1: si esce da A). Costo = profondità angolare; si scarta oltre il raggio metrico.
const best = new Float64Array(2 * S).fill(Infinity), metri = new Float64Array(2 * S), toccati = [];
const depthSeg = new Float64Array(S).fill(Infinity), segToccati = [];
function analizza(o, R) {
    const h = new Heap();
    for (const dir of [0, 1]) { const st = 2 * o + dir; best[st] = 0; metri[st] = len[o] / 2; toccati.push(st); h.push(0, st); }
    depthSeg[o] = 0; segToccati.push(o);
    while (h.size) {
        const c0 = h.c[0], st = h.pop();
        if (c0 > best[st]) continue;
        const s = st >> 1, dir = st & 1, n = dir === 0 ? segB[s] : segA[s];
        const ux = dir === 0 ? hx[s] : -hx[s], uy = dir === 0 ? hy[s] : -hy[s];
        for (const v of adiac[n]) {
            if (v === s) continue;
            const vdir = segA[v] === n ? 0 : 1; // si entra da n, si esce dall'altro capo
            const vx = vdir === 0 ? hx[v] : -hx[v], vy = vdir === 0 ? hy[v] : -hy[v];
            const ang = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))) * 180 / Math.PI;
            const costo = c0 + ang / 90;
            const mMezzo = metri[st] + len[v] / 2;
            if (mMezzo > R) continue;
            if (costo < depthSeg[v]) { if (depthSeg[v] === Infinity) segToccati.push(v); depthSeg[v] = costo; }
            const sv = 2 * v + vdir;
            if (costo < best[sv]) { if (best[sv] === Infinity) toccati.push(sv); best[sv] = costo; metri[sv] = metri[st] + len[v]; h.push(costo, sv); }
        }
    }
    let N = 0, TD = 0;
    for (const v of segToccati) { if (v !== o) { N += len[v]; TD += len[v] * depthSeg[v]; } depthSeg[v] = Infinity; }
    for (const st of toccati) best[st] = Infinity;
    toccati.length = 0; segToccati.length = 0;
    return TD > 0 ? N * N / TD : 0;
}

const origini = [];
for (let s = 0; s < S; s++) {
    const lo = (lonlat[segA[s]][0] + lonlat[segB[s]][0]) / 2, la = (lonlat[segA[s]][1] + lonlat[segB[s]][1]) / 2;
    if (lo >= ORIGINI[0] && lo <= ORIGINI[2] && la >= ORIGINI[1] && la <= ORIGINI[3]) origini.push(s);
}
log(`${origini.length} segmenti di origine`);
const integ = Object.fromEntries(RAGGI.map(R => [R, new Float64Array(S)]));
for (const R of RAGGI) {
    origini.forEach((o, i) => {
        integ[R][o] = analizza(o, R);
        if (i % 20000 === 0 && i) log(`  raggio ${R} m: ${i}/${origini.length}`);
    });
    log(`raggio ${R} m fatto`);
}

const out = { type: 'FeatureCollection', name: 'space_syntax_ascoli',
    fonte: 'OpenStreetMap (ODbL 1.0), estratto Geofabrik centro-latest.osm.pbf; sound-lab/space_syntax.mjs',
    features: origini.map(s => ({ type: 'Feature',
        properties: { tipo: segTipo[s], m: +len[s].toFixed(2), ...Object.fromEntries(RAGGI.map(R => [`int_${R}`, +integ[R][s].toFixed(3)])) },
        geometry: { type: 'LineString', coordinates: [lonlat[segA[s]], lonlat[segB[s]]] } })) };
fs.writeFileSync(fileUscita, JSON.stringify(out));
log(`scritto ${fileUscita} (${origini.length} segmenti)`);
