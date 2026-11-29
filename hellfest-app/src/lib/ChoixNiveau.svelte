<script>
  import { NIVEAUX } from './niveaux.js';

  /**
   * @type {{
   *   valeur?: import('./niveaux.js').NiveauOptionnel,
   *   onchange?: (niveau: import('./niveaux.js').NiveauOptionnel) => void,
   *   grand?: boolean,
   *   compact?: boolean,
   *   ariaLabel?: string,
   * }}
   */
  let {
    valeur = null,
    onchange,
    grand = false,
    compact = false,
    ariaLabel = 'Mon intérêt',
  } = $props();
</script>

<div class="choix" class:grand class:compact role="radiogroup" aria-label={ariaLabel}>
  {#each NIVEAUX as n (n.valeur)}
    <button
      type="button"
      role="radio"
      aria-checked={valeur === n.valeur}
      aria-label={n.libelle}
      title={n.libelle}
      style:--couleur={n.couleur}
      class:actif={valeur === n.valeur}
      onclick={() => onchange?.(valeur === n.valeur ? null : n.valeur)}
    >
      <span class="emoji" aria-hidden="true">{n.emoji}</span>
      {#if !compact}
        <span class="libelle">{grand ? n.libelle : n.court}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .choix {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.35rem;
  }

  .choix.grand {
    grid-template-columns: 1fr;
    gap: 0.6rem;
  }

  .choix.compact {
    display: inline-grid;
    grid-template-columns: repeat(4, auto);
    gap: 0.25rem;
  }

  button {
    min-height: 44px;
    padding: 0.3rem 0.25rem;
    border: 1.5px solid color-mix(in srgb, var(--couleur) 65%, transparent);
    background-color: var(--hf-bg);
    color: var(--hf-text);
    font: inherit;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.12rem;
    cursor: pointer;
    transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
  }

  button:hover {
    border-color: var(--couleur);
    background-color: color-mix(in srgb, var(--couleur) 16%, var(--hf-bg));
  }

  button:active {
    transform: scale(0.97);
  }

  button:focus-visible {
    outline: 2px solid var(--couleur);
    outline-offset: 1px;
  }

  button.actif {
    background-color: var(--couleur);
    border-color: var(--couleur);
    color: #ffffff;
    font-weight: 700;
  }

  .emoji {
    font-size: 1rem;
    line-height: 1;
  }

  .libelle {
    font-size: 0.68rem;
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .grand button {
    min-height: 3.4rem;
    flex-direction: row;
    justify-content: flex-start;
    gap: 0.75rem;
    padding: 0 1.1rem;
    border-width: 2px;
  }

  .grand .emoji {
    font-size: 1.35rem;
  }

  .grand .libelle {
    font-family: 'Oswald', sans-serif;
    font-size: 1.1rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .compact button {
    min-width: 36px;
    min-height: 36px;
    padding: 0;
  }

  @media (pointer: coarse) {
    .compact button {
      min-width: 42px;
      min-height: 44px;
    }
  }
</style>
