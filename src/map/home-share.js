// Quanta gente di un quartiere è in casa a una certa ora (regola "prudente", dal 2026-12-08 con la via di mezzo).
// Chi i dati vedono di notte (ore 2-4) in un quartiere sono i suoi residenti; a ogni ora la curva ISTAT
// (public/data/quota_in_casa.json, diari Uso del tempo 2008-09 via IPUMS MTUS) dice quanti di loro sono
// in casa. Quei puntini restano a casa, gli altri sono in giro. Usata da map-layers.js e da
// sound-lab/taratura_energia.mjs: le due copie della regola non devono divergere.

export const NIGHT_HOURS = [2, 3, 4];

// Residenti "visti dai dati": media sui giorni di presenze notturne ÷ quota in casa a quell'ora.
// records: righe del CSV delle presenze di un quartiere; dayOf(r) = giorno della settimana (0 = domenica).
export function residentsSeenAtNight(records, curve, dayOf) {
    let sum = 0, n = 0;
    records.forEach(r => {
        const js = dayOf(r);
        if (!(js >= 0)) return;
        NIGHT_HOURS.forEach(h => {
            const v = parseFloat(r[`presenze_${h}`]);
            if (!isNaN(v) && curve[js][h] > 0) { sum += v / curve[js][h]; n++; }
        });
    });
    return n ? sum / n : 0;
}

// Quota dei presenti che sta in casa: mai più di tutti i presenti.
// Via di mezzo [S] (2026-12-08) fra la regola prudente (residenti visti × curva ISTAT ÷ presenti) e la regola larga
// (curva ISTAT applicata a tutti i presenti), quando la prudente mette in casa meno della larga. Perché: i dati vedono
// soprattutto chi è attivo [H]; fra le 4 e le 6 i presenti del Centro passano da 913 a 2.349 mentre i diari dicono
// 93% in casa, e la prudente metteva fuori tutti quelli in più (1.387 persone alle 6). La larga da sola spegneva le
// serate estive che i dati mostrano piene: la media delle due sta in mezzo. Di notte (prudente ≥ larga) non cambia nulla.
export function homeShareFor(residents, curve, jsDay, hour, presence) {
    if (!(presence > 0) || !curve?.[jsDay]) return 0;
    const larga = curve[jsDay][hour];
    const prudente = Math.min(1, residents * larga / presence);
    return prudente >= larga ? prudente : (prudente + larga) / 2;
}
