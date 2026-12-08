// Dati serviti dal sito stesso (public/data/), non da servizi esterni
const DATA_BASE = import.meta.env.BASE_URL + 'data/';

// Telefono: stretto (verticale) oppure basso e controllato col dito (orizzontale). Stessa condizione in style.css, sezione 11
export const PHONE_QUERY = '(max-width: 719px), (max-height: 500px) and (pointer: coarse)';

export const KML_URL = DATA_BASE + 'cityrhythm_blimp_areas.kml';
// Confini di disegno dei quartieri: solo estetica, i calcoli restano sul KML (vedi sound-lab/quartieri_disegno.py)
export const QUARTIERI_DISEGNO_URL = DATA_BASE + 'quartieri_disegno.geojson';
// Credito dei confini di disegno: in parte sezioni ISTAT 2021 (CC BY 4.0), in parte il disegno originale
export const QUARTIERI_CREDITO = 'Confini dei quartieri: in parte <a href="https://www.istat.it/notizia/basi-territoriali-e-variabili-censuarie/">sezioni di censimento ISTAT 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.it">CC BY 4.0</a>), adattate; in parte disegno originale';
export const POI_CSV_URL = DATA_BASE + 'cityrhythm_blimp.csv';
// Luoghi che attirano persone: OpenStreetMap (ODbL) con gli orari di apertura (sound-lab/luoghi_osm.py), e profili
// orari per tipo di luogo dai diari ISTAT 2008-09 via IPUMS MTUS (sound-lab/profili_mtus.py). L'affluenza di ogni
// luogo per ora la calcola src/data/luoghi-core.js. Branch dati-legali, in prova.
export const LUOGHI_URL = DATA_BASE + 'luoghi_osm.geojson';
export const PROFILI_LUOGHI_URL = DATA_BASE + 'profili_luoghi.json';
// Credito dei luoghi (ODbL: attribuzione obbligatoria); la citazione dei diari IPUMS MTUS sta nei crediti degli edifici
export const LUOGHI_CREDITO = 'Luoghi e orari di apertura: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>)';
// Credito delle celle LCZ v8 (si vede solo con le celle accese). ESA WorldCover è CC BY 4.0 (attribuzione obbligatoria),
// il Copernicus Land Monitoring Service chiede la sua; EUBUCCO viene da OpenStreetMap per l'Italia (ODbL).
export const LCZ_CREDITO = 'Celle LCZ: LCZ Ascoli v8 (G. E. Marchesani, Unicam) da '
    + '<a href="https://eubucco.com">EUBUCCO v0.2</a> (Milojevic-Dupont et al. 2023), '
    + '<a href="https://esa-worldcover.org">ESA WorldCover</a> © ESA WorldCover project 2021, con dati Copernicus Sentinel modificati (2021) (<a href="https://creativecommons.org/licenses/by/4.0/deed.it">CC BY 4.0</a>), '
    + 'Tree Cover Density 2024 © Unione europea, <a href="https://land.copernicus.eu">Copernicus Land Monitoring Service</a>, EEA, '
    + 'parametri FETCH, classi urbane con OpenJev';
// Celle LCZ da 30 m, area dei quartieri (vedi sound-lab/lcz_v8_sito.mjs; prima sound-lab/estrai_lcz.py)
export const LCZ_GEOJSON_URL = DATA_BASE + 'lcz_ascoli.geojson';
// Bussola emotiva: parametri (scritti anche da sound-lab/compass.py) e meteo orario Open-Meteo
export const BUSSOLA_URL = DATA_BASE + 'bussola.json';
// Giorno scelto per ogni cella e ora della settimana tipo (sound-lab/pick_giorni.mjs): evita di rifare il calcolo a ogni ora
export const PICK_GIORNI_URL = DATA_BASE + 'pick_giorni.bin';
export const METEO_URL = DATA_BASE + 'meteo_ascoli.json';
export const HOME_SHARE_URL = DATA_BASE + 'quota_in_casa.json'; // quota in casa per giorno e ora (ISTAT via IPUMS MTUS)
// Peso C della gente in giro per cella: space syntax della rete pedonale OSM (sound-lab/space_syntax.mjs, regola in src/data/giro-core.js)
export const STRADE_SINTASSI_URL = DATA_BASE + 'strade_sintassi.json';
// Tetto della capienza dei luoghi (kMax [S], sound-lab/capienza.mjs, regola in src/data/capienza-core.js)
export const CAPIENZA_URL = DATA_BASE + 'capienza.json';
// Brani, suoni urbani e mix della mappa sonora (preparati in sound-lab/)
export const AUDIO_BASE = import.meta.env.BASE_URL + 'audio/';

