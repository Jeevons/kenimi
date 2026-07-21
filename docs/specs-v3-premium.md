# Spécifications v3 — Kenimi Premium
## Modules différenciants & stratégie multi-plateforme

**Version :** 3.0 (extension du spec v2 `specs-kine-saas.md`)
**Date :** 13 juillet 2026
**Statut :** Cadrage validé — prêt pour découpage en epics/stories
**Prérequis :** ce document étend le spec v2. Les entités `Tenant`, `User`, `Patient`, `Exercise`, `TestSession`, `TestEntry`, `CalculationResult`, `TrainingZone`, `TargetLoad` restent la fondation.

---

## TABLE DES MATIÈRES

1. [Repositionnement produit](#1-repositionnement-produit)
2. [Décision plateforme — usage tablette/mobile first](#2-décision-plateforme)
3. [Module A — Compagnon Patient (lien magique & adhérence)](#3-module-a--compagnon-patient)
4. [Module B — Index de Symétrie (LSI) & Retour au sport](#4-module-b--lsi--retour-au-sport)
5. [Module C — Protocoles evidence-based & périodisation](#5-module-c--protocoles--périodisation)
6. [Module D — Bilan & courrier médecin générés par IA](#6-module-d--bilan--courrier-ia)
7. [Module E — Mode Séance Live (cabinet)](#7-module-e--mode-séance-live)
8. [Module F — Rapport patient premium partageable](#8-module-f--rapport-patient-premium)
9. [Modèle de données consolidé (nouvelles entités)](#9-modèle-de-données-consolidé)
10. [API — nouveaux endpoints](#10-api--nouveaux-endpoints)
11. [Offres & tarification](#11-offres--tarification)
12. [Roadmap v3](#12-roadmap-v3)

---

## 1. Repositionnement produit

### 1.1 Du "calculateur de 1RM" au "cockpit du renforcement en cabinet"

Le v2 livre une calculatrice scientifique multi-tenant. Le v3 la transforme en outil de travail quotidien en fermant la boucle complète du renforcement musculaire en rééducation :

```
        TESTER ──────► PRESCRIRE ──────► SUIVRE ──────► PROUVER
      (v2: 1RM,      (Module C:        (Module A:      (Modules B, D, F:
       zones)         protocoles +      compagnon       LSI, bilan auto,
                      périodisation)    patient)        rapport patient)
```

**Le principe directeur (invariant produit) :** les décisions cliniques viennent exclusivement des formules validées et des règles déterministes. L'IA générative ne fait que **rédiger et expliquer** à partir de chiffres calculés — jamais décider ni inventer une valeur.

### 1.2 Le pain point n°1 adressé par le v3

> *« Je n'ai pas besoin de voir ce patient 5 fois par semaine, 1 à 2 séances suffisent — à condition qu'il travaille chez lui. Mais je n'ai aucun moyen de savoir s'il le fait, ni s'il fait les bons exercices. »*

C'est un problème vécu par la quasi-totalité des kinés (adhérence aux programmes à domicile estimée à 30-50 % dans la littérature). Le Module A (Compagnon Patient) en fait la killer feature du v3 : **le kiné voit enfin ce qui se passe entre les séances.**

---

## 2. Décision plateforme

> ⚠️ **SECTION REMPLACÉE (13/07/2026)** — La décision PWA ci-dessous a été invalidée au profit d'un pivot **Flutter natif multi-plateforme** (iOS, Android, macOS, Windows + web de secours). Voir `docs/strategie-migration-flutter.md`, désormais document directeur pour tout ce qui est plateforme, stack front, offline et distribution. Le constat d'usage (§2.1) et les exigences de continuité (§2.4) restent valables — seule l'implémentation change. Les modules A-F de ce document restent la référence fonctionnelle.

### 2.1 Constat d'usage

L'hypothèse implicite du v2 ("web app desktop") ne correspond pas au métier :

| Contexte | Appareil réel | Fréquence | Besoins |
|---|---|---|---|
| Sur le plateau, pendant la séance | **Tablette** (posée près du patient) ou téléphone | Quotidien, toute la journée | Gros boutons, saisie rapide, timer, lisible à 1 m, tolérant au Wi-Fi instable |
| Entre deux patients | **Téléphone** | Plusieurs fois/jour | Consultation fiche patient, alertes, notifications |
| Paperasse (bilans, courriers, facturation, stats) | **Ordinateur** | 1-2 fois/semaine | Densité d'information, clavier, export PDF |
| Le patient chez lui | **Son téléphone** | Quotidien | Zéro friction : pas de compte, pas d'app à installer |

Conclusion : le produit vit d'abord sur tablette et téléphone. Le desktop est le poste "administratif".

### 2.2 Options évaluées

| Option | Pour | Contre | Verdict |
|---|---|---|---|
| **A. PWA adaptative** (une seule app Next.js, layouts par contexte, installable, offline-tolerant) | Un seul codebase (stack v2 conservée) ; zéro store, zéro délai de review ; le lien patient DOIT être web de toute façon ; notifications push supportées sur iOS ≥ 16.4 et Android ; installable sur l'écran d'accueil | Moins "natif" au toucher ; accès capteurs limités (non nécessaire ici) ; nécessite un vrai travail de layouts adaptatifs, pas juste du responsive | ✅ **Retenue pour v3** |
| B. App native (Expo/React Native) + web | Feeling natif, push robustes, présence sur les stores (crédibilité) | Deuxième codebase à maintenir en solo ; reviews Apple/Google ; duplication de l'UI ; ne supprime pas le besoin du web (lien patient, desktop) | ⏸️ Réévaluée post-traction (V3.x) si les retours terrain l'exigent |
| C. Desktop app (Electron/Tauri) | — | Aucun besoin identifié : le desktop est déjà bien servi par le navigateur | ❌ Écartée |

**Décision : Option A.** Une seule application web, trois modes d'affichage explicites, installable en PWA. Le passage à une coquille native (Option B) reste possible plus tard sans réécriture puisque toute la logique vit déjà dans l'app web et l'API.

### 2.3 Les trois modes d'affichage (pas du simple responsive)

Ce ne sont pas des breakpoints cosmétiques : chaque mode a sa hiérarchie d'information et ses interactions propres.

| Mode | Déclencheur | Philosophie UI |
|---|---|---|
| **Cabinet** (tablette, 768-1280px tactile) | Défaut sur tablette ; activable manuellement | Plein écran par tâche. Cibles tactiles ≥ 56px, chiffres géants, timer visible en permanence, saisie au pavé numérique custom. Le mode Séance Live (Module E) est conçu pour ce mode d'abord. |
| **Poche** (téléphone, < 768px) | Défaut sur téléphone | Consultation et triage : liste patients, alertes d'adhérence, fiche patient résumée, validation rapide. Pas de saisie de session complète (possible mais non optimisé). |
| **Bureau** (desktop, > 1280px + pointeur) | Défaut sur desktop | Densité : tableaux, graphiques comparés, édition des bilans IA, gestion du cabinet, exports, facturation. |

Implémentation : détection par media queries + pointer type, préférence surchargeable par l'utilisateur (persistée dans `User.preferences.displayMode`). Composants partagés (atoms/molecules v2), templates de page distincts par mode (`templates/CabinetLayout`, `PocketLayout`, `DeskLayout`).

### 2.4 Continuité entre appareils ("zéro friction")

Exigence : commencer une action sur un appareil, la continuer sur un autre sans re-navigation ni perte de saisie.

**Principes d'architecture :**

1. **Le serveur est l'unique source de vérité, l'état est "reprennable".** Toute session de travail en cours (session de testing en saisie, séance live, bilan en édition) est persistée côté serveur en continu sous forme de **brouillon** (`draft`), pas seulement à la validation. Sauvegarde optimiste débouncée (~2 s) via TanStack Query mutations.
2. **Reprise explicite ("Handoff").** À l'ouverture de l'app sur n'importe quel appareil, si un brouillon actif existe (< 12 h), une bannière propose : *« Séance de testing en cours avec M. Diallo (commencée sur iPad à 14h12) — Reprendre »*. Un tap restaure l'écran exact avec les valeurs saisies.
3. **Temps réel léger.** Un canal WebSocket (ou SSE) par tenant pousse : invalidations de cache (un collègue modifie un patient), logs patients entrants (Module A), alertes. Pas de CRDT ni de sync engine complexe en v3 — le multi-écriture simultanée sur la même entité est un non-cas d'usage (un kiné, un patient, une séance).
4. **Tolérance offline ciblée (pas offline-first global).** Le Wi-Fi du cabinet peut flancher au fond du plateau. Le mode Séance Live et la saisie de testing fonctionnent sur une **file d'écriture locale** (IndexedDB) : chaque set validé est mis en file et synchronisé dès que le réseau revient, avec indicateur d'état (`synchronisé` / `en attente (3)`). Lecture : cache TanStack Query persisté. Le reste de l'app exige le réseau — assumé.
5. **Auth multi-appareil sans friction.** Better Auth : sessions longues révocables par appareil + **appairage par QR code** (le desktop affiche un QR, la tablette le scanne → connectée sans taper de mot de passe). Passkeys en cible.

**Nouvelle entité `WorkDraft`** — voir §9.

### 2.5 Ce que cette décision change au spec v2

- Les écrans v2 (§5 du spec v2) sont conservés mais re-déclinés : chaque écran précise son comportement dans les 3 modes (à faire lors des stories UI).
- L'écran "Nouvelle session de testing" (v2 §5.6) devient un écran **Cabinet-first**.
- NFR nouveaux : `NFR-P1` cibles tactiles ≥ 56px en mode Cabinet ; `NFR-P2` toute saisie survivant à un refresh/changement d'appareil via `WorkDraft` ; `NFR-P3` saisie de set fonctionnelle sans réseau, resync < 5 s au retour du réseau ; `NFR-P4` PWA installable (manifest + service worker), Lighthouse PWA ≥ 90.

---

## 3. Module A — Compagnon Patient

> **Le module signature du v3.** Objectif : que le kiné sache si le patient a travaillé chez lui, quoi, à quelle charge, avec quelle douleur — sans imposer au patient ni compte ni installation.

### 3.1 Principe

1. Le kiné assigne un **programme à domicile** au patient (généré par le Module C ou composé manuellement).
2. Kenimi génère un **lien magique** unique (`https://go.kenimi.io/p/{token}`), envoyé par SMS/email ou affiché en QR code en fin de séance.
3. Le patient ouvre le lien sur son téléphone : page web mobile, **zéro compte, zéro app, zéro mot de passe**. Il voit ses séances du jour, coche ses séries, note douleur et difficulté.
4. Tout remonte en temps réel sur le dashboard du kiné : score d'adhérence, alertes de dérive, historique.

### 3.2 Parcours patient (web mobile, lien magique)

**Écran 1 — Accueil** : prénom du patient, nom + photo du cabinet (confiance), "Ta séance du jour" ou "Repos aujourd'hui", streak de régularité (🔥 x jours), bouton unique `Commencer`.

**Écran 2 — Séance guidée** : un exercice par écran. Nom + photo/vidéo de démonstration (bibliothèque `Exercise` v2 étendue d'un champ média) + consignes du kiné. Pour chaque série : charge prescrite (`12 kg`), répétitions cibles (`3 × 10`), minuteur de repos auto. Le patient coche `✓ Fait` ou ajuste (`J'ai fait 8 reps à 10 kg`). Saisie tolérante : deux taps suffisent, l'ajustage est optionnel.

**Écran 3 — Ressenti (30 secondes max)** : douleur pendant la séance (EVA 0-10, curseur), difficulté globale (RPE simplifié : `Facile / Correct / Dur / Trop dur`), champ libre optionnel ("un mot pour ton kiné ?").

**Écran 4 — Fin** : renforcement positif ("3ᵉ séance cette semaine ✓"), progression visualisée simple, date de la prochaine séance cabinet.

**Rappels** : notification par SMS ou email aux jours de séance planifiés (opt-in du patient, heure choisie). Canal : Resend (email) + provider SMS (Twilio ou équivalent FR type OVH SMS — décision story). Pas de push web pour le patient en v3 (friction d'opt-in trop élevée sans app).

### 3.3 Côté kiné

**Sur la fiche patient (tous modes)** — nouveau panneau "Domicile" :
- **Score d'adhérence** : % séances faites / prescrites, fenêtre glissante 14 jours, avec tendance (↗︎/↘︎).
- Calendrier compact : jour fait ✓ / partiel ◐ / manqué ✗ / repos —.
- Courbes douleur & RPE déclarés dans le temps, superposables aux séances cabinet.
- Messages libres du patient.

**Alertes automatiques (moteur de règles déterministe)** :

| Règle | Condition (défauts, réglables par kiné) | Sévérité |
|---|---|---|
| `ADH_DROP` | Adhérence < 50 % sur 7 jours glissants | ⚠️ moyenne |
| `PAIN_RISE` | Douleur moyenne en hausse ≥ 2 pts sur 3 séances consécutives | 🔴 haute |
| `PAIN_HIGH` | Douleur ≥ 7/10 déclarée sur une séance | 🔴 haute |
| `TOO_HARD` | RPE "Trop dur" sur 2 séances consécutives sur le même exercice | ⚠️ moyenne |
| `TOO_EASY` | RPE "Facile" sur 3 séances consécutives sur le même exercice | ℹ️ basse (suggère progression) |
| `SILENT` | Aucune ouverture du lien depuis 5 jours alors que des séances étaient prescrites | ⚠️ moyenne |

Les alertes apparaissent : badge sur la liste patients (mode Poche = écran de triage du matin), centre de notifications, et résumé hebdomadaire par email au kiné ("3 patients à surveiller cette semaine").

### 3.4 Règles métier

- **RM-A1** — Un lien magique est lié à un `Patient` + un `HomeProgram` actif. Token opaque ≥ 128 bits, révocable et régénérable par le kiné à tout moment.
- **RM-A2** — Expiration glissante : le lien reste valide tant que le programme est actif ; invalidé à l'archivage du patient ou du programme.
- **RM-A3** — Le patient ne voit **que** : son prénom, ses exercices prescrits, ses propres saisies. Jamais de données cliniques (1RM, notes du kiné, bilans). Surface d'exposition minimale en cas de partage du lien.
- **RM-A4** — Les saisies patient sont **déclaratives** et affichées comme telles côté kiné (label "déclaré par le patient"). Elles n'entrent jamais dans les calculs de 1RM.
- **RM-A5** — Anti-abus : rate limiting par token, verrouillage après motifs anormaux (ex. 50 séances validées en 1 h), pas d'énumération possible des tokens.
- **RM-A6** — Consentement : à la première ouverture, écran de consentement patient (finalité, données collectées, droit d'effacement) — conformité RGPD. Le patient peut demander l'effacement de ses logs via le kiné (fonction "purger les données domicile").
- **RM-A7** — Adhérence : `score = séances complètes + 0,5 × séances partielles) / séances prescrites` sur la fenêtre, où "partielle" = ≥ 50 % des séries cochées.

### 3.5 Pourquoi c'est différenciant

Les concurrents génériques d'exercices à domicile (Physiotec, etc.) distribuent des fiches PDF ou des apps à compte. Kenimi est le seul à **boucler prescription chiffrée (issue du 1RM mesuré) → exécution domicile → retour de données → ajustement**. Le programme domicile n'est pas une liste d'exercices générique : ce sont *les charges calculées scientifiquement pour ce patient*, et elles se réajustent à chaque retest.

---

## 4. Module B — LSI & Retour au sport

### 4.1 Principe

L'**Index de Symétrie des Membres** (Limb Symmetry Index) compare la force du membre lésé au membre sain : `LSI = 1RM(membre lésé) / 1RM(membre sain) × 100`. C'est le critère objectif standard de la littérature pour les décisions de reprise (consensus post-LCA : LSI ≥ 90 % parmi les critères de retour au sport).

### 4.2 Changements de données

- `TestSession` gagne un champ **`side`** : `left | right | bilateral` (défaut `bilateral`, rétrocompatible v2).
- `Exercise` gagne **`isUnilateral: boolean`** (leg extension unilatérale, etc.).
- `Patient` gagne **`affectedSide`** optionnel : `left | right | null` — définit le membre "lésé" pour le calcul.

### 4.3 Calculs (déterministes)

- **RM-B1** — Un point LSI est calculable quand deux sessions valides du même exercice, une par côté, existent dans une fenêtre de **14 jours** (réglable).
- **RM-B2** — `LSI = 1RM(affectedSide) / 1RM(côté opposé) × 100`, arrondi à l'entier. Si `affectedSide` est nul : LSI affiché comme simple ratio G/D sans notion de "déficit".
- **RM-B3** — Interprétation affichée : `< 70 %` déficit important · `70-84 %` déficit modéré · `85-89 %` proche de la cible · `≥ 90 %` cible atteinte. Seuil cible réglable par le kiné (85/90/95 % selon pathologie/sport).
- **RM-B4** — Avertissement permanent (même esprit que v2 §4.9) : *« Le LSI force est un critère parmi d'autres. La décision de reprise appartient au praticien. »*

### 4.4 Écrans

- **Fiche patient → onglet "Symétrie"** : jauge LSI par exercice, courbe de convergence des deux membres dans le temps, historique des points LSI.
- **Vue "Retour au sport"** : panneau de synthèse par patient — jauge globale ("LSI moyen quadriceps : 78 % — objectif 90 %"), liste des exercices testés avec leur LSI, delta depuis le dernier bilan. Exportable dans le bilan (Module D) et le rapport patient (Module F).
- Mode Cabinet : lors d'une session de testing sur un exercice unilatéral, l'UI propose d'enchaîner directement le second côté ("Tester le côté droit maintenant ?") pour garantir la fenêtre des 14 jours.

---

## 5. Module C — Protocoles & Périodisation

### 5.1 Principe

Transformer le résultat du test en **programme prêt à exécuter**. Deux briques :

1. **Bibliothèque de protocoles evidence-based** : des modèles de programmes structurés en phases, avec sources scientifiques citées — l'ADN de Kenimi.
2. **Générateur de programme** : protocole + 1RM courant + fréquence choisie → séances concrètes datées, avec charges absolues calculées, pour le cabinet et/ou le domicile (alimente le Module A).

### 5.2 Entité `Protocol` (bibliothèque)

Un protocole = métadonnées (nom, indication, ex. "Tendinopathie d'Achille — Heavy Slow Resistance", références bibliographiques, niveau de preuve) + une liste ordonnée de **phases**. Chaque phase : durée (semaines), fréquence hebdo, et une liste de **prescriptions d'exercices** exprimées en *relatif* : `% de 1RM (ou zone v2), séries × répétitions, RER cible, tempo (optionnel), progression intra-phase (ex. +2,5 % / semaine), critère de passage à la phase suivante (temporel ou conditionnel : "douleur < 3/10 sur 3 séances")`.

Deux origines :
- **`system`** : protocoles fournis par Kenimi, versionnés, non modifiables (duplicables). Chaque protocole système est accompagné de ses références (auteurs, année, DOI) affichées dans l'UI. Lancement v3 avec un **starter pack de 6-10 protocoles** sur les indications les plus fréquentes (LCA phases moyenne/tardive, tendinopathie d'Achille, tendinopathie patellaire, coiffe des rotateurs, lombalgie chronique — renforcement, PTG/PTH tardif). ⚠️ La rédaction/validation de ce pack est une tâche **clinique**, à faire avec un partenaire kiné/chercheur (Lacourpaille) — pas une tâche de dev.
- **`tenant`** : protocoles créés ou dupliqués-modifiés par le cabinet (réutilisables sur tous ses patients).

### 5.3 Générateur de programme

Entrées : `Patient` + `Protocol` + date de début + fréquence + répartition cabinet/domicile par séance.
Sortie : un **`Program`** instancié = suite de **`ProgramSession`** planifiées, chaque exercice avec sa **charge absolue** calculée depuis le dernier `CalculationResult` valide (arrondie selon les règles v2 §4.3 et le matériel disponible).

Règles :
- **RM-C1** — Génération 100 % déterministe. Même entrées → même programme.
- **RM-C2** — Si aucun 1RM valide (< 45 jours) n'existe pour un exercice prescrit, le générateur l'exige : "Testez d'abord le développé couché ou saisissez une estimation manuelle (marquée comme telle)".
- **RM-C3** — **Retest planifié** : chaque fin de phase insère un jalon "Re-tester" dans le programme. Après retest, les charges des phases suivantes sont **recalculées automatiquement** (avec diff affiché : "leg press : 72 kg → 78 kg"). C'est la boucle qui rend Kenimi quotidien.
- **RM-C4** — Le kiné peut tout surcharger à la main (charge, volume, dates). Toute surcharge est tracée (`overriddenBy`), le programme reste "propriété" du kiné.
- **RM-C5** — Les séances marquées "domicile" alimentent automatiquement le `HomeProgram` du Module A.
- **RM-C6** — Critères de passage conditionnels : évalués sur les données disponibles (douleur déclarée Module A, sessions faites) ; si non évaluables, le passage redevient temporel avec mention.

### 5.4 Écrans

- **Bibliothèque de protocoles** (mode Bureau surtout) : cartes par indication, badge "validé littérature" + références dépliables, préview des phases.
- **Assistant de génération** (3 étapes : protocole → patient/dates/fréquence → revue du programme généré avec charges) — utilisable en mode Cabinet en fin de séance de testing ("Générer le programme maintenant ?").
- **Vue Programme** sur la fiche patient : timeline des phases, séances passées/à venir, jalons de retest, bouton "recalculer après retest".

---

## 6. Module D — Bilan & courrier IA

### 6.1 Principe

Un clic → un **bilan kinésithérapique structuré** et/ou un **courrier au médecin prescripteur**, rédigés à partir des données réelles du patient, relus et signés par le kiné. Cible : 15-20 minutes de paperasse gagnées par bilan.

**Invariant IA (rappel §1.1)** : le LLM reçoit un JSON de chiffres calculés (1RM, deltas, LSI, adhérence, douleur, programme) et **rédige**. Il ne calcule rien, n'invente rien, ne recommande rien cliniquement. Tout chiffre présent dans le texte doit provenir du JSON d'entrée (contrainte de prompt + vérification post-génération, cf. RM-D4).

### 6.2 Pipeline

```
1. COLLECTE (déterministe)
   BilanDataCollector : agrège sur la période [dernier bilan → aujourd'hui]
   → JSON structuré : identité (minimale), prescription, sessions de test
     (1RM initial/final, deltas %, zones), LSI et évolution, adhérence domicile,
     douleur déclarée (tendance), programme en cours (protocole, phase),
     événements notables (alertes déclenchées), notes du kiné cochées "à inclure".

2. GÉNÉRATION (IA)
   Appel API Anthropic — modèle : claude-opus-4-8.
   - System prompt figé (gabarit de bilan FR + règles de rédaction + interdits),
     avec cache_control ephemeral → prompt caching (le system est large et stable ;
     minimum cacheable 4096 tokens sur Opus — notre gabarit + règles le dépasse).
   - Sortie structurée (output_config.format json_schema) : sections typées du
     bilan (motif, données initiales, évolution objective, évolution fonctionnelle,
     synthèse, préconisations-libellés) → jamais de texte libre non structuré.
   - Deux gabarits distincts : "bilan" et "courrier médecin" (plus court, adressé).

3. VÉRIFICATION (déterministe)
   NumberGuard : extraction de tous les nombres du texte généré, vérification
   d'appartenance au JSON source (tolérance : arrondis affichés). Échec → régénération
   (1 retry) puis marquage des passages non vérifiés en surbrillance pour relecture.

4. RELECTURE HUMAINE (obligatoire)
   Éditeur riche (mode Bureau) : le kiné édite, valide section par section.
   Statuts : draft → reviewed → signed. Aucune sortie (PDF/export) avant "signed".

5. EXPORT
   PDF à l'en-tête du cabinet (@react-pdf/renderer, existant v2), archivage
   dans la fiche patient, envoi email au médecin (optionnel, via Resend).
```

### 6.3 Règles métier

- **RM-D1** — Fonctionnalité **opt-in par tenant** (interrupteur "Assistant de rédaction IA") avec information claire : les données transitent par l'API Anthropic (pas d'entraînement sur les données API ; mention DPA dans les CGV).
- **RM-D2** — **Minimisation** : le JSON envoyé ne contient ni nom de famille, ni date de naissance complète, ni coordonnées. Le patient est `[PATIENT]`, le médecin `[MEDECIN]` — substitution locale au moment de l'export. Âge en années, sexe si pertinent.
- **RM-D3** — Journalisation : chaque génération tracée dans `AuditLog` (v2 §2.11) avec hash du JSON d'entrée.
- **RM-D4** — NumberGuard (cf. pipeline) : aucun bilan ne peut être signé avec des passages non vérifiés non explicitement approuvés.
- **RM-D5** — Le bilan appartient au kiné : l'édition manuelle prime toujours, l'IA ne réécrit jamais par-dessus une section éditée sans action explicite ("régénérer cette section").

### 6.4 Coûts (ordre de grandeur, pricing 2026)

Opus 4.8 : 5 $/M tokens entrée, 25 $/M sortie. Un bilan ≈ 3 000 tokens d'entrée non cachés (JSON) + gabarit caché (lecture cache ≈ 0,1×) + ~1 500 tokens de sortie ≈ **0,05-0,06 $ par bilan**. Même un kiné très actif (40 bilans/mois) coûte < 2,50 $/mois — margeable sans compteur en plan Pro, quota simple (ex. 60 générations/mois) pour se protéger des abus.

---

## 7. Module E — Mode Séance Live

### 7.1 Principe

L'écran plateau : dérouler une `ProgramSession` (cabinet) en temps réel sur tablette, sans jamais sortir de l'app. Conçu pour le mode Cabinet (§2.3), fonctionne dégradé sur téléphone.

### 7.2 Fonctionnement

- **Lancement** : depuis la fiche patient → "Démarrer la séance du jour" (la `ProgramSession` planifiée) ou séance libre.
- **Déroulé** : un exercice affiché en grand, séries listées avec charge prescrite. Après chaque série, saisie en 2 taps : reps effectuées (pré-remplies) + **RER déclaré** (0-5+, boutons géants). Timer de repos automatique entre les séries (durée issue du protocole), gong sonore/vibration.
- **Auto-régulation (le différenciant)** : le RER mesuré pilote la série suivante, avec les formules v2 (Nuzzo — la relation charge/reps/RER est déjà dans `packages/shared/lib/calculations.ts`) :

| Écart RER (mesuré − cible) | Ajustement proposé sur la série suivante |
|---|---|
| ≥ +2 (trop facile) | +5 % de charge (arrondie au matériel) |
| +1 | +2,5 % |
| 0 / ±0,5 | aucune modification |
| −1 | −2,5 % |
| ≤ −2 (trop dur) | −5 % **et** suggestion de réduire les reps cibles |

  L'ajustement est une **proposition affichée**, appliquée en un tap, jamais silencieuse (`RM-E1`). Chaque ajustement accepté est tracé.
- **Fin de séance** : résumé (volume total, tonnage, RER moyen, douleur éventuelle), enregistrement comme `PerformedSession`, mise à jour du programme.
- **Offline** : chaque série validée part dans la file d'écriture locale (§2.4) — la séance ne s'interrompt jamais pour cause de Wi-Fi.

### 7.3 Règles

- **RM-E1** — Aucun ajustement de charge appliqué sans validation du kiné (un tap).
- **RM-E2** — Les données de séance live sont des données d'entraînement, distinctes des sessions de *testing* (elles ne recalculent pas le 1RM), mais alimentent les graphiques de charge/volume et le bilan.
- **RM-E3** — Cumul RER anormal (≤ −2 répété + douleur signalée) → suggestion d'arrêt de l'exercice + création d'une note.

---

## 8. Module F — Rapport patient premium

### 8.1 Principe

Une **page de progression partageable** (et son PDF), brandée cabinet, orientée patient : valorise le travail du kiné, motive le patient, et sert de canal d'acquisition organique (footer discret "Suivi réalisé avec Kenimi").

### 8.2 Contenu

- En-tête cabinet (logo, praticien).
- "Tes progrès" : delta de force par exercice en % ("+23 % en 8 semaines"), graphique simple avant/après, jauge retour au sport (si Module B actif), streak/assiduité domicile (si Module A actif).
- Langage patient (aucun jargon : pas de "1RM", mais "ta force maximale estimée").
- Formats : page web à token (même mécanique de lien magique, lecture seule, expiration 90 jours, révocable) + PDF.

### 8.3 Règles

- **RM-F1** — Génération à la demande par le kiné, avec préview et cases à cocher par section (il choisit ce que le patient voit).
- **RM-F2** — Uniquement des données déjà visibles du patient ou explicitement partagées. Jamais de notes internes.
- **RM-F3** — Textes 100 % templétés (pas d'IA nécessaire) — déterministe et gratuit à produire.

---

## 9. Modèle de données consolidé

Nouvelles entités (conventions v2 : `id` uuid, `tenantId` partout, timestamps, isolation §4.8 du v2 inchangée).

| Entité | Champs clés | Notes |
|---|---|---|
| `WorkDraft` | `userId`, `kind` (`test_session` \| `live_session` \| `bilan`), `payload` (jsonb), `deviceLabel`, `expiresAt` | Continuité §2.4. 1 draft actif max par (user, kind). |
| `Protocol` | `origin` (`system` \| `tenant`), `name`, `indication`, `references` (jsonb), `version`, `phases` → `ProtocolPhase[]` | §5.2 |
| `ProtocolPhase` | `protocolId`, `order`, `durationWeeks`, `frequencyPerWeek`, `advanceCriteria` (jsonb), `prescriptions` (jsonb: exercice relatif, %1RM/zone, séries, reps, RER cible, progression) | |
| `Program` | `patientId`, `protocolId`, `startDate`, `status`, `currentPhase` | Instance §5.3 |
| `ProgramSession` | `programId`, `plannedDate`, `location` (`clinic` \| `home`), `items` (jsonb: exercice, charge absolue, séries×reps, RER cible), `status` (`planned` \| `done` \| `missed` \| `retest`) | |
| `PerformedSession` | `programSessionId?`, `patientId`, `performedAt`, `source` (`clinic_live` \| `home_declared`), `setLogs` (jsonb: charge, reps, RER/RPE, ajustements), `pain` (0-10), `feedback` | Séances live (E) et domicile (A) partagent cette entité, discriminées par `source`. |
| `PatientLink` | `patientId`, `tokenHash`, `scope` (`home_program` \| `report`), `status`, `lastOpenedAt`, `consentAt`, `expiresAt` | Tokens jamais stockés en clair. |
| `HomeProgram` | `patientId`, `programId`, `scheduleDays`, `reminderChannel` (`sms` \| `email` \| `none`), `reminderTime` | Projection domicile du `Program`. |
| `AdherenceSnapshot` | `patientId`, `windowStart/End`, `score`, `details` (jsonb) | Matérialisé quotidiennement (cron) pour les listes/alertes sans recalcul à la volée. |
| `Alert` | `patientId`, `rule` (`ADH_DROP`…), `severity`, `status` (`open` \| `acked` \| `resolved`), `context` (jsonb) | §3.3 |
| `Report` | `patientId`, `kind` (`bilan` \| `physician_letter` \| `patient_report`), `status` (`draft` \| `reviewed` \| `signed`), `content` (jsonb sections), `generationMeta` (modèle, hash entrée) | Modules D & F |
| Extensions v2 | `TestSession.side`, `Exercise.isUnilateral`, `Exercise.media`, `Patient.affectedSide`, `User.preferences.displayMode` | §4.2, §2.3 |

---

## 10. API — nouveaux endpoints

Préfixe et conventions v2 (§6) inchangés. Résumé par module :

```
# Continuité
GET/PUT/DELETE  /work-drafts/:kind                    # brouillon actif de l'utilisateur

# Module A — public patient (namespace séparé, auth par token de lien, rate-limité)
GET   /p/:token/today                                  # séance du jour + programme
POST  /p/:token/sessions                               # log d'une séance domicile
POST  /p/:token/consent
# côté kiné
POST  /patients/:id/links          DELETE /links/:id   # créer / révoquer un lien
GET   /patients/:id/adherence
GET   /alerts?status=open          PATCH /alerts/:id

# Module B
GET   /patients/:id/lsi                                # points LSI + interprétation
GET   /patients/:id/return-to-sport

# Module C
GET/POST/PATCH /protocols                              # bibliothèque (system read-only)
POST  /programs                                        # générer (protocole+patient+dates)
POST  /programs/:id/recalculate                        # après retest
GET   /patients/:id/programs

# Module E
POST  /programs/:id/sessions/:sid/start                # ouvre la séance live
POST  /performed-sessions                              # enregistre (idempotent, batch —
                                                       #   supporte la file offline)

# Module D & F
POST  /patients/:id/reports        { kind }            # lance la génération (D: async)
GET   /reports/:id                 PATCH /reports/:id  # édition sections / statut
POST  /reports/:id/export          { format: pdf|link|email }

# Temps réel
WS    /realtime                                        # canal tenant (invalidations, alertes)
```

Notes : les endpoints `/p/:token/*` vivent dans un module NestJS isolé avec son propre guard (jamais le guard tenant standard), throttling dédié, et logging renforcé. `POST /performed-sessions` accepte un tableau et des `clientGeneratedId` pour l'idempotence de la resynchronisation offline.

---

## 11. Offres & tarification

La segmentation des modules structure naturellement les plans :

| | **Essentiel** ~19 €/mois | **Pro** ~35 €/mois | **Cabinet** ~29 €/mois/praticien |
|---|---|---|---|
| v2 complet (tests, 1RM, zones, suivi, export) | ✅ | ✅ | ✅ |
| Module B — LSI & retour au sport | ✅ | ✅ | ✅ |
| Module E — Séance live | ✅ | ✅ | ✅ |
| Module C — Protocoles & programmes | 3 programmes actifs | Illimité + protocoles custom | Illimité + partagés cabinet |
| Module A — Compagnon patient | — | ✅ (SMS en option) | ✅ |
| Module D — Bilans & courriers IA | — | ✅ (quota 60/mois) | ✅ |
| Module F — Rapport patient | ✅ (non brandé) | ✅ brandé cabinet | ✅ brandé cabinet |
| Multi-praticiens, rôles, stats cabinet | — | — | ✅ |

Autres canaux : essai 30 jours sans CB ; **plan étudiant IFMK gratuit** (adoption long terme) ; le pitch de vente du plan Pro s'appuie sur le temps (Module D) et la rétention patient (Module A) — pas sur les formules.

*(Prix indicatifs à valider par les entretiens avec les premiers cabinets.)*

---

## 12. Roadmap v3

Ordre choisi pour maximiser la différenciation visible par euro de dev, en livrant la refonte plateforme d'abord (elle conditionne l'UX de tout le reste).

| Phase | Contenu | Dépendances |
|---|---|---|
| **v3.0 — Plateforme** | Modes Cabinet/Poche/Bureau, PWA (manifest + SW), `WorkDraft` + reprise inter-appareils, file offline de saisie, appairage QR | — |
| **v3.1 — Clinique** | Module B (LSI, `side`, retour au sport) puis Module C (bibliothèque + générateur + retest). Starter pack protocoles rédigé en parallèle (tâche clinique) | v3.0 |
| **v3.2 — Patient** | Module A complet (liens magiques, parcours patient, adhérence, alertes, rappels) + Module F (rapport patient) | v3.1 (les programmes alimentent le domicile) |
| **v3.3 — Temps** | Module D (bilan + courrier IA, NumberGuard, éditeur, export) + Module E (séance live + auto-régulation) | v3.1 (données) ; E dépend de v3.0 (offline) |
| **v3.4 — Lancement** | Plans Stripe alignés §11, onboarding guidé, page marketing, beta fermée 5-10 cabinets → GA | tout |

**Jalon de validation terrain** : à la fin de v3.2, mettre le produit entre les mains de 3-5 kinés réels (dont, idéalement, le réseau Lacourpaille) avant de construire v3.3 — les Modules D et E sont les plus coûteux et doivent être confirmés par la demande.

---

*Document rédigé le 13/07/2026. Toute implémentation suit les conventions de `docs/project-context.md` (stack, git, BMAD).*
