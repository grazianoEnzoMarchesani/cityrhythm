// Persone per cella, ora per ora, su tutte le ore vere del periodo (2024-06-01 → 2025-02-01, 5.904 ore).
// Stesse regole dei puntini della mappa (updateAllPresencePoints in src/map/map-layers.js), senza caso:
//   per ogni quartiere e ogni ora, v = presenze Blimp di quel giorno e di quell'ora (dato vero);
//   in casa: v × quota in casa (src/map/home-share.js, curva ISTAT), divisi fra gli edifici del quartiere
//            in proporzione ai residenti Meta (campo res; interni pubblici esclusi), come homePosition;
//   fuori casa: il resto, 3/4 ai luoghi OSM che in quell'ora attirano gente, in proporzione all'affluenza
//            (src/data/luoghi-core.js; notti senza luoghi attivi: divisione dell'ultima ora che ne aveva [S]),
//            1/4 sulle celle costruite o pavimentate (LCZ 1–10, E) del quartiere: uniforme, oppure con --sintassi
//            secondo la regola C+B (space syntax e vicinanza ai luoghi, src/data/giro-core.js).
// Valori attesi (medie), non puntini: niente identità né brulichio. Il disco di 10 m intorno ai luoghi è ignorato
// (la persona conta nella cella del luogo).
// Fuori dagli 11 quartieri Blimp non conta nessuno: quelle celle restano a zero e non sono nel file.
//
// Griglia: solo la geometria di un GeoPackage di celle da 30 m (tabella lcz_grid_30m, EPSG:3004); gli altri campi
// sono ignorati. Le classi LCZ che servono a riconoscere le strade si prendono da un GeoJSON di celle (WGS84, campo
// lcz_class o lcz_final): di partenza quello del sito, da sostituire con la v8 quando c'è (--classi).
//
// Uso (dalla radice del progetto):
//   node sound-lab/persone_per_cella.mjs <griglia.gpkg> <cartella di uscita> [--classi file.geojson]
// Uscita:
//   celle.csv           indice delle celle con gente (colonna k del file binario): fid, id, riga, colonna, centro, quartiere
//   ore.csv             indice delle ore (riga t del file binario): data e ora locali dei dati, giorno della settimana
//   fuori.f32, casa.f32 matrici Float32 little-endian [ore × celle], persone attese (NaN = ora mancante nei dati)
//   riepilogo.csv       per cella: medie, 90° percentile e massimo fuori casa, media in casa, ora di punta della settimana
//   riepilogo.gpkg      lo stesso riepilogo con la geometria (EPSG:3004), per QGIS
//   LEGGIMI.txt         cosa c'è e come si legge
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import Papa from 'papaparse';
import * as turf from '@turf/turf';
import { moduliDelSito, caricaAttrattori } from './folla_attesa.mjs';
import { preparaGiro, pesiGiro, pesiSintassi } from '../src/data/giro-core.js';

const QGIS = '/Applications/QGIS-final-3_44_5.app/Contents';
const OGR2OGR = path.join(QGIS, 'MacOS', 'ogr2ogr');
const ENV = { ...process.env, PROJ_DATA: path.join(QGIS, 'Resources', 'qgis', 'proj'), GDAL_DATA: path.join(QGIS, 'Resources', 'qgis', 'gdal') };
const STREET = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'E']); // come STREET_LCZ in map-layers.js
const QUOTA_LUOGHI = 0.75, QUOTA_GIRO = 0.25; // 30% e 10% dei presenti nella mappa: 3/4 e 1/4 di chi è fuori
const read = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