// Mappa di base, terreno ed edifici: file locali, solo Comune di Ascoli Piceno (vedi sound-lab/estrai_edifici_gba.py)
export const MAP_DATA_BASE = DATA_BASE + 'mappa/';

export const INITIAL_CENTER = [13.5786, 42.8545]; // Ascoli Piceno
export const INITIAL_ZOOM = 13;
// Quando si accende la musica la mappa si avvicina finché il raggio del cerchio occupa questa parte del lato corto dello schermo [S]
// (0,25: su un telefono largo 390 px il cerchio è largo circa metà schermo). Solo avvicinando: se il cerchio è già così grande o più, non si tocca.
export const FRAZIONE_ASCOLTO = 0.25;


export const KML_SOURCE_ID = 'kml-data-source';
export const KML_LAYER_ID = 'kml-data-layer';
export const PRESENCE_POINTS_SOURCE_ID = 'presence-points-source';
export const PRESENCE_POINTS_LAYER_ID = 'presence-points-layer';
export const CROWDED_SOURCE_ID = 'crowded-points-source';
export const CROWDED_LAYER_ID = 'crowded-points-layer';
export const SPOTS_SOURCE_ID = 'spots-points-source';
export const SPOTS_LAYER_ID = 'spots-points-layer';
export const LCZ_VITALITY_SOURCE_ID = 'lcz-vitality-source';
export const LCZ_VITALITY_LAYER_ID = 'lcz-vitality-layer';


export const PRESENCE_POINTS_DENSITY_FACTOR = 50;
export const MAX_PRESENCE_POINTS = 100;

export const ATTRACTION_MAX_SEARCH_RADIUS_KM = 2;

export const ATTRACTION_STRENGTH_FACTOR = 100;
export const ATTRACTION_MAX_DISPLACEMENT_KM = 2;
export const GRAVITATIONAL_DECAY = 2.5;

// Percentuale di presence point statici (non attratti dagli attractor)
export const PRESENCE_STATIC_POINTS_RATIO = 0.1;

// Gente in casa: quanti dipende dall'ora e dal giorno (regola in src/map/home-share.js, curva ISTAT in
// HOME_SHARE_URL); la casa è un edificio TUM del proprio quartiere scelto in proporzione ai residenti
// stimati da Meta (campo res, sound-lab/residenti_meta.py).
// Opacità relativa dei puntini di chi è in casa (1 = come gli altri): "dentro un edificio"
export const PRESENCE_HOME_OPACITY = 0.5;
// Stile Nolli: raggio dei puntini di chi è in casa rispetto agli altri (richiesta dell'utente: metà)
export const PRESENCE_HOME_RADIUS = 0.5;
// Durata dello spostamento dei puntini quando cambia l'ora (0 = salto senza animazione)
export const PRESENCE_MOVE_MS = 1000;
// Chi arriva in città o la lascia entra/esce da questo punto, oltre la sua posizione in direzione opposta al centro
export const PRESENCE_EXIT_METERS = 600;
// Partenze sfalsate: ognuno parte con un ritardo fino a questa quota dello spostamento (0 = tutti insieme)
export const PRESENCE_STAGGER = 0.4;
// Deviazione laterale massima del percorso (metri; al più il 20% della distanza)
export const PRESENCE_BEND_MAX_M = 60;
// Brulichio "a formichine" attorno al proprio posto: ~3 pixel sullo schermo, fra 1,5 e 15 metri
export const PRESENCE_WIGGLE_PX = 3;
export const PRESENCE_WIGGLE_MIN_M = 1.5;
export const PRESENCE_WIGGLE_MAX_M = 15;
// Da fermi i puntini si ridisegnano quando il più veloce ha fatto un passo di questi pixel fisici dello schermo:
// passi più piccoli lo schermo non li mostra, e ogni ridisegno fa rielaborare a MapLibre tutti i puntini
export const PRESENCE_WIGGLE_STEP_PX = 1;

