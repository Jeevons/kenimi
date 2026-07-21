# Review de l'existant — passe d'amélioration avant pivot Flutter

**Date :** 13 juillet 2026
**Périmètre :** `packages/shared` (moteur de calcul), `apps/api`, acquis du front web POC.
**Objectif :** tout ce qui est repris dans l'app Flutter doit être repris *en mieux*. Chaque point ci-dessous est soit à corriger dans `packages/shared`/`apps/api` (qui survivent au pivot), soit à intégrer dans les stories Flutter correspondantes.

---

## 1. Moteur de calcul (`packages/shared/src/lib/calculations.ts`)

### 🔴 R1 — Le RER n'est pas intégré au moteur (écart avec le spec v2)

Le spec v2 (§3.6, §4.1) définit le RER (Reps En Réserve) comme entrée du calcul : les répétitions *effectives* pour l'estimation du 1RM sont `reps + RER`. Or `calculateOneRMSingle(load, reps)` ne prend pas de RER — s'il est géré, c'est en amont (API/UI), de façon invisible et non testée dans le moteur.

**Correction :** signature `calculateOneRMSingle(load, reps, rer = 0)` avec `effectiveReps = reps + rer`, validation `0 ≤ rer ≤ 5` (v2 §4.1), résultat exposant `effectiveReps` et `rer` pour l'audit. Idem côté régression : chaque `RegressionPoint` porte son RER. **Le moteur partagé doit être la seule implémentation de cette règle** — c'est lui qui sera porté en Dart avec golden tests.

### 🟠 R2 — Arrondi matériel codé en dur

`calculateOneRMSingle` arrondit systématiquement à `0.5` et `calculateTrainingZones` aussi, alors que `roundLoad` accepte un `step`. Le spec v3 (Module C/E) exige l'arrondi selon le **matériel disponible** (haltères 1 kg, machines 2,5 kg, élastiques…).

**Correction :** `step` paramétrable partout (défaut 0,5), et à terme porté par `Exercise.equipmentStep` (nouveau champ, défaut tenant). Les charges cibles/zones/programmes utilisent le step de l'exercice.

### 🟠 R3 — Précision flottante de `roundLoad`

`Math.round(value / step) * step` produit des artefacts IEEE 754 (ex. `roundLoad(10.15, 0.25)` → `10.150000000000001` selon les entrées). Anodin à l'affichage TS (formatage), dangereux pour les **golden tests d'équivalence Dart** (comparaison stricte).

**Correction :** normaliser la sortie (`parseFloat(x.toFixed(2))`) et documenter la règle de tie-breaking (`Math.round` arrondit .5 vers +∞ en TS ; `dart:core round()` arrondit .5 loin de zéro — divergence sur valeurs négatives seulement, non atteignables ici, mais à figer dans les vecteurs de test).

### 🟠 R4 — Qualité de régression non portée par le moteur

Le spec v2 (§4.5) impose des règles de qualité (nombre de points minimum, seuil de R², étalement des reps). Aujourd'hui `linearRegression` retourne `rSquared` brut et laisse l'interprétation aux couches supérieures.

**Correction :** le moteur retourne un verdict structuré : `quality: 'good' | 'acceptable' | 'poor'` + `warnings: string[]` (codes, pas de prose) selon les seuils du spec. Une seule source de vérité, testable, portable en Dart.

### 🟡 R5 — Extrapolation Brzycki 31-36 reps : à restreindre

L'extrapolation au-delà de la table Nuzzo (30 reps) mélange deux modèles sans le signaler. Cliniquement, une estimation de 1RM à 33 reps n'a plus de valeur.

**Correction :** soit refuser `reps + rer > 30` (recommandé — aligné avec la prudence scientifique du produit), soit conserver l'extrapolation mais retourner un flag `extrapolated: true` affiché comme avertissement. À trancher avec le partenaire clinique.

### 🟡 R6 — Zones : chevauchement et zone sans plafond

