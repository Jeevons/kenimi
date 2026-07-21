# Contexte Projet : KENIMI

> Ce fichier est chargé automatiquement par les agents BMAD (dev-story, code-review) comme référence de standards projet.
> Tout agent doit respecter **strictement** ces conventions à chaque story.
> Langue de communication et de tous les documents générés : **FRANÇAIS obligatoire**.

---

## Description du projet

**Kenimi** est une application SaaS web multi-tenant destinée aux **kinésithérapeutes**.
Elle permet d'estimer le **1RM (1 Repetition Maximum)** de leurs patients et de calculer des charges d'entraînement personnalisées, en s'appuyant sur des méthodes scientifiquement validées (Nuzzo et al. 2024, Schoenfeld et al. 2021).

- **Basé sur :** l'outil Excel de Lilian Lacourpaille, PhD (Université de Nantes)
- **Cible :** kinésithérapeutes en cabinet individuel ou en équipe, **et leurs patients** (vue patient dans la même app)
- **Modèle :** SaaS multi-tenant (chaque cabinet = un tenant isolé)

---

## 🚨 PIVOT FLUTTER (13/07/2026) — à lire avant toute story

Le produit pivote vers **une application Flutter multi-rôle** (iOS, Android, macOS, Windows + web de secours). Documents directeurs, dans cet ordre de priorité :

1. `docs/strategie-migration-flutter.md` — plateforme, stack app, phases M0-M6
2. `docs/specs-v3-premium.md` — modules fonctionnels A-F, offres
3. `docs/specs-kine-saas.md` — fonctionnel v2 (base)
4. `docs/review-existant.md` — dette à résorber (R1-R13)
5. `AGENTS.md` (racine) — règles obligatoires pour les agents