// Stile "Nolli" (Pianta di Roma, 1748): pieni scuri, spazio pubblico bianco. Grigi misurati sull'immagine di
// riferimento dell'utente (media di ogni tono).
export const NOLLI_COLORS = {
  PIENI: '#414141',     // edifici
  ACQUA: '#c1c1c1'      // Tronto e Castellano da vicino (da lontano neri)
};

export const CHART_COLORS = {
    GENDER_CHART: {
      MALE: '#4A76E8',
      FEMALE: '#FF9F6B'
    },
    AGE_CHART: {
      '18-24': '#FF5722', // Arancione scuro
      '25-34': '#2196F3', // Blu
      '35-44': '#4CAF50', // Verde
      '45-54': '#FFC107', // Giallo
      '55-64': '#9C27B0', // Viola
      '65+': '#795548'    // Marrone (il rosso era troppo vicino all'arancione di 18-24)
    },
    NATIONALITY_CHART: {
      ITALIANS: '#4CAF50',
      FOREIGNERS: '#9575CD'
    },


    PROVINCE_CHART: {
      PROVINCE_1: '#1976D2',
      PROVINCE_2: '#43A047',
      PROVINCE_3: '#FFA000',
      PROVINCE_4: '#E53935',
      PROVINCE_5: '#7E57C2',
      PROVINCE_6: '#757575',
      ASCOLI_PICENO: '#5C8D9E' // Colore specifico per Ascoli Piceno
    },
    COUNTRY_CHART: {
      COUNTRY_1: '#F57C00',
      COUNTRY_2: '#795548',
      COUNTRY_3: '#546E7A',
      COUNTRY_4: '#8E24AA',
      COUNTRY_5: '#AFB42B',
      ITALY: '#1976D2' // Colore specifico per Italia
    },

    INTERESTS_CHART: {
      'Beauty': '#F87E60',
      'Book': '#4CAF50',
      'Culture': '#8BC34A',
      'Discount': '#FF7043',
      'Energy': '#5C6BC0',
      'Entertainment': '#EF5350',
      'Fashion': '#EC407A',
      'Fitness': '#26A69A',
      'Food': '#FDD835',
      'Free time': '#42A5F5',
      'Health': '#66BB6A',
      'Home appliance': '#9C27B0',
      'Homedecor': '#D7816A',
      'Insurance': '#616161',
      'Interior design': '#CDDC39',
      'Kids': '#FF5252',
      'Luxury': '#BF9E4D',
      'Motor': '#757575',
      'News': '#5C7CFA',
      'Pet': '#26C6DA',
      'Photography': '#AB47BC',
      'Sex': '#FF5722',
      'Streaming': '#7E57C2',
      'Tech': '#29B6F6',
      'Travel': '#26A69A'
    },
    VISITS_CHART: {
      VISIT_1: '#00BCD4',
      VISIT_2: '#8BC34A',
      VISIT_3: '#FBC02D',
      VISIT_4: '#F44336',
      VISIT_5: '#673AB7'
    }
  };

export const CHART_PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc'];

