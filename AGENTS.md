# AGENTS.md — Instructions obligatoires pour les agents IA sur Kenimi

> Lu automatiquement par Claude Code, Cursor, Gemini CLI et tout agent compatible [AGENTS.md](https://agents.md).
>
> 🛑 **Tout agent opérant sur ce dépôt DOIT respecter les règles ci-dessous sans exception.**
> 🚨 **ZÉRO TOLÉRANCE sur le process (git, sprint-status, périmètre). Si tu réalises que tu as sauté une étape : arrête-toi et répare immédiatement.**
> 🇫🇷 **Langue de travail : FRANÇAIS obligatoire** (code commenté, docs, stories, commits — les identifiants de code restent en anglais).
>
> 📐 Sources de vérité : `docs/specs-kine-saas.md` (v2, fonctionnel de base) · `docs/specs-v3-premium.md` (modules A-F) · `docs/strategie-migration-flutter.md` (plateforme, stack, phases) · `docs/review-existant.md` (dette à résorber) · `docs/project-context.md` (conventions détaillées).

---

## 1. Le projet en une page

**Kenimi** : SaaS pour **kinésithérapeutes** — estimation du 1RM et prescription de charges d'entraînement scientifiquement validées (Nuzzo 2024, Schoenfeld 2021), du test en cabinet jusqu'au suivi du patient à domicile.

- **Produit** : UNE app Flutter multi-rôle (vue kiné / vue patient) sur **iOS, Android, macOS, Windows** (+ build web de secours). Le site web ne sert qu'au marketing et à l'abonnement.
- **Invariant produit sacré** : les décisions cliniques viennent des **formules validées et de règles déterministes**. L'IA générative **rédige et explique**, elle ne calcule ni ne décide jamais. Aucun chiffre inventé, jamais.
- **Backend** : NestJS + PostgreSQL (Drizzle) + Redis — conservé du POC, renforcé.
- **Phase actuelle** : pivot Flutter (epics `F0…F10` dans `_bmad-output/planning-artifacts/epics-flutter.md`). Le front web POC (`apps/web`) est **GELÉ** : aucune feature, aucun refactor dedans.

---

## 2. Outils & commandes

| Tâche | Commande | Où |
|---|---|---|
| App — deps | `flutter pub get` | `app/` |
| App — codegen (freezed, riverpod, drift) | `dart run build_runner build -d` | `app/` |
| App — lint | `flutter analyze` (0 warning toléré) | `app/` |
| App — format | `dart format .` | `app/` |
| App — tests | `flutter test` | `app/` |
| App — run | `flutter run -d <device>` (macOS : `-d macos`) | `app/` |
| Client API Dart | `bun run generate:dart-client` (OpenAPI → `app/lib/data/api/`) | racine |
| Vecteurs golden | `bun run generate:test-vectors` (→ `packages/shared/test-vectors.json`) | racine |
| API — dev | `bun run start:dev` | `apps/api` |
| API — tests | `bun test` | `apps/api` / `packages/shared` |
| Infra locale | `docker compose up db redis` | racine |

### ❌ Strictement interdit
- **npm / yarn / pnpm** : jamais. **Bun uniquement** côté JS/TS.
- Éditer à la main le code **généré** : `app/lib/data/api/` (client OpenAPI), fichiers `*.g.dart` / `*.freezed.dart`. On modifie la source (spec OpenAPI, annotations) et on régénère.
- Toucher à `apps/web` (gelé) — sauf story explicite de l'Epic F10 (site vitrine).
- Ajouter un package Flutter/Dart **hors de la liste validée** (stratégie §3) sans validation humaine explicite.
- Implémenter une formule de calcul **hors du moteur** (`packages/shared` côté TS, `app/lib/domain/calculations/` côté Dart). Jamais de calcul métier dans un widget, un service API ou un controller.

---

## 3. Structure du monorepo (cible pivot)

```
kenimi/
├── AGENTS.md · docs/ · _bmad-output/ · docker-compose*.yml
├── app/                        # 🎯 Flutter — LE produit (voir stratégie §2)
│   └── lib/{core,data,domain,features/{auth,kine,patient},ui}
├── apps/
│   ├── api/                    # NestJS — conservé, renforcé (OpenAPI exhaustif)
│   └── web/                    # Next.js — GELÉ, deviendra vitrine + abonnement (F10)
└── packages/shared/            # Types + moteur de calcul TS (source de vérité + golden vectors)
```

> ✦ **Règle d'architecture sacrée** : `app/lib/domain/` n'importe **jamais** Flutter (pas de `material.dart`, pas de widgets) — logique pure, 100 % testable. Le port Dart des calculs vit dans `domain/calculations/` et doit passer les **golden tests** générés depuis `packages/shared` (équivalence TS ↔ Dart obligatoire, CI bloquante).

---

## 4. 🛑 Git Workflow — non négociable

- **Branche de base : `develop`.** On ne code jamais directement sur `develop`, `staging` ni `main`.
- **Une story = une branche** : `{git_version}/{type}/{story-key}` (ex. `alpha/feat/f0-2-squelette-flutter`). `git_version` courant : voir `_bmad/bmm/config.yaml`.
- Toujours partir d'un `develop` à jour : `git checkout develop && git pull`.
- **Commits conventionnels** en français : `feat(app): ...`, `fix(api): ...`, `chore(shared): ...`.
- **Merge uniquement par PR** vers `develop`, CI verte obligatoire. Jamais de push direct.
- **Le commit final et le push sont déclenchés par l'humain** (Jeevons), pas par l'agent en autonomie.

---

## 5. 🛑 Cycle de vie d'une story (BMAD)

Statuts (`_bmad-output/implementation-artifacts/sprint-status.yaml`) : `backlog | ready-for-dev | in-progress | review | done | halted`.

1. **`/bmad-create-story`** → crée `_bmad-output/implementation-artifacts/<id>-*.md` depuis **`epics-flutter.md`** + les specs, passe en `ready-for-dev`. La story DOIT citer les sections de specs qui la gouvernent (ex. « v3 §3.4 RM-A1-A7 ») et intégrer les points de `review-existant.md` qui la concernent.
2. **`/bmad-dev-story`** → prend LA story `ready-for-dev`, branche depuis `develop`, **propose un plan (validation humaine)**, implémente, teste, passe en `review`, compte-rendu.
3. **`/bmad-code-review`** → relit le diff de la story en `review`.

> 🚨 `sprint-status.yaml` mis à jour à **chaque** transition. **Une seule story `in-progress` à la fois.**
> 🚨 Planification : `epics-flutter.md` est la source active. L'ancien `epics.md` (web POC) est archivé — ne plus créer de story depuis lui.

---

## 6. 🛑 Standards de qualité

### Flutter / Dart (`app/`)
- Dart 3, **lints stricts** (`analysis_options.yaml` basé sur `flutter_lints` durci) — 0 warning.
- **Riverpod** (codegen) pour l'état et la DI — pas de singletons, pas de `setState` hors widgets feuilles triviaux.
- **freezed** pour tous les modèles ; unions pour les états (`AsyncValue`, états de sync).
- Navigation : **go_router** uniquement, guards par rôle (kiné/patient/admin).
- **Aucune string UI en dur** : tout passe par l'ARB (l10n FR).
- Design : composants du design system (`app/lib/ui/`) uniquement — pas de `Colors.blue` ni de style inline ; tokens obligatoires. Cibles tactiles ≥ 48px (56px écrans plateau).
- Tests : logique `domain/` couverte à 100 % (elle est pure) ; widget tests sur les composants DS ; `integration_test` sur les flows critiques désignés par la story. Golden tests DS quand la story le précise.
- Accessibilité : tailles de texte dynamiques, Semantics, contrastes AA.
- Pas de `print` → `logger` du core.

### API / partagé (`apps/api`, `packages/shared`)
- TypeScript strict, conventions v2 inchangées (`docs/project-context.md`).
- **Toute route nouvelle ou modifiée est décorée OpenAPI de façon exhaustive** (DTO de réponse typés, enums nommés) — le client Dart en dépend (review R10).
- Endpoints d'écriture **idempotents** (`clientGeneratedId`) — prérequis offline (R11).
- Erreurs au format `{ code, message, details? }`, codes stables.
- Toute modification du moteur de calcul régénère les golden vectors et fait tourner les tests des deux côtés.

### Sécurité & données (toujours)
- Isolation tenant sur **chaque** requête (guard) — aucune exception.
- Tokens en secure storage côté app ; jamais de secret en dur ni en log.
- Données patient : surface minimale (v3 RM-A3), consentement tracé, `AuditLog` sur les actions sensibles (liens patient, générations IA, exports).
- IA (Module D) : minimisation avant envoi (v3 RM-D2), NumberGuard obligatoire (RM-D4).

---

## 7. 🛑 Definition of Done (avant `review` → `done`)

- [ ] Tous les **critères d'acceptation** de la story cochés, sections de specs citées respectées.
- [ ] `flutter analyze` → 0 warning · `dart format` propre (si `app/` touché).
- [ ] `flutter test` vert (+ golden/integration si exigés par la story).
- [ ] `bun test` vert sur `apps/api`/`packages/shared` (si touchés) ; golden vectors régénérés si le moteur a changé.
- [ ] Build OK sur les plateformes cibles de la story (au minimum : celle du flow concerné) + **capture d'écran/enregistrement** si la story touche l'UI.
- [ ] `git diff develop` relu : **rien hors périmètre** de la story.
- [ ] `File List` + `Completion Notes` + `Change Log` remplis dans la story.
- [ ] `sprint-status.yaml` mis à jour.

---

## 8. Rappels anti-dérive

- **UNE story à la fois.** Pas de refactor opportuniste hors périmètre — note-le dans `deferred-work.md`.
- En cas de conflit entre documents : `strategie-migration-flutter.md` (plateforme/stack) > `specs-v3-premium.md` (fonctionnel v3) > `specs-kine-saas.md` (fonctionnel v2) > code existant.
- Un doute clinique (formule, seuil, protocole) → **STOP et question à l'humain**. On n'improvise jamais sur le médical.
