<script>
  import { niveauInfo } from './niveaux.js';

  /**
   * @type {{
   *   valeur?: import('./niveaux.js').NiveauOptionnel,
   *   nom?: string,
   *   crabe?: string,
   * }}
   */
  let { valeur = null, nom = '', crabe = '' } = $props();

  const info = $derived(niveauInfo(valeur));
</script>

<span
  class="badge"
  class:ecoute={Boolean(info)}
  style:--couleur={info?.couleur ?? '#5c5c5c'}
  title={`${nom ? `${nom} : ` : ''}${info?.libelle ?? 'pas encore écouté'}`}
>
  {#if crabe}
    <svg class="crabe-mini" aria-hidden="true"><use href={crabe} /></svg>
  {/if}
  {#if nom}<span class="nom font-display">{nom}</span>{/if}
  <span class="emoji" aria-hidden="true">{info?.emoji ?? '…'}</span>
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.16rem 0.52rem;
    border: 1px solid color-mix(in srgb, var(--couleur) 70%, transparent);
    background-color: var(--hf-bg);
    color: var(--hf-muted);
    font-size: 0.78rem;
    white-space: nowrap;
    line-height: 1.2;
  }

  .badge.ecoute {
    background-color: color-mix(in srgb, var(--couleur) 16%, var(--hf-bg));
    color: var(--hf-text);
  }

  .crabe-mini {
    width: 18px;
    height: 15px;
    flex-shrink: 0;
    display: block;
  }

  .nom {
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .emoji {
    font-size: 0.85rem;
    line-height: 1;
  }
</style>
