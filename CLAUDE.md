# La Machine Studio — Guide Claude

Application Angular permettant de composer des chorégraphies servo pour "La Machine" (automate Erlang ESP32-C3) et de flasher son firmware via Web Serial.

---

## Stack technique

| Couche | Techno | Version |
|---|---|---|
| Framework | Angular standalone, lazy routing | 20.x |
| Design | Angular Material M3 + Tailwind CSS | 20.x / 4.x |
| Auth | AWS Cognito (Amplify Gen 2) | — |
| API | AWS AppSync (GraphQL) | — |
| Storage | AWS S3 (`images/`, `sounds/`) | — |
| Database | DynamoDB (via Amplify) | — |
| Audio | Web Audio API + lame.js (`@breezystack/lamejs`) | — |
| Flash | Web Serial API (Chrome/Edge uniquement) | — |

---

## Architecture des fichiers

```
src/app/
  app.ts / app.html / app.scss      ← racine, wrapping Amplify authenticator
  app.config.ts                     ← config Angular (provideRouter, provideHttpClient…)
  app.routes.ts                     ← lazy: /library, /editor, /flash
  shell/nav/                        ← sidebar 216px fixe
  features/
    editor/
      editor/editor.ts              ← composant principal, Canvas 2D, lecture audio
      editor/editor.html            ← template (~413 lignes)
      editor/editor.scss            ← styles composant
      models/choreography.model.ts  ← ServoPoint, Choreography, ChoreographyTheme
      services/choreography.service.ts
      utils/erlang-parser.ts        ← parse format Erlang de la_machine
    library/
      library/library.ts
      library/models/image-theme.ts ← ImageTheme, Sound
      services/library.service.ts
    flash/
      flash/flash.ts                ← Web Serial, simulation flash
amplify/
  backend.ts / auth/ / data/ / storage/
scripts/seed-library.ts             ← npm run seed (tsx, sandbox)
scripts/seed-prod.ts                ← npm run seed-prod (tsx, production)
src/styles.scss                     ← design system global
```

---

## Design System

### Hiérarchie chrome → surfaces

- Page chrome (éditeur) : `#EAE6DC` — gris crème foncé
- Fond page général (`--bg-base`) : `#F7F3EB` — crème chaud
- Cartes / canvas (`--bg-card`, `--canvas-bg`) : `#FFFFFF` — blanc pur

Règle : les surfaces doivent être **plus claires** que leur chrome. Ne jamais mettre canvas et page au même ton.

### Variables CSS (`:root` dans `src/styles.scss`)

```scss
// Surfaces
--bg-base:    #F7F3EB;
--bg-sidebar: #FFFFFF;
--bg-card:    #FFFFFF;
--bg-raised:  #F5F2EC;
--bg-input:   #F7F3EB;
--canvas-bg:  #FFFFFF;

// Texte
--tx-1: #120F0A;   // 17:1 sur crème — titres
--tx-2: #4A3D2E;   // 9.5:1 — corps
--tx-3: #5C4E3C;   // 7.0:1 sur blanc — labels WCAG AA ✓
--tx-4: #C0B4A0;   // décoratif uniquement, jamais du texte lisible

// Accent jaune
--yellow:    #FAB900;   // FOND uniquement
--yellow-lt: #FFC830;
--yellow-dk: #7A5200;   // TEXTE accentué (6.9:1 sur blanc) WCAG AA ✓
--orange:    #FAB900;   // alias rétrocompat
--orange-lt: #FFC830;
--orange-dk: #7A5200;

// Autres
--red:     #C42000;
--red-lt:  #E03018;
--green:   #157A3A;
--green-lt:#1FAD52;

// Border radius
--radius-sm: 6px;
--radius-md: 12px;
--radius-lg: 20px;   // cartes standard
--radius-xl: 9999px; // pilule

// Borders
--bd-faint:   1px solid rgba(0,0,0,0.07);
--bd-subtle:  1px solid rgba(0,0,0,0.11);
--bd-default: 1px solid rgba(0,0,0,0.16);
--bd-orange:  1px solid rgba(250,185,0,0.4);
--bd-red:     1px solid rgba(196,32,0,0.25);

// Shadows
--sh-xs: 0 1px 4px rgba(0,0,0,0.08);
--sh-sm: 0 2px 10px rgba(0,0,0,0.10), 0 0 0 1px rgba(0,0,0,0.06);
--sh-md: 0 4px 20px rgba(0,0,0,0.13), 0 0 0 1px rgba(0,0,0,0.07);
--sh-lg: 0 8px 36px rgba(0,0,0,0.16), 0 0 0 1px rgba(0,0,0,0.07);
--glow-orange: 0 0 24px rgba(250,185,0,0.18);
--glow-red:    0 0 20px rgba(196,32,0,0.10);
```

### Typographie

- Sans-serif : `Instrument Sans`, Inter, Helvetica Neue (déclarée dans `@theme`)
- Monospace : `Roboto Mono`, Courier New (canvas, métadonnées, code Erlang)
- Base : 14px, line-height 1.5

### Classes utilitaires globales (dans `src/styles.scss`)

- `.app-shell` / `.app-main` — shell flex 100vh
- `.page-title` / `.page-subtitle` / `.section-label`
- `.card-surface` — bg blanc, border subtle, radius-lg, sh-sm, hover jaune
- `.card-surface--red` — variant danger
- `.icon-avatar`, `.icon-avatar--orange`, `.icon-avatar--red`
- `.tag`, `.tag--system`, `.tag--user`
- `.sound-row`, `.sound-row--user`
- `.state-card--success/error/warning`
- `.checklist`, `.check-item`
- `.empty-state`
- `.btn-danger`
- `.divider`

---

## Règles strictes — à ne jamais violer

### Couleurs

1. **`#FAB900` (`--yellow`) = fond uniquement.** Jamais en couleur de texte. Sur fond jaune, le texte est toujours `#120F0A`.
2. **Texte accentué = `--yellow-dk` (`#7A5200`).** Ratio 6.9:1 sur blanc — WCAG AA.
3. **`--tx-4` (`#C0B4A0`) = décoratif uniquement.** Jamais pour du texte lisible.
4. **Pas d'orange.** L'accent de La Machine est jaune (`#FAB900`). Toute référence `orange` dans les noms de variables est un alias rétrocompat → même valeur jaune.
5. **Pas de couleurs hardcodées** sauf rgba/opacity. Toujours utiliser les tokens CSS.
6. **Canvas = light mode.** Toutes les couleurs canvas sont `rgba(0,0,0,...)`, jamais `rgba(255,255,255,...)`. Les tracés waveform sont ambrés (`rgba(160,95,0,...)`, `rgba(185,115,0,...)`).

### WCAG AA minimum (obligatoire)

- Texte normal (< 18px non-gras) : 4.5:1
- Texte grand (≥ 18px ou ≥ 14px gras) : 3:1
- `--tx-3` doit rester ≥ 7:1 sur blanc → ne pas l'éclaircir au-delà de `#5C4E3C`