Conséquences immédiates :
- **Planification active : `_bmad-output/planning-artifacts/epics-flutter.md`** (l'ancien `epics.md` est archivé — ne plus créer de story depuis lui).
- **`apps/web` est GELÉ** (aucune feature/refactor) jusqu'à sa reconversion en site vitrine + abonnement (Epic F10).
- L'API NestJS et `packages/shared` sont conservés et renforcés — les conventions ci-dessous restent valables pour eux.
- Le moteur de calcul a une double implémentation TS (source de vérité) + Dart (offline), verrouillée par des **golden tests** (`test-vectors.json`).

---

## Stack technique — VERSIONS EXACTES

| Couche | Technologie | Version |
|---|---|---|
| **Application (produit)** | **Flutter (Dart 3) — riverpod, go_router, freezed, dio, drift** | stable |
| Frontend web (gelé → vitrine/abonnement) | Next.js (App Router) | 16 |
| Backend API | NestJS | dernière LTS |
| Langage | TypeScript strict | 5.x |
| Runtime / Package manager | **Bun** (jamais npm, jamais yarn) | 1.x |
| Base de données | PostgreSQL | 16 |
| ORM | Drizzle ORM | dernière |
| Authentification | Better Auth (plugins: organizations, stripe, magic-link, two-factor) | dernière |
| Graphiques | Recharts | dernière |
| Export PDF | @react-pdf/renderer | dernière |
| Emails | Resend + React Email | dernière |
| Paiements | Stripe | dernière |
| Cache | Redis | 7 |
| UI | shadcn/ui + Tailwind CSS | dernière |
| Formulaires | react-hook-form + zod | dernière |
| État serveur | @tanstack/react-query | dernière |
| État global | Zustand | dernière |
| Hébergement | Hetzner VPS + Coolify | — |
| CI/CD | GitHub Actions → GHCR → Coolify webhook | — |

---

## Architecture du monorepo

```
kenimi/
├── app/                            # 🎯 Flutter — LE produit (post-pivot)
│   └── lib/
│       ├── core/                   # router, DI, thème, erreurs, logger
│       ├── data/                   # client API généré (OpenAPI), repositories, drift
│       ├── domain/                 # entités, calculs Dart (golden tests), règles — SANS import Flutter
│       ├── features/               # auth/ · kine/ · patient/
│       └── ui/                     # design system (tokens, composants)
├── apps/
│   ├── web/                        # Next.js 16 — GELÉ (futur : vitrine + abonnement, Epic F10)
│   │   ├── src/
│   │   │   ├── app/                # Routes App Router
│   │   │   ├── components/
│   │   │   │   ├── atoms/          # Button, Badge, Input, Avatar, Stat, ZoneBar…
│   │   │   │   ├── molecules/      # FormField, SessionCard, PatientRow, R2Indicator…
│   │   │   │   ├── organisms/      # PatientTable, SessionForm, ResultsPanel, DashboardWidgets…
│   │   │   │   ├── templates/      # AppLayout, AuthLayout, AdminLayout
│   │   │   │   └── ui/             # shadcn/ui (auto-généré — ne pas modifier)
│   │   │   ├── lib/
│   │   │   │   ├── animations.ts   # Variantes Framer Motion (fadeIn, slideUp…)
│   │   │   │   └── design-tokens.ts # Tokens glassmorphism (glass-card, glass-panel…)
│   │   │   └── ...
│   │   ├── Dockerfile
│   │   └── ...
│   └── api/                        # NestJS (Bun runtime)
│       ├── Dockerfile
│       └── ...
├── packages/
│   └── shared/                     # Types partagés + formules de calcul (lib/calculations.ts)
├── docker/
│   └── scripts/
│       ├── docker-entrypoint-api.sh
│       └── wait-for-db.sh
├── docker-compose.yml              # Production
├── docker-compose.override.yml     # Dev (hot-reload)
├── docker-compose.test.yml         # Staging / pré-production
├── .github/workflows/
│   ├── ci.yml                      # Tests + lint sur PR
│   └── deploy.yml                  # Build + push GHCR + deploy Coolify
├── docs/                           # Documentation projet (ce dossier)
│   └── project-context.md
└── bun.lockb
```

---

## Conventions Git — OBLIGATOIRES

### Stratégie de branches

| Branche | Rôle | CI/CD |
|---|---|---|
| `main` | Production — déploiement auto si tag `VX.Y.Z` dans le commit | Build + push GHCR + deploy Coolify |
| `staging` | Pré-production → `staging.kenimi.io` | Deploy auto |
| `develop` | Intégration — base pour toutes les features | CI (lint, tests, build) |
| `{git_version}/{type}/{story-key}` | Une branche par story, créée depuis `develop` | CI sur PR |

> **Pattern de version :** `alpha` → `beta` → `V1.0.0` → `V1.0.1` → `V1.1.0`
> La valeur courante est définie dans `_bmad/bmm/config.yaml` → `git_version`.

### Pattern de branche feature

```
{git_version}/{type}/{story-key}
```

**Types acceptés :**

| Type | Quand utiliser |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `chore` | Tâche technique sans code métier (config, infra) |
| `refactor` | Refactoring sans changement fonctionnel |
| `test` | Ajout/modification de tests uniquement |

**Exemples :**
- `alpha/feat/1-1-setup-monorepo-bun-turborepo`
- `alpha/feat/1-2-schema-drizzle-entites`
- `alpha/feat/2-1-auth-inscription-tenant`
- `beta/fix/3-2-correction-calcul-1rm`

### Workflow Git — Début de story — OBLIGATOIRE

```bash
# TOUJOURS vérifier la branche courante avant d'écrire une ligne de code
git branch                          # doit afficher: * develop
git checkout develop
git pull origin develop
git checkout -b {git_version}/{type}/{story-key}
# Ex: git checkout -b alpha/feat/1-3-better-auth-tenantguard
```

> ❌ **INTERDIT** : Implémenter directement sur `develop`, `main` ou `staging`.
> Toute implémentation sans branche feature dédiée est une violation de convention.

### Workflow Git — Fin de story — OBLIGATOIRE

```bash
# Stager UNIQUEMENT les fichiers de la File List de la story (pas git add -A)
git add packages/shared/src/schema/tenants.ts apps/api/src/...

# Commit en français, format Conventional Commits
git commit -m "feat(story-1-2): définir le schéma Drizzle ORM complet et seed exercices globaux"

# NE PAS push sans demande explicite — la PR sera créée séparément
```

> ❌ **INTERDIT** : Terminer une story sans commit.
> ❌ **INTERDIT** : Utiliser `git add -A` (risque d'inclure des fichiers secrets ou non voulus).
> ✅ **OBLIGATOIRE** : Mettre à jour `sprint-status.yaml` (`in-progress` → `review`) après le commit.

### Format des messages de commit

- **Langue : FRANÇAIS obligatoire**
- **Format :** `type(scope): description` (Conventional Commits)
- **Scope :** clé de la story (ex: `story-1-2`)
- **Description :** courte (max 72 caractères), verbe à l'infinitif

**Exemples valides :**
```
feat(story-1-2): créer le schéma Drizzle pour les entités Tenant, User, Patient
feat(story-2-1): implémenter l'inscription kiné avec création du tenant
fix(story-3-1): corriger le calcul du 1RM en mode single
chore(story-1-1): configurer le monorepo Bun avec Turborepo
```

---

## Sprint Status — OBLIGATOIRE

L'agent doit mettre à jour `_bmad-output/implementation-artifacts/sprint-status.yaml` :

| Moment | Statut à écrire |
|---|---|
| Début d'implémentation | `in-progress` |
| Fin d'implémentation, avant review | `review` |
| Après code review validé | `done` |

---

## Standards de code TypeScript / NestJS / Next.js

### Règles globales
- **TypeScript strict — jamais de `any`**
- 2 espaces d'indentation
- Imports absolus avec `@/` dans chaque app
- Pas de `console.log` oubliés en production
- Bun pour tout : `bun install`, `bun run`, `bun test`, `bun add`

### Architecture backend NestJS

```
Module → Controller → Service → Repository (Drizzle) → Base de données
```

- Jamais de logique métier dans les Controllers
- Injection de dépendances via constructeur uniquement
- Chaque endpoint REST nécessite `AuthGuard` + `TenantGuard`
- Le `TenantGuard` extrait `tenantId` du JWT via Better Auth et l'injecte dans la requête

### Architecture frontend Next.js

- App Router (pas Pages Router)
- Server Components pour le rendu initial et les pages statiques
- Client Components pour les interactions (formulaires, graphiques temps réel)
- React Query pour toutes les données serveur
- Zustand uniquement pour l'état UI local (thème, préférences)

### Communication frontend ↔ backend

- **tRPC over NestJS** (adapter `trpc-nestjs`) — typage bout en bout
- REST classique pour les webhooks Stripe et les exports (PDF, CSV)

### Nommage

| Élément | Convention | Exemple |
|---|---|---|
| Tables PostgreSQL | snake_case pluriel | `test_sessions`, `training_zones` |
| Entités Drizzle | camelCase | `testSessions`, `tenants` |
| Types TypeScript | PascalCase | `TestSession`, `CalculationResult` |
| Fichiers | kebab-case | `patients.service.ts`, `use-patient.ts` |
| Routes API | kebab-case | `/api/v1/test-sessions` |
| Routes Next.js | kebab-case | `/patients/[patientId]/progress` |
| Variables | camelCase | `oneRM`, `tenantId`, `targetLoad` |
| Constantes | UPPER_SNAKE_CASE | `MAX_REPS`, `FORMULA_VERSION` |

---

## Règles métier critiques — À ne jamais oublier

### Multi-tenant — Isolation des données

**TOUTE requête en base doit filtrer par `tenantId`** — sans aucune exception.

```typescript
// CORRECT
const patients = await db.select().from(patientsTable).where(eq(patientsTable.tenantId, tenantId));

// INTERDIT — jamais de requête sans filtre tenant
const patients = await db.select().from(patientsTable);
```

- Les exercices globaux (`isGlobal = true`, `tenantId = null`) sont accessibles à tous en lecture seule
- Le `TenantGuard` est appliqué sur tous les modules sauf `/auth` et `/admin`

### Calculs 1RM — Module partagé `packages/shared/src/lib/calculations.ts`

Les formules de calcul doivent être dans le package partagé pour être utilisables **côté serveur ET côté client** (previews temps réel). Aucune dépendance externe — TypeScript pur.

#### Formules mode test unique (configurables par le kiné)

Le kiné choisit sa formule par défaut dans les Paramètres (`tenant.defaultFormula`), overridable à chaque session. La formule utilisée est stockée dans `CalculationResult.formulaVersion`.

| `FormulaId` | Nom affiché | Formule |
|---|---|---|
| `nuzzo_2024` | Nuzzo et al. 2024 (**défaut**) | `%1RM = -0.0002×reps³ + 0.0363×reps² - 2.7814×reps + 104.9` → `1RM = (100 × charge) / %1RM` |
| `epley_1985` | Epley 1985 | `1RM = charge × (1 + reps / 30)` |
| `brzycki_1993` | Brzycki 1993 | `1RM = charge × (36 / (37 - reps))` |
| `mayhew_1992` | Mayhew et al. 1992 | `1RM = (100 × charge) / (52.2 + 41.9 × e^(-0.055 × reps))` |

Le module exporte :
- Une fonction par formule : `calculateOneRMNuzzo2024`, `calculateOneRMEpley`, `calculateOneRMBrzycki`, `calculateOneRMMayhew`
- Un dispatcher : `calculateOneRM(params, formula: FormulaId)`
- Un type : `FormulaId = 'nuzzo_2024' | 'epley_1985' | 'brzycki_1993' | 'mayhew_1992'`
- Une constante : `FORMULA_LABELS: Record<FormulaId, string>` pour l'affichage UI

#### Formule mode tests multiples (non configurable)

`1RM = slope × 1 + intercept` (régression linéaire ordinaire — méthode unique, pas de choix)

#### Autres calculs

**Arrondi :** `Math.round(value / step) * step` — step par défaut 0.5 kg, configurable par tenant (0.25, 0.5, 1.0, 2.5 kg)

**Toujours afficher** la valeur exacte ET la valeur arrondie.

### Avertissement fatigue — Non supprimable

Le texte suivant doit être présent sur **toute vue** affichant une charge cible calculée :
> **⚠️ La charge proposée ne considère pas la présence potentielle de fatigue.**

Ce texte ne peut pas être masqué ou supprimé par l'utilisateur.

### Validation des sessions

| État | Modification autorisée |
|---|---|
| `draft` | Tous les champs |
| `completed` | Notes uniquement |
| `archived` | Aucune modification |

### Qualité de régression R² (mode multiple)

| R² | Comportement |
|---|---|
| ≥ 0.90 | Pas d'alerte |
| 0.85 – 0.89 | Avertissement orange |
| < 0.85 | Avertissement rouge + confirmation supplémentaire pour sauvegarder |

---

## Entités de données — Vue d'ensemble

```
Tenant (cabinet/kiné)
  └── User (kiné appartenant au tenant)
        └── Patient (patient suivi par le kiné)
              └── TestSession (séance de testing pour un exercice)
                    ├── TestEntry[] (lignes charge + reps)
                    └── CalculationResult (résultat calculé)
                          ├── TrainingZone[] (4 zones : puissance vitesse, puissance force, force maximale, hypertrophie)
                          └── TargetLoad[] (charges cibles calculées)

Exercise (global isGlobal=true ou personnalisé par tenant)
AuditLog (traçabilité RGPD)
```

Tous les UUIDs sont des `UUID v4`. Soft delete via `deletedAt` sur Tenant, User, Patient, Exercise.

---

## Infrastructure & Environnement

### Fichiers Docker

- `docker-compose.yml` — production (utiliser pour référence)
- `docker-compose.override.yml` — dev local avec hot-reload
- `stack.env` — variables d'environnement (équivalent de `.env.example`, nommé ainsi pour compatibilité Coolify). **Jamais `.env.example`.**
- `.env.local` — jamais commité (dans `.gitignore`)

### Variables d'environnement clés

| Variable | Description |
|---|---|
| `DATABASE_URL` | URL PostgreSQL |
| `REDIS_URL` | URL Redis |
| `BETTER_AUTH_SECRET` | Secret Better Auth (valeur réelle en `.env.local`) |
| `BETTER_AUTH_URL` | URL de base de l'app |
| `STRIPE_SECRET_KEY` | Clé Stripe serveur |
| `STRIPE_WEBHOOK_SECRET` | Secret webhook Stripe |
| `RESEND_API_KEY` | Clé API Resend |
| `NEXT_PUBLIC_API_URL` | URL de l'API (exposée côté client) |

### Sécurité

- `.env.local` : jamais commité
- `BETTER_AUTH_SECRET` et secrets de prod : injectés par Coolify, jamais dans les fichiers versionnés
- Validation de toutes les entrées utilisateur via zod (frontend) + class-validator / zod (backend)
- Isolation tenant sur chaque requête DB sans exception
- Rate limiting sur les endpoints d'auth (5 tentatives → blocage 30 min)

---

## Outils Claude Code disponibles — Skills projet

Les skills suivants sont installés dans `~/.claude/commands/` et disponibles pour l'agent de développement :

| Commande | Fichier | Rôle |
|---|---|---|
| `/kenimi-calc` | `kenimi-calc.md` | Référence et implémentation de toutes les formules (polynôme Nuzzo, régression, zones, arrondi) dans `packages/shared/src/lib/calculations.ts` |
| `/kenimi-check <path>` | `kenimi-check.md` | Audit d'un fichier ou module contre les specs : formules, isolation tenant, DA, conventions stack |
| `/kenimi-pr <description>` | `kenimi-pr.md` | Crée une PR après typecheck + lint + tests, format titre `[type]: description`, versioning `VX.Y.Z` |
| `/nestjs-module <feature>` | `nestjs-module.md` | Génère un module NestJS complet : controller, service, DTOs, tests, avec TenantGuard et decorators Swagger |
| `/next-component <ComponentName>` | `next-component.md` | Génère un composant Next.js conforme à la DA Kenimi : glassmorphism, tokens border-radius, Framer Motion, couleurs zones |
| `/drizzle-schema <entity>` | `drizzle-schema.md` | Génère une table Drizzle dans `packages/shared/src/schema/` : snake_case, champs standards (id, tenantId, createdAt, updatedAt, deletedAt), relations, types inférés |

> L'agent **doit utiliser ces skills** pour générer du code conforme plutôt que de partir de zéro.

---

## Architecture des composants frontend — Atomic Design

L'interface Kenimi suit la méthodologie **Atomic Design** (Brad Frost). Chaque élément visuel est un composant autonome avec son propre skeleton de chargement.

**Règle absolue : tout élément visuel est un composant. Pas de markup inline répété.**

### Structure des dossiers

```
apps/web/src/
├── components/
│   ├── atoms/           # Éléments indivisibles
│   ├── molecules/       # Combinaison d'atomes
│   ├── organisms/       # Sections fonctionnelles complètes
│   ├── templates/       # Layouts de page (pas de données)
│   └── ui/              # Composants shadcn/ui (auto-généré, ne pas modifier)
```

### Atoms — Éléments indivisibles

Tout élément ne pouvant pas être décomposé davantage. Chaque atome a son skeleton.

**Exemples :**
- `Button` / `ButtonSkeleton` — variantes : primary, secondary, ghost, danger, icon-only
- `Badge` / `BadgeSkeleton` — variantes : trial, active, tester, expired, past_due, zone-color
- `Input` / `InputSkeleton` — text, number, email, password, avec label + message d'erreur intégré
- `Avatar` / `AvatarSkeleton` — initiales ou image, tailles xs/sm/md/lg
- `Stat` / `StatSkeleton` — une valeur + label + variation optionnelle (dashboard)
- `ZoneBar` / `ZoneBarSkeleton` — barre horizontale colorée représentant une zone d'entraînement
- `Tooltip` — wrapper shadcn/ui avec contenu React

### Molecules — Combinaisons d'atomes

Groupes fonctionnels simples. Chaque molécule a son skeleton.

**Exemples :**
- `FormField` / `FormFieldSkeleton` — Label + Input + message d'erreur + tooltip (react-hook-form aware)
- `PatientRow` / `PatientRowSkeleton` — ligne de tableau patient (nom, statut, dernière session, actions)
- `SessionCard` / `SessionCardSkeleton` — card résumé d'une session (exercice, date, 1RM, mode)
- `ExerciseOption` / `ExerciseOptionSkeleton` — ligne dans le sélecteur d'exercice (nom, catégorie, favori)
- `TrainingZoneRow` / `TrainingZoneRowSkeleton` — ligne zone : nom + ZoneBar + plage kg + plage %
- `R2Indicator` / `R2IndicatorSkeleton` — valeur R² + badge coloré + texte interprétation
- `SubscriptionBanner` / `SubscriptionBannerSkeleton` — bannière trial/expired/tester selon statut
- `TestEntryRow` / `TestEntryRowSkeleton` — ligne de saisie (charge + reps + nature) en mode multiple

### Organisms — Sections fonctionnelles

Assemblages de molécules formant une section complète de l'interface. Chaque organism a son skeleton.

**Exemples :**
- `PatientTable` / `PatientTableSkeleton` — tableau complet patients (header + N × PatientRow + pagination)
- `SessionForm` / `SessionFormSkeleton` — formulaire de saisie session multi-étapes (étape 1, 2, 3)
- `ResultsPanel` / `ResultsPanelSkeleton` — panneau résultats temps réel (1RM + zones + charge cible + avertissement)
- `RegressionChart` / `RegressionChartSkeleton` — graphique scatter + droite régression + R2Indicator
- `ProgressionChart` / `ProgressionChartSkeleton` — LineChart 1RM dans le temps + tableau récapitulatif
- `DashboardWidgets` / `DashboardWidgetsSkeleton` — grille de widgets dashboard (stats + sessions récentes + raccourcis)
- `ExerciseSelector` / `ExerciseSelectorSkeleton` — sélecteur exercice avec recherche + catégories + favoris
- `AdminTenantTable` / `AdminTenantTableSkeleton` — tableau admin des tenants avec actions testeur

### Templates — Layouts de page

Structures de mise en page sans données métier.

**Exemples :**
- `AppLayout` — sidebar + header + zone contenu principale (pages protégées)
- `AuthLayout` — layout centré pour connexion / inscription
- `AdminLayout` — layout admin avec navigation dédiée

### Règles d'implémentation

1. **Skeleton systématique** — chaque composant `Foo` a son `FooSkeleton` dans le même fichier ou `foo.skeleton.tsx` adjacent.
2. **Props typées strictement** — interface TypeScript explicite pour chaque composant, jamais de `any`.
3. **Variants via `cva`** (class-variance-authority) — jamais de conditions ternaires dans le className.
4. **Animations Framer Motion** — `fadeIn` et `slideUp` définis dans `lib/animations.ts`, utilisés via `motion.div` sur les organisms.
5. **Glassmorphism DA** — les cards et panneaux utilisent les tokens définis dans `lib/design-tokens.ts` : `glass-card`, `glass-panel`, `rounded-2xl` / `rounded-3xl`, `backdrop-blur-md`.
6. **Pas de styles inline** — tout passe par Tailwind + `cn()` (clsx + tailwind-merge).
7. **Composants shadcn/ui** — utilisés comme base pour Button, Input, Dialog, Dropdown, etc. — ne jamais modifier les fichiers dans `components/ui/`, les étendre via composition.

### Pattern de skeleton

```tsx
// button.tsx
export function Button({ children, variant = 'primary', ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant }))} {...props}>{children}</button>
}

export function ButtonSkeleton({ className }: { className?: string }) {
  return <div className={cn('h-10 w-24 rounded-xl animate-pulse bg-white/10', className)} />
}
```

---

## Phases de développement

| Phase | Contenu |
|---|---|
| **Alpha (MVP)** | Auth, gestion patients, exercices, testing single + multiple, calculs, zones, suivi progression basique, isolation tenant |
| **Beta (V1)** | Export PDF/CSV, abonnements Stripe, emails transactionnels, tableau de bord admin, invitations utilisateurs cabinet |
| **V2** | 2FA TOTP, portail patient (magic link), export Excel, microservice IA (FastAPI) |

---

## Spécifications complètes

Pour tous les détails (entités complètes, endpoints API, règles métier exhaustives, maquettes écrans) :
→ `specs-kine-saas.md` à la racine du projet
