import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aRattraper } from '../src/lib/stats.js';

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
  g('emperor', 'Samedi', 'TEMPLE'),
];

test("à rattraper : noté par l'autre, pas par moi, 🔥 d'abord, 💤 inclus", () => {
  const moi = { gojira: av(3), blink: av(null) };
  const autre = {
    gojira: av(2),
    kreator: av(1),
    watain: av(0),
    slayer: av(3),
    blink: av(2),
    emperor: av(3),
  };
  assert.deepEqual(
    aRattraper(groupes, moi, autre).map((x) => x.groupe.slug),
    ['slayer', 'emperor', 'blink', 'kreator', 'watain']
  );
});

test("à rattraper : vide si l'autre n'a rien noté", () => {
  assert.deepEqual(aRattraper(groupes, {}, undefined), []);
});
