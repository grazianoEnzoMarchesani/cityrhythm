// Isola di calore per tipo di zona (LCZ), separata fra notte e giorno: tabella dell'autore (2026-12-12), dalla letteratura [F].
// Notte: quanto l'aria resta più calda (reti di temperatura dell'aria o percorsi in auto: Szeged, Brno/Olomouc, Pechino;
//        Novi Sad = PET), cinque livelli (la tabella precedente aveva sette livelli: LCZ 6 ed E confluiscono in Medio e Basso).
// Giorno, 11–17 negli studi: stress da caldo di una persona al sole (studi PET/UTCI europei; Suwon, Hong Kong, Nagpur,
//        Melbourne, Kabul meno trasferibili), tre livelli. Sulla mappa il giorno va dall'alba al tramonto veri [S, scelta
//        dell'utente]: la fascia 11–17 della tabella è quella degli studi, non un orario da applicare.
// `discordante`: gli studi non sono d'accordo (dipende dal punto al sole o all'ombra). `contro`: c'è almeno uno studio contrario.
// `cambiato`: il livello di notte non è quello della tabella precedente. Dati puri, importabili anche in Node.

export const UHI_LIVELLI = ['Very Low', 'Low', 'Medium', 'High', 'Very High']; // dal più basso al più alto
export const UHI_NOMI = { 'Very Low': 'Molto basso', 'Low': 'Basso', 'Medium': 'Medio', 'High': 'Alto', 'Very High': 'Molto alto' };
// Colori della tabella precedente, per gli stessi nomi (azzurro → verde → pesca → arancio → rosso)
export const UHI_COLORI = { 'Very Low': '#c1e4f5', 'Low': '#c0f0c8', 'Medium': '#f6c6ac', 'High': '#e97131', 'Very High': '#ff5150' };

export const UHI_GIORNO_NOTTE = {
    '2': { notte: 'Very High', fonteNotte: 'Skarbit 2017; Lehnert 2018; Yin 2024; Milošević 2016',
        giorno: 'Medium', discordante: true,
        fonteGiorno: 'Studi in disaccordo. Alto: Unger 2017, Silva 2024, Lau 2019. Basso: Milošević 2016, Jo 2023, Codemo 2026' },
    '3': { notte: 'Very High', fonteNotte: 'Skarbit 2017; Kotharkar 2023 (PET). Nella rassegna di Lehnert 2018 sotto la LCZ 2',
        giorno: 'High', fonteGiorno: 'Unger 2017; Milošević 2016; Silva 2024' },
    '10': { notte: 'Very High', cambiato: true, fonteNotte: 'Yin 2024: il massimo è di giorno (calore delle attività), di notte più debole',
        giorno: 'High', fonteGiorno: 'Yin 2024 (temperatura dell’aria, massimo di giorno)' },
    '8': { notte: 'High', fonteNotte: 'Skarbit 2017; Lehnert 2018; Yin 2024',
        giorno: 'High', fonteGiorno: 'Gregorčič 2026 (il più alto); Silva 2024' },
    '1': { notte: 'High', fonteNotte: 'Yin 2024; Stewart 2014 (Vancouver: la più calda)',
        giorno: 'Medium', fonteGiorno: 'Lau 2019 (sotto la LCZ 2: ombra, SVF 0,15)' },
    '7': { notte: 'High', fonteNotte: 'Stewart 2014 (solo modello: intermedia)',
        giorno: 'High', fonteGiorno: 'Akbari 2024 (solo temperatura delle superfici: sopra 2–6, sotto 8)' },
    '5': { notte: 'Medium', cambiato: true, fonteNotte: 'Lehnert 2018, Yin 2024: seconda dopo la LCZ 2; Skarbit 2017: minima −2 °C',
        giorno: 'High', fonteGiorno: 'Milošević 2016 (la più alta); Unger 2017; Jo 2023' },
    '4': { notte: 'Medium', fonteNotte: 'Yin 2024; Stewart 2014 (Vancouver: seconda)',
        giorno: 'Medium', fonteGiorno: 'Jo 2023 (basso, un solo studio)' },
    '6': { notte: 'Medium', fonteNotte: 'Skarbit 2017; Lehnert 2018; Yin 2024',
        giorno: 'Medium', fonteGiorno: 'Gregorčič 2026 (alto); Unger 2017 (basso)' },
    'E': { notte: 'Low', fonteNotte: 'Yin 2024 (isola di calore debole)',
        giorno: 'High', contro: true, fonteGiorno: 'Codemo 2026; Speak & Salbitano 2022; Jo 2023. Contro: Silva 2024' },
    '9': { notte: 'Low', fonteNotte: 'Skarbit 2017; Lehnert 2018',
        giorno: 'Low', contro: true, fonteGiorno: 'Unger 2017; Milošević 2016. Contro: Kotharkar 2023' },
    'B': { notte: 'Low', fonteNotte: 'Lehnert 2018',
        giorno: 'Low', fonteGiorno: 'Kotharkar 2023; Lam 2023 (percezione)' },
    'C': { notte: 'Low', fonteNotte: 'Stewart 2014 (solo modello: notti fresche se secco)',
        giorno: 'Medium', fonteGiorno: 'Lam 2023 (basso, percezione); Akbari 2024 (superfici molto calde)' },
    'A': { notte: 'Very Low', fonteNotte: 'Lehnert 2018; Yin 2024 (la più fresca); Milošević 2016',
        giorno: 'Low', fonteGiorno: 'Milošević 2016; Gregorčič 2026 (il più basso)' },
    'G': { notte: 'Very Low', fonteNotte: 'Fricke 2024: +0,6 °C (grandi specchi d’acqua); Jacobs 2020: trascurabile (piccoli)',
        giorno: 'Low', fonteGiorno: 'Fricke 2024: −2,6 °C (in campo −1,4); Jacobs 2020: piccoli specchi −0,6 PET' },
    'D': { notte: 'Very Low', fonteNotte: 'Skarbit 2017; Lehnert 2018; Milošević 2016',
        giorno: 'High', contro: true, fonteGiorno: 'Milošević 2016; Gregorčič 2026; Jo 2023; Kotharkar 2023. Contro: Unger 2017, Lau 2019' },
    'F': { notte: 'Very Low', fonteNotte: 'Stewart 2014 (solo modello: notti fresche se secco)',
        giorno: 'Medium', fonteGiorno: 'Silva 2024 (un solo percorso); Lau 2019 (entrambi bassi)' },
};