### CSS — pièges de spécificité

**Problème `.card-surface` vs `.timeline-wrap` :**
`.card-surface` est global (spécificité 0,1,0) mais les styles composant Angular reçoivent un attribut `[_ngcontent-xxx]`, soit 0,2,0 — ils gagnent.
**Solution définitive :** `.timeline-wrap` n'a **pas** la classe `.card-surface` dans le HTML. Ses styles de carte (background, border, border-radius, shadow) sont définis directement dans `.timeline-wrap` dans `editor.scss`.

**Règle générale :** pour tout élément canvas ou data viz dont le border-radius doit différer de `--radius-lg`, ne pas utiliser `.card-surface`. Styler directement.

### Tailwind v4 — `@theme` vs `:root`

Les variables déclarées dans `@theme {}` ne sont **pas** automatiquement exposées comme variables CSS dans les composants SCSS. Elles sont uniquement disponibles via les utilitaires Tailwind (`rounded-sm`, etc.).

**Double déclaration obligatoire :** toute variable utilisée dans un composant SCSS via `var(--...)` doit être déclarée **aussi** dans `:root {}`.

Exemple dans `src/styles.scss` :
```scss
@theme { --radius-sm: 6px; }   // pour Tailwind
:root  { --radius-sm: 6px; }   // pour les composants SCSS
```

---

## Angular — Conventions

### Signaux (Angular 20, zoneless)

- Toujours `signal()`, `computed()`, `effect()` — pas de `BehaviorSubject` ni `Observable` pour l'état local.
- `effect()` dans le `constructor()`, jamais dans `ngOnInit`.
- Signaux internes privés (`_selectedThemeId`) exposés en readonly via `.asReadonly()`.
- `computed()` pour toute dérivation : `choreos`, `current`, `selectedPoint`, `erlangPreview`, etc.

### Composants

- Standalone (pas de `NgModule`).
- Lazy loading via `loadComponent` dans `app.routes.ts`.
- `ViewEncapsulation.Emulated` (défaut) — ne pas changer.
- `@ViewChild` : toujours avec `!` (assertion non-null), vérifier `?.nativeElement` avant usage.

### Services

- `inject()` dans le corps de la classe, pas de constructeur injection.
- Les services font leurs propres appels AppSync. Fallback mock si DynamoDB indisponible.

---

## Canvas Timeline — Conventions

### Constantes (dans `editor.ts`)

```typescript
const RULER_H   = 28;   // règle temporelle
const AUDIO_H   = 52;   // piste audio / waveform
const SERVO_H   = 200;  // zone servo (0-100%)
const SERVO_PAD = 8;    // extension bas — pY(0) circles ne touchent pas le bord
const LEFT_PAD  = 6;    // offset gauche — tX(0) circles ne touchent pas le bord gauche
export const CANVAS_H = 288; // = RULER_H + AUDIO_H + SERVO_H + SERVO_PAD

const DOOR_PCT = 15;    // ligne pointillée "trappe"
const BTN_PCT  = 85;    // ligne pointillée "contact bouton"
const DRAG_R   = 10;    // rayon hit-test drag
```

**Ne pas modifier SERVO_PAD via la formule pY** (compression de l'axe servo = résultat pire). Étendre `CANVAS_H` si besoin.

### Système de coordonnées

```typescript
const tX = (ms: number) => LEFT_PAD + ms / vd * (cssW - LEFT_PAD);
const pY = (pos: number) => RULER_H + AUDIO_H + SERVO_H - (pos / 100 * SERVO_H);
```

- `tX(0)` = 6px (pas 0 — évite le clipping des cercles sur le bord gauche)
- `pY(0)` = 280px, CANVAS_H = 288px → 8px de marge en bas
- `tX` et `pY` calculés en CSS pixels, le canvas est mis à l'échelle `devicePixelRatio`

### devicePixelRatio

```typescript
const dpr  = window.devicePixelRatio || 1;
const cssW = canvas.clientWidth;
const physW = Math.round(cssW * dpr), physH = Math.round(CANVAS_H * dpr);
if (canvas.width !== physW || canvas.height !== physH) { canvas.width = physW; canvas.height = physH; }
ctx.save(); ctx.scale(dpr, dpr);
// toute la logique de dessin en CSS pixels
ctx.restore();
```

### ResizeObserver — init lazy obligatoire

Le canvas peut ne pas être dans le DOM à `ngAfterViewInit` si `current()` est null (pas de chorégraphie sélectionnée). Init dans `drawCanvas()` lui-même :

```typescript
private resizeObserver: ResizeObserver | null = null;

private drawCanvas(): void {
  const canvas = this.canvasRef?.nativeElement;
  if (!canvas) return;
  if (!this.resizeObserver) {
    this.resizeObserver = new ResizeObserver(() =>
      requestAnimationFrame(() => this.drawCanvas())
    );
    this.resizeObserver.observe(canvas);
  }
  // …
}

ngOnDestroy(): void { this.resizeObserver?.disconnect(); }
```

### Couleurs canvas (light mode)

| Élément | Couleur |
|---|---|
| Ruler bg | `rgba(0,0,0,0.04)` |
| Ruler tick major | `rgba(0,0,0,0.30)` |
| Ruler label | `rgba(0,0,0,0.45)` |
| Waveform fond | `rgba(185,115,0,0.18→0.02)` gradient |
| Waveform trace | `rgba(160,95,0,0.65)` |
| Servo path | `rgba(170,100,0,0.55)` |
| Servo point normal | fill `rgba(185,115,0,0.85)`, stroke `rgba(185,115,0,0.45)` |
| Servo point sélectionné | fill `#C88000`, stroke `#7A5200` |
| Ligne trappe (15%) | `rgba(185,115,0,0.35)` pointillés |
| Ligne bouton (85%) | `rgba(180,40,0,0.35)` pointillés |
| Cursor lecture | `#C42000` (playing), `rgba(0,0,0,0.40)` (stopped) |

### Label "0ms" dans la règle

`textAlign:'center'` à `x=0` coupe la moitié du label. Traitement spécial :
```typescript
if (ms === 0) {
  ctx.textAlign = 'left';
  ctx.fillText('0ms', 4, RULER_H - 12);
  ctx.textAlign = 'center';
}
```

### Chemin servo — départ

```typescript
if (i === 0) { ctx.moveTo(tX(0), pY(0)); ctx.lineTo(sx, pY(prevPos)); }
```
Toujours `tX(0)` (pas `0`).

---

## Règles métier firmware

1. **MP3 obligatoirement mono 44.1kHz.** L'éditeur détecte le stéréo et propose la conversion (OfflineAudioContext 1 canal 44100Hz → lame.js MP3 128kbps).
1b. **Volume intégré au MP3, crête à 80 %.** Tout import (éditeur ☁ et Library) passe par `processSound()` (`src/app/services/sound-processing.ts`) : mono 44,1 kHz + gain linéaire constant pour amener la crête à `TARGET_PEAK = 0.8` (90-100 % jugé trop fort depuis la boîte). Dans l'éditeur, le slider volume règle la crête visée (10-100 %, 80 % par défaut, aperçu via `audioEl.volume`, plafonné à 1) ; « Appliquer » ré-encode le son et **écrase** `sounds/<mp3File>` dans S3 (partagé par toutes les chorégraphies qui l'utilisent → confirmation). Rebuild nécessaire pour la machine.
2. **Sons système (`isSystem: true`) toujours présents** dans toute image firmware. Ils ne sont pas sélectionnables dans l'éditeur de chorégraphies.
3. **Image originale Paul Guyot** toujours disponible dans la bibliothèque (`isOriginal: true`).
4. **Fin de scénario obligatoire** — toujours ajoutée à l'export Erlang, non éditable :
   `{servo, 100}, {wait, 300}, {servo, 0, 1500}`
