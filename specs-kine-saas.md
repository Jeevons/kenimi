# Spécifications Techniques — Application SaaS Kinésithérapeutes
## Outil d'estimation du 1RM et de calcul de charges d'entraînement

**Version :** 2.0
**Date :** 26 mars 2026
**Basé sur :** Outil Excel de Lilian Lacourpaille, PhD (Université de Nantes)
**Références scientifiques :** Nuzzo et al. (2024), Schoenfeld et al. (2021)

---

## TABLE DES MATIÈRES

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Entités de données](#2-entités-de-données)
3. [Fonctionnalités — Liste exhaustive](#3-fonctionnalités--liste-exhaustive)
4. [Règles métier précises](#4-règles-métier-précises)
5. [Écrans / Vues détaillées](#5-écrans--vues-détaillées)
6. [API — Endpoints](#6-api--endpoints)
7. [Stack technique recommandée](#7-stack-technique-recommandée)
8. [Infrastructure Docker & CI/CD](#8-infrastructure-docker--cicd)
9. [Phases de développement](#9-phases-de-développement)
10. [Considérations futures — Portail patient](#10-considérations-futures--portail-patient)

---

## 1. Contexte et objectifs

### 1.1 Description du produit

Application SaaS web destinée aux kinésithérapeutes leur permettant d'estimer le **1RM (1 Repetition Maximum)** de leurs patients et de calculer des charges d'entraînement personnalisées, en s'appuyant sur des méthodes validées scientifiquement.

Le **1RM** représente le poids maximal qu'un patient peut soulever une seule fois pour un exercice donné. C'est la référence universelle en rééducation fonctionnelle et en renforcement musculaire pour prescrire des charges de travail adaptées.

### 1.2 Problème résolu

Aujourd'hui, les kinésithérapeutes utilisent soit leur intuition, soit des outils génériques (tableaux papier, fichiers Excel) pour prescrire des charges d'entraînement. L'outil Excel de Lilian Lacourpaille (Université de Nantes) résout ce problème avec des formules validées, mais reste limité : pas de multi-utilisateurs, pas de suivi dans le temps, pas d'export structuré, pas d'accès depuis une tablette en cabinet.

### 1.3 Utilisateurs cibles

| Rôle | Description | Accès |
|---|---|---|
| **Kiné** | Praticien en kinésithérapie | Accès complet à ses propres patients et données |
| **Admin** | Super-administrateur de la plateforme | Gestion globale de la plateforme, des tenants, des abonnements |
| **Patient** *(phase 2)* | Patient d'un kiné | Vue lecture seule sur ses propres données partagées par le kiné |

### 1.4 Architecture globale

**SaaS multi-tenant** : chaque kiné (ou cabinet) constitue un tenant isolé. Les données d'un tenant ne sont jamais accessibles aux autres tenants.

- Isolation des données au niveau applicatif (filtre par `tenantId` sur chaque requête)
- Isolation possible au niveau base de données en phase avancée (schemas PostgreSQL séparés par tenant)

---

## 2. Entités de données

### 2.1 Schéma relationnel — Vue d'ensemble

```
Tenant (cabinet/kiné)
  └── User (kiné appartenant au tenant)
        └── Patient (patient suivi par le kiné)
              └── TestSession (séance de testing pour un exercice)
                    ├── TestEntry[] (lignes charge + reps de la session)
                    └── CalculationResult (résultat calculé de la session)
                          ├── TrainingZone[] (zones calculées)
                          └── TargetLoad[] (charges cibles calculées)

Exercise (exercice, global ou personnalisé par tenant)
  └── utilisé dans TestSession
```

---

### 2.2 Entité : `Tenant`

Représente un cabinet ou un kiné individuel. Unité d'isolation des données.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `name` | `VARCHAR(255)` | Non null | Nom du cabinet ou du kiné |
| `slug` | `VARCHAR(100)` | Unique, non null | Identifiant URL (ex: `cabinet-dupont`) |
| `email` | `VARCHAR(255)` | Non null | Email de contact principal |
| `phone` | `VARCHAR(30)` | Nullable | Téléphone du cabinet |
| `address` | `TEXT` | Nullable | Adresse postale |
| `logoUrl` | `VARCHAR(500)` | Nullable | URL du logo (stockage objet) |
| `subscriptionStatus` | `ENUM` | Non null, défaut `trial` | `trial`, `active`, `past_due`, `cancelled`, `tester` |
| `subscriptionPlan` | `ENUM` | Non null, défaut `solo` | `solo`, `team`, `enterprise` |
| `trialEndsAt` | `TIMESTAMP` | Nullable | Date de fin de période d'essai |
| `subscriptionEndsAt` | `TIMESTAMP` | Nullable | Date de fin d'abonnement actif |
| `stripeCustomerId` | `VARCHAR(255)` | Nullable, unique | ID client Stripe |
| `stripeSubscriptionId` | `VARCHAR(255)` | Nullable, unique | ID abonnement Stripe |
| `maxPatients` | `INTEGER` | Non null, défaut `50` | Limite de patients selon le plan |
| `maxUsers` | `INTEGER` | Non null, défaut `1` | Limite d'utilisateurs selon le plan |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |
| `updatedAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de dernière modification |
| `deletedAt` | `TIMESTAMP` | Nullable | Soft delete |

**Relations :**
- `1 Tenant → N User`
- `1 Tenant → N Patient`
- `1 Tenant → N Exercise` (exercices personnalisés)

---

### 2.3 Entité : `User`

Représente un kinésithérapeute utilisateur de l'application.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `tenantId` | `UUID` | FK → Tenant, non null | Tenant auquel appartient l'utilisateur |
| `email` | `VARCHAR(255)` | Unique global, non null | Email de connexion |
| `passwordHash` | `VARCHAR(255)` | Non null | Hash bcrypt du mot de passe |
| `firstName` | `VARCHAR(100)` | Non null | Prénom |
| `lastName` | `VARCHAR(100)` | Non null | Nom de famille |
| `role` | `ENUM` | Non null, défaut `kine` | `kine`, `admin`, `owner` |
| `rppsNumber` | `VARCHAR(20)` | Nullable, unique | Numéro RPPS (Répertoire Partagé des Professionnels de Santé) |
| `avatarUrl` | `VARCHAR(500)` | Nullable | URL de l'avatar |
| `isActive` | `BOOLEAN` | Non null, défaut `true` | Compte actif ou désactivé |
| `emailVerifiedAt` | `TIMESTAMP` | Nullable | Date de vérification de l'email |
| `lastLoginAt` | `TIMESTAMP` | Nullable | Dernière connexion |
| `passwordResetToken` | `VARCHAR(255)` | Nullable | Token de réinitialisation de mot de passe |
| `passwordResetExpiresAt` | `TIMESTAMP` | Nullable | Expiration du token de réinitialisation |
| `twoFactorEnabled` | `BOOLEAN` | Non null, défaut `false` | 2FA activé |
| `twoFactorSecret` | `VARCHAR(255)` | Nullable | Secret TOTP (chiffré en base) |
| `preferences` | `JSONB` | Nullable | Préférences utilisateur (langue, unités, etc.) |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |
| `updatedAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de modification |
| `deletedAt` | `TIMESTAMP` | Nullable | Soft delete |

**Structure `preferences` (JSONB) :**
```json
{
  "language": "fr",
  "weightUnit": "kg",
  "roundingStep": 0.5,
  "defaultRER": 2,
  "emailNotifications": true
}
```

**Relations :**
- `N User → 1 Tenant`
- `1 User → N Patient` (patients suivis par ce kiné)
- `1 User → N TestSession`

---

### 2.4 Entité : `Patient`

Représente un patient suivi par un ou plusieurs kinés d'un même tenant.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `tenantId` | `UUID` | FK → Tenant, non null | Tenant propriétaire |
| `createdByUserId` | `UUID` | FK → User, non null | Kiné ayant créé le dossier |
| `assignedToUserId` | `UUID` | FK → User, nullable | Kiné référent actuel |
| `firstName` | `VARCHAR(100)` | Non null | Prénom |
| `lastName` | `VARCHAR(100)` | Non null | Nom de famille |
| `dateOfBirth` | `DATE` | Nullable | Date de naissance |
| `gender` | `ENUM` | Nullable | `male`, `female`, `other`, `not_specified` |
| `email` | `VARCHAR(255)` | Nullable | Email du patient (pour future authentification portail) |
| `phone` | `VARCHAR(30)` | Nullable | Téléphone |
| `pathology` | `TEXT` | Nullable | Pathologie ou contexte de rééducation (texte libre) |
| `notes` | `TEXT` | Nullable | Notes cliniques libres |
| `isArchived` | `BOOLEAN` | Non null, défaut `false` | Patient archivé (non supprimé) |
| `portalAccessEnabled` | `BOOLEAN` | Non null, défaut `false` | Accès portail patient activé (phase 2) |
| `portalToken` | `VARCHAR(255)` | Nullable, unique | Token d'accès portail patient (phase 2) |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |
| `updatedAt` | `TIMESTAMP` | Non null | Date de modification |
| `deletedAt` | `TIMESTAMP` | Nullable | Soft delete |

**Contraintes :**
- `(tenantId, email)` : unique si email non null (un même email ne peut pas être associé à deux patients du même tenant)
- Index sur `(tenantId, lastName, firstName)` pour la recherche

---

### 2.5 Entité : `Exercise`

Représente un exercice de renforcement musculaire. Peut être un exercice global (prédéfini par l'admin) ou personnalisé par un tenant.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `tenantId` | `UUID` | FK → Tenant, nullable | Null si exercice global (prédéfini) |
| `createdByUserId` | `UUID` | FK → User, nullable | Null si exercice global |
| `name` | `VARCHAR(255)` | Non null | Nom de l'exercice |
| `description` | `TEXT` | Nullable | Description détaillée |
| `muscleGroups` | `VARCHAR(500)` | Nullable | Groupes musculaires ciblés (texte libre ou JSON array) |
| `category` | `ENUM` | Nullable | `lower_body`, `upper_body`, `core`, `full_body`, `other` |
| `isGlobal` | `BOOLEAN` | Non null, défaut `false` | Exercice prédéfini accessible à tous les tenants |
| `isActive` | `BOOLEAN` | Non null, défaut `true` | Exercice disponible ou archivé |
| `imageUrl` | `VARCHAR(500)` | Nullable | Image illustrative |
| `videoUrl` | `VARCHAR(500)` | Nullable | Lien vidéo de démonstration |
| `sortOrder` | `INTEGER` | Non null, défaut `0` | Ordre d'affichage |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |
| `updatedAt` | `TIMESTAMP` | Non null | Date de modification |
| `deletedAt` | `TIMESTAMP` | Nullable | Soft delete |

**Exercices prédéfinis (liste initiale — non exhaustive) :**

| Nom | Catégorie | Groupes musculaires |
|---|---|---|
| Squat | lower_body | Quadriceps, ischio-jambiers, fessiers |
| Leg press | lower_body | Quadriceps, ischio-jambiers, fessiers |
| Fente | lower_body | Quadriceps, fessiers |
| Extension genou (isocinétique) | lower_body | Quadriceps |
| Flexion genou (isocinétique) | lower_body | Ischio-jambiers |
| Développé couché | upper_body | Pectoraux, triceps, deltoïde antérieur |
| Tirage vertical | upper_body | Grand dorsal, biceps |
| Rowing | upper_body | Grand dorsal, rhomboïdes, biceps |
| Développé épaule | upper_body | Deltoïde, triceps |
| Biceps curl | upper_body | Biceps brachial |
| Triceps extension | upper_body | Triceps brachial |
| Gainage planaire | core | Abdominaux, érecteurs du rachis |
| Soulevé de terre | full_body | Ischio-jambiers, fessiers, érecteurs, trapèzes |

---

### 2.6 Entité : `TestSession`

Représente une séance de testing pour un patient, un exercice et une date donnés.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `tenantId` | `UUID` | FK → Tenant, non null | Tenant propriétaire |
| `userId` | `UUID` | FK → User, non null | Kiné ayant réalisé la session |
| `patientId` | `UUID` | FK → Patient, non null | Patient testé |
| `exerciseId` | `UUID` | FK → Exercise, non null | Exercice testé |
| `mode` | `ENUM` | Non null | `single` (test unique) ou `multiple` (tests multiples) |
| `sessionDate` | `DATE` | Non null | Date de la séance |
| `amplitudeConfirmed` | `BOOLEAN` | Non null, défaut `false` | Checkbox : amplitude conservée entre les répétitions |
| `tempoConfirmed` | `BOOLEAN` | Non null, défaut `false` | Checkbox : tempo conservé entre les répétitions |
| `notes` | `TEXT` | Nullable | Notes libres sur la séance |
| `status` | `ENUM` | Non null, défaut `draft` | `draft`, `completed`, `archived` |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |
| `updatedAt` | `TIMESTAMP` | Non null | Date de modification |

**Contraintes :**
- Une session `completed` ne peut plus être modifiée (sauf les notes)
- Index sur `(tenantId, patientId, exerciseId, sessionDate)` pour l'historique

---

### 2.7 Entité : `TestEntry`

Représente une ligne individuelle de test dans une session (un couple charge + reps).

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `testSessionId` | `UUID` | FK → TestSession, non null | Session parente |
| `orderIndex` | `INTEGER` | Non null | Ordre du test dans la session (1, 2, 3...) |
| `load` | `DECIMAL(6,2)` | Non null, > 0 | Charge testée en kg |
| `reps` | `INTEGER` | Non null, ≥ 1, ≤ 100 | Nombre de répétitions réalisées |
| `loadType` | `ENUM` | Non null, défaut `light` | `light` (~12-15 RM) ou `heavy` (~4-7 RM) pour mode multiple |
| `notes` | `VARCHAR(500)` | Nullable | Observation sur ce test spécifique |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |

**Contraintes :**
- En mode `single` : exactement 1 `TestEntry` par session
- En mode `multiple` : minimum 2 `TestEntry` par session
- `(testSessionId, orderIndex)` : unique
- `load` : entre 0.5 et 999.99 kg
- `reps` : entre 1 et 100 inclus

---

### 2.8 Entité : `CalculationResult`

Stocke le résultat calculé d'une session de testing (snapshot des calculs au moment de la validation).

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `testSessionId` | `UUID` | FK → TestSession, non null, unique | Session parente (1:1) |
| `mode` | `ENUM` | Non null | `single` ou `multiple` |
| `oneRM` | `DECIMAL(6,2)` | Non null | 1RM estimé en kg |
| `oneRMRounded` | `DECIMAL(6,2)` | Non null | 1RM arrondi selon les préférences |
| `percentOneRM` | `DECIMAL(5,2)` | Nullable | % du 1RM utilisé (mode single uniquement) |
| `slope` | `DECIMAL(10,6)` | Nullable | Pente de la régression linéaire (mode multiple uniquement) |
| `intercept` | `DECIMAL(10,6)` | Nullable | Ordonnée à l'origine de la régression (mode multiple uniquement) |
| `rSquared` | `DECIMAL(5,4)` | Nullable | R² de la régression linéaire (qualité du fit, mode multiple) |
| `calculatedAt` | `TIMESTAMP` | Non null, défaut `now()` | Timestamp du calcul |
| `formulaVersion` | `VARCHAR(50)` | Non null, défaut `nuzzo2024_v1` | Version de la formule utilisée (pour traçabilité) |

**Relations :**
- `1 CalculationResult → N TrainingZone`
- `1 CalculationResult → N TargetLoad`

---

### 2.9 Entité : `TrainingZone`

Stocke les zones d'entraînement calculées pour un résultat donné.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `calculationResultId` | `UUID` | FK → CalculationResult, non null | Résultat parent |
| `name` | `VARCHAR(100)` | Non null | Nom de la zone |
| `minPercentOneRM` | `DECIMAL(5,2)` | Nullable | % 1RM minimum de la zone |
| `maxPercentOneRM` | `DECIMAL(5,2)` | Nullable | % 1RM maximum de la zone (null si pas de borne supérieure) |
| `minLoad` | `DECIMAL(6,2)` | Non null | Charge minimale en kg |
| `maxLoad` | `DECIMAL(6,2)` | Nullable | Charge maximale en kg (null si pas de borne supérieure) |
| `reference` | `VARCHAR(255)` | Nullable | Référence scientifique associée |

**Zones à créer par résultat (4 zones) :**

| `name` | `minPercentOneRM` | `maxPercentOneRM` | `reference` |
|---|---|---|---|
| `Puissance vitesse` | 30 | 50 | — |
| `Puissance force` | 50 | 70 | — |
| `Force maximale` | 70 | null | — |
| `Hypertrophie potentielle` | 30 | 80 | Schoenfeld et al. (2021) |

---

### 2.10 Entité : `TargetLoad`

Stocke une charge cible calculée pour des paramètres donnés (reps cibles + RER).

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `calculationResultId` | `UUID` | FK → CalculationResult, non null | Résultat parent |
| `targetReps` | `INTEGER` | Non null, ≥ 1 | Répétitions cibles |
| `rer` | `INTEGER` | Non null, ≥ 0 | Reps En Réserve (marge de sécurité) |
| `effectiveReps` | `INTEGER` | Non null | = targetReps + RER (reps utilisées pour le calcul) |
| `percentOneRM` | `DECIMAL(5,2)` | Nullable | % 1RM correspondant (mode single) |
| `targetLoad` | `DECIMAL(6,2)` | Non null | Charge cible calculée en kg |
| `targetLoadRounded` | `DECIMAL(6,2)` | Non null | Charge cible arrondie |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Date de création |

---

### 2.11 Entité : `AuditLog`

Log d'audit pour traçabilité RGPD et sécurité.

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | `UUID` | PK, non null | Identifiant unique |
| `tenantId` | `UUID` | FK → Tenant, nullable | Tenant concerné |
| `userId` | `UUID` | FK → User, nullable | Utilisateur auteur de l'action |
| `action` | `VARCHAR(100)` | Non null | Action réalisée (ex: `patient.created`, `session.deleted`) |
| `resourceType` | `VARCHAR(50)` | Non null | Type de ressource concernée |
| `resourceId` | `UUID` | Nullable | ID de la ressource concernée |
| `metadata` | `JSONB` | Nullable | Données contextuelles supplémentaires |
| `ipAddress` | `INET` | Nullable | Adresse IP de l'utilisateur |
| `userAgent` | `TEXT` | Nullable | User agent du navigateur |
| `createdAt` | `TIMESTAMP` | Non null, défaut `now()` | Timestamp de l'action |

---

## 3. Fonctionnalités — Liste exhaustive

### 3.1 Module : Authentification

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| AUTH-01 | Inscription kiné | MVP | Création de compte avec email + mot de passe. Crée un Tenant et un User (role: owner) simultanément. Période d'essai automatiquement activée (14 jours). |
| AUTH-02 | Vérification email | MVP | Email de confirmation envoyé à l'inscription. Accès limité tant que l'email n'est pas vérifié. |
| AUTH-03 | Connexion | MVP | Connexion par email + mot de passe. JWT HttpOnly cookie. Session persistante avec refresh token. |
| AUTH-04 | Déconnexion | MVP | Invalidation du refresh token côté serveur. Suppression du cookie. |
| AUTH-05 | Réinitialisation mot de passe | MVP | Flux "mot de passe oublié" par email. Token à usage unique, expirant après 1 heure. |
| AUTH-06 | Modification mot de passe | MVP | Modification depuis les paramètres du compte. Requiert l'ancien mot de passe. |
| AUTH-07 | 2FA TOTP | V2 | Authentification à deux facteurs via application TOTP (Google Authenticator, Authy). |
| AUTH-08 | Gestion de session | MVP | Affichage et révocation des sessions actives depuis les paramètres. |

---

### 3.2 Module : Gestion des patients

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| PAT-01 | Créer un patient | MVP | Formulaire de création avec champs obligatoires (prénom, nom) et optionnels. |
| PAT-02 | Lister les patients | MVP | Liste paginée avec recherche par nom, filtre par kiné référent, filtre archivé/actif. |
| PAT-03 | Fiche patient | MVP | Vue détaillée du patient avec ses informations et l'historique de ses sessions par exercice. |
| PAT-04 | Modifier un patient | MVP | Édition de tous les champs du patient. |
| PAT-05 | Archiver un patient | MVP | Soft archive (non suppression). Le patient n'apparaît plus dans la liste active mais ses données sont conservées. |
| PAT-06 | Supprimer un patient | V1 | Suppression physique avec confirmation. Entraîne la suppression en cascade de toutes ses sessions et résultats. Action irréversible, protégée par confirmation textuelle. |
| PAT-07 | Exporter la fiche patient | V1 | Export PDF de la fiche complète d'un patient avec tout son historique. |
| PAT-08 | Historique par exercice | MVP | Pour chaque exercice testé, afficher la chronologie des sessions avec les 1RM estimés. |
| PAT-09 | Recherche globale | V1 | Recherche full-text sur le nom, l'email, la pathologie des patients. |

---

### 3.3 Module : Gestion des exercices

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| EXO-01 | Lister les exercices | MVP | Liste des exercices globaux (prédéfinis) + exercices personnalisés du tenant. |
| EXO-02 | Créer un exercice personnalisé | MVP | Création d'un exercice propre au tenant avec nom, description, groupes musculaires. |
| EXO-03 | Modifier un exercice personnalisé | MVP | Édition d'un exercice créé par le tenant. Les exercices globaux ne sont pas modifiables. |
| EXO-04 | Archiver un exercice personnalisé | MVP | Soft archive. Un exercice archivé ne peut plus être sélectionné pour une nouvelle session mais ses sessions existantes restent accessibles. |
| EXO-05 | Favoris d'exercices | V1 | Épingler des exercices (globaux ou personnalisés) pour les afficher en priorité dans les listes de sélection. |

---

### 3.4 Module : Testing — Mode Test unique (`single`)

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| TEST-S-01 | Saisie d'un test unique | MVP | Formulaire avec : sélection patient, sélection exercice, date, charge (kg), reps, notes. |
| TEST-S-02 | Validation des prérequis | MVP | Deux checkboxes obligatoires avant soumission : "Amplitude conservée" et "Tempo conservé". |
| TEST-S-03 | Calcul automatique du %1RM | MVP | Application du polynôme cubique Nuzzo et al. 2024 sur les reps saisies. |
| TEST-S-04 | Calcul automatique du 1RM | MVP | `1RM = (100 × charge) / %1RM` calculé en temps réel à la saisie. |
| TEST-S-05 | Affichage des zones d'entraînement | MVP | Calcul et affichage des 4 zones (puissance vitesse, puissance force, force maximale, hypertrophie) en kg et %. |
| TEST-S-06 | Calcul de charge cible | MVP | Formulaire secondaire : reps cibles + RER → charge cible calculée en temps réel. |
| TEST-S-07 | Avertissement fatigue | MVP | Affichage permanent de l'avertissement : "La charge proposée ne considère pas la présence potentielle de fatigue". |
| TEST-S-08 | Sauvegarde du résultat | MVP | Enregistrement de la session + TestEntry + CalculationResult + zones en base de données. |
| TEST-S-09 | Aperçu avant sauvegarde | MVP | Récapitulatif de tous les résultats calculés avant validation finale. |

---

### 3.5 Module : Testing — Mode Tests multiples (`multiple`)

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| TEST-M-01 | Saisie de tests multiples | MVP | Interface permettant d'ajouter N tests (charge + reps), minimum 2, avec indication de la nature de chaque test (léger ~12-15 RM / lourd ~4-7 RM). |
| TEST-M-02 | Ajout dynamique de tests | MVP | Bouton "Ajouter un test" pour ajouter autant de lignes que nécessaire. Suppression individuelle de chaque ligne. |
| TEST-M-03 | Régression linéaire en temps réel | MVP | Calcul de la droite de régression `charge = slope × reps + intercept` à chaque modification de saisie (minimum 2 points valides requis). |
| TEST-M-04 | Affichage de la droite de régression | MVP | Graphique XY (reps en X, charge en Y) avec les points de données et la droite de régression. |
| TEST-M-05 | Affichage du R² | MVP | Coefficient de détermination affiché avec interprétation : R² < 0.85 → avertissement sur la qualité de la régression. |
| TEST-M-06 | Calcul du 1RM individualisé | MVP | Extrapolation à 1 répétition : `1RM = slope × 1 + intercept`. |
| TEST-M-07 | Calcul des zones d'entraînement | MVP | Identique au mode single, calculé sur le 1RM individualisé. |
| TEST-M-08 | Calcul de charge cible | MVP | `charge_cible = slope × (reps_cibles + RER) + intercept`. |
| TEST-M-09 | Validation des prérequis | MVP | Mêmes checkboxes que le mode single. |
| TEST-M-10 | Sauvegarde du résultat | MVP | Enregistrement complet incluant slope, intercept et R². |

---

### 3.6 Module : Calculs

Détail des formules à implémenter avec précision :

#### 3.6.1 Polynôme cubique Nuzzo et al. 2024

```
%1RM = -0.0002 × reps³ + 0.0363 × reps² - 2.7814 × reps + 104.9
```

**Domaine de validité :** 1 ≤ reps ≤ 100
**Résultat attendu :** valeur entre 0 et 100
**Précision :** 4 décimales avant arrondi du 1RM final

**Table de référence (valeurs Nuzzo et al. 2024) :**

| Reps | % 1RM |
|---|---|
| 3.28 | 95% |
| 4.94 | 90% |
| 7.15 | 85% |
| 9.75 | 80% |
| 12.37 | 75% |
| 14.80 | 70% |
| 17.11 | 65% |
| 19.53 | 60% |
| 22.43 | 55% |
| 25.99 | 50% |
| 30.37 | 45% |
| 35.75 | 40% |
| 42.37 | 35% |
| 50.50 | 30% |
| 60.48 | 25% |
| 72.75 | 20% |
| 87.79 | 15% |

#### 3.6.2 Calcul du 1RM (mode single)

```
%1RM_testé = polynome(reps_testées)
1RM = (100 × charge_testée) / %1RM_testé
```

#### 3.6.3 Régression linéaire (mode multiple)

Algorithme de régression linéaire ordinaire sur les points `(reps_i, charge_i)` :

```
n = nombre de tests
sum_x = Σ reps_i
sum_y = Σ charge_i
sum_xy = Σ (reps_i × charge_i)
sum_x2 = Σ (reps_i²)

slope = (n × sum_xy - sum_x × sum_y) / (n × sum_x2 - sum_x²)
intercept = (sum_y - slope × sum_x) / n

// Coefficient de détermination R²
y_mean = sum_y / n
SS_tot = Σ (charge_i - y_mean)²
SS_res = Σ (charge_i - (slope × reps_i + intercept))²
R² = 1 - SS_res / SS_tot
```

**Note importante :** La régression est sur `(reps → charge)`, pas l'inverse. L'axe X est le nombre de répétitions, l'axe Y est la charge.

#### 3.6.4 1RM individualisé (mode multiple)

```
1RM = slope × 1 + intercept
// Autrement dit : 1RM = slope + intercept
```

#### 3.6.5 Calcul des zones d'entraînement

```
// Pour chaque zone définie par [minPct, maxPct] :
minLoad = (minPct / 100) × 1RM
maxLoad = (maxPct / 100) × 1RM  // null si pas de borne supérieure
```

#### 3.6.6 Charge cible (mode single)

```
effectiveReps = targetReps + RER
%1RM_cible = polynome(effectiveReps)
targetLoad = (%1RM_cible / 100) × 1RM
```

#### 3.6.7 Charge cible (mode multiple)

```
effectiveReps = targetReps + RER
targetLoad = slope × effectiveReps + intercept
```

#### 3.6.8 Arrondi des charges

Par défaut : arrondi au 0.5 kg le plus proche.

```javascript
function roundLoad(value, step = 0.5) {
  return Math.round(value / step) * step;
}
```

L'utilisateur peut configurer le pas d'arrondi dans ses préférences : `0.25`, `0.5`, `1.0`, `2.5` kg.

---

### 3.7 Module : Suivi de progression

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| PROG-01 | Graphique d'évolution du 1RM | MVP | Courbe temporelle du 1RM estimé pour un patient/exercice sur toutes les sessions. |
| PROG-02 | Comparaison de sessions | V1 | Sélection de 2 sessions pour comparaison côte à côte des résultats. |
| PROG-03 | Évolution des zones | V1 | Visualisation de l'évolution des zones d'entraînement dans le temps. |
| PROG-04 | Tableau récapitulatif | MVP | Tableau listant toutes les sessions d'un patient/exercice avec date, mode, 1RM estimé, variation en % vs session précédente. |
| PROG-05 | Indicateur de progression | V1 | Calcul et affichage du gain de force entre la première et la dernière session (en kg et en %). |

---

### 3.8 Module : Export

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| EXP-01 | Export PDF d'une session | V1 | PDF d'une session avec : infos patient, infos exercice, données de test, 1RM, zones, charge cible, graphique de régression si mode multiple. En-tête avec logo du cabinet. |
| EXP-02 | Export PDF fiche patient | V1 | PDF complet du patient avec toutes ses sessions groupées par exercice, graphiques d'évolution. |
| EXP-03 | Export CSV historique | V1 | Export CSV de toutes les sessions d'un patient avec colonnes : date, exercice, mode, charge, reps, 1RM, zones. |
| EXP-04 | Export Excel historique | V2 | Export XLSX formaté avec mise en forme conditionnelle des zones. |

---

### 3.9 Module : Multi-tenant / SaaS

| ID | Fonctionnalité | Priorité | Description |
|---|---|---|---|
| SaaS-01 | Isolation des données | MVP | Chaque requête filtre systématiquement par `tenantId`. Middleware d'isolation global. |
| SaaS-02 | Gestion des limites | V1 | Enforcement des limites du plan (nombre de patients, utilisateurs). |
| SaaS-03 | Page de facturation | V1 | Intégration Stripe : affichage du plan actuel, upgrade/downgrade, historique des factures. |
| SaaS-04 | Email de fin de période d'essai | V1 | Rappel automatique J-7, J-3, J-0 avant la fin de la période d'essai. |
| SaaS-05 | Suspension de compte | V1 | Accès en lecture seule si abonnement expiré et non renouvelé. |
| SaaS-06 | Tableau de bord admin | V1 | Vue admin : liste des tenants, statistiques d'usage, gestion des abonnements. |
| SaaS-07 | Inviter un utilisateur | V2 | Le propriétaire d'un tenant peut inviter d'autres kinés dans son cabinet (plan team). |

---

## 4. Règles métier précises

### 4.1 Contraintes sur les inputs

#### Charge (`load`)
- **Minimum :** 0.5 kg
- **Maximum :** 999.99 kg (limite physique raisonnable)
- **Précision de saisie :** 1 décimale (ex: 50.5 kg)
- **Format :** nombre positif, virgule ou point comme séparateur décimal
- **Validation :** refuser toute valeur négative, nulle, ou non numérique

#### Répétitions (`reps`)
- **Minimum :** 1
- **Maximum :** 100 (au-delà, le polynôme de Nuzzo n'est plus fiable)
- **Type :** entier uniquement (pas de 0.5 reps)
- **Validation :** afficher un avertissement si reps > 30 (zone de validité dégradée du polynôme)

#### RER (Reps En Réserve)
- **Minimum :** 0 (pas de marge de sécurité — travail jusqu'à l'échec)
- **Maximum :** 10 (valeur au-delà de laquelle la prescription n'a plus de sens pratique)
- **Type :** entier uniquement
- **Défaut :** 2 (configurable dans les préférences)
- **Signification :** un RER de 2 signifie "s'arrêter alors qu'il resterait 2 reps possibles"

#### Tests multiples
- **Minimum de tests :** 2 (impossible de calculer une régression avec moins de 2 points)
- **Maximum de tests :** illimité mais recommandation affichée : entre 2 et 5 tests
- **Charge légère :** doit idéalement correspondre à ~12-15 répétitions maximum (information affichée, non forcée)
- **Charge lourde :** doit idéalement correspondre à ~4-7 répétitions maximum (information affichée, non forcée)
- **Ordre :** les tests doivent être saisies dans l'ordre croissant ou décroissant de charge pour cohérence (avertissement si deux charges identiques)
- **Unicité des charges :** deux tests avec la même charge exacte génèrent un avertissement (régression dégénérée possible)

### 4.2 Choix du mode de calcul

| Situation | Mode recommandé | Raison |
|---|---|---|
| Premier testing d'un patient | Single | Pas encore de profil individuel, le mode unique donne une estimation rapide |
| Patient régulier | Multiple | Plus précis car calibré sur le profil individuel |
| Session de rééducation courte | Single | Moins de tests à réaliser |
| Recherche de précision maximale | Multiple | La régression linéaire élimine la variabilité aléatoire |
| Patient présentant une fatigue | Single | Attention à l'avertissement, préférer une seule mesure |

**Règle d'affichage :** L'application doit toujours indiquer, en regard de chaque résultat, le mode utilisé et sa précision relative.

### 4.3 Arrondi des charges

| Pas d'arrondi | Contexte d'usage |
|---|---|
| 0.25 kg | Haltérophilie de précision, petits disques disponibles |
| **0.5 kg** (défaut) | Standard kinésithérapie et fitness |
| 1.0 kg | Machines de musculaires classiques |
| 2.5 kg | Barres olympiques sans disques fractionnels |

**Règle :** afficher toujours la valeur exacte calculée ET la valeur arrondie, les deux visibles. Le praticien choisit laquelle utiliser.

### 4.4 Validation des prérequis de testing

Les deux conditions suivantes **ne peuvent pas être vérifiées automatiquement** par l'application. Ce sont des confirmations déclaratives du praticien :

1. **Amplitude conservée :** le patient a réalisé toutes les répétitions sur la même amplitude de mouvement, et la même amplitude a été conservée entre les différentes charges testées.
2. **Tempo conservé :** le patient a réalisé toutes les répétitions au même rythme (tempo), et le même tempo a été conservé entre les différentes charges testées.

**Implémentation :** deux checkboxes obligatoires. La soumission du formulaire est bloquée tant que les deux ne sont pas cochées. Un tooltip explicatif est disponible sur chaque checkbox.

**Affichage dans les résultats :** les résultats indiquent "Amplitude ✓" et "Tempo ✓" pour confirmer que ces conditions ont été respectées.

### 4.5 Qualité de la régression (mode multiple)

| R² | Interprétation | Action |
|---|---|---|
| ≥ 0.98 | Excellent | Aucune alerte |
| 0.90 – 0.97 | Bonne | Aucune alerte |
| 0.85 – 0.89 | Acceptable | Avertissement en orange : "La régression présente une qualité modérée. Vérifiez la cohérence de vos données." |
| < 0.85 | Mauvaise | Avertissement en rouge : "La qualité de la régression est insuffisante. Les données de test semblent incohérentes. Le 1RM calculé n'est pas fiable." L'utilisateur peut tout de même sauvegarder mais avec une confirmation supplémentaire. |

### 4.6 Gestion de la date de session

- La date de session par défaut est la date du jour
- Une session peut être créée avec une date passée (saisie différée)
- Une session ne peut pas être datée dans le futur
- Si deux sessions pour le même patient/exercice ont la même date, un avertissement est affiché (mais non bloquant)

### 4.7 Règles d'édition des sessions

| État de la session | Modification autorisée |
|---|---|
| `draft` | Tous les champs modifiables |
| `completed` | Notes uniquement |
| `archived` | Aucune modification |

**Suppression :** une session `completed` peut être supprimée avec confirmation explicite. La suppression est physique (entraîne suppression du CalculationResult et des zones associées).

### 4.8 Isolation des données (multi-tenant)

- **Middleware global :** chaque requête authentifiée extrait le `tenantId` du JWT et l'injecte dans le contexte de la requête.
- **Toutes les requêtes DB** incluent un filtre `WHERE tenant_id = ?` — sans exception.
- **Les exercices globaux** (`isGlobal = true`, `tenantId = null`) sont accessibles à tous les tenants en lecture seule.
- **Aucune donnée cross-tenant** n'est jamais exposée dans les endpoints, même si un utilisateur manipule l'URL.

### 4.9 Avertissement affiché en permanence

Le texte suivant doit être visible sur toute vue affichant une charge cible calculée :

> **⚠️ La charge proposée ne considère pas la présence potentielle de fatigue.**

Ce texte est non supprimable et non masquable par l'utilisateur.

---

## 5. Écrans / Vues détaillées

### 5.1 Écran : Connexion

**Route :** `/login`
**Accès :** public (redirige vers le dashboard si déjà connecté)

**Contenu :**
- Logo de l'application
- Champ email (type email, autocomplete)
- Champ mot de passe (masqué, avec icône afficher/masquer)
- Bouton "Se connecter"
- Lien "Mot de passe oublié ?"
- Lien "Créer un compte"
- Indicateur de chargement pendant la requête

**Validations côté client :**
- Email : format valide
- Mot de passe : non vide, minimum 8 caractères

**Comportement :**
- En cas d'erreur : message "Email ou mot de passe incorrect" (ne pas préciser lequel)
- En cas de succès : redirection vers `/dashboard`
- Blocage temporaire après 5 tentatives échouées (30 minutes)

---

### 5.2 Écran : Inscription

**Route :** `/register`
**Accès :** public

**Contenu :**
- Champs : Prénom, Nom, Email, Mot de passe, Confirmation mot de passe
- Champ optionnel : Nom du cabinet, Numéro RPPS
- Case à cocher CGU/CGV (obligatoire)
- Bouton "Créer mon compte"

**Comportement post-inscription :**
1. Création du Tenant + User (role: owner)
2. Démarrage de la période d'essai (14 jours)
3. Envoi email de vérification
4. Redirection vers `/verify-email` avec message "Vérifiez votre boîte mail"

---

### 5.3 Écran : Dashboard kiné

**Route :** `/dashboard`
**Accès :** kiné authentifié

**En-tête :**
- Nom du kiné + nom du cabinet
- Indicateur période d'essai si applicable (ex: "Essai gratuit — 10 jours restants")
- Bouton "Nouvelle session de testing"

**Widgets / Sections :**

| Widget | Contenu |
|---|---|
| Résumé patients | Nombre total de patients actifs, nombre de sessions ce mois-ci |
| Sessions récentes | Liste des 5 dernières sessions (patient, exercice, date, 1RM calculé) |
| Activité rapide | Raccourcis : "Nouveau patient", "Nouvelle session", "Voir tous les patients" |
| Progression globale | Mini-graphique optionnel : nombre de sessions par semaine (3 derniers mois) |
| Alerte abonnement | Bannière si abonnement proche de l'expiration ou plan limité atteint |

---

### 5.4 Écran : Liste des patients

**Route :** `/patients`
**Accès :** kiné authentifié

**Contenu :**
- Barre de recherche (nom, prénom, pathologie)
- Filtres : Tous / Actifs / Archivés | Tous les kinés / Mon portefeuille
- Tri : par nom (alpha), par date de création, par dernière session
- Pagination : 20 patients par page

**Tableau patients :**

| Colonne | Contenu |
|---|---|
| Nom complet | Prénom + Nom, lien vers la fiche |
| Âge | Calculé depuis dateOfBirth si renseigné |
| Pathologie | Extrait (50 premiers caractères) |
| Dernière session | Date + exercice |
| Nombre de sessions | Total |
| Actions | Boutons : "Voir", "Nouvelle session", "Archiver" |

**Bouton principal :** "Ajouter un patient" (ouvre un formulaire modal ou une nouvelle page)

---

### 5.5 Écran : Fiche patient

**Route :** `/patients/:patientId`
**Accès :** kiné du tenant

**Section 1 — Informations patient :**
- Nom complet, âge/date de naissance, genre
- Email, téléphone
- Pathologie, notes
- Kiné référent
- Boutons : "Modifier", "Archiver", "Exporter PDF"

**Section 2 — Historique par exercice :**

Pour chaque exercice ayant fait l'objet d'au moins une session :
- **En-tête exercice** : nom, icône catégorie, nombre de sessions
- **Mini-graphique** : courbe du 1RM dans le temps
- **Tableau des sessions** :

| Colonne | Contenu |
|---|---|
| Date | Date de la session |
| Mode | "Test unique" ou "Tests multiples" |
| Charge / Reps | Résumé des données de test |
| 1RM estimé | Valeur calculée en kg |
| Variation | +X kg / -X kg vs session précédente |
| Actions | "Voir le détail", "Exporter PDF" |

- Bouton "Nouvelle session — [nom exercice]" par bloc exercice
- Bouton global "Nouvelle session" en haut de page

---

### 5.6 Écran : Nouvelle session de testing

**Route :** `/sessions/new`
**Paramètres URL optionnels :** `?patientId=xxx&exerciseId=xxx`
**Accès :** kiné authentifié

**Étape 1 — Sélection patient/exercice :**
- Sélecteur patient (recherche par nom, autocomplete)
- Sélecteur exercice (liste avec catégories, recherche, favoris en tête)
- Sélecteur de date (défaut : aujourd'hui)
- Toggle : "Test unique" / "Tests multiples"

**Étape 2 — Saisie des données (selon le mode) :**

**Mode Test unique :**
```
┌─────────────────────────────────────────┐
│ Charge testée : [_____ kg]              │
│ Répétitions réalisées : [___]           │
│                                         │
│ ☐ Amplitude conservée entre les reps   │
│   et entre les charges (i)             │
│ ☐ Tempo conservé entre les reps        │
│   et entre les charges (i)             │
│                                         │
│ Notes : [___________________________]   │
└─────────────────────────────────────────┘
```

**Mode Tests multiples :**
```
┌─────────────────────────────────────────────────────┐
│ Test 1 — Charge légère (~12-15 RM)                  │
│ Charge : [_____ kg]  Reps : [___]    [Supprimer]    │
│                                                     │
│ Test 2 — Charge lourde (~4-7 RM)                    │
│ Charge : [_____ kg]  Reps : [___]    [Supprimer]    │
│                                                     │
│ [+ Ajouter un test]                                 │
│                                                     │
│ ── Aperçu régression ──────────────────────────────│
│ [Graphique XY mis à jour en temps réel]             │
│ slope = X.XX | intercept = X.XX | R² = 0.XX        │
│                                                     │
│ ☐ Amplitude conservée   ☐ Tempo conservé            │
│ Notes : [___________________________]               │
└─────────────────────────────────────────────────────┘
```

**Étape 3 — Résultats calculés (temps réel) :**

Affichés dans un panneau latéral ou en dessous du formulaire, mis à jour à chaque modification :

```
┌──────────────────────────────────────────────┐
│ 1RM ESTIMÉ                                   │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Valeur exacte : 87.34 kg                     │
│ Valeur arrondie : 87.5 kg                    │
│                                              │
│ ZONES D'ENTRAÎNEMENT                         │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Puissance vitesse    30–50%  26.2 – 43.7 kg  │
│ Puissance force      50–70%  43.7 – 61.1 kg  │
│ Force maximale       70%+    61.1 kg +        │
│ Hypertrophie pot.   30–80%  26.2 – 69.9 kg  │
│                              (Schoenfeld 2021)│
│                                              │
│ CHARGE CIBLE PERSONNALISÉE                   │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Reps cibles : [___]  RER : [2]              │
│ → Charge calculée : 61.5 kg                  │
│ → Charge arrondie : 61.5 kg                  │
│                                              │
│ ⚠️ La charge proposée ne considère pas      │
│    la présence potentielle de fatigue.       │
│                                              │
│ [Sauvegarder la session]                     │
└──────────────────────────────────────────────┘
```

---

### 5.7 Écran : Détail d'une session

**Route :** `/sessions/:sessionId`
**Accès :** kiné du tenant

**Contenu :**
- En-tête : patient, exercice, date, mode, statut
- Section : données de test (tableau des TestEntry)
- Section : résultats calculés (1RM exact et arrondi)
- Section : zones d'entraînement (tableau avec barres visuelles représentant les plages)
- Section : graphique de régression si mode multiple (avec R²)
- Section : calculateur de charge cible interactif (reps + RER → charge en temps réel, non sauvegardé)
- Section : notes de session
- Pied de page : timestamp du calcul, version de formule utilisée
- Boutons : "Exporter PDF", "Modifier les notes", "Supprimer la session"

---

### 5.8 Écran : Graphiques de progression

**Route :** `/patients/:patientId/progress`
**Accès :** kiné du tenant

**Filtres :**
- Exercice (sélecteur)
- Période : 1 mois / 3 mois / 6 mois / 1 an / Tout

**Graphique principal :**
- Axe X : temps (dates des sessions)
- Axe Y : 1RM estimé (kg)
- Points : chaque session avec tooltip (date, mode, 1RM, variation)
- Différenciation visuelle mode single vs multiple (couleur ou forme du point)
- Ligne de tendance optionnelle

**Tableau récapitulatif :**

| Date | Mode | 1RM (kg) | Variation (kg) | Variation (%) |
|---|---|---|---|---|
| 15/01/2026 | Multiple | 85.0 | — | — |
| 03/02/2026 | Multiple | 88.5 | +3.5 | +4.1% |
| 20/02/2026 | Single | 90.0 | +1.5 | +1.7% |

**Métriques clés affichées :**
- 1RM initial (première session)
- 1RM actuel (dernière session)
- Gain total (kg et %)
- Durée du suivi

---

### 5.9 Écran : Paramètres du compte

**Route :** `/settings`
**Sous-routes :** `/settings/profile`, `/settings/exercises`, `/settings/subscription`, `/settings/security`

**Onglet Profile :**
- Modification prénom, nom, RPPS
- Modification email (nécessite re-vérification)
- Upload avatar
- Préférences : unité de poids, pas d'arrondi par défaut, RER par défaut, langue

**Onglet Exercices :**
- Liste des exercices personnalisés du tenant
- Formulaire de création/édition
- Toggle actif/archivé

**Onglet Abonnement :**
- Plan actuel, date d'expiration
- Bouton upgrade/downgrade
- Historique des factures (liens vers Stripe Customer Portal)

**Onglet Sécurité :**
- Modification mot de passe
- Configuration 2FA (V2)
- Sessions actives avec bouton de révocation

---

### 5.10 Écran : Administration (Admin uniquement)

**Route :** `/admin`
**Accès :** utilisateurs avec role `admin`

**Sections :**
- Vue d'ensemble : nombre total de tenants, utilisateurs, sessions
- Liste des tenants avec statut d'abonnement, date de création, nombre de patients
- Actions : suspendre un tenant, changer le plan, envoyer un email
- Logs d'audit (filtrables par tenant, action, date)
- Gestion des exercices globaux (CRUD)

---

## 6. API — Endpoints

Tous les endpoints sont préfixés par `/api/v1`.
Tous les endpoints (sauf auth publics) nécessitent le header `Authorization: Bearer <access_token>` ou un cookie HttpOnly.
Toutes les réponses sont en JSON.

### 6.1 Authentification

| Méthode | Route | Description | Auth requise |
|---|---|---|---|
| `POST` | `/auth/register` | Inscription | Non |
| `POST` | `/auth/login` | Connexion | Non |
| `POST` | `/auth/logout` | Déconnexion | Oui |
| `POST` | `/auth/refresh` | Rafraîchir le token | Cookie refresh |
| `POST` | `/auth/forgot-password` | Demande de réinitialisation | Non |
| `POST` | `/auth/reset-password` | Réinitialisation avec token | Non |
| `POST` | `/auth/verify-email` | Vérification de l'email | Non |
| `GET` | `/auth/me` | Profil de l'utilisateur connecté | Oui |
| `PUT` | `/auth/me` | Mise à jour du profil | Oui |
| `PUT` | `/auth/me/password` | Changement de mot de passe | Oui |

**POST /auth/register — Payload :**
```json
{
  "firstName": "Marie",
  "lastName": "Dupont",
  "email": "marie.dupont@cabinet.fr",
  "password": "MotDePasse123!",
  "cabinetName": "Cabinet Dupont",
  "rppsNumber": "10003456789"
}
```

**POST /auth/register — Réponse 201 :**
```json
{
  "message": "Compte créé. Vérifiez votre email.",
  "userId": "uuid",
  "tenantId": "uuid"
}
```

**POST /auth/login — Payload :**
```json
{
  "email": "marie.dupont@cabinet.fr",
  "password": "MotDePasse123!"
}
```

**POST /auth/login — Réponse 200 :**
```json
{
  "accessToken": "eyJ...",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "email": "marie.dupont@cabinet.fr",
    "firstName": "Marie",
    "lastName": "Dupont",
    "role": "owner",
    "tenantId": "uuid",
    "tenant": {
      "name": "Cabinet Dupont",
      "subscriptionStatus": "trial",
      "trialEndsAt": "2026-04-09T00:00:00Z"
    }
  }
}
```

---

### 6.2 Patients

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/patients` | Liste paginée des patients |
| `POST` | `/patients` | Créer un patient |
| `GET` | `/patients/:id` | Détail d'un patient |
| `PUT` | `/patients/:id` | Modifier un patient |
| `DELETE` | `/patients/:id` | Supprimer un patient (soft delete) |
| `POST` | `/patients/:id/archive` | Archiver un patient |
| `POST` | `/patients/:id/unarchive` | Désarchiver un patient |
| `GET` | `/patients/:id/sessions` | Historique des sessions d'un patient |
| `GET` | `/patients/:id/progress/:exerciseId` | Données de progression pour un exercice |
| `GET` | `/patients/:id/export/pdf` | Export PDF de la fiche patient |
| `GET` | `/patients/:id/export/csv` | Export CSV de l'historique |

**GET /patients — Query params :**
```
?page=1&limit=20&search=dupont&archived=false&assignedToUserId=uuid&sortBy=lastName&sortOrder=asc
```

**GET /patients — Réponse 200 :**
```json
{
  "data": [
    {
      "id": "uuid",
      "firstName": "Jean",
      "lastName": "Martin",
      "dateOfBirth": "1985-03-15",
      "pathology": "Rupture LCA post-opératoire",
      "lastSessionDate": "2026-03-10",
      "lastSessionExercise": "Leg press",
      "totalSessions": 12,
      "isArchived": false
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

**POST /patients — Payload :**
```json
{
  "firstName": "Jean",
  "lastName": "Martin",
  "dateOfBirth": "1985-03-15",
  "gender": "male",
  "email": "jean.martin@email.com",
  "phone": "0601020304",
  "pathology": "Rupture LCA post-opératoire",
  "notes": "Opéré le 10/01/2026. Protocole Giove.",
  "assignedToUserId": "uuid"
}
```

---

### 6.3 Exercices

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/exercises` | Liste des exercices (globaux + personnalisés tenant) |
| `POST` | `/exercises` | Créer un exercice personnalisé |
| `GET` | `/exercises/:id` | Détail d'un exercice |
| `PUT` | `/exercises/:id` | Modifier un exercice personnalisé |
| `DELETE` | `/exercises/:id` | Archiver un exercice personnalisé |

**GET /exercises — Réponse 200 :**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Leg press",
      "category": "lower_body",
      "muscleGroups": "Quadriceps, ischio-jambiers, fessiers",
      "isGlobal": true,
      "isActive": true
    },
    {
      "id": "uuid",
      "name": "Presse inclinée 45°",
      "category": "lower_body",
      "isGlobal": false,
      "isActive": true,
      "createdByUserId": "uuid"
    }
  ]
}
```

---

### 6.4 Sessions de testing

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/sessions` | Liste des sessions du tenant |
| `POST` | `/sessions` | Créer une nouvelle session |
| `GET` | `/sessions/:id` | Détail complet d'une session avec résultats |
| `PUT` | `/sessions/:id` | Modifier une session (draft uniquement) |
| `PATCH` | `/sessions/:id/notes` | Modifier les notes d'une session (tous statuts sauf archived) |
| `DELETE` | `/sessions/:id` | Supprimer une session |
| `POST` | `/sessions/:id/complete` | Marquer une session comme complétée |
| `GET` | `/sessions/:id/export/pdf` | Export PDF de la session |

**POST /sessions — Payload (mode single) :**
```json
{
  "patientId": "uuid",
  "exerciseId": "uuid",
  "sessionDate": "2026-03-26",
  "mode": "single",
  "amplitudeConfirmed": true,
  "tempoConfirmed": true,
  "notes": "Patient légèrement fatigué en fin de séance.",
  "entries": [
    {
      "orderIndex": 1,
      "load": 75.0,
      "reps": 8
    }
  ]
}
```

**POST /sessions — Payload (mode multiple) :**
```json
{
  "patientId": "uuid",
  "exerciseId": "uuid",
  "sessionDate": "2026-03-26",
  "mode": "multiple",
  "amplitudeConfirmed": true,
  "tempoConfirmed": true,
  "notes": "",
  "entries": [
    { "orderIndex": 1, "load": 50.0, "reps": 15, "loadType": "light" },
    { "orderIndex": 2, "load": 70.0, "reps": 8, "loadType": "heavy" },
    { "orderIndex": 3, "load": 85.0, "reps": 4, "loadType": "heavy" }
  ]
}
```

**POST /sessions — Réponse 201 :**
```json
{
  "session": {
    "id": "uuid",
    "patientId": "uuid",
    "exerciseId": "uuid",
    "mode": "multiple",
    "sessionDate": "2026-03-26",
    "status": "completed"
  },
  "result": {
    "id": "uuid",
    "oneRM": 97.43,
    "oneRMRounded": 97.5,
    "slope": -2.857,
    "intercept": 100.285,
    "rSquared": 0.9987,
    "trainingZones": [
      {
        "name": "Puissance vitesse",
        "minPercentOneRM": 30,
        "maxPercentOneRM": 50,
        "minLoad": 29.23,
        "maxLoad": 48.72
      },
      {
        "name": "Puissance force",
        "minPercentOneRM": 50,
        "maxPercentOneRM": 70,
        "minLoad": 48.72,
        "maxLoad": 68.20
      },
      {
        "name": "Force maximale",
        "minPercentOneRM": 70,
        "maxPercentOneRM": null,
        "minLoad": 68.20,
        "maxLoad": null
      },
      {
        "name": "Hypertrophie potentielle",
        "minPercentOneRM": 30,
        "maxPercentOneRM": 80,
        "minLoad": 29.23,
        "maxLoad": 77.94
      }
    ]
  }
}
```

---

### 6.5 Calcul de charge cible (endpoint de calcul pur, non sauvegardé)

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/sessions/:id/target-load` | Calculer une charge cible pour une session existante |
| `POST` | `/calculate/target-load` | Calculer une charge cible sans session préexistante |

**POST /sessions/:id/target-load — Payload :**
```json
{
  "targetReps": 10,
  "rer": 2
}
```

**POST /sessions/:id/target-load — Réponse 200 :**
```json
{
  "targetReps": 10,
  "rer": 2,
  "effectiveReps": 12,
  "percentOneRM": 75.1,
  "targetLoad": 73.27,
  "targetLoadRounded": 73.5,
  "warning": "La charge proposée ne considère pas la présence potentielle de fatigue."
}
```

---

### 6.6 Progression patient

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/patients/:id/progress` | Données de progression tous exercices |
| `GET` | `/patients/:id/progress/:exerciseId` | Progression pour un exercice spécifique |

**GET /patients/:id/progress/:exerciseId — Query params :**
```
?from=2025-01-01&to=2026-03-26
```

**GET /patients/:id/progress/:exerciseId — Réponse 200 :**
```json
{
  "patient": { "id": "uuid", "firstName": "Jean", "lastName": "Martin" },
  "exercise": { "id": "uuid", "name": "Leg press" },
  "sessions": [
    {
      "sessionId": "uuid",
      "sessionDate": "2026-01-15",
      "mode": "multiple",
      "oneRM": 85.0,
      "oneRMVariation": null,
      "oneRMVariationPercent": null
    },
    {
      "sessionId": "uuid",
      "sessionDate": "2026-02-03",
      "mode": "multiple",
      "oneRM": 88.5,
      "oneRMVariation": 3.5,
      "oneRMVariationPercent": 4.12
    }
  ],
  "summary": {
    "firstOneRM": 85.0,
    "latestOneRM": 88.5,
    "totalGainKg": 3.5,
    "totalGainPercent": 4.12,
    "sessionsCount": 2,
    "durationDays": 19
  }
}
```

---

### 6.7 Administration

| Méthode | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/admin/tenants` | Liste de tous les tenants | Admin |
| `GET` | `/admin/tenants/:id` | Détail d'un tenant | Admin |
| `PUT` | `/admin/tenants/:id` | Modifier un tenant (plan, statut) | Admin |
| `POST` | `/admin/tenants/:id/suspend` | Suspendre un tenant | Admin |
| `GET` | `/admin/exercises` | Gestion des exercices globaux | Admin |
| `POST` | `/admin/exercises` | Créer un exercice global | Admin |
| `PUT` | `/admin/exercises/:id` | Modifier un exercice global | Admin |
| `GET` | `/admin/stats` | Statistiques globales plateforme | Admin |
| `GET` | `/admin/audit-logs` | Logs d'audit | Admin |

---

### 6.8 Codes d'erreur standard

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Données invalides",
    "details": [
      { "field": "load", "message": "La charge doit être supérieure à 0" },
      { "field": "reps", "message": "Le nombre de répétitions doit être un entier entre 1 et 100" }
    ]
  }
}
```

| Code HTTP | Code erreur | Description |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Données de saisie invalides |
| 401 | `UNAUTHORIZED` | Non authentifié |
| 403 | `FORBIDDEN` | Accès refusé (mauvais tenant ou rôle insuffisant) |
| 404 | `NOT_FOUND` | Ressource inexistante |
| 409 | `CONFLICT` | Conflit de données (ex: email déjà utilisé) |
| 422 | `BUSINESS_RULE_VIOLATION` | Règle métier non respectée |
| 429 | `RATE_LIMIT_EXCEEDED` | Trop de requêtes |
| 500 | `INTERNAL_ERROR` | Erreur serveur interne |

---

## 7. Stack technique recommandée

### 7.1 Vue d'ensemble

Stack choisie pour être **moderne, productive, adaptée à un développeur solo**, avec un bon équilibre entre vélocité de développement, maintenabilité à long terme et performance.

```
Frontend         Next.js 16 (App Router) + TypeScript
Backend          NestJS (TypeScript, Bun)
Base de données  PostgreSQL 16
ORM              Drizzle ORM
Auth             Better Auth (plugins: organizations, Stripe, magic link, 2FA)
Graphiques       Recharts
Export PDF       React-pdf (@react-pdf/renderer)
Hébergement      Hetzner VPS + Coolify
Emails           Resend
Paiements        Stripe
Package manager  Bun
CI/CD            GitHub Actions → GHCR → Coolify webhook
Cache            Redis 7
```

---

### 7.2 Frontend

**Framework : Next.js 16 avec App Router**

Justification :
- Server Components pour les pages statiques et le rendu initial rapide
- Version LTS actuelle (mars 2026)
- Support natif TypeScript
- Package manager : **Bun** (plus rapide que npm/yarn pour install et scripts)

**UI :**

| Librairie | Usage |
|---|---|
| `shadcn/ui` | Composants UI accessibles, basés sur Radix UI et Tailwind |
| `tailwindcss` | Styling utilitaire |
| `@tanstack/react-query` | Gestion du cache et des états asynchrones |
| `react-hook-form` + `zod` | Formulaires avec validation typesafe |
| `recharts` | Graphiques (courbe de progression, graphique XY de régression) |
| `date-fns` | Manipulation des dates |
| `lucide-react` | Icônes |

**État global :**
- Zustand pour l'état léger (ex: thème, préférences locales)
- React Query pour tout ce qui touche aux données serveur

---

### 7.3 Backend

**NestJS (TypeScript, Bun)**

Justification :
- Architecture modulaire (modules/controllers/services) — structure solide pour un SaaS qui va grandir
- Injection de dépendances native — code testable, maintenable
- Battle-tested en production depuis 2017
- TypeScript first
- OpenAPI/Swagger auto-généré (`@nestjs/swagger`)
- Compatible tRPC pour le typage bout en bout avec le frontend
- Tourne en serveur persistant sur VPS — pas de contrainte serverless

**Structure d'un module NestJS type :**

```typescript
// patients/patients.controller.ts
@Controller('patients')
@UseGuards(AuthGuard, TenantGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  findAll(@TenantId() tenantId: string) {
    return this.patientsService.findAll(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreatePatientDto) {
    return this.patientsService.create(tenantId, dto);
  }
}
```

**Communication frontend → backend :**
- **tRPC over NestJS** (adapter `trpc-nestjs`) — typage bout en bout, autocomplétion côté client
- Fallback REST classique pour les webhooks Stripe et les exports

**Phase 3 — Microservice IA (futur) :**
Quand des fonctionnalités de ML/prédiction seront nécessaires (prédiction de blessures, analyse statistique avancée), un microservice FastAPI (Python) sera ajouté. Le backend NestJS lui délèguera les calculs complexes via HTTP interne. Aucune modification du backend principal nécessaire.

---

### 7.4 Base de données

**PostgreSQL 16** auto-hébergé sur le VPS Hetzner via Coolify.

Coolify gère :
- Provisionnement du container PostgreSQL
- Backups automatiques configurables
- Variables de connexion injectées directement dans les services

Accès dev local : **Adminer** (container Docker léger) ou DBeaver.

**ORM : Drizzle ORM**

Justification vs Prisma :
- Moins de magie, SQL plus proche
- Meilleures performances à froid (pas de Rust engine)
- Schéma TypeScript-first
- Migrations gérées explicitement

```typescript
// Exemple de schéma Drizzle
export const testSessions = pgTable('test_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  exerciseId: uuid('exercise_id').notNull().references(() => exercises.id),
  mode: modeEnum('mode').notNull(),
  sessionDate: date('session_date').notNull(),
  amplitudeConfirmed: boolean('amplitude_confirmed').notNull().default(false),
  tempoConfirmed: boolean('tempo_confirmed').notNull().default(false),
  status: sessionStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
```

---

### 7.5 Authentification

**Better Auth**

Choisi pour sa pertinence directe avec les besoins d'un SaaS multi-tenant :

| Feature | Pourquoi c'est utile pour kenimi |
|---|---|
| Plugin `organizations` | Multi-tenant natif — chaque cabinet = une organization |
| Plugin `stripe` | Synchronisation abonnements Stripe intégrée |
| Plugin `magic-link` | Connexion sans mot de passe pour le portail patient (phase 2) |
| Plugin `two-factor` | 2FA TOTP pour les kinés |
| Framework-agnostic | Fonctionne avec Next.js (frontend) ET NestJS (backend) |
| TypeScript first | Types auto-générés |

**Middleware d'isolation tenant :**

```typescript
// apps/api/src/common/guards/tenant.guard.ts
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const session = request.session; // injecté par Better Auth
    if (!session?.user?.organizationId) throw new ForbiddenException();
    request.tenantId = session.user.organizationId;
    return true;
  }
}
```

---

### 7.6 Moteur de calcul

Les calculs du 1RM et des zones doivent être implémentés dans un module TypeScript partagé, utilisable côté serveur ET côté client (pour les previews temps réel).

```typescript
// lib/calculations.ts

export function polynomialNuzzo2024(reps: number): number {
  // %1RM = -0.0002×reps³ + 0.0363×reps² - 2.7814×reps + 104.9
  return (
    -0.0002 * Math.pow(reps, 3) +
    0.0363 * Math.pow(reps, 2) -
    2.7814 * reps +
    104.9
  );
}

export function calculateOneRMSingle(load: number, reps: number): {
  percentOneRM: number;
  oneRM: number;
} {
  const percentOneRM = polynomialNuzzo2024(reps);
  const oneRM = (100 * load) / percentOneRM;
  return { percentOneRM: Math.round(percentOneRM * 100) / 100, oneRM };
}

export function linearRegression(points: Array<{ load: number; reps: number }>): {
  slope: number;
  intercept: number;
  rSquared: number;
} {
  const n = points.length;
  const sumX = points.reduce((acc, p) => acc + p.reps, 0);
  const sumY = points.reduce((acc, p) => acc + p.load, 0);
  const sumXY = points.reduce((acc, p) => acc + p.reps * p.load, 0);
  const sumX2 = points.reduce((acc, p) => acc + p.reps * p.reps, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const yMean = sumY / n;
  const ssTot = points.reduce((acc, p) => acc + Math.pow(p.load - yMean, 2), 0);
  const ssRes = points.reduce((acc, p) => acc + Math.pow(p.load - (slope * p.reps + intercept), 2), 0);
  const rSquared = 1 - ssRes / ssTot;

  return { slope, intercept, rSquared };
}

export function calculateOneRMMultiple(slope: number, intercept: number): number {
  return slope * 1 + intercept;
}

export function calculateTrainingZones(oneRM: number): TrainingZone[] {
  return [
    { name: 'Puissance vitesse', minPct: 30, maxPct: 50, minLoad: oneRM * 0.30, maxLoad: oneRM * 0.50 },
    { name: 'Puissance force', minPct: 50, maxPct: 70, minLoad: oneRM * 0.50, maxLoad: oneRM * 0.70 },
    { name: 'Force maximale', minPct: 70, maxPct: null, minLoad: oneRM * 0.70, maxLoad: null },
    { name: 'Hypertrophie potentielle', minPct: 30, maxPct: 80, minLoad: oneRM * 0.30, maxLoad: oneRM * 0.80, reference: 'Schoenfeld et al. (2021)' },
  ];
}

export function roundLoad(value: number, step: number = 0.5): number {
  return Math.round(value / step) * step;
}
```

---

### 7.7 Graphiques

**Recharts** (intégré avec React, léger, SVG natif)

- Graphique de progression : `LineChart` avec `Line`, `XAxis` (dates), `YAxis` (kg), `Tooltip`, `ReferenceLine`
- Graphique de régression (mode multiple) : `ScatterChart` avec les points de données + `Line` pour la droite de régression
- Zones d'entraînement : `BarChart` horizontal avec `Cell` colorés par zone

---

### 7.8 Export PDF

**React-pdf (`@react-pdf/renderer`)** — rendu côté serveur

Justification : génération de PDF en TypeScript, sans navigateur headless, déployable sur Vercel Edge Functions.

Structure d'un PDF de session :
1. En-tête : logo du cabinet, nom du cabinet, date
2. Informations patient : nom, âge, pathologie
3. Informations exercice : nom, catégorie
4. Données de test : tableau des entrées (charge, reps)
5. Résultats : 1RM exact et arrondi, mode de calcul
6. Zones d'entraînement : tableau + représentation visuelle
7. Charge cible (si calculée)
8. Notes de session
9. Pied de page : avertissement fatigue, version formule, date de génération

---

### 7.9 Emails

**Resend** — service email transactionnel moderne avec SDK TypeScript natif.

Templates (via React Email) :
- Vérification d'email (inscription)
- Réinitialisation de mot de passe
- Invitation d'un utilisateur (V2)
- Rappel fin de période d'essai (J-7, J-3, J-0)
- Confirmation de paiement / changement de plan
- Notification abonnement expiré

---

### 7.10 Paiements

**Stripe**

Intégration :
- `stripe` (SDK Node.js côté serveur)
- `@stripe/stripe-js` côté client
- Stripe Checkout pour l'upgrade
- Stripe Customer Portal pour la gestion de l'abonnement (factures, changement de carte)
- Webhooks Stripe pour synchroniser le statut d'abonnement en base

Plans suggérés :

| Plan | Prix | Patients | Utilisateurs |
|---|---|---|---|
| Solo | 29€/mois | 50 | 1 |
| Cabinet | 79€/mois | 250 | 5 |
| Enterprise | Sur devis | Illimité | Illimité |

---

### 7.11 Hébergement

**Hetzner VPS + Coolify**

| Composant | Service | Justification |
|---|---|---|
| Next.js 16 (frontend) | Hetzner VPS via Coolify | Conteneur Docker, SSL auto, déploiement Git |
| NestJS (backend API) | Hetzner VPS via Coolify | Même VPS, réseau Docker interne |
| PostgreSQL 16 | Hetzner VPS via Coolify | Container managé, backups auto |
| Redis 7 | Hetzner VPS via Coolify | Cache sessions et queues |
| Emails | Resend | SDK TypeScript, 3000 emails/mois gratuits |
| Monitoring | Sentry | Suivi des erreurs frontend et backend |
| Analytics | PostHog | Open-source, self-hostable ou cloud |
| Stockage fichiers | Hetzner Object Storage | Compatible S3 API, ~5€/mois, données EU |

**Coût mensuel estimé (stack complète, ~50 patients, 1 kiné) :**
- Hetzner CX32 (4 vCPU, 8GB RAM) : ~8€/mois
- Hetzner Object Storage : ~5€/mois
- Resend : gratuit (< 3000 emails/mois)
- Sentry : gratuit (plan dev)
- **Total : ~13€/mois** (vs ~46$/mois avec l'ancienne stack)

> **Note :** Démarrer avec un CX22 (4GB RAM, ~4€/mois). Upgrader au CX32 quand nécessaire (redimensionnement sans downtime sur Hetzner).

---

## 8. Infrastructure Docker & CI/CD

> Inspiré et adapté depuis un projet de référence PHP/Symfony (OfficePro), modernisé pour la stack Next.js 16 + NestJS + Bun + PostgreSQL + Redis.

### 8.1 Structure du monorepo

```
kenimi/
├── apps/
│   ├── web/                        # Next.js 16
│   │   ├── Dockerfile
│   │   └── ...
│   └── api/                        # NestJS
│       ├── Dockerfile
│       └── ...
├── packages/
│   └── shared/                     # Types partagés, formules de calcul
├── docker/
│   └── scripts/
│       ├── docker-entrypoint-api.sh
│       └── wait-for-db.sh
├── docker-compose.yml              # Production
├── docker-compose.override.yml     # Dev (hot-reload)
├── docker-compose.test.yml         # Staging / pré-production
├── .github/
│   └── workflows/
│       ├── ci.yml                  # Tests + lint sur PR
│       └── deploy.yml              # Build + push GHCR + deploy Coolify
├── .dockerignore
└── bun.lockb
```

---

### 8.2 Dockerfile — Next.js (`apps/web/Dockerfile`)

Build multi-stage : dépendances → build → image finale légère.

```dockerfile
FROM oven/bun:1-alpine AS deps
WORKDIR /app
COPY package.json bun.lockb ./
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN bun install --frozen-lockfile

FROM oven/bun:1-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run --cwd apps/web build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --spider -q http://localhost:3000 || exit 1
CMD ["node", "server.js"]
```

---

### 8.3 Dockerfile — NestJS (`apps/api/Dockerfile`)

```dockerfile
FROM oven/bun:1-alpine AS deps
WORKDIR /app
COPY package.json bun.lockb ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
RUN bun install --frozen-lockfile

FROM oven/bun:1-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run --cwd apps/api build

FROM oven/bun:1-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 bunjs \
 && adduser --system --uid 1001 nestjs
COPY --from=builder --chown=nestjs:bunjs /app/apps/api/dist ./dist
COPY --from=deps --chown=nestjs:bunjs /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./package.json
COPY docker/scripts/docker-entrypoint-api.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
USER nestjs
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --spider -q http://localhost:3001/health || exit 1
ENTRYPOINT ["/entrypoint.sh"]
CMD ["bun", "run", "dist/main.js"]
```

---

### 8.4 `docker-compose.yml` (production)

```yaml
name: kenimi

services:
  web:
    container_name: kenimi_web
    image: ghcr.io/${GITHUB_REPO_OWNER}/kenimi-web:${IMAGE_TAG:-latest}
    restart: unless-stopped
    depends_on:
      api:
        condition: service_healthy
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
      - NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
    ports:
      - "${WEB_PORT:-3000}:3000"
    networks:
      - kenimi_network
    healthcheck:
      test: ["CMD-SHELL", "wget --spider -q http://localhost:3000 || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 40s

  api:
    container_name: kenimi_api
    image: ghcr.io/${GITHUB_REPO_OWNER}/kenimi-api:${IMAGE_TAG:-latest}
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      - NODE_ENV=production
      - PORT=3001
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - BETTER_AUTH_SECRET=${BETTER_AUTH_SECRET}
      - BETTER_AUTH_URL=${BETTER_AUTH_URL}
      - STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY}
      - STRIPE_WEBHOOK_SECRET=${STRIPE_WEBHOOK_SECRET}
      - RESEND_API_KEY=${RESEND_API_KEY}
    ports:
      - "${API_PORT:-3001}:3001"
    networks:
      - kenimi_network
    healthcheck:
      test: ["CMD-SHELL", "wget --spider -q http://localhost:3001/health || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s

  db:
    container_name: kenimi_db
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      - POSTGRES_DB=${POSTGRES_DB:-kenimi}
      - POSTGRES_USER=${POSTGRES_USER:-kenimi}
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
    volumes:
      - db_data:/var/lib/postgresql/data
    networks:
      - kenimi_network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-kenimi} -d ${POSTGRES_DB:-kenimi}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s

  redis:
    container_name: kenimi_redis
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - redis_data:/data
    networks:
      - kenimi_network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backup:
    container_name: kenimi_backup
    image: prodrigestivill/postgres-backup-local
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      - POSTGRES_HOST=db
      - POSTGRES_DB=${POSTGRES_DB:-kenimi}
      - POSTGRES_USER=${POSTGRES_USER:-kenimi}
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
      - SCHEDULE=@daily
      - BACKUP_KEEP_DAYS=7
      - BACKUP_KEEP_WEEKS=4
      - BACKUP_KEEP_MONTHS=6
    volumes:
      - backup_data:/backups
    networks:
      - kenimi_network

networks:
  kenimi_network:
    driver: bridge

volumes:
  db_data:
  redis_data:
  backup_data:
```

---

### 8.5 `docker-compose.override.yml` (développement local)

```yaml
services:
  web:
    image: kenimi-web:dev
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      target: builder
    volumes:
      - ./apps/web:/app/apps/web
      - ./packages/shared:/app/packages/shared
      - /app/apps/web/node_modules
      - /app/apps/web/.next
    environment:
      - NODE_ENV=development
    command: bun run --cwd apps/web dev

  api:
    image: kenimi-api:dev
    build:
      context: .
      dockerfile: apps/api/Dockerfile
      target: deps
    volumes:
      - ./apps/api:/app/apps/api
      - ./packages/shared:/app/packages/shared
      - /app/apps/api/node_modules
    environment:
      - NODE_ENV=development
    command: bun run --cwd apps/api start:dev

  adminer:
    container_name: kenimi_adminer
    image: adminer:4
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "${ADMINER_PORT:-8080}:8080"
    networks:
      - kenimi_network
```

---

### 8.6 `docker-compose.test.yml` (staging / pré-production)

Permet de tester une branche feature sur un environnement isolé connecté à la même BDD, exactement comme l'architecture OfficePro.

```yaml
name: kenimi-staging

services:
  web-staging:
    container_name: kenimi_web_staging
    image: ghcr.io/${GITHUB_REPO_OWNER}/kenimi-web:${STAGING_TAG:-staging}
    restart: unless-stopped
    depends_on:
      api-staging:
        condition: service_healthy
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=${STAGING_API_URL}
      - NEXT_PUBLIC_APP_URL=${STAGING_APP_URL}
    ports:
      - "${STAGING_WEB_PORT:-3010}:3000"
    networks:
      - kenimi_network

  api-staging:
    container_name: kenimi_api_staging
    image: ghcr.io/${GITHUB_REPO_OWNER}/kenimi-api:${STAGING_TAG:-staging}
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=3011
      - DATABASE_URL=${STAGING_DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - BETTER_AUTH_SECRET=${STAGING_BETTER_AUTH_SECRET}
      - BETTER_AUTH_URL=${STAGING_API_URL}
    ports:
      - "${STAGING_API_PORT:-3011}:3011"
    networks:
      - kenimi_network

networks:
  kenimi_network:
    external: true
```

---

### 8.7 `docker/scripts/docker-entrypoint-api.sh`

Inspiré directement du script `docker-entrypoint.sh` d'OfficePro : attend la BDD, lance les migrations, seed si première installation, puis démarre l'app.

```bash
#!/usr/bin/env bash
set -euo pipefail

DB_WAIT_TIMEOUT="${DB_WAIT_TIMEOUT:-120}"
REDIS_WAIT_TIMEOUT="${REDIS_WAIT_TIMEOUT:-30}"

# Attend que PostgreSQL réponde avec backoff exponentiel
wait_for_postgres() {
  local elapsed=0
  local backoff=2
  echo "⏳ Waiting for PostgreSQL (timeout: ${DB_WAIT_TIMEOUT}s)..."
  until pg_isready -d "${DATABASE_URL}" > /dev/null 2>&1; do
    sleep "${backoff}"
    elapsed=$((elapsed + backoff))
    backoff=$((backoff < 10 ? backoff + 1 : backoff))
    echo "  ... still waiting (${elapsed}s elapsed)"
    if [[ "${elapsed}" -ge "${DB_WAIT_TIMEOUT}" ]]; then
      echo "❌ Timed out waiting for PostgreSQL."
      exit 1
    fi
  done
  echo "✅ PostgreSQL is ready."
}

# Attend que Redis réponde
wait_for_redis() {
  local elapsed=0
  echo "⏳ Waiting for Redis (timeout: ${REDIS_WAIT_TIMEOUT}s)..."
  until redis-cli -u "${REDIS_URL:-redis://redis:6379}" ping 2>/dev/null | grep -q PONG; do
    sleep 2
    elapsed=$((elapsed + 2))
    if [[ "${elapsed}" -ge "${REDIS_WAIT_TIMEOUT}" ]]; then
      echo "❌ Timed out waiting for Redis."
      exit 1
    fi
  done
  echo "✅ Redis is ready."
}

# Lance les migrations Drizzle
run_migrations() {
  echo "🔄 Running Drizzle migrations..."
  if ! bun run db:migrate; then
    echo "❌ Migrations failed."
    exit 1
  fi
  echo "✅ Migrations complete."
}

# Seed si première installation (table tenants vide)
check_and_seed() {
  echo "🔍 Checking if initial seed is needed..."
  local count
  count=$(psql "${DATABASE_URL}" -tAc "SELECT COUNT(*) FROM tenants" 2>/dev/null || echo "0")
  if [[ "${count}" == "0" ]]; then
    echo "🌱 Running initial seed (first install)..."
    bun run db:seed
    echo "✅ Seed complete."
  else
    echo "✅ Seed not needed (${count} tenant(s) exist)."
  fi
}

wait_for_postgres
wait_for_redis
run_migrations
check_and_seed

echo "🚀 Starting kenimi API (NestJS)..."
exec "$@"
```

---

### 8.8 GitHub Actions — `ci.yml` (Pull Requests)

Déclenché sur toute PR vers `main`, `staging` ou `develop`. Tous les jobs tournent en parallèle.

```yaml
name: CI

on:
  pull_request:
    branches: [main, develop, staging]

jobs:
  lint:
    name: 🔍 Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run lint

  typecheck:
    name: 🔷 Type Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run typecheck

  test:
    name: 🧪 Tests API
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: kenimi_test
          POSTGRES_USER: kenimi
          POSTGRES_PASSWORD: test_password
        options: >-
          --health-cmd pg_isready
          --health-interval 10s --health-timeout 5s --health-retries 5
      redis:
        image: redis:7-alpine
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s --health-timeout 5s --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run --cwd apps/api test
        env:
          DATABASE_URL: postgresql://kenimi:test_password@localhost:5432/kenimi_test
          REDIS_URL: redis://localhost:6379

  build:
    name: 🏗️ Build Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run --cwd apps/web build
        env:
          NEXT_PUBLIC_API_URL: http://localhost:3001
          NEXT_PUBLIC_APP_URL: http://localhost:3000
      - run: bun run --cwd apps/api build
```

---

### 8.9 GitHub Actions — `deploy.yml` (Production)

Déclenché sur push vers `main` (prod) ou `staging`. Reprend la convention de versioning par message de commit d'OfficePro (`VX.Y.Z`), adaptée pour builder **deux images Docker** (web + api).

```yaml
name: Build and Deploy

on:
  push:
    branches: [main, staging]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      packages: write

    steps:
      - name: 💡 Checkout with full history
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: 🔍 Extract version from commit message
        id: version
        if: github.ref == 'refs/heads/main'
        run: |
          COMMIT_MSG=$(git log -1 --pretty=%B)
          VERSION=$(echo "$COMMIT_MSG" | grep -oE 'V[0-9]+\.[0-9]+\.[0-9]+' | head -1)
          if [ -z "$VERSION" ]; then
            echo "❌ No version found! Expected format: VX.Y.Z in commit message"
            exit 1
          fi
          echo "version=$VERSION" >> $GITHUB_OUTPUT
          echo "✅ Version: $VERSION"

      - name: 🏷️ Check tag does not exist
        if: github.ref == 'refs/heads/main'
        run: |
          VERSION="${{ steps.version.outputs.version }}"
          if git tag -l "$VERSION" | grep -q "$VERSION"; then
            echo "❌ Tag $VERSION already exists!"
            exit 1
          fi

      - name: Set up QEMU
        uses: docker/setup-qemu-action@v3

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Lowercase repo name
        id: repo
        run: echo "name=$(echo '${{ github.repository }}' | tr '[:upper:]' '[:lower:]')" >> $GITHUB_OUTPUT

      - name: Sanitize branch name
        id: branch
        run: |
          TAG=$(echo "${GITHUB_REF#refs/heads/}" | sed 's/\//-/g')
          echo "tag=$TAG" >> $GITHUB_OUTPUT

      - name: Login to GHCR
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: 🏗️ Build & Push — Web (Next.js)
        uses: docker/build-push-action@v6
        with:
          context: .
          file: ./apps/web/Dockerfile
          platforms: linux/amd64
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-web:${{ steps.branch.outputs.tag }}
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-web:${{ steps.version.outputs.version }}
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-web:latest
          cache-from: type=registry,ref=${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-web:buildcache
          cache-to: type=registry,ref=${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-web:buildcache,mode=max

      - name: 🏗️ Build & Push — API (NestJS)
        uses: docker/build-push-action@v6
        with:
          context: .
          file: ./apps/api/Dockerfile
          platforms: linux/amd64
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-api:${{ steps.branch.outputs.tag }}
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-api:${{ steps.version.outputs.version }}
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-api:latest
          cache-from: type=registry,ref=${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-api:buildcache
          cache-to: type=registry,ref=${{ env.REGISTRY }}/${{ steps.repo.outputs.name }}-api:buildcache,mode=max

      - name: 📝 Configure git bot
        if: github.ref == 'refs/heads/main'
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"

      - name: 🎯 Create & push Git tag
        if: github.ref == 'refs/heads/main'
        run: |
          VERSION="${{ steps.version.outputs.version }}"
          git tag -a "$VERSION" -m "Release $VERSION"
          git push origin "$VERSION"
          echo "🎉 Tag $VERSION pushed!"

      - name: 🚀 Trigger Coolify deploy
        run: |
          curl -fsSL -X POST "${{ secrets.COOLIFY_WEBHOOK_URL }}" \
            -H "Authorization: Bearer ${{ secrets.COOLIFY_TOKEN }}" \
            -H "Content-Type: application/json"
          echo "✅ Coolify deployment triggered"
```

---

### 8.10 Convention de versioning

```
# Format requis dans le message de commit pour déclencher un release prod :
feat: add patient progression chart [V1.2.0]
fix: correct 1RM polynomial rounding [V1.2.1]
chore: update dependencies [V1.3.0]
```

Stratégie de branches :

| Branche | Rôle | Deploy |
|---|---|---|
| `main` | Production | Auto — tag `VX.Y.Z` requis dans le commit |
| `staging` | Pré-production | Auto → `staging.kenimi.io` |
| `develop` | Intégration | CI uniquement (lint, tests, build) |
| `feat/*` | Features | CI sur PR vers `develop` |
| `fix/*` | Bugfixes | CI sur PR vers `develop` ou `main` |

---

### 8.11 Secrets GitHub à configurer

| Secret | Description |
|---|---|
| `COOLIFY_WEBHOOK_URL` | URL webhook Coolify (prod) |
| `COOLIFY_WEBHOOK_URL_STAGING` | URL webhook Coolify (staging) |
| `COOLIFY_TOKEN` | Token API Coolify |
| `GITHUB_TOKEN` | Automatique — accès GHCR |

---

### 8.12 Installation Coolify sur Hetzner

```bash
# 1. Créer un VPS Hetzner CX22 (Ubuntu 24.04)
# 2. Se connecter en SSH et installer Coolify
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash

# 3. Accéder à http://IP_VPS:8000 pour l'UI
```

Étapes de configuration dans l'UI Coolify :
1. Créer projet `kenimi`
2. Connecter le repo GitHub (GitHub App)
3. Créer service `kenimi-web` (image GHCR) → domaine `kenimi.io` → SSL Let's Encrypt auto
4. Créer service `kenimi-api` (image GHCR) → domaine `api.kenimi.io` → SSL auto
5. Créer PostgreSQL → copier `DATABASE_URL` dans les env vars de l'API
6. Créer Redis → copier `REDIS_URL` dans les env vars de l'API
7. Configurer toutes les variables d'env via l'UI Coolify (jamais en clair dans le code)
8. Récupérer les webhooks de déploiement → les ajouter dans GitHub Secrets
9. Activer les backups automatiques PostgreSQL (daily, retention 7j)

---

## 9. Phases de développement

### 9.1 Phase 0 — Fondations (Semaines 1-2)

**Objectif :** Mettre en place l'infrastructure et les fondations techniques sans aucune fonctionnalité métier.

- [ ] Initialisation du monorepo (apps/web, apps/api, packages/shared) avec Bun
- [ ] Next.js 16 + TypeScript + Tailwind + shadcn/ui
- [ ] NestJS + TypeScript + Bun
- [ ] Configuration Drizzle ORM + PostgreSQL
- [ ] Schéma de base de données complet (migrations initiales)
- [ ] Configuration Better Auth (inscription, connexion, sessions, organizations)
- [ ] Middleware d'isolation tenant (TenantGuard NestJS)
- [ ] Configuration tRPC (adapter NestJS)
- [ ] Dockerfiles multi-stage (web + api)
- [ ] docker-compose.yml + override dev + test staging
- [ ] docker-entrypoint-api.sh (wait DB, migrations, seed)
- [ ] Pipeline CI/CD (GitHub Actions ci.yml + deploy.yml)
- [ ] Coolify configuré sur VPS Hetzner
- [ ] Configuration Sentry
- [ ] Configuration Resend (template email vérification)
- [ ] Variables d'environnement documentées et configurées dans Coolify

---

### 9.2 Phase MVP — Version minimale utilisable (Semaines 3-8)

**Objectif :** Un kiné peut créer son compte, ajouter des patients, réaliser des tests en mode single et multiple, voir ses résultats et son historique.

**Auth :**
- [x] Inscription + vérification email
- [x] Connexion + déconnexion
- [x] Réinitialisation mot de passe
- [x] Page "Mon compte" basique

**Patients :**
- [x] Créer / lister / modifier un patient
- [x] Archiver un patient
- [x] Fiche patient avec historique

**Exercices :**
- [x] Exercices prédéfinis (seed de la liste initiale)
- [x] Créer / modifier / archiver un exercice personnalisé

**Testing :**
- [x] Nouvelle session — Mode test unique
- [x] Nouvelle session — Mode tests multiples
- [x] Calcul automatique 1RM et zones en temps réel
- [x] Calculateur de charge cible
- [x] Sauvegarde complète en base
- [x] Détail d'une session
- [x] Checkboxes prérequis (amplitude, tempo)
- [x] Avertissement fatigue permanent

**Suivi :**
- [x] Graphique d'évolution du 1RM (Recharts)
- [x] Tableau récapitulatif des sessions

**UX :**
- [x] Dashboard avec sessions récentes
- [x] Navigation principale
- [x] Design responsive (tablette prioritaire pour usage en cabinet)

---

### 9.3 Phase V1 — Produit complet (Semaines 9-14)

**Objectif :** Application production-ready avec export, abonnement et fonctionnalités avancées.

**Export :**
- [x] Export PDF d'une session
- [x] Export PDF fiche patient complète
- [x] Export CSV historique patient

**SaaS :**
- [x] Intégration Stripe (Checkout + Customer Portal)
- [x] Gestion des limites de plan
- [x] Emails automatiques (fin d'essai, confirmation paiement)
- [x] Suspension de compte (lecture seule si abonnement expiré)

**Administration :**
- [x] Dashboard admin (liste tenants, stats)
- [x] Gestion des exercices globaux

**Fonctionnalités avancées :**
- [x] Comparaison de 2 sessions
- [x] Recherche globale patients
- [x] Favoris d'exercices
- [x] Suppression physique de patient (avec confirmation)
- [x] Gestion des sessions actives (sécurité)

---

### 9.4 Phase V2 — Croissance (Semaines 15+)

**Objectif :** Fonctionnalités de croissance et portail patient.

**Portail patient (voir section 9) :**
- [ ] Activation du portail par le kiné pour un patient
- [ ] Authentification patient (email magique ou lien token)
- [ ] Vue patient sur ses propres résultats
- [ ] Vue patient sur sa progression

**Multi-utilisateurs :**
- [ ] Invitation d'un collaborateur (plan Cabinet)
- [ ] Gestion des rôles au sein d'un tenant
- [ ] Tableau de bord kiné : vue de son portefeuille de patients uniquement

**Sécurité :**
- [ ] 2FA TOTP
- [ ] Audit log visible dans les paramètres

**Expérience :**
- [ ] Application mobile (PWA ou React Native)
- [ ] Mode hors ligne avec synchronisation
- [ ] Export Excel formaté
- [ ] Thème sombre

---

## 10. Considérations futures — Portail patient

### 10.1 Concept

Le portail patient est une interface distincte (sous-domaine `patient.app.com` ou route `/patient`) permettant aux patients de consulter **en lecture seule** les données que leur kiné choisit de leur partager.

**Philosophie :**
- Le kiné reste le propriétaire et le contrôleur des données
- Le patient ne voit que ce que son kiné décide de partager
- Le portail est motivationnel : montrer la progression encourage l'adhérence au traitement
- Simplicité maximale : interface épurée, sans jargon technique

### 10.2 Flux d'activation

```
1. Kiné ouvre la fiche patient
2. Kiné active "Partager les données avec le patient" (toggle)
3. L'application génère un lien d'invitation unique
4. Le kiné copie/envoie le lien au patient (email manuel ou envoi automatique)
5. Le patient clique le lien → création de compte simplifié (email + mot de passe)
6. Le patient accède à son portail
```

**Données requises :** L'email du patient doit être renseigné dans sa fiche pour activer le portail.

### 10.3 Modèle de partage

Le kiné contrôle finement ce qui est partagé. La granularité minimale est au niveau de l'exercice :

```
Patient Jean Martin — Partage actif
├── Leg press → Partagé ✓
├── Squat → Non partagé ✗
└── Développé couché → Partagé ✓
```

**Table `PatientDataShare` (à créer en phase 2) :**

| Champ | Type | Description |
|---|---|---|
| `id` | UUID | Identifiant |
| `patientId` | UUID | Patient concerné |
| `exerciseId` | UUID | Exercice partagé (null = tous) |
| `shareMode` | ENUM | `all_sessions`, `last_session_only`, `summary_only` |
| `shareTargetLoad` | BOOLEAN | Partager les charges cibles ou non |
| `shareNotes` | BOOLEAN | Partager les notes de session ou non |
| `enabledAt` | TIMESTAMP | Date d'activation du partage |
| `disabledAt` | TIMESTAMP | Date de désactivation |

### 10.4 Vues du portail patient

**Page d'accueil patient :**
- Message de bienvenue personnalisé avec le nom du kiné
- Liste des exercices partagés avec dernière mesure
- Mini-graphique de progression global

**Vue exercice :**
- Graphique d'évolution du 1RM dans le temps (sans les chiffres bruts si le kiné a choisi `summary_only`)
- Dernier résultat avec zones d'entraînement visuelles (représentation en barres de couleur)
- Charge cible recommandée si partagée
- Message d'encouragement basé sur la progression (ex: "+4.1% depuis votre première séance")

**Vue "Ma progression" :**
- Tableau récapitulatif de toutes les sessions partagées
- Graphique multi-exercices (comparaison de la progression sur différents muscles)

### 10.5 Authentification patient

**Mécanisme :** Email magique (magic link) — préféré pour sa simplicité et l'absence de mot de passe à retenir pour des utilisateurs non-tech.

Alternative : token de session dans l'URL (pour les patients sans compte email, accès depuis QR code imprimé — phase 3).

**Isolation :** les patients sont authentifiés dans un contexte séparé. Un patient ne peut jamais accéder aux données d'un autre patient, même s'il connaît un UUID.

**Table `PatientSession` :** sessions d'authentification spécifiques aux patients, séparées de la table `user_sessions` des kinés.

### 10.6 Notifications patient (phase 3)

À terme, le système pourrait envoyer des notifications automatiques au patient :
- Email après chaque session partagée par le kiné
- Récapitulatif hebdomadaire de progression
- Rappel si aucune session depuis N semaines

Ces fonctionnalités nécessitent le consentement explicite du patient (RGPD).

---

## 11. Accès Testeur

### 11.1 Concept

Le statut **Testeur** permet à un kiné d'accéder à la plateforme en **accès complet, sans limite de temps, sans paiement**, sans passer par la période d'essai classique. C'est l'outil qui permet au développeur de valider la plateforme avec un utilisateur réel avant d'activer la facturation.

**Cas d'usage concret :** Le kiné Lacourpaille reçoit un accès Testeur. Il utilise la plateforme librement. Quand il valide et décide de continuer, l'admin (le développeur) bascule son statut vers `active` avec le plan de son choix, et Stripe prend le relais.

---

### 11.2 Règles du statut Testeur

| Règle | Détail |
|---|---|
| **Accès** | Identique au plan `Cabinet` (250 patients, 5 utilisateurs) |
| **Durée** | Illimitée — aucune expiration automatique |
| **Paiement** | Aucun — Stripe non sollicité |
| **Attribution** | Uniquement par un Admin via le dashboard d'administration |
| **Révocation** | Par un Admin — bascule vers `trial` (7 jours restants) ou directement `active` |
| **Stripe** | Aucun `stripeCustomerId` ni `stripeSubscriptionId` requis |
| **Limite** | Recommandation : ne pas dépasser 5 tenants testeurs actifs simultanément |
| **UI** | Badge `TESTEUR` visible dans le header pour l'utilisateur (rappel visuel) |
| **Upgrade** | Un testeur peut upgrader vers un plan payant à tout moment (flux Stripe classique) |

---

### 11.3 Impact sur le schéma de données

**Table `Tenant` — champ `subscriptionStatus` :**

```
ENUM : 'trial' | 'active' | 'past_due' | 'cancelled' | 'tester'
```

Logique d'accès pour chaque statut :

| Status | Accès plateforme | Stripe requis |
|---|---|---|
| `trial` | ✅ Oui (limité dans le temps) | ❌ |
| `active` | ✅ Oui | ✅ |
| `past_due` | ⚠️ Accès dégradé (lecture seule) | ✅ |
| `cancelled` | ❌ Non | — |
| `tester` | ✅ Oui (accès complet, illimité) | ❌ |

**Champ supplémentaire sur `Tenant` :**

| Champ | Type | Description |
|---|---|---|
| `testerNotes` | `TEXT` nullable | Note interne admin : contexte du testeur, date de début |
| `testerGrantedAt` | `TIMESTAMP` nullable | Date d'attribution du statut testeur |
| `testerGrantedByUserId` | `UUID` nullable | Admin ayant accordé le statut |

---

### 11.4 Middleware de contrôle d'accès

```typescript
// apps/api/src/common/guards/subscription.guard.ts
@Injectable()
export class SubscriptionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const tenant = request.tenant;

    const allowedStatuses = ['active', 'trial', 'tester'];

    if (!allowedStatuses.includes(tenant.subscriptionStatus)) {
      throw new ForbiddenException('Subscription inactive');
    }

    // Le statut tester a les mêmes droits que 'active'
    if (tenant.subscriptionStatus === 'tester') {
      request.effectivePlan = 'cabinet'; // accès plan Cabinet
      return true;
    }

    return true;
  }
}
```

---

### 11.5 Interface Admin — Gestion des testeurs

Dans le dashboard Admin (section `Tenants`) :

**Actions disponibles sur un tenant :**
- `Accorder accès testeur` → passe `subscriptionStatus` à `tester`, remplit `testerGrantedAt`
- `Révoquer accès testeur` → options : basculer vers `trial` (7j) ou `active` + plan au choix
- `Convertir en abonné` → déclenche le flux Stripe Checkout, bascule vers `active`

**Vue liste des testeurs actifs :**
```
┌────────────────────────────────────────────────────────────┐
│ 🧪 Testeurs actifs (2)                                      │
├────────────────┬──────────────┬────────────────┬───────────┤
│ Cabinet        │ Depuis       │ Notes          │ Actions   │
├────────────────┼──────────────┼────────────────┼───────────┤
│ Lacourpaille   │ 26 mars 2026 │ Beta kiné #1   │ [Révoquer]│
│ Cabinet Dupont │ 2 avr. 2026  │ Démo partenaire│ [Révoquer]│
└────────────────┴──────────────┴────────────────┴───────────┘
```

---

### 11.6 Badge UI côté testeur

Dans le header de l'application, l'utilisateur avec statut `tester` voit :

```
┌─────────────────────────────────────────────────┐
│ ████ kenimi          🧪 Accès Testeur    [Profil]│
└─────────────────────────────────────────────────┘
```

Badge avec tooltip : *"Vous bénéficiez d'un accès testeur gratuit accordé par l'équipe kenimi."*

---

### 11.7 Endpoints API

```
PATCH /admin/tenants/:id/grant-tester
  Body: { notes?: string }
  Auth: Admin uniquement
  Action: subscriptionStatus → 'tester', remplit testerGrantedAt, testerGrantedByUserId

PATCH /admin/tenants/:id/revoke-tester
  Body: { targetStatus: 'trial' | 'active', plan?: 'solo' | 'cabinet' }
  Auth: Admin uniquement
  Action: subscriptionStatus → targetStatus

GET /admin/tenants?status=tester
  Auth: Admin uniquement
  Action: Liste tous les tenants testeurs actifs
```

---

## Annexe A — Conformité RGPD

L'application traite des données de santé (données de testing physique). Considérations obligatoires :

| Obligation | Implémentation |
|---|---|
| Consentement explicite | CGU/CGV acceptées à l'inscription, case à cocher distincte pour la politique de données |
| Droit à l'oubli | Endpoint de suppression complète des données d'un patient (physique, pas soft delete) |
| Portabilité des données | Export CSV/JSON de toutes les données d'un patient |
| Registre des traitements | AuditLog de toutes les actions sur les données sensibles |
| Hébergement des données | Données stockées en Europe (Supabase Frankfurt) |
| Chiffrement | Données au repos (Supabase gère le chiffrement AES-256) + HTTPS obligatoire |
| DPO | À désigner si traitement de données de santé à grande échelle |

---

## Annexe B — Glossaire

| Terme | Définition |
|---|---|
| **1RM** | 1 Repetition Maximum. Charge maximale soulevable une seule fois pour un exercice donné. |
| **%1RM** | Pourcentage du 1RM. Exprime une charge d'entraînement comme fraction du 1RM. |
| **RER** | Reps En Réserve (Rate of Effort in Reserve). Nombre de répétitions supplémentaires possibles à la fin d'une série. Un RER de 0 = épuisement complet. |
| **Régression linéaire** | Méthode statistique qui calcule la droite passant au plus près d'un ensemble de points. |
| **R²** | Coefficient de détermination. Mesure la qualité d'ajustement d'une régression linéaire. 1 = ajustement parfait. |
| **Slope** | Pente de la droite de régression (charge = slope × reps + intercept). |
| **Intercept** | Ordonnée à l'origine de la droite de régression (valeur de la charge quand reps = 0). |
| **Tenant** | Unité d'isolation des données dans un SaaS multi-tenant. Correspond à un cabinet ou un kiné individuel. |
| **Multi-tenant** | Architecture SaaS où plusieurs clients (tenants) partagent la même infrastructure mais leurs données sont isolées. |
| **Soft delete** | Suppression logique : l'enregistrement n'est pas effacé physiquement mais marqué comme supprimé (deletedAt non null). |

---

---

## Annexe C — Direction Artistique (DA)

> kenimi est un outil médical de précision. Son interface doit inspirer **confiance clinique**, **maîtrise technique** et **clarté humaine**. L'esthétique vise le niveau Apple Health × Linear — premium, sobre, vivant.

---

### DA.1 Philosophie visuelle

**Concept central : "Interface Vivante"**

Chaque composant est une bulle autonome, flottante, consciente de ses voisins. L'interface ne touche jamais les bords — elle respire. Les données médicales doivent sembler **fiables et précises**, pas froides ou stériles. La profondeur, la lumière et le mouvement transforment un outil de calcul en expérience de soin.

**Trois mots clés :**
- **Précision** — chaque pixel est intentionnel
- **Soin** — l'interface rassure le praticien et son patient
- **Vivant** — les données bougent, répondent, respirent

---

### DA.2 Palette de couleurs

#### Couleurs primaires

| Rôle | Nom | Valeur | Usage |
|---|---|---|---|
| Primaire | Performance Blue | `#0A84FF` | CTA principaux, accents, liens actifs |
| Fond clair | Cloud White | `#F5F7FA` | Background global (mode clair) |
| Fond foncé | Deep Space | `#0D1117` | Background global (mode sombre) |
| Surface | Glass White | `rgba(255,255,255,0.72)` | Panneaux flottants (mode clair) |
| Surface dark | Glass Dark | `rgba(22,27,34,0.80)` | Panneaux flottants (mode sombre) |

#### Couleurs sémantiques

| Rôle | Nom | Valeur hex |
|---|---|---|
| Succès / Valide | Vital Green | `#30D158` |
| Alerte / Avertissement | Warm Amber | `#FF9F0A` |
| Erreur / Danger | Bio Red | `#FF453A` |
| Info neutre | Soft Cyan | `#64D2FF` |

#### Zones d'entraînement (couleurs fonctionnelles)

| Zone | Couleur | Hex |
|---|---|---|
| Puissance vitesse | Cyan vif | `#00D4FF` |
| Puissance force | Indigo | `#5E5CE6` |
| Force maximale | Violet profond | `#BF5AF2` |
| Hypertrophie | Vert émeraude | `#30D158` |

#### Gradients

```css
/* Gradient hero / background animé */
--gradient-aurora: radial-gradient(
  ellipse at 30% 40%,
  rgba(10, 132, 255, 0.15) 0%,
  transparent 60%
),
radial-gradient(
  ellipse at 70% 60%,
  rgba(100, 210, 255, 0.10) 0%,
  transparent 60%
);

/* Gradient bouton primaire */
--gradient-primary: linear-gradient(135deg, #0A84FF 0%, #5E5CE6 100%);

/* Gradient carte active */
--gradient-card-active: linear-gradient(
  135deg,
  rgba(10,132,255,0.08) 0%,
  rgba(94,92,230,0.05) 100%
);
```

---

### DA.3 Typographie

**Police principale : Inter** (Google Fonts, variable font)
**Police alternative : SF Pro Display** (si macOS/iOS)

```css
/* Hiérarchie typographique */

/* Titre principal (H1) */
font-size: 2rem;        /* 32px */
font-weight: 700;
letter-spacing: -0.03em;
line-height: 1.15;

/* Titre section (H2) */
font-size: 1.375rem;    /* 22px */
font-weight: 600;
letter-spacing: -0.02em;

/* Titre carte (H3) */
font-size: 1.0625rem;   /* 17px */
font-weight: 600;
letter-spacing: -0.01em;

/* Corps de texte */
font-size: 0.9375rem;   /* 15px */
font-weight: 400;
line-height: 1.6;

/* Label / caption */
font-size: 0.75rem;     /* 12px */
font-weight: 500;
letter-spacing: 0.02em;
text-transform: uppercase;

/* Données numériques (1RM, charges) */
font-size: 2.5rem;      /* 40px */
font-weight: 700;
font-variant-numeric: tabular-nums;
letter-spacing: -0.04em;
```

---

### DA.4 Géométrie et espacement

#### Règle fondamentale — Floating UI

> **Aucun composant ne touche les bords de l'écran.**

```css
/* Marge de sécurité extérieure */
--outer-margin: 32px;           /* Desktop */
--outer-margin-tablet: 20px;    /* Tablette */
--outer-margin-mobile: 16px;    /* Mobile */
```

#### Border radius

```css
--radius-sm:   8px;   /* Boutons secondaires, tags, badges */
--radius-md:   12px;  /* Champs de formulaire, petites cartes */
--radius-lg:   16px;  /* Cartes standard */
--radius-xl:   24px;  /* Panneaux principaux, modals */
--radius-2xl:  32px;  /* Sidebar, panneaux hero, conteneurs majeurs */
--radius-full: 9999px; /* Pills, avatars, boutons iconiques */
```

#### Spacing scale (base 4px)

```css
--space-1:  4px;
--space-2:  8px;
--space-3:  12px;
--space-4:  16px;
--space-5:  20px;
--space-6:  24px;
--space-8:  32px;
--space-10: 40px;
--space-12: 48px;
--space-16: 64px;
```

---

### DA.5 Glassmorphisme — Système de surfaces

#### Niveaux de profondeur (Z-axis)

| Niveau | Nom | Usage | Style |
|---|---|---|---|
| Z0 | Background | Fond animé | Gradient aurora, pas de blur |
| Z1 | Base Surface | Panneaux principaux | `blur(24px)`, `opacity: 0.72` |
| Z2 | Raised Surface | Cartes, widgets | `blur(16px)`, `opacity: 0.80` |
| Z3 | Overlay | Dropdowns, tooltips | `blur(32px)`, `opacity: 0.92` |
| Z4 | Modal | Modals, drawers | `blur(40px)`, `opacity: 0.96` |

#### Token CSS des surfaces

```css
/* Surface niveau 1 — panneaux principaux */
.surface-1 {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(24px) saturate(1.8);
  -webkit-backdrop-filter: blur(24px) saturate(1.8);
  border: 0.5px solid rgba(255, 255, 255, 0.40);
  border-radius: var(--radius-2xl);
  box-shadow:
    0 4px 6px rgba(0, 0, 0, 0.02),
    0 12px 40px rgba(0, 0, 0, 0.06),
    0 0 0 0.5px rgba(255, 255, 255, 0.60) inset;
}

/* Surface niveau 2 — cartes */
.surface-2 {
  background: rgba(255, 255, 255, 0.80);
  backdrop-filter: blur(16px) saturate(1.6);
  border: 0.5px solid rgba(255, 255, 255, 0.50);
  border-radius: var(--radius-xl);
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.03),
    0 8px 24px rgba(0, 0, 0, 0.05);
}

/* Variante dark mode */
@media (prefers-color-scheme: dark) {
  .surface-1 {
    background: rgba(22, 27, 34, 0.80);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    box-shadow:
      0 4px 6px rgba(0, 0, 0, 0.20),
      0 12px 40px rgba(0, 0, 0, 0.40),
      0 0 0 0.5px rgba(255, 255, 255, 0.05) inset;
  }
}
```

#### Bordures iridescentes (effet "perle")

```css
/* Bordure avec shimmer subtil */
.border-iridescent {
  border: 1px solid transparent;
  background-clip: padding-box;
  position: relative;
}
.border-iridescent::before {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    rgba(10, 132, 255, 0.4),
    rgba(100, 210, 255, 0.2),
    rgba(94, 92, 230, 0.3),
    rgba(191, 90, 242, 0.2)
  );
  z-index: -1;
}
```

---

### DA.6 Layout — Structure des vues

#### Vue globale (Desktop 1440px)

```
┌──────────────────────────────────────────────────────────────┐
│  32px outer margin                                            │
│  ┌──────────┐  ┌────────────────────────────────────────┐   │
│  │          │  │  Header flottant (hauteur: 64px)        │   │
│  │ Sidebar  │  ├────────────────────────────────────────┤   │
│  │flottante │  │                                        │   │
│  │(240px)   │  │  Contenu principal                     │   │
│  │ radius   │  │  (panneaux flottants)                  │   │
│  │  32px    │  │                                        │   │
│  │          │  │                                        │   │
│  └──────────┘  └────────────────────────────────────────┘   │
│  32px outer margin                                            │
└──────────────────────────────────────────────────────────────┘
```

**Sidebar :**
- Largeur : 240px (collapsed: 72px)
- Radius : 32px
- Position : `fixed`, `left: 32px`, `top: 32px`, `bottom: 32px`
- Surface niveau 1

**Header :**
- Hauteur : 64px
- `position: sticky, top: 32px`
- Radius : 24px
- Surface niveau 1

**Contenu principal :**
- `margin-left: 240px + 16px + 32px = 288px`
- `padding: 0 32px 32px`

---

### DA.7 Composants clés

#### Carte de données (metric card)

```
┌──────────────────────────────┐
│  Label (12px, uppercase)     │
│                              │
│  ██████ 72.5 kg              │  ← Valeur principale (40px, bold)
│                              │
│  ↑ +2.5 kg depuis 15 mars    │  ← Delta (12px, vert)
└──────────────────────────────┘
  radius: 24px | surface-2
```

#### Bouton primaire

```css
.btn-primary {
  background: var(--gradient-primary);
  color: white;
  font-size: 15px;
  font-weight: 600;
  padding: 12px 24px;
  border-radius: var(--radius-full);
  border: none;
  box-shadow: 0 4px 16px rgba(10, 132, 255, 0.35);
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 24px rgba(10, 132, 255, 0.45);
}
.btn-primary:active {
  transform: translateY(0px) scale(0.98);
}
```

#### Badge de zone d'entraînement

```css
.zone-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

/* Exemple : Zone hypertrophie */
.zone-badge.hypertrophy {
  background: rgba(48, 209, 88, 0.12);
  color: #30D158;
  border: 0.5px solid rgba(48, 209, 88, 0.30);
}
```

#### Graphique de progression (Recharts)

```tsx
// Tokens visuels pour les graphiques Recharts
const chartTokens = {
  strokeWidth: 2.5,
  dot: { r: 4, strokeWidth: 2 },
  activeDot: { r: 6, strokeWidth: 0 },
  grid: { stroke: 'rgba(0,0,0,0.05)', strokeDasharray: '4 4' },
  axis: { tick: { fontSize: 11, fill: 'rgba(0,0,0,0.4)' } },
  tooltip: {
    contentStyle: {
      background: 'rgba(255,255,255,0.92)',
      backdropFilter: 'blur(16px)',
      border: '0.5px solid rgba(255,255,255,0.5)',
      borderRadius: '16px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
    }
  },
  colors: {
    primary: '#0A84FF',
    secondary: '#5E5CE6',
    success: '#30D158',
    warning: '#FF9F0A',
  }
};
```

---

### DA.8 Animation & Motion

**Principe : rapide, subtil, porteur de sens**

```css
/* Durées */
--duration-instant:  100ms;  /* Feedback hover immédiat */
--duration-fast:     200ms;  /* Transitions UI standard */
--duration-normal:   300ms;  /* Apparitions de composants */
--duration-slow:     500ms;  /* Animations de données, chargements */

/* Easings */
--ease-spring:   cubic-bezier(0.34, 1.56, 0.64, 1);  /* Bounce léger — boutons, cartes */
--ease-smooth:   cubic-bezier(0.4, 0, 0.2, 1);        /* Transitions fluides standard */
--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);       /* Apparitions (slide-in) */
```

**Règles d'animation :**

| Élément | Animation | Durée | Easing |
|---|---|---|---|
| Bouton hover | `translateY(-1px)` + shadow | 200ms | spring |
| Carte hover | `translateY(-2px)` + shadow | 200ms | smooth |
| Modal apparition | `scale(0.96→1)` + `opacity(0→1)` | 300ms | out-expo |
| Toast notification | `translateY(100%→0)` | 300ms | out-expo |
| Valeur 1RM (calcul) | Count-up animé | 500ms | smooth |
| Graphique (données) | Draw path animation | 800ms | smooth |
| Sidebar collapse | `width` transition | 250ms | smooth |

**Background animé (aurora) :**

```css
@keyframes aurora-shift {
  0%   { transform: translate(0, 0) scale(1); }
  33%  { transform: translate(30px, -20px) scale(1.05); }
  66%  { transform: translate(-20px, 10px) scale(0.98); }
  100% { transform: translate(0, 0) scale(1); }
}

.aurora-blob {
  animation: aurora-shift 12s ease-in-out infinite;
  filter: blur(80px);
  opacity: 0.6;
}
.aurora-blob:nth-child(2) {
  animation-delay: -4s;
  animation-duration: 15s;
}
```

---

### DA.9 Vues principales — Description détaillée

#### Vue 1 : Tableau de Bord

**Grille :** 3 colonnes de cartes flottantes
- Colonne gauche (30%) : Flux patients du jour (liste avec avatars, statuts, heures)
- Colonne centrale (40%) : Graphique de performance dynamique — 1RM moyens par groupe musculaire, évolution sur 30 jours
- Colonne droite (30%) : Activité récente + prochains rendez-vous

**Header de la page :**
- Salutation personnalisée : "Bonjour Lilian, vous avez 4 sessions aujourd'hui."
- Date + météo optionnelle

**Palette dominante :** Cloud White + accents Performance Blue

#### Vue 2 : Détail Patient

**Layout 2 colonnes :**
- Gauche (35%) : Fiche identité + données clés (pathologie, exercices suivis, dernière session)
- Droite (65%) : Graphiques de progression par exercice

**Composants spéciaux :**
- Courbe de récupération : `LineChart` multi-séries, une ligne par exercice, code couleur par zone dominante
- Carte 1RM actuel : grande valeur numérique avec delta vs session précédente
- Timeline des sessions : scroll horizontal, cartes compactes par date

**Palette dominante :** Tons froids, accents Vital Green (progression positive)

#### Vue 3 : Bibliothèque d'Exercices

**Grille de cartes (4 colonnes) :**
- Chaque carte : illustration de l'exercice, nom, groupe musculaire, catégorie
- Hover : légère élévation + apparition d'un bouton "Utiliser"
- Badge de maîtrise : affiché si le patient a un historique sur cet exercice

**Filtres flottants :**
- Barre de filtre sticky en haut (`upper_body`, `lower_body`, etc.)
- Radius : 999px (pill)
- Surface niveau 2

---

### DA.10 Mode sombre (Dark Mode)

Le dark mode est supporté nativement via `prefers-color-scheme` et un toggle manuel.

| Token | Light | Dark |
|---|---|---|
| Background | `#F5F7FA` | `#0D1117` |
| Surface 1 | `rgba(255,255,255,0.72)` | `rgba(22,27,34,0.80)` |
| Surface 2 | `rgba(255,255,255,0.80)` | `rgba(30,37,46,0.85)` |
| Text primary | `#1A1A2E` | `#F0F6FC` |
| Text secondary | `rgba(26,26,46,0.55)` | `rgba(240,246,252,0.55)` |
| Border | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.08)` |

L'aurora background en dark mode utilise des teintes plus profondes :
```css
/* Dark mode aurora */
--aurora-dark-1: rgba(10, 132, 255, 0.08);
--aurora-dark-2: rgba(94, 92, 230, 0.06);
```

---

### DA.11 Responsive

| Breakpoint | Largeur | Comportement |
|---|---|---|
| Mobile | < 768px | Sidebar = bottom nav. Outer margin = 16px. 1 colonne. |
| Tablet | 768–1024px | Sidebar collapsed (72px). Outer margin = 20px. 2 colonnes. |
| Desktop | 1024–1440px | Sidebar normale (240px). Outer margin = 32px. 3 colonnes. |
| Large | > 1440px | Max-width 1440px centré. Même layout desktop. |

---

### DA.12 Bibliothèque de composants (implémentation)

Stack recommandée :

| Lib | Usage |
|---|---|
| `shadcn/ui` | Base de composants (Card, Button, Input, Dialog, etc.) |
| `tailwindcss` | Styling utilitaire + variables CSS |
| `tailwindcss-animate` | Animations Tailwind |
| `framer-motion` | Animations complexes (aurora, count-up, transitions de page) |
| `lucide-react` | Icônes (cohérentes, légères) |
| `clsx` + `tailwind-merge` | Composition de classes |

**Personnalisation shadcn/ui** : tous les composants `shadcn` sont surchargés avec les tokens DA (radius, couleurs, surfaces). Le fichier `tailwind.config.ts` intègre toute la palette.

---

*Document généré le 26 mars 2026 — Basé sur les spécifications de Lilian Lacourpaille, PhD (Université de Nantes)*
*Formule polynomiale : Nuzzo et al. (2024) | Zones hypertrophie : Schoenfeld et al. (2021)*
