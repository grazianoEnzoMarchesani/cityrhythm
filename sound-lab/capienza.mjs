// Tetto della capienza dei luoghi (kMax, src/data/capienza-core.js), calcolato una volta su tutte le ore vere del
// periodo (2024-06-01 → 2025-02-01) e scritto in public/data/capienza.json. Lo leggono la mappa, folla_attesa.mjs e
// persone_per_cella.mjs: il tetto è la capienza di un luogo, non cambia col periodo scelto nella timeline.
// Per ogni ora vera: per quartiere v = presenze Blimp, fuori casa = v × (1 − quota in casa, src/map/home-share.js),
// C = affluenza dei luoghi OSM del quartiere aperti in quell'ora (src/data/luoghi-core.js; stazioni escluse). I
// quartieri senza luoghi attivi (regola della notte) non contano. k = 3/4 × Σ fuori ÷ Σ C; kMax = mediana [S].
// Uso (dalla radice del progetto): node sound-lab/capienza.mjs
import fs from 'fs';
import Papa from 'papaparse';
import * as turf from '@turf/turf';
import { moduliDelSito, caricaAttrattori } from './folla_attesa.mjs';
import { kDellOra, mediana } from '../src/data/capienza-core.js';

const read = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const moduli = await moduliDelSito();
const curva = JSON.parse(read('../public/data/quota_in_casa.json')).quota_in_casa;
const poi = Papa.parse(read('../public/data/cityrhythm_blimp.csv'), { header: true, skipEmptyLines: true }).data;
const dayOf = r => new Date(r.date + 'T00:00:00Z').getUTCDay();
const attrattori = caricaAttrattori(moduli);

// Quartieri dal KML originale; luoghi di ogni quartiere col punto nel poligono (come getLuoghiForFeature nella mappa)
const kml = read('../public/data/cityrhythm_blimp_areas.kml');
const Q = [...kml.matchAll(/<Placemark[^>]*>([\s\S]*?)<\/Placemark>/g)].map(([, pm]) => {
    const nome = pm.match(/<name>([\s\S]*?)<\/name>/)[1].trim();
    const ring = pm.match(/<coordinates>([\s\S]*?)<\/coordinates>/)[1].trim().split(/\s+/).map(c => c.split(',').slice(0, 2).map(Number));
    return { nome, key: nome.toLowerCase(), poly: turf.polygon([ring]) };
}).filter(q => poi.some(r => r.poi_name.trim().toLowerCase() === q.key)).map(q => {
    const righe = poi.filter(r => r.poi_name.trim().toLowerCase() === q.key);
    return {
        ...q,
        luoghi: attrattori.filter(l => turf.booleanPointInPolygon([l.lon, l.lat], q.poly)),
        residenti: moduli.casa.residentsSeenAtNight(righe, curva, dayOf),
        righe: new Map(righe.map(r => [r.date, r]))
    };
});

const giorni = [...new Set(poi.map(r => r.date))].sort();
const ks = [];
let mancanti = 0;
giorni.forEach(g => {
    const js = new Date(g + 'T00:00:00Z').getUTCDay();
    for (let h = 0; h < 24; h++) {
        const wh = ((js + 6) % 7) * 24 + h; // 0 = lunedì 00:00, come la mappa
        let mancante = false;
        const parti = Q.map(q => {
            const r = q.righe.get(g);
            const v = r ? parseFloat(r[`presenze_${h}`]) : NaN;
            if (isNaN(v)) { mancante = true; return null; }
            if (!(v > 0)) return null;
            const C = q.luoghi.reduce((s, l) => s + (l.affluenza[wh] > 0 ? l.affluenza[wh] : 0), 0);
            return { fuori: v * (1 - moduli.casa.homeShareFor(q.residenti, curva, js, h, v)), C };
        });
        if (mancante) { mancanti++; continue; }
        const k = kDellOra(parti);
        if (Number.isFinite(k)) ks.push(k);
    }
});
const kMax = mediana(ks);
const ordinati = [...ks].sort((a, b) => a - b);
const pct = p => ordinati[Math.floor(p * (ordinati.length - 1))];
const out = {
    k_max: Number(kMax.toFixed(4)),
    marcatura: '[S]',
    unita: 'persone fuori casa (scala delle presenze Blimp) ai luoghi per punto di affluenza (0–100, src/data/luoghi-core.js)',
    regola: 'k = 3/4 × gente fuori casa di tutti i quartieri ÷ affluenza di tutti i luoghi aperti; tetto = mediana di k sulle ore vere; quartieri senza luoghi attivi esclusi (src/data/capienza-core.js)',
    ore_usate: ks.length,
    ore_mancanti: mancanti,
    periodo: `${giorni[0]} → ${giorni.at(-1)}`,
    k_10_50_90_max: [pct(0.1), pct(0.5), pct(0.9), ordinati.at(-1)].map(x => Number(x.toFixed(3))),
    script: 'sound-lab/capienza.mjs',
    calcolato: new Date().toISOString().slice(0, 10)
};
fs.writeFileSync(new URL('../public/data/capienza.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log(out);