5. **Chemin S3 sons perso** : `sounds/personal/<nom>.mp3`
6. **Flash uniquement Chrome/Edge** (Web Serial API non disponible Firefox/Safari).

---

## Build d'image firmware — Pipeline complet

Un thème de chorégraphies = une image firmware. Le build est obligatoirement côté serveur (Erlang compilé, pas de lecture JSON au runtime).

### Flux de bout en bout

```
Studio Angular (Library)
  → BuildService.triggerBuild()
  → AppSync mutation triggerBuild
Lambda triggerBuild (Amplify Function)
  → crée BuildJob { status: 'queued' } dans DynamoDB
  → POST https://api.github.com/repos/tivui/la-machine-titi/actions/workflows/build-custom.yaml/dispatches
      ref: custom/mes_sons
      inputs: { theme_id, theme_name, choreographies_b64, build_job_id }
GitHub Actions (tivui/la-machine-titi, branche custom/mes_sons)
  → Mark build as running → UpdateBuildJob { status: 'running' }
  → Generate choreographies.json : merge custom choreos sur original via jq (préserve system + meuh)
  → aws s3 sync s3://bucket/sounds/ sounds/
  → rebar3 compile (build_assets.escript → sounds.bin + HRL)
  → rebar3 atomvm packbeam -p -e atomvmlib.avm → la_machine.avm
  → aws s3 cp firmware-base/* (bootloader.bin, atomvm-esp32.bin, partitions.bin, mkimage.erl)
  → escript mkimage.erl → la_machine.img
  → aws s3 cp image/la_machine.img → s3://bucket/images/{themeId}/la_machine.img
  → UpdateBuildJob { status: 'success', imageS3Key }
  → CreateImageTheme { name, s3Key, choreographyThemeId, buildDate, sizeKb }
Studio Angular (polling BuildService toutes les 30s)
  → détecte status: 'success' → recharge LibraryService.images()
  → bouton Flash activé sur la carte du thème
Page Flash (/flash?imageId=...)
  → getUrl S3 → fetch .img → ESPLoader.writeFlash(offset 0) via Web Serial
```

### Secrets requis

**Amplify SSM Parameter Store** (configurés via `npx amplify sandbox secret set`) :
| Clé | Usage |
|---|---|
| `GITHUB_TOKEN` | PAT GitHub avec scopes `repo` + `workflow` |
| `AMPLIFY_API_KEY` | clé API AppSync publicApiKey |

**GitHub Secrets** (Settings → Secrets → Actions de `tivui/la-machine-titi`) :
| Clé | Valeur |
|---|---|
| `AMPLIFY_API_ENDPOINT` | URL GraphQL AppSync (dans amplify_outputs.json) |
| `AMPLIFY_API_KEY` | clé API AppSync |
| `AWS_ACCESS_KEY_ID` | credentials IAM (dans ~/.aws/credentials) |
| `AWS_SECRET_ACCESS_KEY` | credentials IAM |
| `AWS_REGION` | `eu-west-3` |
| `S3_BUCKET` | nom du bucket Amplify Storage |

### VM artifacts dans S3 (one-time setup)

Ces fichiers ne changent pas entre builds custom. Ils sont générés par le job `build_vm` de `build.yaml` (run manuel sur `tivui/la-machine-titi`) et uploadés une fois dans S3 :

```
s3://bucket/firmware-base/bootloader.bin
s3://bucket/firmware-base/atomvm-esp32.bin
s3://bucket/firmware-base/partitions.bin
s3://bucket/firmware-base/mkimage.erl
```

Si AtomVM est mis à jour dans le firmware, relancer `build.yaml` manuellement et re-uploader ces 4 fichiers.

### Merge des chorégraphies (règle critique)

Le workflow **merge** les choreos custom sur les 170+ originaux, il ne les remplace pas :
```bash
jq -s '.[0] * .[1]' choreographies.json custom_choreos.json > merged.json
```
`.[0]` = original (system_welcome, system_batterylow, meuh_03676…), `.[1]` = custom → les clés custom écrasent/ajoutent. Sans ce merge, les sons système et meuh seraient absents du firmware.

### Fichiers clés du pipeline

| Fichier | Rôle |
|---|---|
| `amplify/functions/trigger-build/handler.ts` | Lambda AppSync resolver — crée BuildJob + dispatch GitHub |
| `amplify/functions/trigger-build/resource.ts` | Déclaration Amplify (`resourceGroupName: 'data'` obligatoire) |
| `amplify/backend.ts` | Injection env vars via `cfnResources` |
| `src/app/features/library/services/build.service.ts` | Polling BuildJob, trigger, reload images on success |
| `tivui/la-machine-titi/.github/workflows/build-custom.yaml` | Workflow GitHub Actions (sur `main` ET `custom/mes_sons`) |

### Amplify Lambda — Injection des variables d'environnement

Amplify Gen 2 n'injecte pas `AMPLIFY_DATA_GRAPHQL_ENDPOINT` automatiquement via les interfaces TypeScript (`IFunction`, `IGraphqlApi` n'exposent pas `addEnvironment` / `graphqlUrl`). Solution via le CDK escape hatch `cfnResources` dans `backend.ts` :

```typescript
backend.triggerBuild.resources.cfnResources.cfnFunction.addPropertyOverride(
  'Environment.Variables.AMPLIFY_DATA_GRAPHQL_ENDPOINT',
  backend.data.resources.cfnResources.cfnGraphqlApi.attrGraphQlUrl,
);
```

### Dépendance circulaire CloudFormation

La Lambda référence AppSync (pour `attrGraphQlUrl`) → risque de dépendance circulaire entre les stacks. Solution : `resourceGroupName: 'data'` dans `defineFunction` place la Lambda dans le **même stack** que AppSync, éliminant la dépendance inter-stacks.

