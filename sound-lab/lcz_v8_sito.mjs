// Celle LCZ del sito dalla v8 (LCZ Ascoli v8 dell'autore: EUBUCCO + OpenJev + ESA + TCD, griglia FETCH nuova da 30 m).
// Sostituisce estrai_lcz.py (v1, da `Lcz_neurali 2`) per public/data/lcz_ascoli.geojson.
//
// Ingresso: lcz_ascoli_v8.gpkg (tabella lcz_grid_30m, EPSG:3004), già ritagliato sull'area dei quartieri.
// Si tengono le celle col centro dentro il Comune (regola: solo Ascoli). Nessun raggruppamento.
// Campi del sito, con lo stesso nome di prima perché bussola, mappe e scheda della cella non cambino:
//   lcz_class       <- lcz_final (classe finale della v8)                         [F] metodo dell'autore
//   lcz_p, lcz_incerto <- probabilità della classe e "SI" se P < 0,9               (nuovi)
//   svf_mean, aspect_ratio, building_frac, impervious_frac, pervious_frac, z_h, terrain_rough, admittance, anthro_heat
//                   <- morfologia_eubucco_per_cella.csv (accanto al gpkg): lo stesso vettore con cui la v8 ha classificato
//                      (pipeline_v8.py, load_all); edificato + impermeabile + permeabile = 100 in ogni cella.
//                      Valore mancante -> colonna FETCH del gpkg, come fa la v8.
//   albedo, z0_value, industry_heat <- FETCH (griglia v8), come nella v8
//   lcz_vulnerability <- dalla classe: tabella del rischio di surriscaldamento dell'autore (= quella delle celle FETCH di prima)
//   quartiere, quartiere_dist_m <- quartiere KML che contiene il centro, altrimenti il più vicino (come estrai_lcz.py)
// Le celle cambiano posto e numero (id): dopo questo vanno rilanciati sintassi_celle.mjs, pick_giorni.mjs
// e persone_per_cella.mjs.
//
// Uso (dalla radice): node sound-lab/lcz_v8_sito.mjs <lcz_ascoli_v8.gpkg> [uscita, public/data/lcz_ascoli.geojson]
// Serve QGIS (ogr2ogr e proj.db del pacchetto).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import * as turf from '@turf/turf';

const QGIS = '/Applications/QGIS-final-3_44_5.app/Contents';
const ENV = { ...process.env, PROJ_DATA: `${QGIS}/Resources/qgis/proj`, GDAL_DATA: `${QGIS}/Resources/qgis/gdal` };
const [gpkg, uscita = new URL('../public/data/lcz_ascoli.geojson', import.meta.url).pathname] = process.argv.slice(2);
if (!gpkg) { console.error('uso: node sound-lab/lcz_v8_sito.mjs <lcz_ascoli_v8.gpkg> [uscita]'); process.exit(1); }

// Rischio isola di calore per classe: la tabella che le celle FETCH di prima avevano in lcz_vulnerability.
const RISCHIO = {
    1: 'High', 2: 'Very High', 3: 'Very High', 4: 'Medium', 5: 'Medium', 6: 'Medium-Low', 7: 'High', 8: 'High',
    9: 'Low', 10: 'Very High', A: 'Very Low', B: 'Low', C: 'Low', D: 'Very Low', E: 'Low-Medium', F: 'Very Low', G: 'Very Low'
};

const sql = `SELECT id, lcz_final AS lcz_class, round(lcz_p, 3) AS lcz_p, lcz_incerto,
  round(coalesce(svf, svf_mean), 3) AS svf_mean, round(edifici_pct, 1) AS building_frac,
  round(impervious_frac, 1) AS impervious_frac, round(pervious_frac, 1) AS pervious_frac,
  round(aspect_ratio, 2) AS aspect_ratio, round(altezza_m, 2) AS z_h, CAST(rugosita AS INTEGER) AS terrain_rough,
  round(admittance, 1) AS admittance, round(albedo, 3) AS albedo, round(anthro_heat, 2) AS anthro_heat,
  z0_value, industry_heat, geom FROM lcz_grid_30m`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lcz-v8-'));
const grezzo = path.join(tmp, 'lcz.geojson');
execFileSync(`${QGIS}/MacOS/ogr2ogr`, ['-f', 'GeoJSON', '-t_srs', 'EPSG:4326', '-dialect', 'SQLite', '-sql', sql,
    '-lco', 'RFC7946=YES', '-lco', 'COORDINATE_PRECISION=6', '-nln', 'lcz_ascoli', grezzo, gpkg], { env: ENV, stdio: 'inherit' });
