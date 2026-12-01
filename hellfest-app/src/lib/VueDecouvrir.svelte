<script>
  import { SvelteSet } from 'svelte/reactivity';
  import ChoixNiveau from './ChoixNiveau.svelte';
  import BadgeNiveau from './BadgeNiveau.svelte';
  import BoutonsEcoute from './BoutonsEcoute.svelte';
  import {
    session,
    notes,
    avis,
    estEcoute,
    modifier,
    UTILISATEURS,
    autreUtilisateur,
    LONGUEUR_MAX_COMMENTAIRE,
  } from './notes.svelte.js';
  import { aDecouvrir, stats } from './stats.js';
  import { drapeau, nomPays, joliStyle, formatDateCourte } from './lineup.js';

  /** @type {{ groupes: import('./lineup.js').Groupe[] }} */
  let { groupes } = $props();

  const moi = $derived(/** @type {import('./notes.svelte.js').UtilisateurId} */ (session.utilisateur ?? 'mcchouffe'));
  const autre = $derived(autreUtilisateur(moi));
  const sonCrabe = $derived(autre === 'mcchouffe' ? '#crab-mcchouffe' : '#crab-jc');

  /** @type {SvelteSet<string>} */
  const passes = new SvelteSet(); // « Plus tard » : le temps de la session
  /** @type {string | null} */
  let courantSlug = $state(null); // groupe affiché, figé tant qu'on ne l'a pas noté
  /** @type {string | null} */
  let dernier = $state(null); // pour « Annuler »
  let imageErreur = $state(false);

  const file = $derived(
    aDecouvrir(groupes, notes[moi]).filter((g) => !passes.has(g.slug))
  );

  // On garde le même groupe à l'écran même si la file change (synchro, commentaire...)
  const courant = $derived(
    groupes.find((g) => g.slug === courantSlug && !estEcoute(moi, g.slug) && !passes.has(g.slug)) ??
      file[0] ??
      null
  );

  $effect(() => {
    const slug = courant?.slug ?? null;
    if (courantSlug !== slug) {
      courantSlug = slug;
      imageErreur = false;
    }
  });

  const avancement = $derived(stats(groupes, notes[moi]));
  const sonAvis = $derived(courant ? avis(autre, courant.slug) : null);
  const monAvis = $derived(courant ? avis(moi, courant.slug) : null);

  function remonterEnHaut() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** @param {import('./niveaux.js').NiveauOptionnel} niveau */
  function choisir(niveau) {
    if (niveau === null || !courant) return;
    dernier = courant.slug;
    modifier(courant.slug, { niveau }); // le groupe sort de la file -> le suivant s'affiche
    remonterEnHaut();
  }

  function plusTard() {
    if (!courant) return;
    passes.add(courant.slug);
    remonterEnHaut();
  }

  function annuler() {
    if (!dernier) return;
    modifier(dernier, { niveau: null });
    courantSlug = dernier;
    dernier = null;
    remonterEnHaut();
  }

  function revoirPasses() {
    passes.clear();
    remonterEnHaut();
  }
</script>

