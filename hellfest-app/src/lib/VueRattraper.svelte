<script>
  import CarteGroupe from './CarteGroupe.svelte';
  import { session, notes, modifier, UTILISATEURS, autreUtilisateur } from './notes.svelte.js';
  import { aRattraper } from './stats.js';
  import { NIVEAUX } from './niveaux.js';

  /** @type {{ groupes: import('./lineup.js').Groupe[] }} */
  let { groupes } = $props();

  const moi = $derived(/** @type {import('./notes.svelte.js').UtilisateurId} */ (session.utilisateur ?? 'mcchouffe'));
  const autre = $derived(autreUtilisateur(moi));
  const monCrabe = $derived(moi === 'mcchouffe' ? '#crab-mcchouffe' : '#crab-jc');
  const sonCrabe = $derived(autre === 'mcchouffe' ? '#crab-mcchouffe' : '#crab-jc');

  const tous = $derived(aRattraper(groupes, notes[moi], notes[autre]));

  /** @type {import('./niveaux.js').NiveauOptionnel} */
  let filtre = $state(null); // null = tous, sinon un niveau (0 à 3)
  const liste = $derived(filtre === null ? tous : tous.filter((x) => x.autre.niveau === filtre));

  /** @param {import('./niveaux.js').NiveauValeur} niveau */
  const compte = (niveau) => tous.filter((x) => x.autre.niveau === niveau).length;

  // « Annuler » : on retient le dernier groupe classé depuis cette vue
  /** @type {string | null} */
  let dernier = $state(null);
  /** @type {Set<string> | null} */
  let avant = null;

  $effect(() => {
    const u = moi;
    const slugs = new Set(tous.map((x) => x.groupe.slug));
    if (avant) {
      const sorti = [...avant].find(
        (s) => !slugs.has(s) && notes[u]?.[s]?.niveau !== null && notes[u]?.[s]?.niveau !== undefined
      );
      if (sorti) dernier = sorti;
    }
    avant = slugs;
  });

  function annuler() {
    if (!dernier) return;
    modifier(dernier, { niveau: null });
    dernier = null;
  }
</script>

<section class="rattraper" aria-label="Groupes à rattraper">
  <header class="bandeau-vue">
    <div class="bandeau-gauche">
      <div class="duo-crabes" aria-hidden="true">
        <svg class="crabe"><use href={sonCrabe} /></svg>
        <span class="fleche">→</span>
        <svg class="crabe"><use href={monCrabe} /></svg>
      </div>
      <div>
        <h2 class="font-display">👀 Ce que {UTILISATEURS[autre]} a écouté et pas toi ({tous.length})</h2>
        <p>Ses 🔥 en premier, puis 🤘, 👍 et 💤. Classe un groupe directement pour le sortir de la liste.</p>
      </div>
    </div>

    {#if dernier}
      <button type="button" class="btn-annuler" onclick={annuler}>
        ↩ Annuler
      </button>
    {/if}
  </header>

  <div class="filtres" role="group" aria-label={`Filtrer par l'avis de ${UTILISATEURS[autre]}`}>
    <button
      type="button"
      class="filtre-btn"
      aria-pressed={filtre === null}
      onclick={() => (filtre = null)}
    >
      Tous ({tous.length})
    </button>
    {#each NIVEAUX as n (n.valeur)}
      {@const nb = compte(n.valeur)}
      <button
        type="button"
        class="filtre-btn"
        aria-pressed={filtre === n.valeur}
        style:--couleur={n.couleur}
        disabled={nb === 0}
        title={n.libelle}
        onclick={() => (filtre = n.valeur)}
      >
        <span>{n.emoji}</span>
        <span>{nb}</span>
      </button>
    {/each}
  </div>

  {#if liste.length > 0}
    <div class="grille-cartes">
      {#each liste as x (x.groupe.slug)}
        <CarteGroupe groupe={x.groupe} afficherJourScene />
      {/each}
    </div>
  {:else if tous.length > 0}
    <div class="etat-vide">
      <p>Rien dans ce filtre.</p>
      <button type="button" class="btn-tous" onclick={() => (filtre = null)}>
        Afficher les {tous.length} groupes
      </button>
    </div>
  {:else}
    <div class="etat-vide">
      <p>🤘 Tu es à jour : tout ce que {UTILISATEURS[autre]} a écouté, tu l'as classé aussi.</p>
    </div>
  {/if}
</section>

<style>
  .rattraper {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .bandeau-vue {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 1rem 1.15rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .bandeau-gauche {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }

  .duo-crabes {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.4rem 0.65rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    flex-shrink: 0;
  }

  .crabe {
    width: 40px;
    height: 34px;
    display: block;
  }

  .fleche {
    color: var(--hf-red);
    font-weight: 700;
  }

  h2 {
    margin: 0;
    font-size: 1.35rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .bandeau-vue p {
    margin: 0.2rem 0 0;
    font-size: 0.8rem;
    color: var(--hf-muted);
  }

  .btn-annuler {
    height: 40px;
    padding: 0 0.85rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-red);
    color: var(--hf-text);
    font-size: 0.8rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.15s ease;
  }

  .btn-annuler:hover {
    background-color: rgba(214, 41, 41, 0.16);
  }

  .filtres {
    display: flex;
    gap: 0.45rem;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 0.15rem 0;
  }

  .filtres::-webkit-scrollbar {
    display: none;
  }

  .filtre-btn {
    flex: none;
    min-height: 44px;
    padding: 0 0.9rem;
    border: 1.5px solid color-mix(in srgb, var(--couleur, #8e8e8e) 70%, transparent);
    background-color: var(--hf-surface);
    color: var(--hf-text);
    font-size: 0.82rem;
    font-weight: 500;
    font-family: inherit;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
  }

  .filtre-btn:hover:not(:disabled) {
    border-color: var(--couleur, var(--hf-text));
    background-color: color-mix(in srgb, var(--couleur, #8e8e8e) 18%, var(--hf-surface));
  }

  .filtre-btn[aria-pressed='true'] {
    background-color: var(--couleur, var(--hf-red));
    border-color: var(--couleur, var(--hf-red));
    color: #ffffff;
    font-weight: 700;
  }

  .filtre-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .grille-cartes {
    display: grid;
    grid-template-columns: repeat(1, minmax(0, 1fr));
    gap: 1rem;
  }

  @media (min-width: 680px) {
    .grille-cartes {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 1100px) {
    .grille-cartes {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .etat-vide {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 2rem 1.25rem;
    text-align: center;
    color: var(--hf-muted);
    font-size: 0.88rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .etat-vide p {
    margin: 0;
  }

  .btn-tous {
    padding: 0.55rem 1rem;
    background-color: var(--hf-red);
    border: none;
    color: var(--hf-text);
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    cursor: pointer;
  }

  .btn-tous:hover {
    background-color: var(--hf-red-hover);
  }
</style>