```typescript
export const triggerBuild = defineFunction({
  name: 'triggerBuild',
  entry: './handler.ts',
  resourceGroupName: 'data',   // même stack que data — obligatoire
  environment: { GITHUB_TOKEN: secret('GITHUB_TOKEN'), AMPLIFY_API_KEY: secret('AMPLIFY_API_KEY') },
  timeoutSeconds: 30,
});
```

### workflow_dispatch — règle GitHub

**Le fichier workflow doit être sur la branche par défaut (`main`)** pour être triggerable via l'API, même si l'exécution se fait sur une autre branche (`ref: custom/mes_sons`). Si `build-custom.yaml` n'est que sur `custom/mes_sons`, l'API retourne 404.

`build-custom.yaml` doit donc être committé sur **les deux branches** : `main` (pour la découverte API) et `custom/mes_sons` (pour l'exécution avec les sons perso).

---

## Schéma de données (Amplify / DynamoDB)

### ImageTheme
```
id, name, description, buildDate, s3Key, isOriginal, sizeKb, choreographyThemeId (FK nullable)
→ hasMany Sound
```
`choreographyThemeId` lie l'image au thème source. `null` pour l'image originale Paul Guyot.

### Sound
```
id, imageThemeId (FK), name, filename, isSystem, durationSec
filename = "personal/xxx.mp3" | "meuh/xxx.mp3" | "_other/xxx.mp3"
```

### ChoreographyTheme
```
id, name, description, emoji, isBuiltIn
→ hasMany ChoreographyRecord
```

### ChoreographyRecord
```
id, themeId (FK), name, description, mp3File, mp3DurationMs, volume (0-100, null=100), servoPointsJson
servoPointsJson = JSON.stringify(ServoPoint[])
```

### ServoPoint (modèle local, stocké en JSON)
```typescript
{ id: string; timeMs: number; position: number; durationMs: number; }
// position: 0-100%, durationMs: 0 = instantané
```

### BuildJob
```
id, themeId (FK ChoreographyTheme), themeName, status, workflowRunId, startedAt, completedAt, errorMessage, imageS3Key
status: 'queued' | 'running' | 'success' | 'failed'
```
Créé par la Lambda, mis à jour par GitHub Actions via AppSync publicApiKey.

### Auth
- Mode défaut : `userPool` (Cognito email + password)
- Script seed : `publicApiKey` (clé API 365 jours)

---

## Export Erlang

Format généré par `toErlang()` dans `src/app/features/editor/utils/erlang-generator.ts` :
```
{mp3, <<"personal/son.mp3">>}, {wait, 115}, {servo, 19}, {wait, 200}, {servo, 0, 300}, {wait, sound}, {servo, 100}, {wait, 300}, {servo, 0, 1500}
```

- **Jamais de `{volume, V}`** : le firmware n'a pas de clause pour ce token dans `la_machine_player:play_next/1` → le lecteur reste bloqué (`gen_server:call(..., infinity)`). Le champ `volume` des chorégraphies est obsolète et n'est plus exporté.
- `{wait, sound}` = attendre fin du son (toujours ajouté si mp3File présent)
- `{servo, pos}` = instantané, `{servo, pos, durMs}` = transition lente
- La séquence de fin est **toujours** les 3 derniers tokens

---

## Composant `.timeline-wrap` — détail CSS critique

```scss
// editor.scss — PAS de classe .card-surface dans le HTML
.timeline-wrap {
  position: relative; overflow: hidden; padding: 0; cursor: crosshair;
  background: var(--bg-card);
  border: 1px solid rgba(0,0,0,0.11);
  border-radius: var(--radius-sm); // 6px — data viz, pas 20px comme les cartes
  box-shadow: var(--sh-sm);
  transition: box-shadow 0.18s ease, border-color 0.18s ease;
  &:hover {
    border-color: rgba(250,185,0,0.45);
    box-shadow: var(--sh-md), 0 0 0 3px rgba(250,185,0,0.08);
  }
}

.timeline-canvas {
  display: block; width: 100%; height: 288px;
  image-rendering: crisp-edges;
  background: var(--canvas-bg);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
}
```

---

## Boutons Material — overrides importants

### Centrage d'icône — règle universelle

**Tout `mat-icon-button` avec `width`/`height` fixe DOIT avoir** :
```scss
display: inline-flex !important;
align-items: center !important;
justify-content: center !important;
```
`line-height: Npx` ne centre pas les icônes dans Material 3 — **interdit**. `margin-left` sur l'icône — **interdit**.

S'applique à tous les petits boutons icône à taille fixe : `.theme-img-btn`, `.new-theme-btn`, `.new-choreo-inline-btn`, `.logout-btn`, `.build-gh-btn`, etc.

**Play button** — exemple complet :
```scss
.play-btn {
  color: var(--green) !important;
  background: rgba(34,197,94,0.08) !important;
  border: 1px solid rgba(34,197,94,0.18) !important;
  border-radius: var(--radius-md) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}
```

**Aperçu machine body** — JAUNE, pas orange :
```scss
.machine-body { background: linear-gradient(145deg, var(--yellow-lt), var(--yellow)); }
```

---

## Images de thème (✅ implémenté)

Chaque `ChoreographyTheme` peut avoir une photo de couverture à la place de son emoji.

### Flux upload (Éditeur)

```
Bouton add_photo_alternate (sidebar thème)
  → triggerThemeImageUpload() → themeImageRef.nativeElement.click()
  → onThemeImageSelected() :
      resizeImage(file, 512)           // Canvas 2D → JPEG blob ≤ 512×512
      uploadData({ path: 'themes/{themeId}/cover.jpg', data: blob })
      getUrl({ path }) → selectedThemeImageUrl.set(url)   // preview immédiat
      svc.updateThemeImage(themeId, s3Key)                 // persist DynamoDB
```

Signaux concernés :
- `uploadingThemeImage = signal(false)` — spinner bouton
- `selectedThemeImageUrl = signal<string | null>(null)` — preview sidebar

### Affichage (Library)

```typescript
themeImageUrls = signal<Map<string, string>>(new Map());
// effect() → loadThemeImageUrls() → getUrl() pour chaque thème avec imageS3Key
```

Template : `@if (themeImageUrls().get(theme.id); as imgUrl)` → `<img>`, sinon emoji.

### Règles

- Chemin S3 fixe : `themes/{themeId}/cover.jpg`
- Resize obligatoire côté client avant upload (max 512×512, format JPEG)
- Désactivé pour les thèmes `isBuiltIn: true`
- Fallback emoji toujours présent si pas d'image

---

## Auto-save

Toute modification de chorégraphie passe par `patchCurrent()` :
1. Sync local immédiat via `svc.updateLocal()` (signal mis à jour, canvas redessine)
2. Remote save débounced 800ms via `svc.saveRemote()`

---

## Éditeur — liste des chorégraphies (sidebar)

- `choreos` (computed dans `editor.ts`) est **trié en tri naturel** (`localeCompare(..., 'fr', { numeric: true })`) : `card_02` avant `card_10`. L'ordre est purement visuel : l'index firmware vient des noms, pas de l'ordre d'affichage.
- `.editor-sidebar` est `sticky` avec `max-height: calc(100vh - 4rem)`, et `.choreo-list` a `flex: 1; min-height: 0; overflow-y: auto` : la liste défile **dans** la sidebar, l'éditeur reste visible à droite même avec 90+ chorégraphies. Ne pas retirer le `max-height` (sinon la sidebar dépasse la fenêtre et l'éditeur remonte hors de vue).