const args = process.argv.slice(2);
const iClassi = args.indexOf('--classi');
const fileClassi = iClassi >= 0 ? args.splice(iClassi, 2)[1] : new URL('../public/data/lcz_ascoli.geojson', import.meta.url).pathname;
const iCap = args.indexOf('--capienza');
const CAPIENZA = iCap >= 0;
if (CAPIENZA) args.splice(iCap, 1);
// --sintassi file.geojson [--raggio 800]: gente in giro con la regola C+B (src/data/giro-core.js), segmenti da space_syntax.mjs
const iSin = args.indexOf('--sintassi');
const fileSintassi = iSin >= 0 ? args.splice(iSin, 2)[1] : null;
const iRag = args.indexOf('--raggio');
const RAGGIO = iRag >= 0 ? args.splice(iRag, 2)[1] : '800';
const [gpkg, outDir] = args;
if (!gpkg || !outDir) {
    console.error('uso: node sound-lab/persone_per_cella.mjs <griglia.gpkg> <cartella di uscita> [--classi file.geojson]');
    process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
const t0 = Date.now();
const log = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${s}`);

// --- Griglia: solo geometria, in WGS84 ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'persone-'));
const grigliaJson = path.join(tmp, 'griglia.geojson');
execFileSync(OGR2OGR, ['-f', 'GeoJSON', '-t_srs', 'EPSG:4326', '-lco', 'COORDINATE_PRECISION=7',
    '-dialect', 'SQLite', '-sql', 'SELECT fid, id, row_index, col_index, geom FROM lcz_grid_30m', grigliaJson, gpkg], { env: ENV });
const celle = JSON.parse(fs.readFileSync(grigliaJson, 'utf8')).features.map(f => {
    const ring = f.geometry.coordinates[0];
    const [w, s, e, n] = turf.bbox(f);
    return {
        fid: f.properties.fid, id: f.properties.id, riga: f.properties.row_index, col: f.properties.col_index,
        poly: f.geometry, bbox: [w, s, e, n],
        c: [ring.slice(0, 4).reduce((a, p) => a + p[0], 0) / 4, ring.slice(0, 4).reduce((a, p) => a + p[1], 0) / 4]
    };
});
log(`griglia: ${celle.length} celle`);

// Indice spaziale semplice: secchi di 0,0005° (~40 m)
const PASSO = 0.0005, chiave = (x, y) => `${Math.floor(x / PASSO)},${Math.floor(y / PASSO)}`;
function indice(lista) {
    const m = new Map();
    lista.forEach((el, k) => {
        const [w, s, e, n] = el.bbox;
        for (let x = Math.floor(w / PASSO); x <= Math.floor(e / PASSO); x++)
            for (let y = Math.floor(s / PASSO); y <= Math.floor(n / PASSO); y++) {
                const kk = `${x},${y}`;
                if (!m.has(kk)) m.set(kk, []);
                m.get(kk).push(k);
            }
    });
    return pt => (m.get(chiave(pt[0], pt[1])) || []).find(k => turf.booleanPointInPolygon(pt, lista[k].poly)) ?? -1;
}
const cellaDi = indice(celle);

// Classi LCZ per riconoscere le strade: la cella del file delle classi che contiene il centro della cella della griglia
const classi = JSON.parse(fs.readFileSync(fileClassi, 'utf8')).features.map(f => ({
    poly: f.geometry, bbox: turf.bbox(f), cls: String(f.properties.lcz_final ?? f.properties.lcz_class ?? '')
}));
const classeDi = indice(classi);

// Peso C della space syntax per ogni cella della griglia (solo con --sintassi)
const pesoC = fileSintassi ? pesiSintassi(JSON.parse(fs.readFileSync(fileSintassi, 'utf8')).features
    .map(f => ({ a: f.geometry.coordinates[0], b: f.geometry.coordinates[1], int: f.properties[`int_${RAGGIO}`] })), cellaDi, celle.length) : null;
if (pesoC) log(`space syntax (raggio ${RAGGIO} m): ${pesoC.filter(x => x > 0).length} celle con rete pedonale`);

// --- Quartieri dal KML originale (come folla_attesa.mjs) ---
const poi = Papa.parse(read('../public/data/cityrhythm_blimp.csv'), { header: true, skipEmptyLines: true }).data;
const kml = read('../public/data/cityrhythm_blimp_areas.kml');
const quartieri = [...kml.matchAll(/<Placemark[^>]*>([\s\S]*?)<\/Placemark>/g)].map(([, pm]) => {
    const nome = pm.match(/<name>([\s\S]*?)<\/name>/)[1].trim();
    const ring = pm.match(/<coordinates>([\s\S]*?)<\/coordinates>/)[1].trim().split(/\s+/).map(c => c.split(',').slice(0, 2).map(Number));
    const poly = turf.polygon([ring]);
    return { nome, key: nome.toLowerCase(), poly, bbox: turf.bbox(poly) };
}).filter(q => poi.some(r => r.poi_name.trim().toLowerCase() === q.key));
const dentro = (pt, q) => pt[0] >= q.bbox[0] && pt[0] <= q.bbox[2] && pt[1] >= q.bbox[1] && pt[1] <= q.bbox[3] && turf.booleanPointInPolygon(pt, q.poly);

const moduli = await moduliDelSito();
const curva = JSON.parse(read('../public/data/quota_in_casa.json')).quota_in_casa;
const dayOf = r => new Date(r.date + 'T00:00:00Z').getUTCDay();

// Per ogni quartiere: celle con centro dentro, celle-strada, case pesate, luoghi
const attrattori = caricaAttrattori(moduli);
const edifici = JSON.parse(read('../public/data/mappa/gba_ascoli.geojson')).features.map(f => ({
    c: turf.centroid(f).geometry.coordinates,
    v: f.properties.pub ? 0 : f.properties.res ?? turf.area(f) * (f.properties.height > 0 ? f.properties.height : 3)
}));
const quartiereDiCella = new Int16Array(celle.length).fill(-1);
const Q = quartieri.map((q, qi) => {
    const mie = [];
    celle.forEach((cl, k) => { if (quartiereDiCella[k] < 0 && dentro(cl.c, q)) { quartiereDiCella[k] = qi; mie.push(k); } });
    let strade = mie.filter(k => { const j = classeDi(celle[k].c); return j >= 0 && STREET.has(classi[j].cls); });
    // Con la space syntax: solo celle-strada attraversate dalla rete pedonale (se nessuna, si torna a prima)
    if (pesoC && strade.some(k => pesoC[k] > 0)) strade = strade.filter(k => pesoC[k] > 0);
    // Senza celle-strada la mappa mette la gente a caso nel quartiere: uniforme su tutte le sue celle
    const giro = strade.length ? strade : mie;
    // Case: edifici del quartiere con residenti, nella cella del loro centro (come getHomesForFeature + homePosition)
    const case_ = new Map();
    let totCase = 0;
    edifici.forEach(b => {
        if (!(b.v > 0) || !dentro(b.c, q)) return;
        const k = cellaDi(b.c);
        if (k < 0) return;
        case_.set(k, (case_.get(k) || 0) + b.v);
        totCase += b.v;
    });
    // Luoghi del quartiere e loro cella
    const luoghi = attrattori.map((l, i) => i).filter(i => dentro([attrattori[i].lon, attrattori[i].lat], q))
        .map(i => ({ aff: attrattori[i].affluenza, lon: attrattori[i].lon, lat: attrattori[i].lat, k: cellaDi([attrattori[i].lon, attrattori[i].lat]) }))
        .filter(l => l.k >= 0);
    // Ora della settimana da cui prendere la divisione fra i luoghi (regola della notte, come folla_attesa.mjs)
    const oraAttiva = Array.from({ length: 168 }, (_, wh) => {
        for (let d = 0; d < 168; d++) {
            const h = (wh - d + 168) % 168;
            if (luoghi.some(l => l.aff[h] > 0)) return h;
        }
        return -1;
    });
    const righe = poi.filter(r => r.poi_name.trim().toLowerCase() === q.key);
    const residenti = moduli.casa.residentsSeenAtNight(righe, curva, dayOf);
    log(`${q.nome}: ${mie.length} celle, ${strade.length} strade, ${case_.size} celle con case, ${luoghi.length} luoghi, residenti visti ${residenti.toFixed(0)}`);
    // Pesi della gente in giro: C+B se c'è la space syntax, altrimenti uniformi come prima
    const prep = preparaGiro(giro.map(k => ({ c: celle[k].c, C: pesoC ? pesoC[k] : 1 })),
        luoghi.map(l => ({ lon: l.lon, lat: l.lat, affluenza: l.aff })));
    const pesiOra = new Map();
    const pesiGiroOra = wh => { if (!pesiOra.has(wh)) pesiOra.set(wh, pesoC ? pesiGiro(prep, wh) : new Float64Array(giro.length).fill(1 / giro.length)); return pesiOra.get(wh); };
    return { mie, giro, pesiGiroOra, case_, totCase, luoghi, oraAttiva, residenti, righe: new Map(righe.map(r => [r.date, r])) };
});

// Celle che possono avere gente (indice del file binario)
const usate = new Set();
Q.forEach(q => { q.giro.forEach(k => usate.add(k)); q.case_.forEach((_, k) => usate.add(k)); q.luoghi.forEach(l => usate.add(l.k)); });
const colonne = [...usate].sort((a, b) => a - b);
const col = new Map(colonne.map((k, i) => [k, i]));
const N = colonne.length;

// Ore: tutti i giorni del CSV, 24 ore ciascuno
const giorni = [...new Set(poi.map(r => r.date))].sort();
const ore = giorni.flatMap(g => Array.from({ length: 24 }, (_, h) => ({ g, h, js: new Date(g + 'T00:00:00Z').getUTCDay() })));
log(`${N} celle con gente possibile, ${ore.length} ore (${giorni[0]} → ${giorni.at(-1)})`);

const fuoriF = fs.openSync(path.join(outDir, 'fuori.f32'), 'w');
const casaF = fs.openSync(path.join(outDir, 'casa.f32'), 'w');
const somma = new Float64Array(N), sommaCasa = new Float64Array(N), massimo = new Float32Array(N), valide = new Float64Array(N);
const settimana = Array.from({ length: 168 }, () => new Float64Array(N)), quanteSett = new Float64Array(168);
const campione = []; // per il 90° percentile: una riga ogni 7 ore (843 righe) basta e sta in memoria
let oreMancanti = 0;
const quotaLuoghiSomma = new Float64Array(Q.length), quotaFuoriSomma = new Float64Array(Q.length);

// Per quartiere, in un'ora: chi è in casa, chi è fuori e quanta affluenza hanno i suoi luoghi
const partiOra = ({ g, h, js }, wh) => {
    let mancante = false;
    const parti = Q.map(q => {
        const r = q.righe.get(g);
        const v = r ? parseFloat(r[`presenze_${h}`]) : NaN;
        if (isNaN(v)) { mancante = true; return null; }
        if (!(v > 0)) return null;
        const quotaCasa = q.totCase > 0 ? moduli.casa.homeShareFor(q.residenti, curva, js, h, v) : 0;
        const ha = q.oraAttiva[wh];
        const attivi = ha < 0 ? [] : q.luoghi.filter(l => l.aff[ha] > 0);
        return { inCasa: v * quotaCasa, fuoriQ: v * (1 - quotaCasa), ha, attivi, C: attivi.reduce((s, l) => s + l.aff[ha], 0) };
    });
    return { parti, mancante };
};
// --capienza [S]: un luogo attira la stessa gente in tutta la città, a parità di affluenza. Persone per punto
// di affluenza k = 3/4 di chi è fuori in tutti i quartieri ÷ affluenza di tutti i luoghi, in quest'ora. Un quartiere
// con pochi luoghi non riesce a "riempirli" con 3/4 della sua gente: chi avanza va in giro per le sue strade.
// Capienza fissa [S] (2026-12-08): k non supera la sua mediana su tutte le ore. Prima, all'alba, con pochi luoghi aperti
// k schizzava in alto e un solo bar aperto alle 6-7 prendeva metà della gente fuori casa del quartiere: la capienza di
// un luogo non cresce perché gli altri sono chiusi, chi non ci sta resta per strada.
const kDellOra = (parti) => QUOTA_LUOGHI * parti.reduce((s, p) => s + (p && p.C > 0 ? p.fuoriQ : 0), 0)
    / parti.reduce((s, p) => s + (p ? p.C : 0), 0);
let kMax = Infinity;
if (CAPIENZA) {
    const ks = ore.map(o => partiOra(o, ((o.js + 6) % 7) * 24 + o.h)).filter(r => !r.mancante)
        .map(r => kDellOra(r.parti)).filter(Number.isFinite).sort((a, b) => a - b);
    kMax = ks[Math.floor(ks.length / 2)];
    log(`capienza: persone per punto di affluenza, mediana ${kMax.toFixed(3)} (tetto), massimo prima del tetto ${ks.at(-1).toFixed(3)}`);
}

ore.forEach((o, t) => {
    const wh = ((o.js + 6) % 7) * 24 + o.h; // 0 = lunedì 00:00, come la mappa
    const fuori = new Float32Array(N), casa = new Float32Array(N);
    const { parti, mancante } = partiOra(o, wh);
    const kCitta = CAPIENZA ? Math.min(kDellOra(parti), kMax) : Infinity;
    Q.forEach((q, qi) => {
        const p = parti[qi];
        if (!p) return;
        q.case_.forEach((w, k) => { casa[col.get(k)] += p.inCasa * w / q.totCase; });
        if (p.ha < 0) return; // nessun luogo in tutta la settimana: la mappa non mette nessuno fuori
        const aiLuoghi = Math.min(QUOTA_LUOGHI * p.fuoriQ, kCitta * p.C);
        p.attivi.forEach(l => { fuori[col.get(l.k)] += aiLuoghi * l.aff[p.ha] / p.C; });
        const inGiro = p.fuoriQ - aiLuoghi;
        const wg = q.pesiGiroOra(wh);
        q.giro.forEach((k, j) => { fuori[col.get(k)] += inGiro * wg[j]; });
        if (p.fuoriQ > 0) { quotaLuoghiSomma[qi] += aiLuoghi; quotaFuoriSomma[qi] += p.fuoriQ; }
    });
    if (mancante) { fuori.fill(NaN); casa.fill(NaN); oreMancanti++; }
    fs.writeSync(fuoriF, Buffer.from(fuori.buffer));
    fs.writeSync(casaF, Buffer.from(casa.buffer));
    if (mancante) return;
    quanteSett[wh]++;
    for (let i = 0; i < N; i++) {
        somma[i] += fuori[i]; sommaCasa[i] += casa[i]; valide[i]++;
        if (fuori[i] > massimo[i]) massimo[i] = fuori[i];
        settimana[wh][i] += fuori[i];
    }
    if (t % 7 === 0) campione.push(fuori);
});
fs.closeSync(fuoriF); fs.closeSync(casaF);
log(`matrici scritte (${oreMancanti} ore mancanti nei dati)${CAPIENZA ? ', con --capienza' : ''}`);
Q.forEach((q, qi) => log(`  ${quartieri[qi].nome}: ai luoghi ${(quotaLuoghiSomma[qi] / quotaFuoriSomma[qi] * 100).toFixed(0)}% di chi è fuori`));

// --- Controllo: rilegge fuori.f32 e casa.f32 e, ora per ora, confronta la somma di tutte le celle con la somma
// delle presenze Blimp degli 11 quartieri (nessuna persona persa né inventata). Il confronto è sulla città intera:
// una casa o un luogo al bordo può cadere in una cella il cui centro sta nel quartiere vicino.
{
    const fb = fs.readFileSync(path.join(outDir, 'fuori.f32')), cb = fs.readFileSync(path.join(outDir, 'casa.f32'));
    const F = new Float32Array(fb.buffer, fb.byteOffset, fb.length / 4), Cs = new Float32Array(cb.buffer, cb.byteOffset, cb.length / 4);
    const qDiCol = colonne.map(k => quartiereDiCella[k]);
    let peggiore = 0, controllate = 0, bordo = 0, totale = 0;
    ore.forEach(({ g, h }, t) => {
        let tot = 0, atteso = 0;
        for (let i = 0; i < N; i++) {
            const x = F[t * N + i] + Cs[t * N + i];
            tot += x;
            if (qDiCol[i] < 0 && Number.isFinite(x)) bordo += x;
        }
        if (!Number.isFinite(tot)) return;
        Q.forEach(q => { const v = parseFloat(q.righe.get(g)?.[`presenze_${h}`]); if (v > 0) atteso += v; });
        totale += tot;
        peggiore = Math.max(peggiore, Math.abs(tot - atteso) / Math.max(1, atteso));
        controllate++;
    });
    log(`controllo rileggendo i file: ${controllate} ore, errore relativo massimo ${(peggiore * 100).toFixed(4)}%; ` +
        `${(bordo / totale * 100).toFixed(2)}% delle persone-ora in celle col centro fuori dai quartieri (case e luoghi al bordo)`);
}

// --- Indici e riepilogo ---
const fmt = x => (Number.isFinite(x) ? +x.toFixed(4) : '');
const nomiQ = quartieri.map(q => q.nome);
fs.writeFileSync(path.join(outDir, 'celle.csv'), 'k,fid,id,riga,colonna,lon,lat,quartiere\n' + colonne.map((k, i) => {
    const c = celle[k];
    return [i, c.fid, c.id, c.riga, c.col, c.c[0].toFixed(6), c.c[1].toFixed(6), JSON.stringify(nomiQ[quartiereDiCella[k]] ?? '')].join(',');
}).join('\n') + '\n');
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
fs.writeFileSync(path.join(outDir, 'ore.csv'), 't,data,ora,giorno_settimana\n' +
    ore.map(({ g, h, js }, t) => `${t},${g},${h},${GIORNI[js]}`).join('\n') + '\n');

const p90 = new Float32Array(N);
for (let i = 0; i < N; i++) {
    const vals = campione.map(r => r[i]).sort((a, b) => a - b);
    p90[i] = vals[Math.floor(0.9 * (vals.length - 1))];
}
const NOMI_WH = wh => `${GIORNI[(Math.floor(wh / 24) + 1) % 7]} ${String(wh % 24).padStart(2, '0')}:00`;
const righeRiep = colonne.map((k, i) => {
    let best = -1, bv = -1;
    for (let wh = 0; wh < 168; wh++) {
        const m = quanteSett[wh] ? settimana[wh][i] / quanteSett[wh] : 0;
        if (m > bv) { bv = m; best = wh; }
    }
    const c = celle[k];
    return {
        k: i, fid: c.fid, id: c.id, quartiere: nomiQ[quartiereDiCella[k]] ?? '',
        fuori_media: fmt(somma[i] / valide[i]), fuori_p90: fmt(p90[i]), fuori_max: fmt(massimo[i]),
        casa_media: fmt(sommaCasa[i] / valide[i]), fuori_persone_ore: fmt(somma[i]),
        ora_punta: bv > 0 ? NOMI_WH(best) : '', ora_punta_media: fmt(bv)
    };
});
fs.writeFileSync(path.join(outDir, 'riepilogo.csv'), Papa.unparse(righeRiep) + '\n');

// riepilogo.gpkg: geometria originale (EPSG:3004) unita al riepilogo per fid
const riepJson = path.join(tmp, 'riep.geojson');
fs.writeFileSync(riepJson, JSON.stringify({
    type: 'FeatureCollection',
    features: colonne.map((k, i) => ({ type: 'Feature', properties: righeRiep[i], geometry: celle[k].poly }))
}));
const riepGpkg = path.join(outDir, 'riepilogo.gpkg');
if (fs.existsSync(riepGpkg)) fs.rmSync(riepGpkg);
execFileSync(OGR2OGR, ['-f', 'GPKG', '-s_srs', 'EPSG:4326', '-t_srs', 'EPSG:3004', '-nln', 'persone_per_cella', riepGpkg, riepJson], { env: ENV });
fs.rmSync(tmp, { recursive: true, force: true });

fs.writeFileSync(path.join(outDir, 'LEGGIMI.txt'), `Persone per cella, ora per ora — CityRhythm (sound-lab/persone_per_cella.mjs)
Generato il ${new Date().toISOString().slice(0, 10)} da:
  griglia: ${gpkg} (solo geometria)
  classi LCZ per le strade: ${fileClassi}
Periodo: ${giorni[0]} → ${giorni.at(-1)}, ${ore.length} ore (${oreMancanti} mancanti nei dati Blimp: righe NaN).
Celle con gente possibile: ${N} (fuori dagli 11 quartieri Blimp non conta nessuno).

fuori.f32 / casa.f32: Float32 little-endian, ${ore.length} righe (ore, vedi ore.csv) × ${N} colonne (celle, vedi celle.csv).
  Valore = persone attese nella cella in quell'ora, sulla scala del dato Blimp (un campione della gente vera, non il totale).
  fuori = fuori casa (ai luoghi OSM o in giro per strade e piazze); casa = in casa (edifici con residenti Meta).
  Python:  import numpy as np; F = np.fromfile('fuori.f32', dtype='<f4').reshape(${ore.length}, ${N})
  R:       F <- matrix(readBin('fuori.f32', 'numeric', n=${ore.length}*${N}, size=4, endian='little'), nrow=${ore.length}, byrow=TRUE)

riepilogo.csv / riepilogo.gpkg (EPSG:3004, layer persone_per_cella), per cella:
  fuori_media, fuori_p90 (su un'ora ogni 7), fuori_max, casa_media, fuori_persone_ore (somma su tutte le ore valide),
  ora_punta = ora della settimana tipo con più gente fuori, ora_punta_media = persone medie in quell'ora.

${pesoC ? `CON --sintassi (raggio ${RAGGIO} m): gente in giro con la regola C+B di src/data/giro-core.js: peso della cella = integrazione angolare × metri di rete pedonale (Hillier, movimento naturale) × (1 + 0,5 × vicinanza ai luoghi aperti). [F] principio, [S] parametri.\n` : ''}${CAPIENZA ? 'CON --capienza: un luogo attira la stessa gente in tutta la città a parità di affluenza, al massimo quanta ne attira in un’ora tipica (tetto = mediana delle ore); chi avanza va in giro per le strade. Le stazioni non sono luoghi di sosta (src/data/luoghi-core.js). [S]\n' : ''}Regole (come i puntini della mappa, senza caso): per quartiere e ora, presenze Blimp v; in casa v × quota ISTAT
(regola "prudente", src/map/home-share.js) divisi fra gli edifici in proporzione ai residenti Meta; il resto
3/4 ai luoghi OSM aperti in proporzione all'affluenza (diari ISTAT), 1/4 sulle celle costruite o
pavimentate (LCZ 1-10, E). [S] scelte nostre: 3/4 e 1/4, regola della notte, disco di 10 m ignorato.
`);
log(`fatto: ${outDir}`);
process.exit(0);