const fc = JSON.parse(fs.readFileSync(grezzo, 'utf8'));
fs.rmSync(tmp, { recursive: true });

// Morfologia della v8 (EUBUCCO, ripiego FETCH dove manca): stessi numeri con cui sono state scelte le classi
const righe = fs.readFileSync(path.join(path.dirname(gpkg), 'morfologia_eubucco_per_cella.csv'), 'utf8').trim().split('\n');
const intest = righe.shift().split(',');
const morfo = new Map(righe.map(r => { const v = r.split(','); return [Number(v[0]), Object.fromEntries(intest.map((k, i) => [k, v[i] === '' ? null : Number(v[i])]))]; }));
const DA_CSV = { svf_mean: ['svf', 3], aspect_ratio: ['aspect_ratio', 2], building_frac: ['building_frac', 1],
    impervious_frac: ['impervious_frac', 1], pervious_frac: ['pervious_frac', 1], z_h: ['height', 2],
    terrain_rough: ['terrain_rough', 0], admittance: ['admittance', 1], anthro_heat: ['anthro_heat', 2] };
let senzaMorfo = 0;
for (const f of fc.features) {
    const m = morfo.get(f.properties.id);
    if (!m) { senzaMorfo++; continue; }
    for (const [campo, [col, dec]] of Object.entries(DA_CSV))
        if (m[col] != null) f.properties[campo] = +m[col].toFixed(dec);
    // dopo l'arrotondamento a un decimale la somma può fare 99,9 o 100,1: il permeabile chiude a 100 esatto
    const p = f.properties;
    p.pervious_frac = Math.max(0, +(100 - p.building_frac - p.impervious_frac).toFixed(1));
}
if (senzaMorfo) console.warn(`${senzaMorfo} celle senza riga nella morfologia: restano i valori del gpkg`);

// solo Ascoli: centro della cella dentro il confine del Comune
const comune = JSON.parse(fs.readFileSync(new URL('./data/comune_ascoli.geojson', import.meta.url), 'utf8'));
const prima = fc.features.length;
fc.features = fc.features.filter(f => turf.booleanPointInPolygon(turf.centroid(f), comune));

// quartieri KML (originali, mai i confini di disegno)
const kml = fs.readFileSync(new URL('../public/data/cityrhythm_blimp_areas.kml', import.meta.url), 'utf8');
const quartieri = [...kml.matchAll(/<Placemark[^>]*>([\s\S]*?)<\/Placemark>/g)].map(([, pm]) => {
    const nome = pm.match(/<name>(.*?)<\/name>/)[1].trim();
    const anello = pm.match(/<coordinates>([\s\S]*?)<\/coordinates>/)[1].trim().split(/\s+/).map(c => c.split(',').slice(0, 2).map(Number));
    return { nome, poligono: turf.polygon([anello]), linea: turf.lineString(anello) };
});
const vuoti = { svf: 0, classe: 0 };
for (const f of fc.features) {
    const p = f.properties, c = turf.centroid(f);
    let best = null;
    for (const q of quartieri) {
        const d = turf.booleanPointInPolygon(c, q.poligono) ? 0 : turf.pointToLineDistance(c, q.linea, { units: 'meters' });
        if (!best || d < best.d) best = { nome: q.nome, d };
    }
    p.quartiere = best.nome;
    p.quartiere_dist_m = Math.round(best.d);
    p.lcz_vulnerability = RISCHIO[p.lcz_class] ?? null;
    if (p.lcz_incerto !== 'SI') delete p.lcz_incerto;
    if (p.svf_mean == null) vuoti.svf++;
    if (!RISCHIO[p.lcz_class]) vuoti.classe++;
}
delete fc.xy_coordinate_resolution;
fc.name = 'lcz_ascoli';
fc.descrizione = 'LCZ Ascoli v8 (autore: EUBUCCO + OpenJev + ESA WorldCover + TCD Copernicus, parametri FETCH), celle da 30 m col centro nel Comune';
fs.writeFileSync(uscita, JSON.stringify(fc));
const conta = {};
fc.features.forEach(f => { conta[f.properties.lcz_class] = (conta[f.properties.lcz_class] || 0) + 1; });
console.log(`${fc.features.length} celle (${prima - fc.features.length} fuori dal Comune tolte, `
    + `${fc.features.filter(f => f.properties.quartiere_dist_m > 0).length} fuori dai quartieri) -> ${uscita} `
    + `(${(fs.statSync(uscita).size / 1e6).toFixed(1)} MB)`);
console.log('per classe:', conta, ' senza SVF:', vuoti.svf, ' classe sconosciuta:', vuoti.classe);