<section class="decouvrir" aria-label="Découvrir les groupes un par un">
  <header class="decouvrir-entete">
    <div class="compteur-decouvrir">
      <span class="font-display compteur-texte">
        <strong>{avancement.ecoutes}</strong> / {avancement.total} écoutés
      </span>
      <span class="restants">({file.length} restant{file.length > 1 ? 's' : ''})</span>
    </div>

    {#if dernier}
      <button type="button" class="btn-annuler" onclick={annuler}>
        ↩ Annuler
      </button>
    {/if}
  </header>

  {#if courant && monAvis}
    {#key courant.slug}
      {@const paysNom = nomPays(courant.pays)}
      {@const paysDrapeau = drapeau(courant.pays)}
      {@const styleTexte = joliStyle(courant.style)}
      <article class="carte-decouvrir">
        {#if courant.image && !imageErreur}
          <div class="media">
            <img
              src={courant.image}
              alt=""
              decoding="async"
              onerror={() => (imageErreur = true)}
            />
            <span class="badge-ordre">#{courant.ordre}</span>
          </div>
        {/if}

        <div class="corps">
          <div class="meta-haut">
            <span class="badge-scene">{courant.scene}</span>
            <span class="meta-jour">
              {courant.jour} {formatDateCourte(courant.date)} • #{courant.ordre}
            </span>
          </div>

          <h2 class="nom font-display">
            {courant.nom}
            {#if paysDrapeau}<span class="drapeau" title={paysNom}>{paysDrapeau}</span>{/if}
          </h2>

          {#if styleTexte || paysNom}
            <p class="sous-info">
              {#if styleTexte}<span>{styleTexte}</span>{/if}
              {#if styleTexte && paysNom}<span aria-hidden="true">·</span>{/if}
              {#if paysNom}<span>{paysNom}</span>{/if}
            </p>
          {/if}

          {#if sonAvis && (sonAvis.niveau !== null || sonAvis.commentaire)}
            <div class="avis-autre">
              <BadgeNiveau valeur={sonAvis.niveau} nom={UTILISATEURS[autre]} crabe={sonCrabe} />
              {#if sonAvis.commentaire}
                <p class="com-autre">« {sonAvis.commentaire} »</p>
              {/if}
            </div>
          {/if}

          {#if courant.description}
            <details class="bio">
              <summary>Bio</summary>
              <p>{courant.description}</p>
            </details>
          {/if}

          <div class="ecoute-zone">
            <span class="ecoute-label">Écouter</span>
            <BoutonsEcoute nom={courant.nom} />
          </div>

          <div class="choix-zone">
            <ChoixNiveau
              grand
              valeur={monAvis.niveau}
              ariaLabel={`Mon intérêt pour ${courant.nom}`}
              onchange={choisir}
            />
          </div>

          <details class="commentaire-details">
            <summary>
              💬 Commentaire{monAvis.commentaire.trim() ? ' (rempli)' : ''}
            </summary>
            <div class="editeur-commentaire">
              <textarea
                rows="3"
                placeholder="Ton avis avant de classer (ne fait pas passer au suivant)..."
                maxlength={LONGUEUR_MAX_COMMENTAIRE}
                aria-label={`Commentaire pour ${courant.nom}`}
                value={monAvis.commentaire}
                oninput={(e) => modifier(courant.slug, { commentaire: e.currentTarget.value })}
              ></textarea>
              <span class="compteur-chars">
                {monAvis.commentaire.length}/{LONGUEUR_MAX_COMMENTAIRE}
              </span>
            </div>
          </details>

          <button type="button" class="btn-plus-tard" onclick={plusTard}>
            ⏭ Plus tard
          </button>
        </div>
      </article>
    {/key}
  {:else if passes.size > 0}
    <div class="etat-boite">
      <h2 class="font-display">File presque terminée</h2>
      <p>Il ne reste que les <strong>{passes.size}</strong> groupe{passes.size > 1 ? 's' : ''} mis de côté pour cette session.</p>
      <button type="button" class="btn-primaire" onclick={revoirPasses}>
        Les revoir
      </button>
    </div>
  {:else}
    <div class="etat-boite">
      <h2 class="font-display">🤘 Tout est écouté !</h2>
      <p>Tu as classé les {avancement.total} groupes. Direction l'onglet Programme pour préparer Clisson.</p>
      <a href="#programme" class="btn-primaire">Voir le Programme</a>
    </div>
  {/if}
</section>

<style>
  .decouvrir {
    max-width: 560px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }

  .decouvrir-entete {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.55rem 0.85rem;
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
  }

  .compteur-decouvrir {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
    flex-wrap: wrap;
  }

  .compteur-texte {
    font-size: 0.9rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--hf-muted);
  }

  .compteur-texte strong {
    color: var(--hf-text);
  }

  .restants {
    font-size: 0.76rem;
    color: var(--hf-subtle);
  }

  .btn-annuler {
    height: 36px;
    padding: 0 0.75rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-red);
    color: var(--hf-text);
    font-size: 0.78rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .btn-annuler:hover {
    background-color: rgba(214, 41, 41, 0.16);
  }

  .carte-decouvrir {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    overflow: hidden;
  }

  .media {
    position: relative;
    aspect-ratio: 16 / 9;
    background-color: var(--hf-bg);
    border-bottom: 1px solid var(--hf-border);
    overflow: hidden;
  }

  .media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 22%;
    display: block;
  }

  .badge-ordre {
    position: absolute;
    top: 0.6rem;
    right: 0.6rem;
    background-color: rgba(14, 14, 14, 0.88);
    border: 1px solid var(--hf-border);
    color: var(--hf-text);
    font-family: 'Oswald', sans-serif;
    font-size: 0.78rem;
    padding: 0.15rem 0.5rem;
  }

  .corps {
    padding: 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .meta-haut {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .badge-scene {
    background-color: #1e1e1e;
    border: 1px solid #333333;
    border-left: 3px solid var(--hf-red);
    color: var(--hf-text);
    font-family: 'Oswald', sans-serif;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 0.14rem 0.55rem;
  }

  .meta-jour {
    font-size: 0.78rem;
    color: var(--hf-muted);
  }

  .nom {
    margin: 0;
    font-size: clamp(1.65rem, 6vw, 2.15rem);
    font-weight: 700;
    text-transform: uppercase;
    color: var(--hf-text);
    line-height: 1.1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.45rem;
  }

  .drapeau {
    font-size: 1.25rem;
    line-height: 1;
  }

  .sous-info {
    margin: -0.35rem 0 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--hf-muted);
  }

  .avis-autre {
    padding: 0.6rem 0.75rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
  }

  .com-autre {
    margin: 0;
    font-size: 0.82rem;
    line-height: 1.45;
    color: #d4d4d4;
  }

  .bio,
  .commentaire-details {
    border-top: 1px solid var(--hf-border);
    padding-top: 0.6rem;
  }

  .bio summary,
  .commentaire-details summary {
    cursor: pointer;
    font-family: 'Oswald', sans-serif;
    font-size: 0.82rem;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--hf-muted);
    user-select: none;
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .bio summary::-webkit-details-marker,
  .commentaire-details summary::-webkit-details-marker {
    display: none;
  }

  .bio summary::before,
  .commentaire-details summary::before {
    content: '▸';
    color: var(--hf-red);
  }

  .bio[open] summary::before,
  .commentaire-details[open] summary::before {
    content: '▾';
  }

  .bio summary:hover,
  .commentaire-details summary:hover {
    color: var(--hf-text);
  }

  .bio p {
    margin: 0.5rem 0 0;
    font-size: 0.84rem;
    line-height: 1.55;
    color: #cccccc;
  }

  .ecoute-zone {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.65rem 0.8rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
  }

  .ecoute-label {
    font-size: 0.74rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--hf-muted);
  }

  .choix-zone {
    padding-top: 0.15rem;
  }

  .editeur-commentaire {
    margin-top: 0.55rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .editeur-commentaire textarea {
    width: 100%;
    padding: 0.6rem 0.7rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    color: var(--hf-text);
    font-size: 0.85rem;
    font-family: inherit;
    line-height: 1.45;
    resize: vertical;
  }

  .editeur-commentaire textarea:focus {
    outline: none;
    border-color: var(--hf-red);
  }

  .compteur-chars {
    align-self: flex-end;
    font-size: 0.7rem;
    color: var(--hf-subtle);
  }

  .btn-plus-tard {
    width: 100%;
    min-height: 44px;
    background-color: transparent;
    border: 1px solid var(--hf-border);
    color: var(--hf-muted);
    font-size: 0.85rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
  }

  .btn-plus-tard:hover {
    color: var(--hf-text);
    border-color: #4a4a4a;
    background-color: var(--hf-elevated);
  }

  .etat-boite {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 2.25rem 1.25rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .etat-boite h2 {
    margin: 0;
    font-size: 1.5rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .etat-boite p {
    margin: 0;
    font-size: 0.88rem;
    color: var(--hf-muted);
    max-width: 40ch;
  }

  .etat-boite strong {
    color: var(--hf-text);
  }

  .btn-primaire {
    display: inline-block;
    margin-top: 0.25rem;
    padding: 0.65rem 1.2rem;
    background-color: var(--hf-red);
    border: none;
    color: var(--hf-text);
    text-decoration: none;
    font-size: 0.82rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    cursor: pointer;
  }

  .btn-primaire:hover {
    background-color: var(--hf-red-hover);
  }
</style>
