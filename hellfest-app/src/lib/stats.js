// Calculs à deux, sur les niveaux (3 🔥, 2 🤘, 1 👍, 0 💤, null = pas écouté).
// Fonctions pures, sans Svelte : testables avec `npm test`.
import { JOURS, SCENES, rang } from './lineup.js';

/**
 * @typedef {import('./lineup.js').Groupe} Groupe
 * @typedef {import('./notes.svelte.js').Avis} Avis
 */

/** @type {Readonly<Avis>} */
const VIDE = Object.freeze({ niveau: null, commentaire: '' });

/**
 * @param {Record<string, Avis> | null | undefined} notesU
 * @param {string} slug
 * @returns {Avis}
 */
export const avisDe = (notesU, slug) => notesU?.[slug] ?? VIDE;

/**
 * @param {Avis} avis
 * @returns {boolean}
 */
const ecoute = (avis) => avis.niveau !== null && avis.niveau !== undefined;

/**
 * @param {Groupe} a
 * @param {Groupe} b
 * @returns {number}
 */
export const ordreAffiche = (a, b) =>
  rang(JOURS, a.jour) - rang(JOURS, b.jour) ||
  rang(SCENES, a.scene) - rang(SCENES, b.scene) ||
  a.ordre - b.ordre;

/**
 * Avancement et répartition par niveau d'une personne.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesU
 */
export function stats(groupes, notesU) {
  /** @type {Record<0 | 1 | 2 | 3, number>} */
  const repartition = { 3: 0, 2: 0, 1: 0, 0: 0 };
  let ecoutes = 0;
  for (const g of groupes) {
    const a = avisDe(notesU, g.slug);
    if (ecoute(a) && a.niveau !== null) {
      ecoutes++;
      repartition[a.niveau]++;
    }
  }
  const parJour = JOURS.map((jour) => {
    const liste = groupes.filter((g) => g.jour === jour);
    return {
      jour,
      total: liste.length,
      ecoutes: liste.filter((g) => ecoute(avisDe(notesU, g.slug))).length,
    };
  });
  return {
    total: groupes.length,
    ecoutes,
    pourcent: groupes.length ? Math.round((100 * ecoutes) / groupes.length) : 0,
    repartition,
    commentaires: groupes.filter((g) => Boolean(avisDe(notesU, g.slug).commentaire?.trim())).length,
    parJour,
  };
}

/**
 * Mélange une liste sans la modifier (Fisher-Yates).
 * @template T
 * @param {T[]} liste
 * @param {() => number} [aleatoire=Math.random]
 * @returns {T[]}
 */
export function melanger(liste, aleatoire = Math.random) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * File de l'onglet Découvrir : mes groupes non écoutés, dans un ordre aléatoire.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesMoi
 * @param {() => number} [aleatoire=Math.random]
 */
export function aDecouvrir(groupes, notesMoi, aleatoire = Math.random) {
  return melanger(
    groupes.filter((g) => !ecoute(avisDe(notesMoi, g.slug))),
    aleatoire
  );
}

// Programme : somme des deux niveaux, seulement si les deux ont écouté et aucun n'a mis 💤 (0)
// 6 = 🔥🔥 on y va · 5 = 🔥🤘 très probable · 4 = 🤘🤘 probable · 3 (🤘+👍) et 2 (👍+👍) = 👌 à caser si possible
export const SECTIONS_PROGRAMME = [
  { id: 'on-y-va', scores: [6], titre: '🔥🔥 On y va' },
  { id: 'tres-probable', scores: [5], titre: '🔥🤘 Très probable' },
  { id: 'probable', scores: [4], titre: '🤘🤘 Probable' },
  { id: 'a-caser', scores: [3, 2], titre: '👌 À caser si possible' },
];

/**
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesA
 * @param {Record<string, Avis> | null | undefined} notesB
 * @param {number} [scoreMin=2]
 */
