// «Cita»: tasto tra i comandi della mappa e finestra con i modi per citare CityRhythm.
//
// Il DOI è quello «di concetto» di Zenodo (porta sempre all'ultima versione), così resta giusto dopo ogni release.
// Gli autori sono quelli di CITATION.cff, nello stesso ordine: se cambiano lì, vanno cambiati anche qui.
// La finestra usa lo stile dell'informativa privacy (classe privacy-dialog in style.css), animazioni comprese.

// La versione si legge da package.json (stessa di CITATION.cff e dell'ultima release su Zenodo): si aggiorna da sola.
import { version as VERSIONE } from '../../package.json';

const DOI = '10.5281/zenodo.15641270';
const URL_DOI = `https://doi.org/${DOI}`;
const ANNO = 2026;

const AUTORI = [
    ['Marchesani', 'Graziano Enzo', 'G. E.'],
    ['Cocci Grifoni', 'Roberta', 'R.'],
    ['Bernabei', 'Maria Simonetta', 'M. S.'],
    ['Malavolta', 'Simone', 'S.'],
    ['Riera', 'Dajla', 'D.'],
    ['Khodaparast', 'Mohammadjavad', 'M.'],
    ["D'Onofrio", 'Rosalba', 'R.'],
];

const apaAutori = AUTORI.map(([c, , i]) => `${c}, ${i}`);
const FORMATI = {
    APA: `${apaAutori.slice(0, -1).join(', ')}, & ${apaAutori.at(-1)} (${ANNO}). CityRhythm (v${VERSIONE}) [Software]. Zenodo. ${URL_DOI}`,
    BibTeX: `@software{marchesani_cityrhythm_${ANNO},
  author    = {${AUTORI.map(([c, n]) => `${c}, ${n}`).join(' and ')}},
  title     = {CityRhythm},
  version   = {${VERSIONE}},
  year      = {${ANNO}},
  publisher = {Zenodo},
  doi       = {${DOI}},
  url       = {${URL_DOI}}
}`,
    Testo: `${AUTORI.map(([c, n]) => `${n} ${c}`).join(', ')}, CityRhythm, versione ${VERSIONE}, Università di Camerino, ${ANNO}. DOI ${DOI}`,
};

function el(tag, attrs = {}, ...figli) {
    const nodo = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'text') nodo.textContent = v;
        else nodo.setAttribute(k, v);
    }
    nodo.append(...figli);
    return nodo;
}

let dialogo = null;
let fuoco = null;

function costruisci() {
    const chiudi = el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Chiudi', text: '×' });
    const testa = el('header', { class: 'drawer-head' }, el('h2', { id: 'cita-titolo', class: 'drawer-title', text: 'Cita CityRhythm' }), chiudi);

    const testo = el('pre', { class: 'cita-testo' });
    const formati = el('div', { class: 'seg cita-formati', role: 'group', 'aria-label': 'Formato della citazione' });
    const scegli = nome => {
        testo.textContent = FORMATI[nome];
        formati.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === nome)));
    };
    for (const nome of Object.keys(FORMATI)) {
        const b = el('button', { type: 'button', 'data-f': nome, text: nome });
        b.addEventListener('click', () => scegli(nome));
        formati.append(b);
    }
    scegli('APA');

    const copia = el('button', { type: 'button', class: 'btn', text: 'Copia' });
    copia.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(testo.textContent); copia.textContent = 'Copiato'; }
        catch (e) { copia.textContent = 'Copia non riuscita'; }
        setTimeout(() => { copia.textContent = 'Copia'; }, 2000);
    });
    const zenodo = el('a', { class: 'btn', href: URL_DOI, target: '_blank', rel: 'noopener noreferrer', text: 'Apri su Zenodo ↗' });

    const corpo = el('div', { class: 'drawer-body privacy-corpo' },
        el('p', { class: 'cita-grazie', text: 'Grazie' }),
        el('p', { text: 'Se CityRhythm ti è stato utile per uno studio, una lezione o un progetto, il modo migliore per ringraziare è citarlo.' }),
        formati, testo,
        el('div', { class: 'cita-azioni' }, el('span', { class: 'cita-doi', text: `Versione ${VERSIONE} · DOI ${DOI}` }), el('span', {}, copia, zenodo)),
        el('p', { class: 'note', text: 'Codice con licenza GPL-3.0; i dati hanno le loro licenze, elencate nei crediti.' }));

    const d = el('dialog', { id: 'cita-dialog', class: 'privacy-dialog', 'aria-labelledby': 'cita-titolo' }, testa, corpo);
    chiudi.addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { fuoco?.focus?.(); fuoco = null; });
    document.body.append(d);
    return d;
}

export function apriCita() {
    fuoco = document.activeElement;
    dialogo ??= costruisci();
    if (!dialogo.open) dialogo.showModal();
}

export function setupCita() {
    document.getElementById('cite-button')?.addEventListener('click', apriCita);
}
