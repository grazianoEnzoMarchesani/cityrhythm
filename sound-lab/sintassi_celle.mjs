// Peso C della space syntax per le celle del sito (regola C+B della gente in giro, src/data/giro-core.js).
// Legge i segmenti di space_syntax.mjs e le celle di public/data/lcz_ascoli.geojson; scrive
// public/data/strade_sintassi.json = { celle: { id: C } } solo per le celle con rete pedonale.
// Uso (dalla radice): node sound-lab/sintassi_celle.mjs <space_syntax.geojson> [raggio, 800 di partenza]
import fs from 'fs';
import * as turf from '@turf/turf';
import { pesiSintassi } from '../src/data/giro-core.js';

const [fileSeg, raggio = '800'] = process.argv.slice(2);
const campo = `int_${raggio}`;
const segJson = JSON.parse(fs.readFileSync(fileSeg, 'utf8'));
const segmenti = segJson.features.map(f => ({ a: f.geometry.coordinates[0], b: f.geometry.coordinates[1], int: f.properties[campo] }));
const lcz = JSON.parse(fs.readFileSync(new URL('../public/data/lcz_ascoli.geojson', import.meta.url), 'utf8')).features;

const PASSO = 0.0005, secchi = new Map();
lcz.forEach((f, k) => {
    const [w, s, e, n] = turf.bbox(f);
    for (let x = Math.floor(w / PASSO); x <= Math.floor(e / PASSO); x++)
        for (let y = Math.floor(s / PASSO); y <= Math.floor(n / PASSO); y++) {
            const kk = `${x},${y}`;
            if (!secchi.has(kk)) secchi.set(kk, []);
            secchi.get(kk).push(k);
        }
});
const cellaDi = pt => (secchi.get(`${Math.floor(pt[0] / PASSO)},${Math.floor(pt[1] / PASSO)}`) || [])
    .find(k => turf.booleanPointInPolygon(pt, lcz[k])) ?? -1;
const C = pesiSintassi(segmenti, cellaDi, lcz.length);
const celle = {};
lcz.forEach((f, k) => { if (C[k] > 0) celle[f.properties.id] = Math.round(C[k]); });
const out = {
    descrizione: 'Peso C della gente in giro per cella: somma di integrazione angolare × metri di rete pedonale nella cella (src/data/giro-core.js).',
    fonte: segJson.fonte, licenza: 'ODbL 1.0, © OpenStreetMap contributors', raggio_m: Number(raggio),
    generato: new Date().toISOString().slice(0, 10), celle
};
const uscita = new URL('../public/data/strade_sintassi.json', import.meta.url);
fs.writeFileSync(uscita, JSON.stringify(out));
console.log(`${Object.keys(celle).length} celle su ${lcz.length} con rete pedonale -> public/data/strade_sintassi.json (${(fs.statSync(uscita).size / 1024).toFixed(0)} kB)`);
