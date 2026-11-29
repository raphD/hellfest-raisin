<script>
  import { session, notes, UTILISATEURS, autreUtilisateur } from './notes.svelte.js';
  import { stats } from './stats.js';
  import { NIVEAUX } from './niveaux.js';

  /** @type {{ groupes: import('./lineup.js').Groupe[] }} */
  let { groupes } = $props();

  const moi = $derived(/** @type {import('./notes.svelte.js').UtilisateurId} */ (session.utilisateur ?? 'mcchouffe'));
  const autre = $derived(autreUtilisateur(moi));
  const s = $derived({
    [moi]: stats(groupes, notes[moi]),
    [autre]: stats(groupes, notes[autre]),
  });

  /** @param {number} restants */
  function messageCourage(restants) {
    if (restants === 0) return 'Tout est écouté, prêt pour Clisson ! 🤘';
    if (restants <= 20) return `Dernière ligne droite : plus que ${restants} groupe${restants > 1 ? 's' : ''} !`;
    return `Plus que ${restants} groupes à écouter, courage !`;
  }
</script>

<section class="vue-stats" aria-label="Statistiques d'écoute">
  <div class="grille-duo">
    {#each [moi, autre] as u (u)}
      {@const st = s[u]}
      {@const restants = Math.max(0, st.total - st.ecoutes)}
      {@const crabe = u === 'mcchouffe' ? '#crab-mcchouffe' : '#crab-jc'}
      <article class="carte-stats" class:actif={u === moi}>
        <header class="carte-entete">
          <div class="qui-bloc">
            <svg class="crabe" aria-hidden="true"><use href={crabe} /></svg>
            <div>
              <h2 class="font-display">
                {UTILISATEURS[u]}
                {#if u === moi}<span class="tag-moi">[Toi]</span>{/if}
              </h2>
              <p class="score-global">
                <strong>{st.ecoutes} / {st.total}</strong> écoutés ({st.pourcent} %)
              </p>
            </div>
          </div>
          <span class="stat-pill">💬 {st.commentaires}</span>
        </header>

        <progress class="barre-globale" max={st.total || 1} value={st.ecoutes}></progress>

        <!-- Barre empilée de répartition des 4 niveaux -->
        {#if st.ecoutes > 0}
          <div class="barre-empilee" aria-label="Répartition par niveau d'intérêt">
            {#each NIVEAUX as n (n.valeur)}
              {@const count = st.repartition[n.valeur]}
              {#if count > 0}
                <div
                  class="segment"
                  style:width={`${(100 * count) / st.ecoutes}%`}
                  style:background-color={n.couleur}
                  title={`${n.emoji} ${n.libelle} : ${count}`}
                ></div>
              {/if}
            {/each}
          </div>
        {/if}

        <div class="repartition">
          {#each NIVEAUX as n (n.valeur)}
            <span class="niveau-pill" style:--couleur={n.couleur} title={n.libelle}>
              <span aria-hidden="true">{n.emoji}</span>
              <strong>{st.repartition[n.valeur]}</strong>
              <span class="niveau-court">{n.court}</span>
            </span>
          {/each}
        </div>

        <p class="message-courage">{messageCourage(restants)}</p>

        <div class="par-jour">
          {#each st.parJour as j (j.jour)}
            {@const pct = j.total ? Math.round((100 * j.ecoutes) / j.total) : 0}
            <div class="jour-ligne">
              <div class="jour-info">
                <span class="font-display jour-nom">{j.jour}</span>
                <span class="jour-nb">{j.ecoutes}/{j.total} ({pct} %)</span>
              </div>
              <progress class="barre-jour" max={j.total || 1} value={j.ecoutes}></progress>
            </div>
          {/each}
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .vue-stats {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .grille-duo {
    display: grid;
    grid-template-columns: repeat(1, minmax(0, 1fr));
    gap: 1rem;
  }

  @media (min-width: 820px) {
    .grille-duo {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .carte-stats {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .carte-stats.actif {
    border-color: rgba(214, 41, 41, 0.6);
  }

  .carte-entete {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .qui-bloc {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .crabe {
    width: 48px;
    height: 40px;
    flex-shrink: 0;
    display: block;
  }

  h2 {
    margin: 0;
    font-size: 1.35rem;
    text-transform: uppercase;
    color: var(--hf-text);
    line-height: 1.1;
  }

  .tag-moi {
    font-family: 'Inter', sans-serif;
    font-size: 0.68rem;
    font-weight: 600;
    color: var(--hf-red);
    margin-left: 0.35rem;
    vertical-align: middle;
  }

  .score-global {
    margin: 0.25rem 0 0;
    font-size: 0.82rem;
    color: var(--hf-muted);
  }

  .score-global strong {
    color: var(--hf-text);
  }

  .stat-pill {
    padding: 0.25rem 0.55rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    font-size: 0.78rem;
    color: var(--hf-text);
  }

  progress {
    width: 100%;
    appearance: none;
    border: none;
    background-color: var(--hf-border);
    overflow: hidden;
  }

  progress::-webkit-progress-bar {
    background-color: var(--hf-border);
  }

  progress::-webkit-progress-value {
    background-color: var(--hf-red);
    transition: width 0.25s ease;
  }

  progress::-moz-progress-bar {
    background-color: var(--hf-red);
  }

  .barre-globale {
    height: 9px;
  }

  .barre-empilee {
    width: 100%;
    height: 10px;
    background-color: var(--hf-bg);
    display: flex;
    overflow: hidden;
    gap: 2px;
  }

  .segment {
    height: 100%;
    transition: width 0.25s ease;
  }

  .repartition {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem;
  }

  @media (min-width: 480px) {
    .repartition {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .niveau-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    padding: 0.35rem 0.45rem;
    background-color: color-mix(in srgb, var(--couleur) 14%, var(--hf-bg));
    border: 1px solid color-mix(in srgb, var(--couleur) 65%, transparent);
    font-size: 0.78rem;
    color: var(--hf-text);
  }

  .niveau-court {
    font-size: 0.7rem;
    color: var(--hf-muted);
  }

  .message-courage {
    margin: 0;
    font-size: 0.78rem;
    color: var(--hf-muted);
  }

  .par-jour {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--hf-border);
  }

  .jour-ligne {
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
  }

  .jour-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.78rem;
  }

  .jour-nom {
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--hf-text);
  }

  .jour-nb {
    color: var(--hf-muted);
  }

  .barre-jour {
    height: 6px;
  }
</style>