export function programme(groupes, notesA, notesB, scoreMin = 2) {
  return groupes
    .map((g) => ({ groupe: g, a: avisDe(notesA, g.slug), b: avisDe(notesB, g.slug) }))
    .filter(
      ({ a, b }) =>
        ecoute(a) &&
        ecoute(b) &&
        /** @type {number} */ (a.niveau) > 0 &&
        /** @type {number} */ (b.niveau) > 0
    )
    .map((x) => ({ ...x, score: /** @type {number} */ (x.a.niveau) + /** @type {number} */ (x.b.niveau) }))
    .filter((x) => x.score >= scoreMin)
    .sort((x, y) => y.score - x.score || ordreAffiche(x.groupe, y.groupe));
}

/**
 * Immanquable pour un seul, l'autre n'a pas encore écouté : à lui faire écouter.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesA
 * @param {Record<string, Avis> | null | undefined} notesB
 */
export function immanquablesSolo(groupes, notesA, notesB) {
  return groupes
    .map((g) => ({ groupe: g, a: avisDe(notesA, g.slug), b: avisDe(notesB, g.slug) }))
    .filter(({ a, b }) => (a.niveau === 3 && !ecoute(b)) || (b.niveau === 3 && !ecoute(a)))
    .sort((x, y) => ordreAffiche(x.groupe, y.groupe));
}

/**
 * Débats : écart d'au moins 2 niveaux, les plus gros d'abord.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesA
 * @param {Record<string, Avis> | null | undefined} notesB
 * @param {number} [ecartMin=2]
 */
export function debats(groupes, notesA, notesB, ecartMin = 2) {
  return groupes
    .map((g) => ({ groupe: g, a: avisDe(notesA, g.slug), b: avisDe(notesB, g.slug) }))
    .filter(({ a, b }) => ecoute(a) && ecoute(b))
    .map((x) => ({
      ...x,
      ecart: Math.abs(/** @type {number} */ (x.a.niveau) - /** @type {number} */ (x.b.niveau)),
    }))
    .filter((x) => x.ecart >= ecartMin)
    .sort((x, y) => y.ecart - x.ecart || ordreAffiche(x.groupe, y.groupe));
}

/**
 * Regroupe une liste { groupe, ... } par jour puis par scène.
 * @template {{ groupe: Groupe }} T
 * @param {T[]} liste
 */
export function parJourEtScene(liste) {
  return JOURS.map((jour) => ({
    jour,
    scenes: SCENES.map((scene) => ({
      scene,
      elements: liste.filter((x) => x.groupe.jour === jour && x.groupe.scene === scene),
    })).filter((s) => s.elements.length > 0),
  })).filter((j) => j.scenes.length > 0);
}

/**
 * Compatibilité : part des groupes écoutés par les deux avec au plus 1 niveau d'écart.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesA
 * @param {Record<string, Avis> | null | undefined} notesB
 */
export function compatibilite(groupes, notesA, notesB) {
  const communs = groupes
    .map((g) => [avisDe(notesA, g.slug), avisDe(notesB, g.slug)])
    .filter(([a, b]) => ecoute(a) && ecoute(b));
  if (communs.length < 10) return null;
  const proches = communs.filter(
    ([a, b]) => Math.abs(/** @type {number} */ (a.niveau) - /** @type {number} */ (b.niveau)) <= 1
  ).length;
  return { pourcent: Math.round((100 * proches) / communs.length), sur: communs.length };
}

/**
 * À rattraper : écouté par l'autre, pas encore par moi.
 * Les mieux classés par l'autre d'abord (🔥 puis 🤘, 👍, 💤), puis l'ordre de l'affiche.
 * @param {Groupe[]} groupes
 * @param {Record<string, Avis> | null | undefined} notesMoi
 * @param {Record<string, Avis> | null | undefined} notesAutre
 */
export function aRattraper(groupes, notesMoi, notesAutre) {
  return groupes
    .map((g) => ({ groupe: g, moi: avisDe(notesMoi, g.slug), autre: avisDe(notesAutre, g.slug) }))
    .filter(({ moi, autre }) => !ecoute(moi) && ecoute(autre))
    .sort(
      (x, y) =>
        /** @type {number} */ (y.autre.niveau) - /** @type {number} */ (x.autre.niveau) ||
        ordreAffiche(x.groupe, y.groupe)
    );
}