// Configurazioni estetiche per i layer della mappa
// Questi stili dovrebbero essere compatibili con MapLibre, in quanto usano la specifica standard
export const MAP_STYLES = {
  // KML Layer Style
  KML_LAYER: {
    BASE_OUTLINE: {
      'line-color': 'rgba(255, 255, 255, 0.2)',
      'line-width': 1.5
    },
    FILL: {
      HOVER: 'rgba(255, 200, 80, 0.3)',
      SELECTED: 'transparent', // Era 'rgba(0, 0, 0, 0.1)' - Manteniamo trasparente per selezione
      DEFAULT: 'transparent' // Era 'rgba(0, 0, 0, 0)'
    },
    OPACITY: { // Opacità del fill
      HOVER: 1, // Era 0.8
      SELECTED: 0.2, // Era 0.5
      DEFAULT: 0
    },
    OUTLINE: {
      HOVER_COLOR: '#000',
      SELECTED_COLOR: '#000',
      DEFAULT_COLOR: 'transparent',
      HOVER_WIDTH: 3,
      SELECTED_WIDTH: 1, // Era 1.5
      DEFAULT_WIDTH: 0,
      HOVER_OPACITY: 1,
      SELECTED_OPACITY: 1,
      DEFAULT_OPACITY: 0
    }
  },



  // Crowded Points Layer Style
  CROWDED_POINTS: {
    CIRCLE_RADIUS: [ // Invariato
      'interpolate', ['linear'], ['get', 'current_crowdedness'],
      
      10, 0,
      50, 2,
      100, 4
    ],
    CIRCLE_COLOR: [ // Invariato
      'interpolate', ['linear'], ['get', 'current_crowdedness'],
      0, '#ffffcc', // Giallo pallido
      25, '#a1dab4', // Verde acqua chiaro
      50, '#41b6c4', // Turchese
      75, '#2c7fb8', // Blu medio
      100, '#253494' // Blu scuro
    ],
    CIRCLE_OPACITY: 0.8, // Invariato
    CIRCLE_STROKE_WIDTH: 1, // Invariato
    CIRCLE_STROKE_COLOR: '#ffffff', // Invariato
    CIRCLE_STROKE_OPACITY: 0.9 // Invariato
  },

  // Spots Layer Style
  SPOTS: {
    CIRCLE_RADIUS: 3, // Invariato
    // Colore per categoria dei luoghi OSM (src/data/luoghi-core.js); livello nascosto, colori scelti per distinguerle [S]
    CIRCLE_COLOR: [
      'match', ['get', 'categoria'],
      'bar', '#D35400', 'ristoranti', '#E67E22', 'alimentari', '#2980B9', 'moda', '#9B59B6', 'negozi', '#16A085',
      'persona', '#C0392B', 'farmacie', '#27AE60', 'salute', '#1ABC9C', 'servizi', '#7F8C8D', 'scuole', '#F1C40F',
      'culto', '#34495E', 'cultura', '#8E44AD', 'sport', '#F39C12', 'verde', '#2ECC71', 'monumenti', '#E74C3C',
      'auto', '#95A5A6', 'stazioni', '#3498DB',
      '#AAAAAA'
    ],
    CIRCLE_OPACITY: 0.5, // Invariato
    CIRCLE_STROKE_WIDTH: 1, // Invariato
    CIRCLE_STROKE_COLOR: '#000', // Invariato
    CIRCLE_STROKE_OPACITY: 0.5, // Invariato

    // Labels
    LABELS: {
        TEXT_FONT: ['Noto Sans Regular'], // unico font ospitato in public/data/mappa/fonts
        TEXT_SIZE: 10, // Invariato
        TEXT_OFFSET: [0, 1.5], // Invariato
        TEXT_ALLOW_OVERLAP: false, // Invariato
        TEXT_IGNORE_PLACEMENT: false, // Invariato
        TEXT_OPTIONAL: true, // Invariato
        TEXT_COLOR: '#333333', // Invariato
        TEXT_HALO_COLOR: '#FFFFFF', // Invariato
        TEXT_HALO_WIDTH: 1 // Invariato
    }
  },

  PRESENCE_POINTS_COLOR: { // <-- nuovo stile per chi ha 'color'
    CIRCLE_RADIUS: [
      'interpolate', ['linear'], ['zoom'],
      10, 1,
      13, 2,
      16, 6,
      18, 8
    ],
    CIRCLE_COLOR: ['get', 'color'],
    CIRCLE_OPACITY: 1,
    CIRCLE_STROKE_WIDTH: 1,
    CIRCLE_STROKE_COLOR: [
      'interpolate', ['linear'], ['zoom'],
      14, 'rgba(0, 0, 0, 0)',
      15, 'rgb(0, 0, 0)'
    ],
    CIRCLE_STROKE_OPACITY: 1
  },

  PRESENCE_POINTS_ZOOM: { // <-- nuovo stile per chi NON ha 'color'
    CIRCLE_RADIUS: [
      'interpolate', ['linear'], ['zoom'],
      10, 1,
      13, 2,
      16, 6,
      18, 8
    ],
    // Da vicino chi è fuori diventa bianco, chi è in casa resta nero (homeT: 0 fuori → 1 in casa)
    CIRCLE_COLOR: [
      'interpolate', ['linear'], ['zoom'],
      14, 'rgb(0, 0, 0)',
      15, ['interpolate', ['linear'], ['coalesce', ['get', 'homeT'], ['case', ['==', ['get', 'atHome'], true], 1, 0]],
        0, 'rgb(255, 255, 255)',
        1, 'rgb(0, 0, 0)']
    ],
    CIRCLE_OPACITY: 1,
    CIRCLE_STROKE_WIDTH: 1,
    CIRCLE_STROKE_COLOR: [
      'interpolate', ['linear'], ['zoom'],
      14, 'rgba(0, 0, 0, 0)',
      15, 'rgb(0, 0, 0)'
    ],
    CIRCLE_STROKE_OPACITY: 1
  },

  // LCZ Vitality Layer Style
  LCZ_VITALITY: {
    FILL_OPACITY: 1, // Intensità dello strato di default [S]: 100%, sotto tutto non copre nulla
    FILL_OPACITY_ON_TOP: 0.7, // Intensità con "Celle sopra edifici e strade" accesa [S]: le celle coprono, 70% lascia vedere sotto
    // [S] Senza contorno le celle si toccano senza righe: con l'antialias del riempimento, sulle giunzioni
    // la rete diventava più satura (prova pixel 2026-10-10: 11% dei pixel a z14); spento, tutto resta a 0,70.
    FILL_ANTIALIAS: false,
    // LCZ Color mapping - using case expression for better error handling
    LCZ_COLORS: [
      'case',
      ['==', ['get', 'LCZ'], '1'], '#8B0000', // Compact high-rise - Rosso scuro
      ['==', ['get', 'LCZ'], '2'], '#cf0201', // Compact midrise - Rosso
      ['==', ['get', 'LCZ'], '3'], '#fe0100', // Compact low-rise - Rosso chiaro
      ['==', ['get', 'LCZ'], '4'], '#bd4d01', // Open high-rise - Arancione
      ['==', ['get', 'LCZ'], '5'], '#ff6600', // Open midrise - Arancione
      ['==', ['get', 'LCZ'], '6'], '#ff9957', // Open low-rise - Arancione chiaro
      ['==', ['get', 'LCZ'], '7'], '#f9ef00', // Lightweight low-rise - Giallo
      ['==', ['get', 'LCZ'], '8'], '#bcbcbc', // Large low-rise - Grigio chiaro
      ['==', ['get', 'LCZ'], '9'], '#fecca9', // Sparsely built - Pesca/Beige
      ['==', ['get', 'LCZ'], '10'], '#555555', // Heavy industry - Grigio scuro
      ['==', ['get', 'LCZ'], 'A'], '#016901', // Dense trees - Verde scuro
      ['==', ['get', 'LCZ'], 'B'], '#06aa02', // Scattered trees - Verde
      ['==', ['get', 'LCZ'], 'C'], '#638526', // Bush, scrub - Verde chiaro/Cachi
      ['==', ['get', 'LCZ'], 'D'], '#badb7a', // Low plants - Verde lime
      ['==', ['get', 'LCZ'], 'E'], '#000000', // Bare rock or paved - Nero
      ['==', ['get', 'LCZ'], 'F'], '#fbf5ad', // Bare soil or sand - Giallo paglierino
      ['==', ['get', 'LCZ'], 'G'], '#6a6afe', // Water - Blu
      ['==', ['get', 'LCZ'], 'UNKNOWN'], '#888888', // Unknown/Invalid LCZ - Grigio
      '#888888' // Default color for any other value
    ],
    // UHI Risk Color mapping - using case expression for better error handling
    UHI_COLORS: [
      'case',
      ['==', ['get', 'UHI risk'], 'Very Low'], '#c1e4f5',
      ['==', ['get', 'UHI risk'], 'Low'], '#c0f0c8',
      ['==', ['get', 'UHI risk'], 'Low-Medium'], '#d9f2d0',
      ['==', ['get', 'UHI risk'], 'Medium-Low'], '#fae2d6',
      ['==', ['get', 'UHI risk'], 'Medium'], '#f6c6ac',
      ['==', ['get', 'UHI risk'], 'High'], '#e97131',
      ['==', ['get', 'UHI risk'], 'Very High'], '#ff5150',
      '#cccccc' // Default color for any other value
    ]
  }
};

