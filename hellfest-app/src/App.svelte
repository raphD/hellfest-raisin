<script>
  import Mascottes from './lib/Mascottes.svelte';
  import Connexion from './lib/Connexion.svelte';
  import Onglets from './lib/Onglets.svelte';
  import IndicateurSynchro from './lib/IndicateurSynchro.svelte';
  import Filtres from './lib/Filtres.svelte';
  import CarteGroupe from './lib/CarteGroupe.svelte';
  import TableauGroupes from './lib/TableauGroupes.svelte';
  import VueDecouvrir from './lib/VueDecouvrir.svelte';
  import VueRattraper from './lib/VueRattraper.svelte';
  import VueProgramme from './lib/VueProgramme.svelte';
  import VueDebats from './lib/VueDebats.svelte';
  import VueStats from './lib/VueStats.svelte';
  import {
    session,
    notes,
    avis,
    chargerNotes,
    seDeconnecter,
    exporterNotes,
    UTILISATEURS,
    autreUtilisateur,
  } from './lib/notes.svelte.js';
  import { demarrerSynchro, arreterSynchro } from './lib/synchro.svelte.js';
  import { aDecouvrir, aRattraper, programme, debats, stats } from './lib/stats.js';
  import {
    JOURS,
    LIBELLES_JOURS,
    SCENES,
    rang,
    normaliser,
    nomPays,
    joliStyle,
  } from './lib/lineup.js';

  const VUES = ['lineup', 'decouvrir', 'rattraper', 'programme', 'debats', 'stats'];
  /** @type {Record<string, string>} */
  const ANCIENNES = {
    tous: 'lineup',
    top: 'programme',
    coeurs: 'programme',
    desaccords: 'debats',
    avancement: 'stats',
  };

  const vueDepuisAdresse = () => {
    const h = typeof location !== 'undefined' ? location.hash.slice(1) : '';
    if (h.startsWith('jour-')) return 'lineup';
    return VUES.includes(h) ? h : (ANCIENNES[h] ?? 'lineup');
  };

  let vue = $state(vueDepuisAdresse());

  /** @type {import('./lib/lineup.js').Groupe[]} */
  let groupes = $state([]);
  let chargement = $state(true);
  /** @type {string | null} */
  let erreur = $state(null);

  // État des filtres et du tri (vue « Line-up »)
  let recherche = $state('');
  let jour = $state('');
  let scene = $state('');
  let style = $state('');
  let pays = $state('');
  let monNiveau = $state('');
  let sonNiveau = $state('');
  /** @type {'affiche' | 'nom' | 'niveau'} */
  let tri = $state('affiche');
  /** @type {'cartes' | 'tableau'} */
  let affichage = $state('cartes');

  $effect(() => {
    const majVue = () => {
      const nouvelle = vueDepuisAdresse();
      if (nouvelle !== vue) {
        vue = nouvelle;
        if (!location.hash.startsWith('#jour-')) {
          window.scrollTo({ top: 0 });
        }
      }
    };
    window.addEventListener('hashchange', majVue);
    return () => window.removeEventListener('hashchange', majVue);
  });

  $effect(() => {
    const u = session.utilisateur;
    void navigator.storage?.persist?.();
    if (!u) {
      arreterSynchro();
      return;
    }
    void chargerNotes().then(() => {
      if (session.utilisateur === u) {
        void demarrerSynchro();
      }
    });
    return () => arreterSynchro();
  });

  $effect(() => {
    const controller = new AbortController();
    chargement = true;
    erreur = null;

    fetch('/lineup.json', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        groupes = data;
        chargement = false;
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        erreur = `Impossible de charger le line-up (${e.message})`;
        chargement = false;
      });

    return () => controller.abort();
  });

  const moi = $derived(session.utilisateur);
  const autre = $derived(autreUtilisateur(moi));
  const monCrabe = $derived(moi === 'mcchouffe' ? '#crab-mcchouffe' : '#crab-jc');

  // Avancement rapide de l'utilisateur courant
  const mesStats = $derived(moi ? stats(groupes, notes[moi]) : null);

  // Compteurs des badges sur les onglets
  const compteursOnglets = $derived.by(() => {
    if (!moi || groupes.length === 0) return {};
    return {
      decouvrir: aDecouvrir(groupes, notes[moi]).length,
      rattraper: aRattraper(groupes, notes[moi], notes[autre]).length,
      programme: programme(groupes, notes[moi], notes[autre]).length,
      debats: debats(groupes, notes[moi], notes[autre]).length,
    };
  });

  const styles = $derived(
    [...new Set(groupes.map((g) => g.style).filter(/** @returns {s is string} */ (s) => Boolean(s)))].sort(
      (a, b) => joliStyle(a).localeCompare(joliStyle(b), 'fr')
    )
  );

  const listePays = $derived(
    [...new Set(groupes.map((g) => g.pays).filter(/** @returns {p is string} */ (p) => Boolean(p)))]
      .map((code) => ({ code, nom: nomPays(code) }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  );

  /**
   * @param {string} filtre
   * @param {import('./lib/notes.svelte.js').Avis} avisU
   */
  const correspondAvis = (filtre, avisU) => {
    if (filtre === '') return true;
    if (filtre === 'aucun') return avisU.niveau === null;
    if (filtre === 'commente') return Boolean(avisU.commentaire?.trim());
    return avisU.niveau === Number(filtre);
  };

  const filtres = $derived.by(() => {
    const q = normaliser(recherche.trim());
    return groupes.filter((g) => {
      const monAvis = avis(moi, g.slug);
      const sonAvis = avis(autre, g.slug);
      return (
        (!jour || g.jour === jour) &&
        (!scene || g.scene === scene) &&
        (!style || g.style === style) &&
        (!pays || g.pays === pays) &&
        correspondAvis(monNiveau, monAvis) &&
        correspondAvis(sonNiveau, sonAvis) &&
        (!q ||
          normaliser(
            `${g.nom} ${g.style ?? ''} ${nomPays(g.pays)} ${g.pays ?? ''} ${g.scene} ${g.jour} ${monAvis.commentaire} ${sonAvis.commentaire}`
          ).includes(q))
      );
    });
  });

  // Regroupement Jour -> Scène -> Ordre de l'affiche (sections vides masquées)
  const sectionsParJour = $derived.by(() => {
    /** @type {Map<string, Map<string, import('./lib/lineup.js').Groupe[]>>} */
    const parJour = new Map();

    for (const g of filtres) {
      let parScene = parJour.get(g.jour);
      if (!parScene) {
        parScene = new Map();
        parJour.set(g.jour, parScene);
      }
      let liste = parScene.get(g.scene);
      if (!liste) {
        liste = [];
        parScene.set(g.scene, liste);
      }
      liste.push(g);
    }

    return [...parJour.entries()]
      .sort(([a], [b]) => rang(JOURS, a) - rang(JOURS, b) || a.localeCompare(b, 'fr'))
      .map(([nomJour, parScene]) => {
        const scenes = [...parScene.entries()]
          .sort(([a], [b]) => rang(SCENES, a) - rang(SCENES, b) || a.localeCompare(b, 'fr'))
          .map(([nomScene, liste]) => ({
            scene: nomScene,
            groupes: [...liste].sort(
              (a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, 'fr')
            ),
          }));

        const totalJour = scenes.reduce((acc, s) => acc + s.groupes.length, 0);
        return {
          jour: nomJour,
          libelle: LIBELLES_JOURS[nomJour] ?? nomJour,
          total: totalJour,
          scenes,
        };
      });
  });

  // Liste à plat pour les tris nom / mon niveau et la vue tableau
  const listeTriee = $derived.by(() => {
    const copie = [...filtres];
    if (tri === 'nom') {
      return copie.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    }
    if (tri === 'niveau') {
      return copie.sort((a, b) => {
        const diff = (avis(moi, b.slug).niveau ?? -1) - (avis(moi, a.slug).niveau ?? -1);
        if (diff !== 0) return diff;
        return (
          rang(JOURS, a.jour) - rang(JOURS, b.jour) ||
          rang(SCENES, a.scene) - rang(SCENES, b.scene) ||
          a.ordre - b.ordre ||
          a.nom.localeCompare(b.nom, 'fr')
        );
      });
    }
    return copie.sort(
      (a, b) =>
        rang(JOURS, a.jour) - rang(JOURS, b.jour) ||
        rang(SCENES, a.scene) - rang(SCENES, b.scene) ||
        a.ordre - b.ordre ||
        a.nom.localeCompare(b.nom, 'fr')
    );
  });

  function reinitialiserFiltres() {
    recherche = '';
    jour = '';
    scene = '';
    style = '';
    pays = '';
    monNiveau = '';
    sonNiveau = '';
  }

  function remonterEnHaut() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

<Mascottes />

{#if !moi}
  <Connexion />
{:else}
  <div class="page" id="haut">
    <!-- HEADER ÉDITORIAL + SESSION + AVANCEMENT -->
    <header class="entete">
      <div class="conteneur entete-interieur">
        <div class="entete-ligne">
          <div class="identite">
            <div class="monogramme" aria-hidden="true">
              <span class="font-display">H</span>
            </div>
            <div>
              <h1 class="titre font-display">
                HELLRAISIN 27 <span class="accent">• MCCHOUFFE &amp; JC</span>
              </h1>
              <p class="sous-titre font-display">
                THE ABSOLUTE EDITION • 17 – 20 JUIN 2027 • CLISSON
              </p>
            </div>
          </div>

          <div class="session-bloc">
            <svg class="crabe-session" aria-hidden="true"><use href={monCrabe} /></svg>
            <span class="session-texte">
              Connecté : <strong>{UTILISATEURS[moi]}</strong>
            </span>
            <span class="sep" aria-hidden="true">·</span>
            <button
              type="button"
              class="btn-changer"
              onclick={() => {
                arreterSynchro();
                seDeconnecter();
              }}
            >
              changer
            </button>
          </div>
        </div>

        <!-- Bandeau d'avancement rapide (cliquable vers l'onglet Stats) -->
        {#if mesStats}
          <a href="#stats" class="avancement-boite">
            <div class="avancement-texte">
              <span class="font-display avancement-nom">
                {UTILISATEURS[moi]} : <strong>{mesStats.ecoutes} / {mesStats.total}</strong> écoutés ({mesStats.pourcent}%)
              </span>
              {#if mesStats.repartition[3] > 0}
                <span class="avancement-feux">🔥 {mesStats.repartition[3]}</span>
              {/if}
            </div>
            <div
              class="barre-fond"
              role="progressbar"
              aria-valuenow={mesStats.pourcent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Avancement des écoutes"
            >
              <div class="barre-remplie" style:width={`${mesStats.pourcent}%`}></div>
            </div>
          </a>
        {/if}
      </div>
    </header>

    <!-- NAVIGATION PAR ONGLETS (en bas sur mobile, sous l'en-tête sur desktop) -->
    <Onglets {vue} compteurs={compteursOnglets} />

    <!-- BARRE COLLANTE : filtres + synchro sur « Line-up », synchro seule sur les autres vues -->
    {#if vue === 'lineup'}
      <Filtres
        bind:recherche
        bind:jour
        bind:scene
        bind:style
        bind:pays
        bind:monNiveau
        bind:sonNiveau
        nomAutre={UTILISATEURS[autre]}
        bind:tri
        bind:vue={affichage}
        {styles}
        {listePays}
        total={groupes.length}
        nbResultats={filtres.length}
        onReinitialiser={reinitialiserFiltres}
      />
    {:else}
      <div class="barre-synchro-collante">
        <div class="conteneur barre-synchro-interieur">
          <a href="#lineup" class="retour-tous">🎸 Voir tout le line-up</a>
          <IndicateurSynchro />
        </div>
      </div>
    {/if}

    <!-- CONTENU PRINCIPAL -->
    <main class="conteneur contenu-principal">
      {#if chargement}
        <div class="etat-boite">
          <p class="font-display etat-titre">Chargement du line-up...</p>
        </div>
      {:else if erreur}
        <div class="etat-boite etat-erreur" role="alert">
          <h2 class="font-display etat-titre">Erreur de chargement</h2>
          <p class="etat-texte">{erreur}</p>
        </div>
      {:else if vue === 'decouvrir'}
        <VueDecouvrir {groupes} />
      {:else if vue === 'rattraper'}
        <VueRattraper {groupes} />
      {:else if vue === 'programme'}
        <VueProgramme {groupes} />
      {:else if vue === 'debats'}
        <VueDebats {groupes} />
      {:else if vue === 'stats'}
        <VueStats {groupes} />
      {:else if filtres.length === 0}
        <div class="etat-boite">
          <h2 class="font-display etat-titre">Aucun groupe trouvé</h2>
          <p class="etat-texte">Aucun groupe ne correspond aux critères sélectionnés.</p>
          <button type="button" class="btn-primaire" onclick={reinitialiserFiltres}>
            Réinitialiser les filtres
          </button>
        </div>
      {:else if affichage === 'tableau'}
        <TableauGroupes groupes={listeTriee} />
      {:else if tri !== 'affiche'}
        <div class="grille-cartes">
          {#each listeTriee as g (g.slug)}
            <CarteGroupe groupe={g} afficherJourScene={true} />
          {/each}
        </div>
      {:else}
        {#if sectionsParJour.length > 1}
          <nav class="acces-jours" aria-label="Accès rapide par jour">
            {#each sectionsParJour as s (s.jour)}
              <a href={`#jour-${normaliser(s.jour)}`} class="lien-jour">
                <span class="font-display">{s.jour}</span>
                <span class="nb-jour">{s.total}</span>
              </a>
            {/each}
          </nav>
        {/if}

        <div class="sections-jours">
          {#each sectionsParJour as sectionJour (sectionJour.jour)}
            <section class="section-jour" id={`jour-${normaliser(sectionJour.jour)}`}>
              <header class="entete-jour">
                <div class="entete-jour-titre">
                  <span class="barre-rouge" aria-hidden="true"></span>
                  <h2 class="font-display">{sectionJour.libelle}</h2>
                </div>
                <span class="compteur-section">
                  {sectionJour.total} {sectionJour.total > 1 ? 'groupes' : 'groupe'}
                </span>
              </header>

              <div class="sections-scenes">
                {#each sectionJour.scenes as sectionScene (sectionScene.scene)}
                  <div class="section-scene">
                    <div class="entete-scene">
                      <h3 class="badge-titre-scene font-display">{sectionScene.scene}</h3>
                      <span class="compteur-scene">
                        {sectionScene.groupes.length}
                        {sectionScene.groupes.length > 1 ? 'groupes' : 'groupe'}
                      </span>
                    </div>

                    <div class="grille-cartes">
                      {#each sectionScene.groupes as g (g.slug)}
                        <CarteGroupe groupe={g} />
                      {/each}
                    </div>
                  </div>
                {/each}
              </div>
            </section>
          {/each}
        </div>
      {/if}
    </main>

    <!-- PIED DE PAGE -->
    <footer class="pied-page">
      <div class="conteneur pied-interieur">
        <div class="pied-info">
          <span class="font-display pied-marque">HELLRAISIN 27 • MCCHOUFFE &amp; JC</span>
          <span>— Notes en local (hors ligne) + synchro Cloudflare KV</span>
        </div>
        <div class="pied-actions">
          <button type="button" class="btn-pied" onclick={exporterNotes}>
            Exporter mes notes
          </button>
          <button type="button" class="btn-pied" onclick={remonterEnHaut}>
            ↑ Haut de page
          </button>
        </div>
      </div>
    </footer>
  </div>
{/if}

<style>
  .page {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    padding-bottom: 4rem;
  }

  @media (min-width: 768px) {
    .page {
      padding-bottom: 0;
    }
  }

  .entete {
    background-color: var(--hf-bg);
    border-bottom: 1px solid var(--hf-border);
  }

  .entete-interieur {
    padding-top: 0.9rem;
    padding-bottom: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .entete-ligne {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.85rem;
  }

  .identite {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    min-width: 0;
  }

  .monogramme {
    width: 40px;
    height: 40px;
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .monogramme span {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--hf-red);
    line-height: 1;
  }

  .titre {
    margin: 0;
    font-size: clamp(1.15rem, 3.2vw, 1.55rem);
    font-weight: 700;
    text-transform: uppercase;
    color: var(--hf-text);
    line-height: 1.05;
  }

  .titre .accent {
    color: var(--hf-red);
  }

  .sous-titre {
    margin: 0.25rem 0 0;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--hf-muted);
  }

  .session-bloc {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 0.35rem 0.65rem;
    font-size: 0.78rem;
    color: var(--hf-muted);
  }

  .crabe-session {
    width: 28px;
    height: 24px;
    flex-shrink: 0;
    display: block;
  }

  .session-texte strong {
    color: var(--hf-text);
  }

  .sep {
    color: var(--hf-subtle);
  }

  .btn-changer {
    background: transparent;
    border: none;
    padding: 0;
    color: var(--hf-red);
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
    font-family: inherit;
  }

  .btn-changer:hover {
    color: var(--hf-red-hover);
  }

  .avancement-boite {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 0.55rem 0.8rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    text-decoration: none;
    transition: border-color 0.15s ease;
  }

  .avancement-boite:hover {
    border-color: #404040;
  }

  .avancement-texte {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    font-size: 0.8rem;
    color: var(--hf-muted);
  }

  .avancement-nom {
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .avancement-nom strong {
    color: var(--hf-text);
  }

  .avancement-feux {
    color: #e53935;
    font-weight: 600;
    font-size: 0.78rem;
  }

  .barre-fond {
    width: 100%;
    height: 6px;
    background-color: var(--hf-border);
    overflow: hidden;
  }

  .barre-remplie {
    height: 100%;
    background-color: var(--hf-red);
    transition: width 0.25s ease;
  }

  .barre-synchro-collante {
    position: sticky;
    top: 0;
    z-index: 30;
    background-color: rgba(14, 14, 14, 0.96);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--hf-border);
  }

  .barre-synchro-interieur {
    padding-top: 0.55rem;
    padding-bottom: 0.55rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 0.75rem;
  }

  .retour-tous {
    font-size: 0.78rem;
    color: var(--hf-muted);
    text-decoration: none;
    transition: color 0.15s ease;
  }

  .retour-tous:hover {
    color: var(--hf-text);
  }

  .contenu-principal {
    flex: 1;
    width: 100%;
    padding-top: 1.25rem;
    padding-bottom: 2.5rem;
  }

  .acces-jours {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 1.5rem;
  }

  .lien-jour {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.4rem 0.75rem;
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    color: var(--hf-text);
    text-decoration: none;
    font-size: 0.85rem;
    text-transform: uppercase;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  .lien-jour:hover {
    background-color: var(--hf-elevated);
    border-color: var(--hf-red);
  }

  .nb-jour {
    font-size: 0.72rem;
    color: var(--hf-muted);
    background-color: var(--hf-bg);
    border: 1px solid var(--hf-border);
    padding: 0.05rem 0.35rem;
  }

  .sections-jours {
    display: flex;
    flex-direction: column;
    gap: 2.75rem;
  }

  .section-jour {
    scroll-margin-top: 185px;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .entete-jour {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-bottom: 0.55rem;
    border-bottom: 1px solid var(--hf-border);
  }

  .entete-jour-titre {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }

  .barre-rouge {
    width: 5px;
    height: 22px;
    background-color: var(--hf-red);
    display: inline-block;
    flex-shrink: 0;
  }

  .entete-jour h2 {
    margin: 0;
    font-size: clamp(1.25rem, 3vw, 1.6rem);
    font-weight: 700;
    text-transform: uppercase;
    color: var(--hf-text);
    line-height: 1.1;
  }

  .compteur-section {
    font-size: 0.78rem;
    color: var(--hf-muted);
    white-space: nowrap;
  }

  .sections-scenes {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  .section-scene {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .entete-scene {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .badge-titre-scene {
    margin: 0;
    display: inline-block;
    padding: 0.22rem 0.7rem;
    background-color: #1e1e1e;
    border: 1px solid #333333;
    border-left: 3px solid var(--hf-red);
    color: var(--hf-text);
    font-size: 0.9rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .compteur-scene {
    font-size: 0.74rem;
    color: var(--hf-subtle);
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

  .etat-boite {
    background-color: var(--hf-surface);
    border: 1px solid var(--hf-border);
    padding: 2.5rem 1.25rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .etat-erreur {
    border-color: var(--hf-red);
  }

  .etat-titre {
    margin: 0;
    font-size: 1.35rem;
    text-transform: uppercase;
    color: var(--hf-text);
  }

  .etat-texte {
    margin: 0;
    font-size: 0.85rem;
    color: var(--hf-muted);
    max-width: 44ch;
  }

  .btn-primaire {
    margin-top: 0.25rem;
    padding: 0.6rem 1.1rem;
    background-color: var(--hf-red);
    border: none;
    color: var(--hf-text);
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .btn-primaire:hover {
    background-color: var(--hf-red-hover);
  }

  .pied-page {
    border-top: 1px solid var(--hf-border);
    background-color: var(--hf-bg);
    padding: 1.25rem 0;
    margin-top: auto;
  }

  .pied-interieur {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    font-size: 0.76rem;
    color: var(--hf-subtle);
  }

  .pied-info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }

  .pied-marque {
    color: var(--hf-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .pied-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .btn-pied {
    background: transparent;
    border: 1px solid var(--hf-border);
    color: var(--hf-muted);
    padding: 0.4rem 0.7rem;
    font-size: 0.74rem;
    font-family: inherit;
    cursor: pointer;
    transition: color 0.15s ease, border-color 0.15s ease;
  }

  .btn-pied:hover {
    color: var(--hf-text);
    border-color: var(--hf-red);
  }
</style>
