// Isola in alto: dice cosa si vede sulla mappa (titolo e legenda della vista delle celle, come nel pannello Livelli)
// e cosa si sente (stato e brano). Legge solo lo store: non scrive niente, si può togliere senza toccare il resto.
// Con celle e musica spente sparisce. Al cambio di stato cambiano nome, colore e brano, senza altre animazioni.
import { vistaCelle, mood, audioEnabled, musicMode } from '../state/store.js';
import { NOMI_STATI } from '../data/stati-nomi.js';
import { SOUND_STATE_COLORS } from '../data/sound-colors.js';
import { AUDIO_BASE } from '../data/config.js';

const NOMI_MODI = { ia: 'IA', classica: 'Classica', metronomi: 'Metronomi', sottotraccia: 'Scale' };

function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
}

/** Luminosità relativa (0..1) di un colore #rrggbb: testo scuro sui colori chiari, bianco sugli scuri. */
function luminosita(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Legenda compatta: stessa scala, stesse classi e stessi stati del pannello, su fondo nero.
// La voce evidenziata nel pannello resta piena, le altre si attenuano.
function disegnaLegenda(legenda, voceId) {
    const box = el('span', `island-legend island-legend-${legenda.tipo}`);
    const spenta = id => voceId && id !== voceId;
    if (legenda.tipo === 'scala') {
        const barra = el('span', 'island-ramp');
        legenda.fasce.forEach(f => {
            const seg = el('span', 'island-ramp-seg');
            seg.style.flex = `0 0 ${f.larghezza}%`;
            seg.style.background = f.sfondo;
            seg.title = f.testo;
            if (spenta(f.id)) seg.classList.add('spenta');
            barra.append(seg);
        });
        const tacche = el('span', 'island-ticks');
        legenda.tacche.forEach(t => {
            const tk = el('span', null, t.label);
            tk.style.left = `${t.left}%`;
            tacche.append(tk);
        });
        box.append(barra, tacche);
    } else {
        // Classi (LCZ con il codice dentro il colore, UHI col nome) e stati della Mappa sonora col nome
        legenda.voci.forEach(v => {
            const chip = el('span', 'island-chip', v.codice ?? v.nome);
            chip.style.background = v.colore;
            chip.style.color = luminosita(v.colore) > 0.55 ? '#111' : '#fff';
            chip.title = v.codice ? `${v.codice} ${v.nome}` : v.nome;
            if (v.codice) chip.classList.add('con-codice');
            if (spenta(v.id)) chip.classList.add('spenta');
            box.append(chip);
        });
    }
    return box;
}

function blocco(id) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'island-item';
    b.id = id;
    b.hidden = true;
    const campione = document.createElement('span');
    campione.className = 'island-swatch';
    campione.setAttribute('aria-hidden', 'true');
    const testo = document.createElement('span');
    testo.className = 'island-text';
    b.append(campione, testo);
    return { b, campione, testo };
}

export function setupIsland() {
    const isola = document.createElement('div');
    isola.id = 'island';
    isola.className = 'island';
    isola.hidden = true;
    const vista = blocco('island-vista');
    vista.b.classList.add('island-vista');
    vista.campione.remove();
    let legendaDisegnata = null;
    const musica = blocco('island-musica');
    isola.append(vista.b, musica.b);
    document.body.append(isola);

    // Titoli e autori dei brani classici: lo stesso file che legge il pannello della Mappa sonora
    let brani = null;
    fetch(AUDIO_BASE + 'classica/manifest.json').then(r => r.json()).then(j => { brani = j; render(); }).catch(() => {});

    // Clic su «cosa vedi»: apre i Livelli sul gruppo delle celle
    vista.b.addEventListener('click', () => {
        const pannello = document.getElementById('layer-controls');
        if (pannello?.hidden) document.getElementById('layers-toggle')?.click();
        const gruppo = document.getElementById('toggle-lcz-vitality')?.closest('details');
        if (gruppo) { gruppo.open = true; gruppo.scrollIntoView({ block: 'start' }); }
        document.getElementById('lcz-legend')?.scrollIntoView({ block: 'nearest' });
    });
    // Clic su «cosa senti»: apre il pannello della Mappa sonora
    musica.b.addEventListener('click', () => {
        if (document.getElementById('compass-panel')?.hidden) document.getElementById('compass-open')?.click();
    });

    // Riga principale e, se c'è, una seconda riga più piccola (il brano)
    const scrivi = (blk, testo, azione, sotto = '') => {
        const tutto = sotto ? `${testo}. ${sotto}` : testo;
        if (blk.b.title === tutto) return; // il mood cambia spesso: si tocca il DOM solo se il testo cambia
        blk.testo.replaceChildren(testo);
        if (sotto) blk.testo.append(el('span', 'island-sotto', sotto));
        blk.b.title = tutto;
        blk.b.setAttribute('aria-label', `${tutto}. ${azione}`);
    };

    const render = () => {
        const m = mood.get();
        const v = vistaCelle.get();
        vista.b.hidden = !v;
        if (v) {
            scrivi(vista, v.voce ? `${v.titolo} · solo ${v.voce}` : v.titolo, 'Apri i livelli');
            // La legenda si ridisegna solo quando il pannello ne pubblica una nuova (cambio di vista o di voce)
            if (legendaDisegnata !== v) {
                legendaDisegnata = v;
                vista.b.querySelector('.island-legend')?.remove();
                vista.b.append(disegnaLegenda(v.legenda, v.voceId));
            }
        }
        const on = audioEnabled.get();
        musica.b.hidden = !on;
        if (on) {
            const stato = m?.stato;
            const modo = musicMode.get();
            musica.campione.style.background = stato ? SOUND_STATE_COLORS[stato] : 'transparent';
            musica.campione.classList.toggle('island-swatch-vuoto', !stato);
            const b = modo === 'classica' && stato ? brani?.[stato] : null;
            const testo = `${stato ? NOMI_STATI[stato] : 'In ascolto'} · ${NOMI_MODI[modo] ?? ''}`;
            scrivi(musica, testo, 'Apri la Mappa sonora', b ? `Brano: ${b.titolo}, ${b.autore}` : '');
        }
        isola.hidden = vista.b.hidden && musica.b.hidden;
    };
    vistaCelle.subscribe(render);
    mood.subscribe(render);
    audioEnabled.subscribe(render);
    musicMode.subscribe(render);
}
