/**
 * @typedef {0 | 1 | 2 | 3} NiveauValeur
 * @typedef {NiveauValeur | null} NiveauOptionnel
 * @typedef {{ valeur: NiveauValeur, emoji: string, libelle: string, court: string, couleur: string }} NiveauInfo
 */

// Les 4 niveaux d'intérêt. null = pas encore écouté.
/** @type {readonly NiveauInfo[]} */
export const NIVEAUX = [
  { valeur: 3, emoji: '🔥', libelle: 'Immanquable', court: 'Immanquable', couleur: '#e53935' },
  { valeur: 2, emoji: '🤘', libelle: 'Très intéressé', court: 'Très', couleur: '#fb8c00' },
  { valeur: 1, emoji: '👍', libelle: 'Intéressé', court: 'Intéressé', couleur: '#43a047' },
  { valeur: 0, emoji: '💤', libelle: 'Balek 6000', court: 'Balek', couleur: '#757575' },
];

/**
 * @param {number | null | undefined} valeur
 * @returns {NiveauInfo | null}
 */
export const niveauInfo = (valeur) => NIVEAUX.find((n) => n.valeur === valeur) ?? null;

/**
 * @param {unknown} v
 * @returns {v is NiveauOptionnel}
 */
export const estNiveauValide = (v) =>
  v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3);

/**
 * Conversion des anciens avis (étoiles + cœur) vers le nouveau format { niveau, commentaire, maj }.
 * @param {any} avis
 */
export function convertirAncienAvis(avis) {
  if (!avis || typeof avis !== 'object' || 'niveau' in avis) return avis;
  const { note = 0, coeur = false, commentaire = '', maj } = avis;
  /** @type {NiveauOptionnel} */
  let niveau = null;
  if (coeur) niveau = 3;
  else if (note >= 4) niveau = 2;
  else if (note === 3) niveau = 1;
  else if (note >= 1) niveau = 0;
  return maj !== undefined ? { niveau, commentaire, maj } : { niveau, commentaire };
}

/**
 * @param {Record<string, any>} [notesU={}]
 * @returns {Record<string, import('./notes.svelte.js').Avis>}
 */
export const convertirAnciennesNotes = (notesU = {}) =>
  Object.fromEntries(
    Object.entries(notesU ?? {}).map(([slug, a]) => [slug, convertirAncienAvis(a)])
  );
