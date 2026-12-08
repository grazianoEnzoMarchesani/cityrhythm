// Capienza dei luoghi (2026-12-08): quanta gente può andare ai luoghi aperti in un'ora.
// Modulo puro (niente DOM né import.meta.env): lo usano la mappa (src/map/map-layers.js), gli script di sound-lab
// (folla_attesa.mjs, persone_per_cella.mjs) e sound-lab/capienza.mjs, che calcola il tetto e lo scrive in
// public/data/capienza.json. Così sito e paper usano la stessa regola.
//
// Regola [S]:
//   k dell'ora = QUOTA_LUOGHI × gente fuori casa di tutti i quartieri ÷ affluenza di tutti i luoghi aperti della città
//               (persone per punto di affluenza: un luogo attira la stessa gente in tutta la città, a parità di affluenza);
//   k usato   = min(k dell'ora, kMax), kMax = mediana di k su tutte le ore vere del periodo (capienza.json);
//   ogni quartiere manda ai luoghi al massimo k × affluenza dei suoi luoghi aperti; chi avanza va in giro per le
//   strade (regola C+B, src/data/giro-core.js).
// Perché: all'alba, con pochi luoghi aperti, il 30% dei presenti del quartiere finiva su uno o due luoghi. La capienza
// di un luogo non cresce perché gli altri sono chiusi: chi non ci sta resta per strada.
// Notte [S]: un quartiere senza luoghi attivi in quest'ora (regola della notte: divisione dell'ultima ora) non entra nel
// calcolo di k e non ha tetto. Quella divisione è un ricordo dell'ora prima, non gente attirata, e quasi tutti sono a casa.

export const QUOTA_LUOGHI = 0.75; // [S] 30% dei presenti nella mappa = 3/4 di chi è fuori casa; il resto (10%, 1/4) in giro

/**
 * k dell'ora su tutta la città, senza tetto.
 * @param {Array<{fuori: number, C: number}|null>} parti  per quartiere: gente fuori casa e affluenza dei luoghi aperti
 *   in quest'ora (C = 0 o null per i quartieri senza luoghi attivi, regola della notte compresa)
 * @returns {number} persone per punto di affluenza (Infinity se nessun luogo è aperto in città)
 */
export function kDellOra(parti) {
    let F = 0, C = 0;
    for (const p of parti) if (p && p.C > 0 && p.fuori > 0) { F += p.fuori; C += p.C; }
    return C > 0 ? QUOTA_LUOGHI * F / C : Infinity;
}

/** k usato in quest'ora: quello dell'ora, ma mai sopra il tetto. */
export const kConTetto = (parti, kMax) => Math.min(kDellOra(parti), kMax > 0 ? kMax : Infinity);

/**
 * Quota riempita r ∈ [0, 1]: quanto il quartiere manda davvero ai luoghi ÷ quanto manderebbe senza tetto.
 * r non ha unità: vale per le persone dello script (3/4 di chi è fuori) e per i puntini della mappa (30% dei presenti).
 */
export function quotaRiempita(p, k) {
    if (!p || !(p.C > 0) || !(p.fuori > 0) || !Number.isFinite(k)) return 1;
    return Math.min(1, k * p.C / (QUOTA_LUOGHI * p.fuori));
}

/** Mediana (il tetto kMax si calcola così sulle ore). */
export function mediana(valori) {
    const v = valori.filter(Number.isFinite).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : Infinity;
}
