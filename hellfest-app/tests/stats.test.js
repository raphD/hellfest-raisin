import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stats,
  aDecouvrir,
  programme,
  immanquablesSolo,
  debats,
  compatibilite,
} from '../src/lib/stats.js';
import { convertirAncienAvis } from '../src/lib/niveaux.js';

const g = (slug, jour = 'Dimanche', scene = 'MAINSTAGE 1', ordre = 1) => ({
  slug,
  nom: slug,
  jour,
  date: '2027-06-20',
  scene,
  ordre,
  style: null,
  pays: null,
  image: null,
  description: null,
});

const av = (niveau, commentaire = '') => ({
  niveau,
  commentaire,
  maj: '2027-01-01T00:00:00.000Z',
});

const groupes = [
  g('gojira'),
  g('kreator', 'Dimanche', 'FORGE'),
  g('watain', 'Dimanche', 'TEMPLE'),
  g('slayer', 'Samedi'),
  g('nile', 'Dimanche', 'ALTAR'),
  g('blink', 'Jeudi'),
];
const mc = { gojira: av(3), kreator: av(3), watain: av(0, 'bof'), nile: av(2), blink: av(null) };
const jc = { gojira: av(3), kreator: av(2), watain: av(3), slayer: av(3), nile: av(2) };

test('stats : écoutés et répartition (null = pas écouté)', () => {
  const s = stats(groupes, mc);
  assert.equal(s.ecoutes, 4);
  assert.deepEqual(s.repartition, { 3: 2, 2: 1, 1: 0, 0: 1 });
  assert.equal(s.commentaires, 1);
});

test("découvrir : non écoutés, ceux que l'autre adore d'abord", () => {
  assert.deepEqual(
    aDecouvrir(groupes, mc, jc).map((x) => x.slug),
    ['slayer', 'blink']
  );
});

test('programme : somme ≥ 4, triée', () => {
  assert.deepEqual(
    programme(groupes, mc, jc).map((x) => `${x.groupe.slug}:${x.score}`),
    ['gojira:6', 'kreator:5', 'nile:4']
  );
});

test("immanquables solo : 🔥 d'un côté, pas écouté de l'autre", () => {
  assert.deepEqual(
    immanquablesSolo(groupes, mc, jc).map((x) => x.groupe.slug),
    ['slayer']
  );
});

test('débats : écart ≥ 2', () => {
  assert.deepEqual(
    debats(groupes, mc, jc).map((x) => `${x.groupe.slug}:${x.ecart}`),
    ['watain:3']
  );
});

test('compatibilité masquée sous 10 groupes communs', () => {
  assert.equal(compatibilite(groupes, mc, jc), null);
});

test('conversion des anciens avis', () => {
  assert.equal(convertirAncienAvis({ note: 2, coeur: true }).niveau, 3);
  assert.equal(convertirAncienAvis({ note: 5, coeur: false }).niveau, 2);
  assert.equal(convertirAncienAvis({ note: 3 }).niveau, 1);
  assert.equal(convertirAncienAvis({ note: 1 }).niveau, 0);
  assert.equal(convertirAncienAvis({ note: 0 }).niveau, null);
  assert.deepEqual(convertirAncienAvis({ niveau: 2, commentaire: 'x' }), {
    niveau: 2,
    commentaire: 'x',
  });
});
