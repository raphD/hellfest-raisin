<script>
  import { session, notes, autreUtilisateur } from './notes.svelte.js';
  import { programme, immanquablesSolo, parJourEtScene, SECTIONS_PROGRAMME } from './stats.js';
  import { LIBELLES_JOURS } from './lineup.js';
  import LigneComparaison from './LigneComparaison.svelte';

  /** @type {{ groupes: import('./lineup.js').Groupe[] }} */
  let { groupes } = $props();

  let copieOk = $state(false);

  const moi = $derived(/** @type {import('./notes.svelte.js').UtilisateurId} */ (session.utilisateur ?? 'mcchouffe'));
  const autre = $derived(autreUtilisateur(moi));
  const liste = $derived(programme(groupes, notes[moi], notes[autre]));
  const solo = $derived(immanquablesSolo(groupes, notes[moi], notes[autre]));
  const sections = $derived(
    SECTIONS_PROGRAMME.map((s) => {
      const elements = liste.filter((x) => s.scores.includes(x.score));
      return {
        ...s,
        nb: elements.length,
        jours: parJourEtScene(elements),
      };
    })
  );

  async function copierProgramme() {
    /** @type {string[]} */
    const lignes = ['HELLRAISIN 27 – Programme McChouffe & JC'];

    for (const s of sections) {
      if (!s.jours.length) continue;
      lignes.push('', `=== ${s.titre} (${s.nb}) ===`);
      for (const j of s.jours) {
        lignes.push(`\n${LIBELLES_JOURS[j.jour] ?? j.jour}`);
        for (const sc of j.scenes) {
          lignes.push(`  • ${sc.scene} : ${sc.elements.map((x) => x.groupe.nom).join(', ')}`);
        }
      }
    }

    if (solo.length) {
      lignes.push('', `=== 🔥 À faire écouter (${solo.length}) ===`);
      for (const x of solo) {
        lignes.push(`  • ${x.groupe.nom} (${x.groupe.jour} · ${x.groupe.scene})`);
      }
    }

    try {
      await navigator.clipboard.writeText(lignes.join('\n'));
      copieOk = true;
      setTimeout(() => (copieOk = false), 2200);
    } catch {
      // Clipboard indisponible
    }
  }
</script>

<section class="vue-programme" aria-label="Programme à deux">
  <header class="bandeau-vue">
    <div class="bandeau-gauche">
      <div class="duo-crabes" aria-hidden="true">
        <svg class="crabe"><use href="#crab-mcchouffe" /></svg>
        <span class="sym">🔥</span>
        <svg class="crabe"><use href="#crab-jc" /></svg>
      </div>
      <div>
        <h2 class="font-display">Programme ({liste.length})</h2>
        <p>Classé par niveau commun, puis par jour et par scène.</p>
      </div>
    </div>

    {#if liste.length > 0 || solo.length > 0}
      <button type="button" class="btn-copier" onclick={copierProgramme}>
        {copieOk ? '✓ Programme copié !' : '📋 Copier le programme'}
      </button>
    {/if}
  </header>

  {#each sections as s (s.id)}
    {#if s.jours.length}
      <section class="section-niveau">
        <h2 class="titre-section font-display">
          {s.titre} <span class="nb-section">({s.nb})</span>
        </h2>

        <div class="programme-jours">
          {#each s.jours as j (j.jour)}
            <div class="jour-section">
              <div class="jour-entete">
                <span class="barre-rouge" aria-hidden="true"></span>
                <h3 class="font-display">{LIBELLES_JOURS[j.jour] ?? j.jour}</h3>
              </div>

              <div class="scenes-liste">
                {#each j.scenes as sc (sc.scene)}
                  <div class="scene-bloc">
                    <h4 class="badge-scene font-display">{sc.scene}</h4>
                    <div class="liste-lignes">
                      {#each sc.elements as x (x.groupe.slug)}
                        <LigneComparaison
                          groupe={x.groupe}
                          avisA={x.a}
                          avisB={x.b}
                          utilisateurA={moi}
                          utilisateurB={autre}
                          masquerJourScene
                          masquerEcoute
                        />
                      {/each}
                    </div>
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/each}

  {#if solo.length}
    <section class="section-solo">
      <header class="entete-solo">
        <h2 class="titre-section font-display">
          🔥 À faire écouter <span class="nb-section">({solo.length})</span>
        </h2>
        <p>Immanquable pour l'un, pas encore écouté par l'autre.</p>
      </header>

      <div class="liste-lignes">
        {#each solo as x (x.groupe.slug)}
          <LigneComparaison
            groupe={x.groupe}
            avisA={x.a}
            avisB={x.b}
            utilisateurA={moi}
            utilisateurB={autre}
            masquerEcoute
          />
        {/each}
      </div>
    </section>
  {/if}

  {#if !liste.length && !solo.length}
    <div class="etat-vide">
      <p>Le programme se remplira quand vous aurez écouté des groupes tous les deux.</p>
    </div>
  {/if}
</section>

<style>
  .vue-programme {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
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
    gap: 0.3rem;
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

  .sym {
    font-size: 1.15rem;
  }

  .bandeau-vue h2 {
    margin: 0;
    font-size: 1.35rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .bandeau-vue p,
  .entete-solo p {
    margin: 0.2rem 0 0;
    font-size: 0.8rem;
    color: var(--hf-muted);
  }

  .btn-copier {
    padding: 0.55rem 0.9rem;
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    color: var(--hf-text);
    font-size: 0.78rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;
    flex-shrink: 0;
  }

  .btn-copier:hover {
    border-color: var(--hf-red);
    background-color: var(--hf-elevated);
  }

  .section-niveau,
  .section-solo {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .section-solo {
    padding-top: 1.5rem;
    border-top: 1px solid var(--hf-border);
  }

  .titre-section {
    margin: 0;
    font-size: 1.35rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .nb-section {
    color: var(--hf-muted);
    font-weight: 500;
  }

  .programme-jours {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .jour-section {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }

  .jour-entete {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding-bottom: 0.4rem;
    border-bottom: 1px solid var(--hf-border);
  }

  .barre-rouge {
    width: 5px;
    height: 19px;
    background-color: var(--hf-red);
    display: inline-block;
  }

  .jour-entete h3 {
    margin: 0;
    font-size: 1.18rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .scenes-liste {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .scene-bloc {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .badge-scene {
    margin: 0;
    align-self: flex-start;
    padding: 0.16rem 0.65rem;
    background-color: #1e1e1e;
    border: 1px solid #333333;
    border-left: 3px solid var(--hf-red);
    color: var(--hf-text);
    font-size: 0.82rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .liste-lignes {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .etat-vide {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 2rem 1.25rem;
    text-align: center;
    color: var(--hf-muted);
    font-size: 0.88rem;
  }

  .etat-vide p {
    margin: 0;
  }
</style>