`hypertrophie-potentielle` (30-80 %) chevauche les trois autres et `force-maximale` n'a pas de plafond — conforme à la littérature, mais l'UI du POC les affichait en liste plate, ce qui était confus. **Amélioration produit (story Flutter)** : visualisation en bandes superposées sur un axe unique de charge, la zone cible du protocole en surbrillance.

### 🟡 R7 — Messages d'erreur en anglais, en prose

`'reps must be an integer'` etc. — projet 100 % FR et bientôt bi-plateforme. **Correction :** erreurs typées avec **codes** (`ERR_REPS_NOT_INTEGER`…), le texte localisé vit dans la couche présentation de chaque plateforme.

### 🔵 R8 — Manquants du spec v2 non encore implémentés dans le moteur

Charges cibles (v2 §3.6.6/3.6.7) et 1RM individualisé mode multiple (§3.6.4) n'existent pas dans `calculations.ts` (stories 4.x pas encore faites). **À implémenter directement dans le moteur partagé corrigé (R1-R7), pas dans l'API** — puis porté en Dart.

### 🔵 R9 — Vecteurs de test « golden » à générer

Prérequis du pivot (§5 de la stratégie) : un script `packages/shared` exporte `test-vectors.json` (entrées → sorties attendues, bornes incluses : reps 1/30, RER 0/5, steps 0.25/2.5, régressions dégénérées). Ce fichier est le contrat d'équivalence TS ↔ Dart, exécuté par les deux CI.

---

## 2. API NestJS (`apps/api`)

### 🔴 R10 — OpenAPI exhaustif = prérequis absolu du client Dart généré

Les modules existants (auth, patients, exercises, sessions, tenants) doivent être **entièrement décorés** (`@ApiProperty`, `@ApiResponse`, enums nommés, DTO de réponse explicites — pas de types implicites). Toute route non documentée = code Dart faux. Ajout d'un check CI : le spec généré ne doit contenir aucun `object` anonyme.

### 🟠 R11 — Idempotence des écritures (prérequis offline)

La file d'écriture offline (stratégie §7) exige des endpoints d'écriture idempotents : accepter un `clientGeneratedId` (UUID) sur `POST /sessions` & co., contrainte d'unicité, réponse 200 avec la ressource existante en cas de rejeu. À rétrofitter sur les endpoints existants avant M3.

### 🟠 R12 — Auth : valider le mode bearer maintenant

Better Auth est configuré pour le web (cookies). Le spike D-R1 (bearer/JWT pour l'app) doit être fait **en premier** — c'est le seul point de l'existant qui peut imposer une refonte (repli : module JWT NestJS maison, cf. stratégie §6).

### 🟡 R13 — Divers relevés

- `limit=100` en dur sur le fetch patients (dernier commit) : remplacer par pagination curseur propre — l'app mobile paginera naturellement.
- Les erreurs API doivent suivre un format unique `{ code, message, details? }` (codes stables pour la localisation côté app).
- WebSocket/SSE (invalidations temps réel) inexistant : nouveau module, prévu en M3.
- `AuditLog` existe — y brancher systématiquement les nouveaux modules (liens patient, générations IA).

---

## 3. Acquis du front POC (à récolter avant gel)

Le front web est retiré, mais trois choses en survivent :

1. **Le parcours de saisie de session** (story 4-1, plusieurs itérations de fix UX : récap modal, prérequis, feedback erreurs) — les leçons apprises sont à consigner dans la story Flutter équivalente (F4) pour ne pas re-payer les mêmes allers-retours.
2. **L'atomic design** (atoms/molecules/organisms) — la taxonomie des composants est saine et se transpose au design system Flutter (F1).
3. **Les tests** (`apps/web/src/__tests__`) — les cas de test métier (pas les tests de rendu React) sont à transposer.

---

## 4. Ordre d'exécution recommandé

Les corrections R1-R9 (moteur) et R10-R12 (API) sont **antérieures ou simultanées à M0** : elles renforcent les briques qui survivent au pivot, et le port Dart doit se faire sur le moteur *corrigé*, pas sur l'actuel. Elles sont intégrées comme stories dans l'Epic F0 (`_bmad-output/planning-artifacts/epics-flutter.md`).
