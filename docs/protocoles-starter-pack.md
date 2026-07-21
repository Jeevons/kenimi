# Starter Pack — Protocoles cliniques Kenimi (v0.9)

**Statut :** livré en l'état dans l'app (protocoles `origin: system`, v1), amélioré par les retours terrain.
**Philosophie :** chaque protocole est la transcription d'un protocole **publié** de la littérature — pas une invention. Les références sont affichées in-app. Les kinés peuvent dupliquer/modifier chaque protocole et créer les leurs.
**Avertissement in-app (obligatoire, sur chaque protocole)** : *« Protocole issu de la littérature, fourni à titre d'aide à la prescription. L'adaptation au patient et la décision clinique appartiennent au praticien. »* (cohérent avec v2 §4.9).

---

## 0. Conventions communes (implémentées par le moteur, pas répétées dans chaque protocole)

### 0.1 Conversion RM ↔ %1RM
La littérature tendinopathie s'exprime en **xRM** (charge maximale pour x répétitions). Kenimi convertit via sa propre table Nuzzo 2024 (la même que le moteur de calcul — cohérence totale) :

| Cible | %1RM (Nuzzo 2024) | Cible | %1RM |
|---|---|---|---|
| 15RM | 72,1 % | 9RM | 81,4 % |
| 12RM | 76,6 % | 8RM | 83,0 % |
| 10RM | 79,8 % | 6RM | 88,4 % |

Le générateur (Module C) applique le %1RM au dernier 1RM valide de l'exercice, arrondi au matériel (`equipmentStep`).

### 0.2 Règle de douleur (« pain monitoring model », Silbernagel)
Applicable à tous les protocoles tendinopathie et lombalgie :
- Douleur **acceptable pendant l'exercice : ≤ 5/10** ;
- La douleur doit revenir à son niveau habituel **avant la séance suivante** (< 24 h) ;
- Douleur > 5/10 ou qui empire de séance en séance → alerte `PAIN_RISE`/`PAIN_HIGH` (Module A) + suggestion de redescendre d'un palier de charge (pas d'arrêt automatique : décision kiné).

### 0.3 Structure des paliers HSR (tendinopathies)
Les protocoles HSR (Kongsgaard/Beyer) partagent la même périodisation d'intensité sur 12 semaines :

| Semaines | Cible | %1RM | Séries | Tempo |
|---|---|---|---|---|
| 1 | 15RM | 72 % | 3 | 3 s excentrique / 3 s concentrique |
| 2–3 | 12RM | 77 % | 3 | idem |
| 4–5 | 10RM | 80 % | 4 | idem |
| 6–8 | 8RM | 83 % | 4 | idem |
| 9–12 | 6RM | 88 % | 4 | idem |

Fréquence : **3 séances/semaine** (alternance possible cabinet/domicile — Module A). Repos inter-séries : 2-3 min. Critère de passage entre paliers : palier temporel **ET** douleur conforme à 0.2 — sinon maintien du palier (critère conditionnel Module C, RM-C6).

---

## P1 — Tendinopathie d'Achille (corps du tendon) — Heavy Slow Resistance

- **Indication :** tendinopathie du corps du tendon d'Achille (midportion), chronique (> 3 mois). ⚠️ Non applicable à l'insertionnelle (limiter la dorsiflexion dans ce cas — variante à créer par le kiné).
- **Evidence :** RCT Beyer et al. 2015 (HSR vs excentrique Alfredson : résultats équivalents à 12 sem., **satisfaction et compliance supérieures en HSR** — 92 % vs 78 %). Base : Kongsgaard et al. 2009.
- **Exercices (3)** : mollets debout barre/Smith (genou tendu), mollets assis machine (genou fléchi ~90°), presse à mollets. Amplitude complète, bilatéral puis accent unilatéral selon tolérance.
- **Phases :** périodisation commune §0.3 (12 semaines).
- **Après S12 :** entretien 2×/semaine à 8RM ≥ 6 mois recommandé ; réintroduction progressive de la course selon douleur (règle 0.2).
- **Retest 1RM :** fin S3, S8, S12 (jalons Module C).

## P2 — Tendinopathie patellaire — Heavy Slow Resistance

