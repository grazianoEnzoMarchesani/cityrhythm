// Gente "in giro": come si divide fra le celle di strada di un quartiere (regola C+B, 2026-12-08).
// Modulo puro (niente DOM né import.meta.env): lo usano la mappa (src/map/map-layers.js) e gli script di
// sound-lab (folla_attesa.mjs, persone_per_cella.mjs), così le copie della regola non divergono.
//
// C [F] principio del "movimento naturale" (B. Hillier, Space is the Machine, 1996/2007, cap. 4): la gente in giro
//   segue la posizione delle strade nella rete. Peso fisso di ogni cella = Σ (integrazione angolare × metri di rete
//   pedonale dentro la cella), da sound-lab/space_syntax.mjs (OpenStreetMap, ODbL). Più strada e più integrata =
//   più gente. Proporzionalità senza intercetta: [S].
// B [S] spinta leggera, che cambia con l'ora, verso i luoghi aperti vicini: "una volta vicini, nelle strade
//   adiacenti, diventa un forte attrattore" (Hillier, p. 130). Va tenuta leggera perché i negozi stanno già sulle
//   strade integrate (ivi, p. 125): C e B misurano in parte la stessa cosa.
//   peso(cella, ora) = C × (1 + BETA × A / A_max), A = Σ affluenza(ora) × exp(−d / LAMBDA) dei luoghi del quartiere
//   entro 3·LAMBDA, A_max = massimo di A fra le celle del quartiere in quell'ora.
export const BETA = 0.5;      // [S] al massimo +50% vicino ai luoghi più vivi
export const LAMBDA_M = 100;  // [S] ~un isolato: la spinta si dimezza in circa 70 m
// Tetto per cella [S] (2026-12-08): nessuna cella pesa più del 95° percentile dei pesi C del suo quartiere. Le celle
// con la rete fitta (piazze, incroci: tanti metri di segmenti) prendevano fino a 20 volte la loro parte e all'alba,
// con la capienza, la gente in giro si ammucchiava su tre celle di una sola strada.
export const C_PERCENTILE_TETTO = 0.95;
const LAT0 = 42.85, MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MY = 110570;

/**
 * Prepara il calcolo per un quartiere.
 * @param {Array<{c: [number, number], C: number}>} celle  celle di strada del quartiere (centro lon/lat, peso C)
 * @param {Array<{lon: number, lat: number, affluenza: ArrayLike<number>}>} luoghi  luoghi del quartiere
 */
export function preparaGiro(celle, luoghi) {
    const vicini = celle.map(cl => {
        const out = [];
        luoghi.forEach((l, i) => {
            const d = Math.hypot((l.lon - cl.c[0]) * MX, (l.lat - cl.c[1]) * MY);
            if (d <= 3 * LAMBDA_M) out.push([i, Math.exp(-d / LAMBDA_M)]);
        });
        return out;
    });
    const pos = celle.map(c => (c.C > 0 ? c.C : 0));
    const ord = pos.filter(x => x > 0).sort((a, b) => a - b);
    const tetto = ord.length ? ord[Math.floor(C_PERCENTILE_TETTO * (ord.length - 1))] : 0;
    const Cpeso = pos.map(x => Math.min(x, tetto));
    const totC = Cpeso.reduce((s, x) => s + x, 0);
    return { celle, Cpeso, luoghi, vicini, uniforme: !(totC > 0) };
}

/**
 * Pesi della gente in giro per un'ora della settimana tipo (0 = lunedì 00:00), normalizzati a somma 1.
 * Senza pesi C (rete assente) si torna alla divisione uniforme di prima.
 * @returns {Float64Array}
 */
export function pesiGiro(prep, ora) {
    const n = prep.celle.length, w = new Float64Array(n);
    if (!n) return w;
    if (prep.uniforme) { w.fill(1 / n); return w; }
    const A = new Float64Array(n);
    let Amax = 0;
    for (let k = 0; k < n; k++) {
        let a = 0;
        for (const [i, e] of prep.vicini[k]) a += (prep.luoghi[i].affluenza[ora] || 0) * e;
        A[k] = a;
        if (a > Amax) Amax = a;
    }
    let tot = 0;
    for (let k = 0; k < n; k++) {
        const C = prep.Cpeso[k];
        w[k] = C * (1 + (Amax > 0 ? BETA * A[k] / Amax : 0));
        tot += w[k];
    }
    for (let k = 0; k < n; k++) w[k] /= tot;
    return w;
}

/**
 * Peso C di ogni cella: Σ integrazione × metri di segmento dentro la cella. I segmenti si campionano ogni PASSO metri.
 * @param {Array<{a: [number, number], b: [number, number], int: number}>} segmenti  estremi lon/lat e integrazione
 * @param {(pt: [number, number]) => number} cellaDi  indice della cella che contiene il punto, −1 se nessuna
 * @param {number} nCelle
 */
export function pesiSintassi(segmenti, cellaDi, nCelle, PASSO = 2) {
    const C = new Float64Array(nCelle);
    for (const s of segmenti) {
        const L = Math.hypot((s.b[0] - s.a[0]) * MX, (s.b[1] - s.a[1]) * MY);
        const k = Math.max(1, Math.ceil(L / PASSO));
        for (let j = 0; j < k; j++) {
            const t = (j + 0.5) / k, pt = [s.a[0] + t * (s.b[0] - s.a[0]), s.a[1] + t * (s.b[1] - s.a[1])];
            const c = cellaDi(pt);
            if (c >= 0) C[c] += s.int * L / k;
        }
    }
    return C;
}