---

## Raccourcis clavier (éditeur)

| Touche | Action |
|---|---|
| `Espace` | Lecture / Stop |
| `Backspace` / `Delete` | Supprimer la sélection (1 ou N points) |
| `Ctrl+D` | Dupliquer les points sélectionnés (+200ms) |
| `Échap` | Désélectionner tout |
| Clic zone servo | Ajouter un point |
| `Shift`+clic sur point | Ajouter / retirer de la sélection |
| `Shift`+drag zone vide | Rectangle de sélection |
| Drag point sélectionné | Déplacer tout le bloc (écarts relatifs préservés) |
| Clic zone ruler/audio | Scrub (seek) |

### Multi-sélection — état interne

```typescript
selectedPointIds = signal<Set<string>>(new Set());  // remplace selectedPointId scalaire
selectedPoints   = computed(...)  // ServoPoint[] filtrés
selectedPoint    = computed(...)  // non-null seulement si exactement 1 sélectionné (panel détail)
clearSelection() // méthode exposée — new Set() interdit dans les templates Angular
```

Le drag multi-bloc utilise `dragOrigins: Map<string, {timeMs, position}>` pour stocker les positions de départ de tous les points sélectionnés. Le delta (dx, dy) est appliqué uniformément à chacun.

---

## Material M3 — tokens overrides (dans `styles.scss`)

```scss
--mat-sys-primary:           #FAB900;
--mat-sys-on-primary:        #120F0A;
--mat-sys-primary-container: #FFC830;
--mat-sys-secondary:         #C42000;
--mat-sys-on-secondary:      #FFFFFF;
--mat-sys-surface:           #FFFFFF;
--mat-sys-surface-container: #F7F3EB;
--mat-sys-on-surface:        #120F0A;
--mat-sys-background:        #F7F3EB;
```

Palette de base : `mat.$orange-palette` (la plus proche du jaune La Machine).

---

## Pièges connus