- **Indication :** tendinopathie patellaire (jumper's knee), chronique.
- **Evidence :** RCT Kongsgaard et al. 2009 (HSR vs excentrique decline squat vs corticoïdes : HSR = meilleurs résultats tissulaires et satisfaction à 6 mois).
- **Exercices (3)** : squat barre (profondeur ~90°), presse à cuisses, hack squat. Tempo lent strict (§0.3), pas de rebond en bas.
- **Phases :** périodisation commune §0.3 (12 semaines) ; retests fin S3, S8, S12.
- **Spécifique :** athlètes en saison — maintenir le palier 8RM plutôt que monter à 6RM si la charge d'entraînement sportive est élevée (note affichée phase 9-12).

## P3 — Post-opératoire LCA — Renforcement par critères (phases intermédiaire → retour au sport)

- **Indication :** reconstruction du LCA, **à partir de la phase où le renforcement chargé est autorisé** (typiquement ≥ S6-S8 post-op, validation chirurgien). Les phases précoces (S0-S6) sont hors périmètre de ce protocole (protection greffe, mobilité — hors outil de charge).
- **Evidence :** progression **par critères, pas par calendrier** — Adams et al. 2012 (JOSPT, criterion-based progression) ; van Melick et al. 2016 (consensus evidence-based) ; critères RTS : LSI ≥ 90 % force + hop tests, ≥ 9 mois post-op (Grindem 2016, revues récentes).
- **Exercices :** presse, squat, leg extension (chaîne ouverte selon protocole chirurgien — case à confirmer à l'activation), ischio-jambiers (leg curl, deadlift roumain), fentes.
- **Phases :**

| Phase | Durée indicative | Intensité | Volume | Critère de passage (conditionnel, Module B) |
|---|---|---|---|---|
| 1. Reconstruction volume | 4-6 sem. | 15→12RM (72-77 %) | 3×12-15 | **LSI ≥ 70 %** presse/leg ext + genou sec, sans douleur |
| 2. Force | 6-8 sem. | 10→8RM (80-83 %) | 3-4×8-10 | **LSI ≥ 80 %** → feu vert course en ligne droite |
| 3. Force maximale & puissance | 8-12 sem. | 8→6RM (83-88 %) + travail vitesse zone 30-50 % | 4×4-6 | **LSI ≥ 90 %** + ≥ 9 mois post-op → tests RTS |

- **Intégration Module B native :** ce protocole est le cas d'usage roi du LSI — chaque retest bilatéral met à jour la jauge retour au sport ; les critères de passage sont évalués automatiquement (RM-C6).
- **Affichage obligatoire :** « Le LSI force est un critère parmi d'autres (hop tests, psychologique, délai biologique ≥ 9 mois). »

## P4 — Douleur d'épaule liée à la coiffe des rotateurs (RCRSP) — Renforcement progressif

- **Indication :** douleur d'épaule liée à la coiffe (tendinopathie, conflit sous-acromial non chirurgical).
- **Evidence :** exercice progressif = traitement de première intention (GRASP trial 2021 ; Holmgren 2012 ; RoCTEx/Ingwersen : 12 semaines de renforcement progressif haute charge faisables et efficaces ; « exercise into pain » acceptable — RCT 2024, règle §0.2).
- **Exercices (4-5)** : rotation externe (élastique → poulie/haltère), rotation interne, élévation plein-can (scaption haltère), rowing, + abaissement/stabilisation scapulaire.
- **Phases (12 semaines, 3×/semaine dont domicile — Module A) :**

| Phase | Durée | Intensité | Volume | Passage |
|---|---|---|---|---|
| 1. Contrôle & tolérance | 2 sem. | charges légères, 15RM (72 %) | 3×15 | douleur conforme §0.2 |
| 2. Renforcement | 4 sem. | 12→10RM (77-80 %) | 3×10-12 | progression sans exacerbation |
| 3. Haute charge | 6 sem. | 10→8RM (80-83 %) | 3-4×8-10 | objectifs fonctionnels patient |

- **Spécifique :** le 1RM direct est rarement testé sur rotations d'épaule → privilégier le **mode multiple** (régression sous-maximale) de Kenimi, parfaitement adapté ici. Note affichée à l'activation.

## P5 — Lombalgie chronique non spécifique — Renforcement haute charge

- **Indication :** lombalgie chronique non spécifique (> 3 mois), nociceptive mécanique, sans drapeau rouge (check-list affichée à l'activation).
- **Evidence :** le renforcement chargé est au moins équivalent aux exercices de contrôle moteur et supérieur aux soins généraux sur douleur/fonction (Aasa et al. 2015 — deadlift haute charge ; méta-analyses posterior-chain 2021 ; HIT 2020). Dosage type : 3×10 initial → 50 % 1RM S3-4 → 12RM→8RM S5-12.
- **Exercices (3-4)** : soulevé de terre (technique prioritaire, variante trap bar/roumain selon morphologie), squat ou presse, rowing/tirage, extension lombaire chargée optionnelle.
- **Phases (12 semaines, 2-3×/semaine) :**

| Phase | Durée | Intensité | Volume | Passage |
|---|---|---|---|---|
| 1. Apprentissage technique | 2 sem. | charge légère (≈ 40-50 %) | 3×10 | technique validée par le kiné (critère manuel) |
| 2. Charge modérée | 2 sem. | 50-60 % (≈12-15RM) | 3×10-12 | douleur conforme §0.2 |
| 3. Progression | 8 sem. | 12RM→8RM (77→83 %) | 3-4×8-12 | objectifs fonctionnels |

- **Spécifique :** l'éducation (la charge est sûre, la douleur n'est pas un dommage) fait partie du protocole — encart pédagogique affiché côté patient (Module A, écran séance).

## P6 — Tendinopathie glutéale (moyen fessier / GTPS) — Charge progressive + éducation

- **Indication :** douleur latérale de hanche, tendinopathie glutéale (syndrome douloureux du grand trochanter).
- **Evidence :** LEAP trial (Mellor et al. 2018, BMJ) : éducation + exercice progressif > corticoïdes > attentisme à 12 mois ; faisabilité HSR glutéale (2025).
- **Exercices :** abduction chargée (machine/élastique puis charge), bridge → bridge unilatéral chargé, squat/presse, montées de step. **Éviter compression** (croisement de jambes, étirements en adduction) — encart éducation.
- **Phases (8-12 semaines, 3×/semaine dont domicile) :** isométrique/contrôle 2 sem. → 15→12RM 4 sem. (72-77 %) → 10→8RM 4-6 sem. (80-83 %). Passages selon §0.2.

## P7 — Reconditionnement post-arthroplastie (PTG/PTH) — phase tardive

- **Indication :** prothèse totale de genou ou hanche, phase tardive (> S8-S12, accord chirurgien), objectif : force fonctionnelle et autonomie.
- **Evidence :** le renforcement progressif chargé post-PTG/PTH est sûr et supérieur au réentraînement fonctionnel léger sur la force (essais de progressive resistance training post-arthroplastie ; principes ACSM personnes âgées : 2-3×/sem., 60-80 % 1RM).
- **Exercices :** presse, extension/flexion genou (PTG) ou abduction chargée (PTH), squat sur box, mollets, step-ups.
- **Phases (12 semaines, 2-3×/semaine) :** 15RM 3 sem. (72 %) → 12RM 4 sem. (77 %) → 10-8RM 5 sem. (80-83 %). Critère : douleur conforme + LSI suivi (Module B) vs membre controlatéral.
- **Spécifique population :** paliers de progression plus lents proposés par défaut (+1 semaine par phase si ≥ 70 ans — réglage à l'activation).

---

## Références du pack (affichées in-app, par protocole)

- Beyer R, Kongsgaard M, et al. *Heavy Slow Resistance Versus Eccentric Training as Treatment for Achilles Tendinopathy: A Randomized Controlled Trial.* Am J Sports Med. 2015.
- Kongsgaard M, et al. *Corticosteroid injections, eccentric decline squat training and heavy slow resistance training in patellar tendinopathy.* Scand J Med Sci Sports. 2009.
- Adams D, et al. *Current Concepts for Anterior Cruciate Ligament Reconstruction: A Criterion-Based Rehabilitation Progression.* JOSPT. 2012.
- van Melick N, et al. *Evidence-based clinical practice update: practice guidelines for anterior cruciate ligament rehabilitation.* Br J Sports Med. 2016.
- Grindem H, et al. *Simple decision rules can reduce reinjury risk by 84% after ACL reconstruction.* Br J Sports Med. 2016.
- Hopewell S, et al. *Progressive exercise compared with best-practice advice for rotator cuff disorders (GRASP).* Lancet. 2021.
- Ingwersen KG, et al. *Progressive high-load strength training vs general low-load exercises in rotator cuff tendinopathy (RoCTEx).* Trials. 2015 / résultats 2017.
- Aasa B, et al. *Individualized Low-Load Motor Control Exercises vs High-Load Lifting Exercise in Low Back Pain.* JOSPT. 2015.
- Tataryn N, et al. *Posterior-Chain Resistance Training for Chronic Low Back Pain: Systematic Review and Meta-Analysis.* Sports Med Open. 2021.
- Mellor R, et al. *Education plus exercise versus corticosteroid injection for gluteal tendinopathy (LEAP).* BMJ. 2018.
- Silbernagel KG, et al. *Continued sports activity using a pain-monitoring model during rehabilitation of Achilles tendinopathy.* Am J Sports Med. 2007.
- Nuzzo JL, et al. *Repetitions-to-Failure Prediction.* 2024 (table %1RM du moteur Kenimi). · Schoenfeld BJ, et al. 2021 (zones).

---

## Intégration (story f7-4 mise à jour)

La story `f7-4` n'est plus « rédaction du contenu » mais **« intégration du starter pack »** :
1. Transcrire P1-P7 dans le format `Protocol`/`ProtocolPhase` (seed versionné `system`, v1) — exercices mappés sur la bibliothèque `Exercise` (créer les manquants comme exercices globaux).
2. Encarts spécifiques (éducation, check-lists d'activation, notes population) = champs `notes`/`activationChecklist` du protocole.
3. Vérification des DOI/références exactes au moment du seed (les intitulés ci-dessus sont corrects, les métadonnées complètes sont à figer en base).
4. Boucle d'amélioration : chaque protocole système est versionné — les retours terrain (beta) produisent des v2 sans casser les programmes en cours (règle : un programme reste sur la version du protocole avec laquelle il a été généré).
