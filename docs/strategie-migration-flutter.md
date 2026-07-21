# Stratégie de migration — Kenimi vers Flutter
## Pivot plateforme : une application native universelle

**Version :** 1.0
**Date :** 13 juillet 2026
**Statut :** Décisions actées — document directeur du pivot
**Remplace :** la section 2 (« Décision plateforme ») de `specs-v3-premium.md`. Les modules fonctionnels A-F de ce même document restent valables tels quels — seule la plateforme d'exécution change.

---

## TABLE DES MATIÈRES

1. [Décisions actées](#1-décisions-actées)
2. [Architecture cible](#2-architecture-cible)
3. [Stack technique Flutter détaillée](#3-stack-technique-flutter)
4. [Le devenir de chaque brique existante](#4-le-devenir-de-lexistant)
5. [Décision critique : où vivent les calculs](#5-où-vivent-les-calculs)
6. [Authentification & modèle multi-rôle](#6-authentification--multi-rôle)
7. [Offline & continuité multi-appareils](#7-offline--continuité)
8. [Distribution par plateforme](#8-distribution)
9. [Design system & exigence premium](#9-design-system)
10. [Plan de migration par phases](#10-plan-de-migration)
11. [Risques & mitigations (à lire honnêtement)](#11-risques--mitigations)
12. [Checklist des décisions restantes](#12-décisions-restantes)

---

## 1. Décisions actées

| # | Décision | Choix |
|---|---|---|
| D1 | Framework applicatif | **Flutter** (Dart) — un codebase, toutes plateformes |
| D2 | Structure produit | **Une seule app**, la vue s'adapte au rôle du compte (kiné / patient / admin cabinet) |
| D3 | Surfaces | iOS, Android (téléphone + tablette), **macOS et Windows en apps installables** (le navigateur devient optionnel), build Flutter Web en secours |
| D4 | Site web | Le site public (Next.js) ne propose **plus de connexion à l'app** : marketing, inscription, et gestion licence/abonnement (portail Stripe) uniquement |
| D5 | Backend | **Conservé** : API NestJS + PostgreSQL + Drizzle + Redis. Le pivot est un pivot *front* |
| D6 | Front web Next.js actuel (POC) | **Retiré** progressivement ; le repo Next.js est recentré sur D4 |

**Réponse à ta question « est-ce possible / est-ce que ça implique deux codebases ? »** : oui c'est possible, et c'est même le scénario idéal de Flutter. Un seul codebase Dart produit :
- `Kenimi.app` (iOS/iPadOS), `Kenimi.apk/aab` (Android),
- `Kenimi.dmg` (macOS) et `Kenimi.msix` (Windows) — de **vraies applications de bureau installées**, icône dans le dock/menu démarrer, fenêtre native, raccourcis clavier, notifications système. Plus besoin d'ouvrir un navigateur, jamais.
- optionnellement un build web (même code) hébergé sur `app.kenimi.io`, comme filet de sécurité (poste verrouillé d'un hôpital, appareil d'emprunt).

Il y a bien **deux codebases au total** dans le produit, mais pas là où tu le crains : ① l'app Flutter (tout le produit), ② le site vitrine Next.js (marketing + abonnement) — et ce dernier est un petit site, pas une app.

---

## 2. Architecture cible

```
                        ┌──────────────────────────────────────────┐
                        │        APP FLUTTER (un codebase)         │
                        │                                          │
   iPhone/Android  ◄────┤  Vue KINÉ        Vue PATIENT             │
   iPad/tablette   ◄────┤  (cabinet,       (séances domicile,      │
   macOS/Windows   ◄────┤   bilans,         progrès, rappels)      │
   Web (secours)   ◄────┤   admin)                                 │
                        └────────────────┬─────────────────────────┘
                                         │ HTTPS (REST) + WebSocket
                        ┌────────────────▼─────────────────────────┐
                        │   API NestJS (conservée, renforcée)      │
                        │   PostgreSQL · Drizzle · Redis           │
                        │   + moteur de calcul (source de vérité)  │
                        └────────────────┬─────────────────────────┘
                                         │
        ┌────────────────────────────────┼──────────────────────┐
        │ kenimi.io (Next.js, réduit)    │  Services tiers      │
        │ marketing · pricing · signup   │  Stripe · Resend ·   │
        │ portail abonnement (Stripe)    │  SMS · Anthropic ·   │
        │ AUCUNE connexion à l'app       │  Push (FCM/APNs)     │
        └────────────────────────────────┴──────────────────────┘
```

### Monorepo cible

```
kenimi/
├── app/                          # Flutter — LE produit
│   ├── lib/
│   │   ├── core/                 # router, DI, thème, erreurs, analytics
│   │   ├── data/                 # client API généré, repositories, drift (DB locale)
│   │   ├── domain/               # entités, calculs Dart (cf. §5), règles
│   │   ├── features/
│   │   │   ├── auth/             # connexion, appairage, code patient
│   │   │   ├── kine/             # patients, testing, protocoles, séance live,
│   │   │   │                     #   LSI, bilans, alertes, admin cabinet
│   │   │   └── patient/          # séance du jour, progrès, ressenti, rappels
│   │   └── ui/                   # design system (tokens, atoms, molecules)
│   ├── macos/ ios/ android/ windows/ web/
│   └── test/                     # unit + golden tests des calculs + widget tests
├── apps/api/                     # NestJS (conservé)
├── apps/web/                     # Next.js recentré : vitrine + abonnement
├── packages/shared/              # types + calculs TS (référence des golden tests)
└── docs/
```

### Adaptatif, pas trois apps

Les trois « modes » du spec v3 (Cabinet/Poche/Bureau) deviennent des **layouts adaptatifs Flutter** pilotés par la taille de fenêtre et le type de pointeur (`LayoutBuilder` + breakpoints M3) : mêmes écrans, hiérarchies différentes. Sur desktop s'ajoutent : navigation latérale persistante, raccourcis clavier (saisie de session au pavé numérique), fenêtres redimensionnables, multi-fenêtres (fiche patient détachable — support Flutter desktop multi-window, à valider en spike).

---

## 3. Stack technique Flutter

Choix pensés pour un solo dev qui vise premium : des packages majeurs, maintenus, ennuyeux — pas d'exotisme.

| Couche | Choix | Pourquoi / alternative écartée |
|---|---|---|
| SDK | **Flutter stable** (canal stable, upgrade trimestriel), Dart 3.x | — |
| Architecture & état | **Riverpod** (v3, codegen) | Standard de facto 2026, testable, DI incluse. Bloc écarté (verbeux), Provider (dépassé). |
| Navigation | **go_router** | Routing déclaratif, deep links (lien patient, notifications), guards par rôle. |
| Modèles & immutabilité | **freezed** + **json_serializable** | Entités immuables, unions (états de sync), sérialisation. |
| Client API | **OpenAPI → Dart généré** : l'API NestJS expose son spec Swagger (déjà idiomatique NestJS), génération du client Dart (`openapi-generator` ou `swagger_dart_code_generator`) en CI | ⭐ Décision structurante : le contrat API est **généré, jamais écrit à la main**. C'est ce qui remplace le partage de types TS que tu perds en quittant React. Toute divergence casse la CI. |
| HTTP | **dio** (intercepteurs auth/refresh/retry, upload) | http trop nu. |
| Temps réel | **web_socket_channel** + protocole maison léger (invalidations, alertes) | Même canal que prévu au v3 §2.4. |
| DB locale / offline | **drift** (SQLite typé, réactif) | File d'écriture offline, cache lisible, `WorkDraft` local. Isar/ObjectBox écartés (pérennité). |
| Secrets | **flutter_secure_storage** (Keychain / Keystore / DPAPI) | Tokens. |
| Push | **FCM** (Android/Web) + **APNs via FCM** (iOS/macOS) — package `firebase_messaging` uniquement (pas d'autre brique Firebase) | Alertes kiné. Rappels patient = SMS/email côté serveur (inchangé). Windows : notifications locales + centre d'alertes in-app. |
| Graphiques | **fl_chart** (courbes progression, LSI) ; export image pour PDF | Syncfusion écarté (licence). |
| PDF (bilans, rapports) | **Génération côté serveur conservée** (@react-pdf/renderer existant, ou migration vers Typst/Puppeteer plus tard) — l'app affiche/partage le PDF | Ne pas réimplémenter le PDF en Dart : le serveur le fait déjà. |
| i18n | **flutter_localizations** + ARB (FR d'abord) | Gratuit de bien faire dès le début. |
| Design | **Material 3 fortement thémé** + composants custom (cf. §9) | Cupertino-only écarté : une app, toutes plateformes. |
| Tests | unit (calculs, golden vs TS), widget tests, **integration_test** sur flows critiques (saisie session, séance live offline), `patrol` si besoin | |
| CI/CD | GitHub Actions : lint + tests + builds ; **distribution** : TestFlight / Play Internal / notarization macOS / MSIX — via **Fastlane** ou **Codemagic** (décision D-R3, §12) | Coolify reste pour API + web. |
| Crash & analytics | **Sentry** (sentry_flutter) ; analytics produit sobre (PostHog self-hosted, opt-in) | Cohérent avec tes autres projets. |

---

## 4. Le devenir de l'existant

| Brique actuelle | Sort | Détail |
|---|---|---|
| API NestJS (`apps/api`) | ✅ **Conservée et renforcée** | Ajouts : spec OpenAPI exhaustif et annoté (source du client Dart), endpoints v3 (§10 du spec v3), auth mobile (§6), WebSocket. |
| PostgreSQL / Drizzle / Redis | ✅ Conservés | Schéma v2 + entités v3 inchangés. |
| `packages/shared` (calculs TS) | ✅ Conservé comme **référence de vérité des tests** | Cf. §5 — il ne meurt pas, il devient l'oracle des golden tests du port Dart. |
| Front web Next.js (POC) | 🔻 **Gelé immédiatement, retiré à terme** | Plus aucune feature dedans. Il reste utilisable en interne pendant la construction de l'app Flutter, puis est démonté quand l'app atteint la parité v2. |
| Repo Next.js (`apps/web`) | ♻️ **Recentré** | Devient : landing, pricing, inscription tenant (création de compte + choix du plan), **portail d'abonnement** (Stripe Customer Portal — géré par Stripe, quasi zéro code), pages légales, docs. Aucune donnée métier, aucune connexion à l'app. |
| Better Auth | ⚠️ À adapter (cf. §6) | |
| CI/CD Coolify | ✅ Conservé pour API + web ; les builds app passent par la chaîne mobile/desktop (§3). |

**Écriture comptable honnête du pivot :** ce qu'on jette réellement, c'est l'UI web du POC (quelques semaines de travail). Ce qu'on garde, c'est tout le reste — backend, schéma, formules, infra, et le cadrage produit v3. C'est maintenant le bon moment, exactement pour la raison que tu donnes.

---

## 5. Où vivent les calculs

C'est LA décision technique la plus importante du pivot, parce que les formules (Nuzzo, régressions, zones, arrondis) sont ton cœur de crédibilité et qu'elles existent aujourd'hui en TypeScript.

**Décision : le serveur est la source de vérité ; un port Dart minimal existe pour l'offline ; des golden tests garantissent l'équivalence bit à bit.**

1. **API = source de vérité.** Tout résultat *persisté* (CalculationResult, zones, charges de programme, LSI) est calculé par l'API. Le moteur TS de `packages/shared` y est déjà — zéro migration de ce côté.
2. **Port Dart minimal** (`app/lib/domain/calculations/`) uniquement pour ce qui doit marcher **offline ou instantanément** : prévisualisation du 1RM pendant la saisie, ajustements RER de la séance live (§7 du spec v3), arrondis matériels. Périmètre volontairement étroit.
3. **Golden tests d'équivalence** : un jeu de vecteurs de test (JSON : entrées → sorties attendues, généré depuis le moteur TS) est exécuté par la CI **des deux côtés**. Toute divergence TS/Dart casse le build. Attention aux pièges classiques du portage : arrondis IEEE, `toFixed` vs `toStringAsFixed` — les vecteurs de test doivent couvrir les bornes (v2 §4.1).
4. **Règle de réconciliation** : quand le réseau revient, le résultat serveur remplace la prévisualisation locale (silencieusement s'ils sont égaux — et ils doivent l'être).

---

## 6. Authentification & multi-rôle

### 6.1 Kiné / admin

- Better Auth reste côté serveur, **complété du plugin bearer/JWT** pour les clients non-web : l'app obtient un access token court + refresh token long, stockés en secure storage. Si l'intégration Better Auth ↔ client mobile s'avère laborieuse au spike (D-R1, §12), repli assumé : module auth NestJS classique (JWT + refresh rotatif) — tu contrôles tout.
- **Appairage inter-appareils par QR** (conservé du v3) : un appareil connecté affiche un QR à durée courte, le nouvel appareil le scanne → session créée sans mot de passe.
- 2FA disponible (déjà prévu v2), obligatoire pour le rôle admin cabinet.

### 6.2 Patient — « il se connecte avec ce que lui donne son kiné »

Le kiné génère un **code d'activation** (8 caractères, affiché en QR + envoyé par SMS/email). Parcours patient :

1. Télécharge **Kenimi** (App Store / Play Store) — ou l'ouvre sur le web de secours.
2. Écran d'accueil : `Je suis praticien` / `J'ai un code patient`.
3. Saisit le code (ou scanne le QR chez le kiné) → consentement RGPD → choisit un **PIN à 4-6 chiffres** (ou biométrie) pour rouvrir l'app.
4. Il est chez lui : vue patient uniquement (séance du jour, progrès, ressenti, messages). Session longue durée liée à l'appareil, révocable par le kiné.

Règles : le code d'activation est à usage unique et expire en 72 h ; un patient peut être actif sur 2 appareils max ; la révocation par le kiné (départ, fin de traitement) déconnecte immédiatement ; les données visibles restent celles du RM-A3 du spec v3 (surface minimale). Le **rôle est porté par le token** — l'app choisit son arbre de navigation (`go_router` guard) à la connexion, et rien du code kiné n'est *accessible* au rôle patient (même si le binaire est commun).

---

## 7. Offline & continuité

Les exigences du spec v3 (§2.4) sont conservées, l'implémentation change de technologie :

| Exigence v3 | Implémentation Flutter |
|---|---|
| Brouillons repreneables (`WorkDraft`) | Table drift locale + sync serveur débouncée ; bannière « Reprendre » à l'ouverture sur tout appareil |
| File d'écriture offline (séance live, sets) | Table `pending_ops` drift : chaque set validé = opération idempotente (`clientGeneratedId`), rejouée par un worker de sync au retour réseau, indicateur d'état visible |
| Temps réel | WebSocket par tenant : invalidations (les providers Riverpod re-fetchent), alertes, logs patients entrants |
| Lecture hors ligne | drift = cache structuré des entités consultées (patients récents, programmes, dernier bilan) — l'app s'ouvre **toujours** avec des données, même sans réseau (supérieur à ce que la PWA aurait permis) |
| Multi-écriture simultanée | Toujours un non-cas (un kiné/un patient/une séance) — last-write-wins + garde applicative, pas de CRDT |

---

## 8. Distribution

| Plateforme | Canal | Points d'attention |
|---|---|---|
| iOS / iPadOS | App Store (compte Apple Developer 99 $/an) | Review : app médicale « pour professionnels » → prévoir compte démo pour la review ; achats du plan **hors app** (le SaaS B2B se vend sur le site — autorisé pour les apps business, pattern reader/B2B) pour éviter les 15-30 % d'Apple. À sécuriser dans les CGV et l'UX (pas de lien d'achat in-app vers le site : afficher « gérez votre abonnement sur kenimi.io »). |
| Android | Play Store | Idem : abonnement souscrit sur le web. |
| macOS | **Hors App Store** : `.dmg` notarisé + auto-update (Sparkle-like : `auto_updater`) | Distribution directe depuis le site = pas de review, updates instantanées. |
| Windows | `.msix` signé, téléchargé depuis le site (+ winget) ; Microsoft Store optionnel plus tard | Certificat de signature de code à acquérir. |
| Web (secours) | `app.kenimi.io`, build Flutter Web (renderer CanvasKit/skwasm), bannière « installez l'app pour une meilleure expérience » | Assumé comme dégradé : filet de sécurité, pas vitrine. |

---

## 9. Design system & exigence premium

Tu pivotes *pour* le premium — le design system est donc un chantier de premier rang, pas un à-côté :

- **Tokens d'abord** (couleurs, typo, espacements, rayons, élévations, motion) dans `ui/tokens.dart`, thème Material 3 entièrement surchargé — l'app ne doit pas « sentir » Material par défaut. Typo propriétaire (une display + une texte), mode sombre dès le début.
- **Adaptations par plateforme** là où ça compte : transitions et scroll physics iOS sur iOS, hover states et raccourcis clavier sur desktop, densités adaptées (touch 48-56px / pointeur plus dense).
- **Micro-interactions** : le timer de repos, la validation d'un set, la jauge LSI, le streak patient — c'est là que « premium » se joue. Budget animation explicite dans chaque story UI.
- **Deux ambiances, un système** : vue kiné = outil pro (dense, calme, précis) ; vue patient = motivationnel (grand, chaleureux, célébration des progrès). Mêmes tokens, deux expressions.
- Golden tests de widgets sur les composants du DS pour verrouiller le rendu.

---

## 10. Plan de migration par phases

Principe : **l'app Flutter doit atteindre la parité v2 le plus vite possible**, puis les modules v3 se construisent directement dedans (ils ne seront jamais développés en web). Pendant toute la migration, le web POC reste utilisable mais gelé.

| Phase | Contenu | Critère de sortie |
|---|---|---|
| **M0 — Spike & fondations** | Formation Dart/Flutter ciblée ; spike 1 : auth Better Auth ↔ app (tranche D-R1) ; spike 2 : build desktop macOS/Windows + une saisie clavier ; spike 3 : chaîne OpenAPI → client Dart ; squelette app (router, Riverpod, thème v0, CI builds 4 plateformes) | Un « walking skeleton » : login réel, une liste de patients lue depuis l'API, buildé sur iOS + Android + macOS + Windows |
| **M1 — Design system** | Tokens, thème, composants noyau (boutons, champs, pavé numérique, cartes, jauges, timer), golden tests | Storybook-like (widgetbook) revu et validé |
| **M2 — Parité v2 (kiné)** | Patients, exercices, session de testing (single + multiple), résultats/zones/charges cibles, progression, export PDF (serveur), multi-tenant/rôles | L'app remplace le web POC pour un usage réel ; web POC retiré |
| **M3 — Offline & continuité** | drift, file d'écriture, WorkDraft, WebSocket, appairage QR | Saisie de session complète sans réseau, reprise inter-appareils démontrée |
| **M4 — Modules cliniques v3** | Module B (LSI/retour au sport) puis Module C (protocoles + générateur + retest) | = phase v3.1 du spec v3 |
| **M5 — Patient** | Vue patient dans l'app (code d'activation, séance du jour, ressenti), adhérence + alertes kiné, rappels SMS/email, Module F | = phase v3.2. **Jalon terrain : 3-5 cabinets pilotes réels ici** |
| **M6 — Temps & lancement** | Module D (bilans IA — édition **sur desktop Flutter**, avantage du choix D3) + Module E (séance live + auto-régulation) ; site web recentré + Stripe portal ; beta fermée → GA | = phases v3.3-3.4 |

Chaque phase se découpe en epics/stories BMAD comme d'habitude (`docs/project-context.md`).

---

## 11. Risques & mitigations

À lire en face — tu as choisi la route la plus ambitieuse, elle a un prix :

| Risque | Réalité | Mitigation |
|---|---|---|
| **Courbe Dart/Flutter** (tu pars de zéro) | C'est le coût principal du choix Flutter vs Expo. Compte plusieurs semaines avant d'être productif, et M2 sera plus lent que tu ne l'imagines | M0 dédié à l'apprentissage sur le vrai projet ; agents IA très bons en Flutter en 2026 ; Dart est proche de TS (typé, async/await) |
| **Perte du partage de types TS** | Plus de `packages/shared` importé par le front | Compensé structurellement par le client OpenAPI généré (§3) + golden tests calculs (§5) — c'est non négociable, c'est le filet |
| **Flutter Desktop moins battle-tested que mobile** | macOS/Windows fonctionnent bien mais quelques plugins sont mobile-first ; multi-fenêtres encore jeune | Spike M0 dédié ; choisir des packages avec support desktop explicite ; fonctionnalités desktop-only (multi-fenêtre) en nice-to-have |
| **Flutter Web moyen** | Assumé dans la décision : c'est un secours, pas une vitrine | Bannière incitant à installer l'app ; pas d'effort de polish web |
| **Effet tunnel** (longtemps sans produit montrable) | Le vrai danger du « on refait tout » | Parité v2 (M2) = première cible courte et non négociable ; le web POC reste utilisable pendant ce temps ; pas de feature v3 avant M2 |
| **Review App Store** | App santé pro + abonnement externe | Positionnement « outil professionnel B2B », compte démo pour la review, pas de CTA d'achat in-app |
| **Toi seul sur 4 plateformes** | Chaque plateforme ajoute du QA | CI qui builde tout à chaque PR ; matrice de test réduite (iPhone + iPad + un Android + macOS ; Windows en best effort jusqu'à la demande) |

---

## 12. Décisions restantes (à trancher en M0)

- **D-R1** — Better Auth + bearer tokens fonctionne-t-il proprement avec l'app ? Sinon : bascule sur module JWT NestJS maison. *(Spike M0.)*
- **D-R2** — Générateur de client OpenAPI retenu (`openapi-generator` dart-dio vs `swagger_dart_code_generator`). *(Spike M0.)*
- **D-R3** — Chaîne de release : Fastlane self-managed vs Codemagic (payant, mais 4 plateformes gérées). 
- **D-R4** — Provider SMS France (rappels patients + codes d'activation).
- **D-R5** — Multi-fenêtres desktop : inclus ou nice-to-have.
- **D-R6** — Nom des cibles : app unique « Kenimi » avec rôle au login (acté) — vérifier que le positionnement store (une fiche qui parle aux deux publics) est bien géré par les captures d'écran et la description par audience.

---

*Document directeur du pivot. Les specs fonctionnelles restent : `specs-kine-saas.md` (v2) et `specs-v3-premium.md` (modules A-F, offres, roadmap fonctionnelle).*