// Altre mappe delle celle LCZ, una per parametro di costruzione (selettore "Show" sotto LCZ Vitality).
// Colori dalle rampe QGIS usate da FETCH (FETCH/ui/constants.py, PARAM_VISUALIZATION): SVF Viridis, H/W Plasma, edificato Reds,
// impermeabile Greys, permeabile Greens, altezza YlOrBr, rugosità PuBu, ammettenza OrRd, albedo RdYlGn, calore Inferno.
// Ogni rampa è campionata a 0, 25, 50, 75, 100% e assegnata ai 5 stop; i valori degli stop restano i nostri. Calore industriale: stessa rampa del calore umano [S].
// stops: [valore, colore] crescenti, scelti sui percentili 5–95 per non farsi schiacciare dagli estremi;
// celle senza valore (o con il valore di difetto `missing`) trasparenti.
export const LCZ_DATA_VIEWS = {
  svf_mean: {
    label: 'Cielo visibile (SVF)', unit: '0–1', missing: 0,
    note: 'Quota di cielo visibile dalla strada: scuro = vicoli stretti, chiaro = spazio aperto',
    stops: [[0.2, '#440154'], [0.4, '#3b528b'], [0.55, '#20908c'], [0.7, '#5dc963'], [0.9, '#fde725']]
  },
  aspect_ratio: {
    label: 'Canyon stradale (H/W)', unit: '',
    note: 'Altezza degli edifici ÷ larghezza della strada: blu = strade larghe, giallo = canyon profondi e in ombra',
    stops: [[0, '#0d0887'], [0.3, '#7e03a8'], [0.7, '#cb4778'], [1.2, '#f89541'], [2, '#f0f921']]
  },
  building_frac: {
    label: 'Superficie edificata', unit: '%',
    note: 'Suolo coperto da edifici',
    stops: [[0, '#fff5f0'], [15, '#fcbea5'], [35, '#fb7050'], [60, '#d32020'], [100, '#67000d']]
  },
  impervious_frac: {
    label: 'Superficie impermeabile', unit: '%',
    note: 'Asfalto e pavimentazioni: l’acqua non penetra',
    stops: [[0, '#fafafa'], [15, '#bdbdbd'], [35, '#808080'], [60, '#424242'], [100, '#050505']]
  },
  pervious_frac: {
    label: 'Superficie permeabile', unit: '%',
    note: 'Terra, prato e alberi: suolo che respira e raffresca',
    stops: [[0, '#f7fcf5'], [25, '#c9eac2'], [50, '#7bc77c'], [75, '#2a924b'], [100, '#00441b']]
  },
  z_h: {
    label: 'Altezza di edifici e alberi', unit: 'm',
    note: 'Altezza media di ciò che sta sulla cella',
    stops: [[0, '#ffffd4'], [6, '#fed98e'], [12, '#fe9929'], [18, '#d95f0e'], [26, '#993404']]
  },
  terrain_rough: {
    label: 'Classe di rugosità', unit: '1–8',
    note: 'Classi di Davenport: quanto la cella frena il vento (8 = centro della città)',
    stops: [[2, '#f1eef6'], [4, '#bdc9e1'], [6, '#74a9cf'], [7, '#2b8cbe'], [8, '#045a8d']]
  },
  admittance: {
    label: 'Ammettenza termica', unit: 'J m⁻² s⁻½ K⁻¹',
    note: 'Quanto calore accumulano i materiali di giorno e rilasciano di notte',
    stops: [[1000, '#fef0d9'], [1200, '#fdcc8a'], [1400, '#fc8d59'], [1600, '#e34a33'], [1800, '#b30000']]
  },
  albedo: {
    label: 'Albedo', unit: '0–1',
    note: 'Luce solare riflessa: rosso = assorbe e scalda, verde = riflette',
    stops: [[0.2, '#d7191c'], [0.25, '#fdae61'], [0.28, '#ffffc0'], [0.31, '#a6d96a'], [0.36, '#1a9641']]
  },
  anthro_heat: {
    label: 'Calore prodotto dalle persone', unit: 'W/m²',
    note: 'Calore del traffico, del riscaldamento e del condizionamento',
    stops: [[0, '#000004'], [2, '#570f6e'], [10, '#bb3754'], [30, '#f98d0a'], [100, '#fcffa4']]
  },
  industry_heat: {
    label: 'Calore industriale', unit: 'W/m²',
    note: 'Solo le 48 celle industriali; il resto è trasparente',
    stops: [[0, '#000004'], [5, '#570f6e'], [30, '#bb3754'], [70, '#f98d0a'], [150, '#fcffa4']]
  },
};