| Piège | Cause | Solution |
|---|---|---|
| Variable CSS absente dans composant | Déclarée dans `@theme` seulement | Ajouter aussi dans `:root` |
| `border-radius: 20px` sur timeline | `.card-surface` gagne en spécificité | Ne pas mettre `.card-surface` sur `.timeline-wrap` |
| Canvas ne se redimensionne pas | ResizeObserver initialisé avant que le canvas existe | Init lazy dans `drawCanvas()` |
| Cercles coupés à gauche | `tX(0) = 0`, cercle de r=6 dépasse | `LEFT_PAD = 6` dans la formule `tX` |
| Label "0ms" coupé | `textAlign:'center'` à x=0 | `textAlign:'left'` à x=4 pour ms===0 |
| Compression axe servo | Absorber SERVO_PAD dans la formule `pY` | Étendre `CANVAS_H` de SERVO_PAD (ne pas modifier `pY`) |
| Icône non centrée dans `mat-icon-button` | `line-height: Npx` ou `margin-left` sur l'icône | `display:inline-flex; align-items:center; justify-content:center` sur **tout** bouton avec `width`/`height` fixe |
| Texte jaune illisible | `#FAB900` = 1.6:1 sur fond clair | Texte accentué = `--yellow-dk` (#7A5200) |
| `--tx-3` WCAG fail | Valeur trop claire (ex: #8A7968 = 3.78:1) | Garder à `#5C4E3C` (7:1) |
| `workflow_dispatch` retourne 404 | Workflow pas sur la branche `main` | Committer `build-custom.yaml` sur `main` (ET `custom/mes_sons`) |
| `addEnvironment` TypeScript error | `IFunction` / `IGraphqlApi` = interfaces CDK sans ces méthodes | Utiliser `cfnResources.cfnFunction.addPropertyOverride()` |
| `CloudformationStackCircularDependencyError` | Lambda dans son propre stack référence AppSync stack | `resourceGroupName: 'data'` dans `defineFunction` |
| BuildJob bloqué à `queued` | GitHub Actions a échoué avant de pouvoir updater le statut | Mutation AppSync manuelle : `updateBuildJob(input: {id, status: "failed"})` |
| Flash button absent après build success | Library ne se recharge pas automatiquement | BuildService.startPolling() appelle `libraryService.reload()` quand un job passe à `success` |
| Firmware sans sons système | `choreographies.json` remplacé et non mergé | `jq -s '.[0] * .[1]'` original + custom dans le workflow |
| Firmware avec choreos d'un autre thème | Des choreos custom (ex: PSG) committées dans `choreographies.json` sur `custom/mes_sons` polluent tous les builds suivants | Supprimer les clés custom de `choreographies.json` (seuls les scénarios originaux Paul Guyot doivent y rester) |
| `curl -sf` exit code 22 dans le workflow | UUID sans guillemets dans une query GraphQL inline (`eq:\($tid)` → token invalide → HTTP 400) | Utiliser des variables GraphQL : `'{query:"query L($tid:ID){...eq:$tid...}", variables:{tid:$tid}}'` |
| Script shell échoue avec `Syntax error: redirection unexpected` | Container `erlang:28` exécute les scripts avec `/bin/sh` (dash), qui ne supporte pas `<<<` | Ajouter `defaults: run: shell: bash` au niveau du job |
| Son absent du firmware buildé | `mp3File` vide dans la chorégraphie — `toErlang()` n'émet pas `{mp3,...}` | Le bouton ☁ upload-btn pulse en rouge et une bannière d'avertissement s'affiche si `localMp3Name` est renseigné mais `mp3File` vide |

---

## Nommage des chorégraphies — règle firmware critique

Le firmware (`la_machine`, `build_assets.escript`) classe chaque scénario par **type déduit du nom** : `joy_02` → type `joy`, `meuh_03676` → type `meuh`. Le studio exporte la chorégraphie sous son **nom exact** (`toChoreoJson` : clé = `name`).

- **Appui bouton** → tirage au hasard parmi les scénarios de type **`joy`** (`play_random_scenario_with_hit(joy, …)`). `meuh` = déclenchement meuh, `hits` = coups après un scénario.
- Une chorégraphie nommée « Chien » (sans suffixe `_NN` ni type connu) forme son propre type et **n'est jamais jouée** par le bouton.
- Pour qu'un son soit joué par le bouton : le nommer `joy_NN` (ex. `joy_01`).
- Le workflow **merge** les choreos du thème sur le `choreographies.json` de `custom/mes_sons`, qui est une base **minimale** (~174 entrées : `calling` 18, `hits` 150, `meuh` 1, `system_*`, **aucun `joy`**). Les ~575 scénarios complets (70 `joy`, `calm`, `tired`, `upset`…) ne sont que sur `main` du firmware. Donc sur `custom/mes_sons`, seuls les `joy_NN` du thème sont tirés par le bouton.
- Conséquence : `rebar3 eunit` échoue sur `custom/mes_sons` (`count(joy) > 0` faux) depuis le retrait de `joy_01`/`joy_02` (commit `c4dab54`).
- Ne pas committer de `joy_01`/`joy_02` custom dans `choreographies.json` de `custom/mes_sons` (ils polluent tous les builds).

---

## Jeu de cartes « La Machine à cris » (cadeau Noah, Noël 2026)

Mode de jeu du firmware : la machine joue le cri d'un animal à chaque appui bouton, sans jamais répéter dans une série. Correspondance complète carte ↔ animal : `CARTES_ANIMAUX.md`.

### Côté studio (prod)
- Seed : `npx tsx scripts/seed-card-game.ts` (simulation) puis `--apply` (écrit dans le backend de `scripts/amplify_outputs.json`, **prod**). Idempotent. Données : `scripts/data/animaux-cris.ts`.
- 4 thèmes emboîtés : « Animaux · Petite Souris » 🐭 (12 cartes, ferme), « Animaux · P'tit Lapin » 🐰 (36), « Animaux · Renard Futé » 🦊 (72), « Animaux · Hibou Savant » 🦉 (92). Le seed met aussi à jour les descriptions (n° de niveau) des thèmes existants. Chaque thème contient `card_01…card_N`, `card_intro_01`, `card_bravo_01` (sans son ni mouvement : à alimenter dans l'éditeur).
- **Ne jamais renommer** : format `card_NN` sur 2 chiffres (le firmware prend l'index = rang alphabétique ; `card_9` décalerait tous les sons). Numéro identique dans les 4 niveaux. MP3 mono 44,1 kHz.
- Un thème = une image : construire (Build) le niveau voulu depuis la Library. Les MP3 sont partagés entre niveaux (même `card_NN`) mais à importer dans chaque thème.
- Le build prod exige : secrets GitHub de l'environnement `production` renseignés (`AMPLIFY_API_ENDPOINT`, `AMPLIFY_API_KEY`, `S3_BUCKET`, sans espace ni retour à la ligne) et `firmware-base/` (4 fichiers) présent dans le bucket **prod** (copié depuis le sandbox le 2026-12-06).
- La Lambda `triggerBuild` reçoit `GITHUB_ENV_NAME` (`production`/`sandbox`) au déploiement via `amplify/backend.ts` : `AWS_BRANCH` n'existe pas dans la Lambda à l'exécution. Une Lambda `triggerBuild` existe aussi en sandbox.

### Côté firmware (`la_machine`, branche `custom/mes_sons`, aussi `feature/card-game`)
- Mode jeu activé automatiquement si l'image contient au moins un scénario de type `card` (`la_machine:card_game_enabled/0`). Images classiques inchangées.
- `la_machine_cards.erl` : bitmap 128 bits des cartes jouées, tirage sans remise (`pick_unplayed/3`).
- `la_machine_state.erl` : champs `series_done` + `cards_played` (16 octets) sérialisés en RTC slow memory (seule persistance, perdue si coupure totale d'alimentation).
- Comportement : bouton → carte aléatoire non jouée (`play_card`) ; appui suivant la dernière carte → voix `card_bravo_01` ; geste « meuh » → relit `card_intro_01` et remet la série à zéro ; **coucher la boîte sur le côté (≈1-3 s) puis la redresser → rejoue la dernière carte** (état accéléromètre `replaced` ; soulever bien droit ne réveille pas la boîte, INT1 ne détecte que l'inclinaison ; variante « inclinaison rapide » sur la branche locale `feature/card-quick-tilt`, non testée) (« Répète ! », champ `last_card` du state RTC, sans tirer de nouvelle carte ; seulement **pendant une partie** : carte tirée il y a moins de 10 min (`CARD_REPLAY_WINDOW_S`) et « bravo » pas encore joué ; sinon la boîte reste muette quand on la bouge ; effacé par meuh) ; aucun déclenchement autonome (pas de timer/poke) ; batterie faible et mode voyage inchangés.
- Types de scénarios ajoutés : `card`, `card_intro`, `card_bravo` (`la_machine_scenarios.erl`).
- Testé uniquement en eunit (BEAM), pas encore sur AtomVM/matériel. `count_test_` (`count(joy) > 0`) échoue déjà sur `custom/mes_sons` (voir plus haut).

### Déploiement / dépendances
- Les versions `@angular/core`, `animations` et `service-worker` doivent être **identiques** (ex. 20.3.24) : sinon `ERESOLVE` fait échouer le build Amplify. `package.json` épingle `@angular/service-worker` en `20.3.24`.
- Après un changement de dépendances, vérifier `npm ci` + `ng build --configuration=production` avant de pousser.

---

## Profils d'accès — groupes Cognito

Le profil vient **uniquement** des groupes Cognito (claim `cognito:groups` du jeton), jamais d'un choix dans l'UI. Le front ne modifie jamais les groupes ; seule écriture automatique : le trigger Cognito `postConfirmation` (`amplify/functions/post-confirmation/`) ajoute **tout nouveau compte inscrit** au groupe `FlashOnly` (uniquement `PostConfirmation_ConfirmSignUp`, pas sur « mot de passe oublié »). Les contributeurs sont promus à la main.

| Profil | Groupe | Accès front | AppSync | S3 |
|---|---|---|---|---|
| contributeur | `StudioContributors` | toute l'app (routes historiques + `/flasher`) | tout | `images/`, `sounds/`, `themes/` : read/write/delete |
| flash | `FlashOnly` | `/flasher` uniquement | `ImageTheme`, `Sound`, `FlashRelease` en **lecture** | `images/*` et `themes/*` (couvertures) en **get** seul |
| aucun | (aucun groupe reconnu) | `/acces-en-attente` | rien | rien |

- **Membre des deux groupes → contributeur** : front (`resolveProfile`) et IAM (précédence = ordre de `USER_GROUPS` dans `amplify/auth/groups.ts`, contributeurs en premier, rôle mappé par jeton).
- `allow.authenticated()` a été retiré partout : un compte créé via « Créer un compte » n'a **aucun accès** tant qu'un admin ne l'a pas ajouté à un groupe.
- `publicApiKey` reste ouvert sur les modèles (seeds + workflow GitHub Actions). La clé est dans `amplify_outputs.json` servi au navigateur : risque connu, hors périmètre des groupes.
- Gardes : `requireProfile(...)` / `homeRedirectGuard` (`src/app/services/profile.guard.ts`). Redirection vers `homeFor(profile)`, toujours autorisé au profil → pas de boucle. Non connecté → `/?next=<route>`, reprise après connexion (`App.afterSignIn`).
- Parcours FlashOnly : `src/app/features/access/flasher/` (réutilise `FlashService`, aucune écriture AWS). Ne jamais y injecter `ChoreographyService` (lectures interdites à FlashOnly).

### Espace flash — visibilité des thèmes

- Modèle `FlashRelease` (clé = `themeId`) : une entrée par thème publié. `status` = `available` (flashable si une image est construite, sinon « en préparation ») ou `teaser` (verrouillé, « bientôt »). **Pas d'entrée = masqué.**
- Réglage dans la Library (carte de thème → « Espace flash » : Masqué / À venir / Disponible), par un contributeur. Logique pure : `src/app/services/flash-catalog.ts`, service : `flash-catalog.service.ts`.
- FlashOnly ne lit pas `ChoreographyTheme` : nom, emoji, description, couverture, position (= « niveau N » de la description) et nombre de cartes sont **recopiés** à la publication. Si le thème change, la Library propose « Mettre à jour la fiche ».
- L'image flashée = la plus récente `ImageTheme` du thème (`choreographyThemeId`) : un Rebuild est pris en compte sans republier.
- Un niveau `teaser` n'est jamais flashable, même s'il a une image.
- Tests : `npm test` (profils, gardes, navigation, parcours flash) et `npm run test:backend` (règles AppSync générées + S3).

### Attribuer les groupes (manuel, admin AWS)

Les groupes sont créés par le **déploiement** du backend. Ensuite :
```powershell
# Comptes existants → contributeurs (IMMÉDIATEMENT après le déploiement, sinon « accès en attente »)
.\scripts\cognito-groups.ps1 -Env prod -Email "<email>" -Group StudioContributors
# Nouveau compte flash (invitation e-mail + mot de passe temporaire)
.\scripts\cognito-groups.ps1 -Env prod -Email "<email>" -Group FlashOnly -Create
# -WhatIf pour simuler, -Env sandbox pour le pool sandbox
```
Équivalent CLI : `aws cognito-idp admin-add-user-to-group --user-pool-id <pool> --username <email> --group-name <groupe>`. Après attribution : se déconnecter/reconnecter (ou bouton « Vérifier à nouveau »).

---

## Environnements — sandbox vs production

Deux backends **totalement indépendants** (comptes Cognito, thèmes, S3 distincts) :

| | Sandbox | Production |
|---|---|---|
| Accès | `ng serve` → `localhost:4200` (lit `amplify_outputs.json` local) | `https://main.de9filwtfatc6.amplifyapp.com` |
| Pool Cognito | `eu-west-3_qzQmmVeWf` | `eu-west-3_r7Jz2eUmM` |
| Stack | `amplify-lamachinestudio-Asus-sandbox-378dc7d30e` | app Amplify `de9filwtfatc6` |
| Lambda `triggerBuild` | déployée (secrets requis) | déployée (secrets requis) |

- Login = **email + mot de passe** (Cognito). Un compte sandbox ne fonctionne pas en prod : s'inscrire (onglet « Créer un compte ») ou `aws cognito-idp admin-create-user` + `admin-set-user-password --permanent`.
- Mot de passe oublié sans mail reçu = le compte n'existe pas dans ce pool.
- Ne jamais écraser `amplify_outputs.json` avec les outputs prod pour développer en local (`npx ampx generate outputs --out-dir <dossier>` pour un autre dossier).
- Les thèmes créés en sandbox ne sont pas en prod (`seed-prod` ne charge que les 176 chorégraphies de base).

---

## PWA mobile (branche mergée dans `main`)

- `src/app/features/mobile/` : `themes`, `theme-detail`, `flash-usb` — lecture + flash USB-C (Web Serial sur Chrome Android, via `FlashService` partagé avec le desktop), pas d'éditeur ni de flash WiFi (OTA non implémenté côté firmware).
- `src/app/shell/bottom-nav/` (nav Android) et `pwa-install-banner/` ; services `device`, `pwa-install`, `app-update`.
- `public/manifest.webmanifest`, `ngsw-config.json`, icônes dans `public/icons/`.
- Desktop inchangé (sidebar 216px).

---

## Library — thèmes vs images

- **Mes thèmes** : `ChoreographyTheme` (non built-in) avec boutons Build/Rebuild et statut du `BuildJob`.
- **Mes images** : `ImageTheme` = images firmware `.img` déjà construites, nommées d'après le thème, avec leurs « sons inclus » et le bouton **Flash**. Une image n'est pas un thème.

---

## Flash — dépannage Web Serial

« Aucun port série disponible » = Windows ne voit pas l'ESP32 (le navigateur n'y peut rien) :
1. Câble USB-C **données** (pas charge seule), branché direct sur le PC.
2. Mode bootloader : maintenir BOOT, brancher/RESET, relâcher → « USB JTAG/serial » (port COM3 habituel).
3. Vérifier « Ports (COM et LPT) » dans le Gestionnaire de périphériques ; pilote CH340/CP210x si carte non native.
4. Port libre : fermer `flash.ps1`, moniteurs série, autres onglets.

---

## Branches

- **`la-machine-studio`** : `main` = production (push → déploiement Amplify). Travailler sur une branche de feature puis merger.
- **`la_machine`** (firmware) : développer sur **`custom/mes_sons`** (contient les correctifs de `build-custom.yaml`). `main` y garde seulement une copie du workflow pour la découverte `workflow_dispatch`.

---

## Développement local

```bash
# Démarrer le sandbox Amplify (DynamoDB + S3 local)
npx amplify sandbox

# Démarrer le frontend
ng serve

# Seed la base de données (sandbox)
npm run seed

# Seed la production (upload sons S3 + création enregistrements DynamoDB)
npm run seed-prod
```

**Flash ESP32** : page `/flash` dans l'app (Web Serial API, Chrome/Edge). Sélectionner l'image dans la Library → bouton Flash → choisir le port COM.

**Débloquer un BuildJob coincé à `queued`** (PowerShell) :
```powershell
$endpoint = "https://<id>.appsync-api.eu-west-3.amazonaws.com/graphql"
$apiKey   = "da2-..."
$body = '{"query":"mutation { updateBuildJob(input: {id: \"JOB_ID\", status: \"failed\"}) { id status } }"}'
Invoke-RestMethod -Uri $endpoint -Method POST `
  -Headers @{ "Content-Type" = "application/json"; "x-api-key" = $apiKey } `
  -Body $body
```
(Remplacer `JOB_ID` par l'id trouvé via `listBuildJobs`.)

**Valeurs runtime** (sandbox — ne pas committer) :
- AppSync endpoint + API key : dans `amplify_outputs.json`
- AWS credentials : dans `~/.aws/credentials` (profil `default`)
- GitHub PAT (`GITHUB_TOKEN`) : dans KeePass, scopes `repo` + `workflow`

---

## Déploiement Amplify Hosting (production)

### Prérequis `package.json`

Les packages suivants doivent être dans `devDependencies` — absents = build CI échoue avec `TS2307 Cannot find module '@aws-amplify/backend'` :

```json
"@aws-amplify/backend": "^1.5.1",
"aws-cdk-lib": "^2.137.0",
"constructs": "^10.3.0",
"@types/aws-lambda": "^8.10.152"
```

Sans eux, `npm install` en sandbox les installe via les dépendances transitives de `@aws-amplify/backend-cli`, mais le compilateur TypeScript de `ampx pipeline-deploy` ne les trouve pas en CI.

### Fix TypeScript `Object.values(tables)` → `unknown`

Dans `amplify/backend.ts`, typer explicitement le résultat pour éviter `TS18046` :

```typescript
import { CfnTable, Table } from 'aws-cdk-lib/aws-dynamodb';
// ...
const tables = backend.data.resources.tables as Record<string, Table>;
Object.values(tables).forEach((table) => {
  const cfnTable = table.node.defaultChild as CfnTable | undefined;
  // ...
});
```

### Connexion GitHub → Amplify (CLI)

```powershell
# Créer l'app Amplify connectée au repo GitHub via PAT
$APP_ID = (aws amplify create-app `
  --name "la-machine-studio" `
  --repository "https://github.com/tivui/la-machine-titi-studio" `
  --access-token "ghp_xxx" `
  --platform WEB `
  --query "app.appId" --output text)

# Connecter la branche main avec auto-deploy
aws amplify create-branch --app-id $APP_ID --branch-name main --enable-auto-build

# Déclencher le premier build
aws amplify start-job --app-id $APP_ID --branch-name main --job-type RELEASE
```

### CDK Bootstrap cross-account (obligatoire, une seule fois)

Amplify Hosting Gen 2 fait tourner ses builds dans un compte AWS interne (ex: `693207358157`) différent du compte client (`846676442329`). Le CDK bootstrap doit être fait dans le **compte client** en faisant confiance au **rôle CodeBuild d'Amplify**.

Trouver le rôle CodeBuild dans les logs du build échoué :
```
AccessDeniedException: User: arn:aws:sts::<AMPLIFY_ACCOUNT>:assumed-role/AemiliaControlPlaneLambda-CodeBuildRole-XXXX
```

Puis bootstrapper :
```powershell
npx aws-cdk@2 bootstrap aws://<COMPTE_CLIENT>/eu-west-3 `
  --trust arn:aws:iam::<AMPLIFY_ACCOUNT>:role/AemiliaControlPlaneLambda-CodeBuildRole-XXXX `
  --cloudformation-execution-policies arn:aws:iam::aws:policy/AdministratorAccess
```

**Piège :** ne pas mettre le compte client dans le `--trust` (le rôle n'existe pas dans ce compte → IAM 400 Invalid principal).

### Service role Amplify (obligatoire)

Sans service role, `ampx pipeline-deploy` ne peut pas accéder aux ressources CDK depuis le contexte Amplify. Assigner un rôle avec `AmplifyBackendDeployFullAccess` :

```powershell
# Réutiliser le service role existant (créé automatiquement par un autre app Amplify)
aws amplify update-app `
  --app-id $APP_ID `
  --iam-service-role-arn arn:aws:iam::<COMPTE_CLIENT>:role/service-role/AmplifySSRLoggingRole-xxx

# Ou créer un rôle dédié :
aws iam create-role --role-name AmplifyServiceRole `
  --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"amplify.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy --role-name AmplifyServiceRole `
  --policy-arn arn:aws:iam::aws:policy/service-role/AmplifyBackendDeployFullAccess
aws amplify update-app --app-id $APP_ID `
  --iam-service-role-arn arn:aws:iam::<COMPTE_CLIENT>:role/AmplifyServiceRole
```

**Symptôme si absent :** build échoue avec `BootstrapDetectionError` même après CDK bootstrap correct.

### Secrets Lambda post-déploiement

```powershell
npx ampx secret set GITHUB_TOKEN --branch main --app-id $APP_ID
npx ampx secret set AMPLIFY_API_KEY --branch main --app-id $APP_ID
# AMPLIFY_API_KEY = clé API AppSync production (dans amplify_outputs.json après deploy)
```

### Récupérer les outputs production

```powershell
npx ampx generate outputs --branch main --app-id $APP_ID
# → écrit amplify_outputs.json avec les valeurs production
# Clés utiles : .data.url, .data.api_key, .storage.bucket_name
```

### GitHub Environments (sandbox / production)

```bash
# Créer les environments
gh api repos/tivui/la-machine-titi/environments/production --method PUT
gh api repos/tivui/la-machine-titi/environments/sandbox --method PUT

# Secrets production (valeurs de amplify_outputs.json production)
gh secret set AMPLIFY_API_ENDPOINT --env production --repo tivui/la-machine-titi --body "https://xxx.appsync-api.eu-west-3.amazonaws.com/graphql"
gh secret set AMPLIFY_API_KEY      --env production --repo tivui/la-machine-titi --body "da2-xxx"
gh secret set S3_BUCKET            --env production --repo tivui/la-machine-titi --body "amplify-xxx-bucket"

# Secrets sandbox (valeurs de amplify_outputs.json sandbox local)
gh secret set AMPLIFY_API_ENDPOINT --env sandbox --repo tivui/la-machine-titi --body "https://xxx-sandbox.appsync-api.eu-west-3.amazonaws.com/graphql"
gh secret set AMPLIFY_API_KEY      --env sandbox --repo tivui/la-machine-titi --body "da2-xxx-sandbox"
gh secret set S3_BUCKET            --env sandbox --repo tivui/la-machine-titi --body "amplify-xxx-sandbox-bucket"
```

Les secrets repo-level (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`) restent partagés entre les deux environments.

### Ordre de résolution des erreurs fréquentes

| Erreur | Cause | Fix |
|---|---|---|
| `TS2307 Cannot find module '@aws-amplify/backend'` | Packages manquants dans `package.json` | Ajouter `@aws-amplify/backend`, `aws-cdk-lib`, `constructs` en devDependencies |
| `BootstrapDetectionError` / `AccessDeniedException ssm:GetParameter` | CDK bootstrap non configuré pour Amplify | `npx aws-cdk@2 bootstrap` avec `--trust <rôle Amplify>` |
| `BootstrapDetectionError` persiste après bootstrap | Service role Amplify absent | `aws amplify update-app --iam-service-role-arn` avec rôle `AmplifyBackendDeployFullAccess` |
| `Invalid principal in policy` lors du bootstrap | Mauvais compte dans `--trust` (rôle CodeBuild = compte Amplify, pas compte client) | Utiliser l'ARN exact du rôle depuis les logs du build |