// Mappe orarie calcolate dalla bussola (src/compass/cell-map.js), lette dal feature-state delle celle.
// UTCI: 10 fasce ufficiali di stress termico [soglia inferiore in °C, colore, nome, nome italiano].
export const UTCI_BANDS = [
  [-Infinity, '#0b1847', 'Extreme cold stress', 'stress da freddo estremo'],
  [-40, '#16367f', 'Very strong cold stress', 'stress da freddo molto forte'],
  [-27, '#2364b4', 'Strong cold stress', 'stress da freddo forte'],
  [-13, '#4f9bd9', 'Moderate cold stress', 'stress da freddo moderato'],
  [0, '#a6d8f0', 'Slight cold stress', 'leggero stress da freddo'],
  [9, '#66bd63', 'No thermal stress', 'nessuno stress termico'],
  [26, '#fdae61', 'Moderate heat stress', 'stress da caldo moderato'],
  [32, '#f46d43', 'Strong heat stress', 'stress da caldo forte'],
  [38, '#d7191c', 'Very strong heat stress', 'stress da caldo molto forte'],
  [46, '#6e0000', 'Extreme heat stress', 'stress da caldo estremo']
];
// Scala continua della mappa UTCI: soglie ufficiali, verde pieno a metà della fascia senza stress.
// [°C, colore, etichetta nella legenda (null = nessuna)]
export const UTCI_RAMP = [
  [-13, '#2364b4', '−13'], [0, '#8cc8ec', '0'], [9, '#b9e0a5', '9'], [17.5, '#66bd63', null],
  [26, '#fee08b', '26'], [32, '#f46d43', '32'], [38, '#d7191c', '38'], [46, '#6e0000', '46 °C']
];
// Scala relativa della mappa UTCI [S] (2026-12-08): rampa stirata fra il valore più basso e il più alto
// delle celle sullo schermo (2° e 98° percentile), da chiaro (più fresco qui) a scuro (più caldo qui).
// Colori diversi dalla scala fissa apposta: il verde vorrebbe dire «nessuno stress» anche dove non lo è.
// Rampa RdPu (ColorBrewer): l'unica famiglia chiaro→scuro non usata da altre mappe (YlOrBr è l'altezza z_h,
// OrRd l'ammettenza, Reds l'edificato; la mappa sonora usa verde acqua, lilla e arancio).
export const UTCI_RAMP_RELATIVA = ['#feebe2', '#fcc5c0', '#fa9fb5', '#f768a1', '#c51b8a', '#7a0177'];
export const UTCI_RELATIVA_PERCENTILI = [0.02, 0.98];
export const UTCI_RELATIVA_SPAN_MIN = 1; // °C: sotto 1 °C di differenza la scala non si stira oltre
// Stati della bussola: riga = piacevolezza (sereno verde-azzurro, neutro grigio-viola, opprimente arancio-rosso),
// colonna = energia (poca gente chiaro, tanta gente scuro). Stessa griglia di bussola.json.
export { SOUND_STATE_COLORS } from './sound-colors.js'; // in un file puro, per i test in Node

export const DEBUG_MODE = false;