import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { triggerBuild } from '../functions/trigger-build/resource';
import { CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP } from '../auth/groups';

// ── Autorisations ──────────────────────────────────────────────────────────────
// - StudioContributors : accès complet (droits historiques de l'app).
// - FlashOnly          : lecture seule des images firmware et de leurs sons, rien d'autre.
// - Compte connecté sans groupe : aucun accès (allow.authenticated() retiré).
// - publicApiKey : conservé pour les scripts seed et le workflow GitHub Actions
//   (mise à jour BuildJob, création ImageTheme). Voir CLAUDE.md, « Profils ».

export const schema = a.schema({
  ImageTheme: a
    .model({
      name:                a.string().required(),
      description:         a.string(),
      buildDate:           a.datetime(),
      s3Key:               a.string().required(),
      isOriginal:          a.boolean().default(false),
      sizeKb:              a.integer(),
      choreographyThemeId: a.id(),   // FK vers le ChoreographyTheme source (null = image officielle)
      sounds:              a.hasMany('Sound', 'imageThemeId'),
    })
    .authorization(allow => [
      allow.groups([CONTRIBUTORS_GROUP]),
      allow.groups([FLASH_ONLY_GROUP]).to(['read']),
      allow.publicApiKey(),
    ]),

  Sound: a
    .model({
      imageThemeId: a.id().required(),
      name:         a.string().required(),
      filename:     a.string().required(),
      isSystem:     a.boolean().default(false),
      durationSec:  a.float(),
      imageTheme:   a.belongsTo('ImageTheme', 'imageThemeId'),
    })
    .authorization(allow => [
      allow.groups([CONTRIBUTORS_GROUP]),
      allow.groups([FLASH_ONLY_GROUP]).to(['read']),
      allow.publicApiKey(),
    ]),

  // ── Bibliothèque de chorégraphies ───────────────────────────────────────────

  ChoreographyTheme: a
    .model({
      name:           a.string().required(),
      description:    a.string(),
      emoji:          a.string(),
      isBuiltIn:      a.boolean().default(false),
      imageS3Key:     a.string(),   // "themes/{id}/cover.jpg" — null = afficher emoji
      choreographies: a.hasMany('ChoreographyRecord', 'themeId'),
    })
    .authorization(allow => [allow.groups([CONTRIBUTORS_GROUP]), allow.publicApiKey()]),

  ChoreographyRecord: a
    .model({
      themeId:         a.id().required(),
      name:            a.string().required(),
      description:     a.string(),
      mp3File:         a.string(),
      mp3DurationMs:   a.integer(),
      volume:          a.integer(),  // 0-100, null = 100 (défaut)
      servoPointsJson: a.string(),   // JSON.stringify(ServoPoint[])
      theme:           a.belongsTo('ChoreographyTheme', 'themeId'),
    })
    .authorization(allow => [allow.groups([CONTRIBUTORS_GROUP]), allow.publicApiKey()]),

  // ── Catalogue de l'espace flash ─────────────────────────────────────────────
  // Une entrée par thème publié auprès des comptes FlashOnly (clé = id du thème).
  //   'available' → flashable (si une image est construite), 'teaser' → « bientôt ».
  //   Pas d'entrée → thème masqué.
  // FlashOnly ne lit pas ChoreographyTheme : nom, emoji, couverture… sont recopiés ici
  // à la publication (instantané, resynchronisable depuis la Library).

  FlashRelease: a
    .model({
      themeId:     a.id().required(),
      status:      a.string().required(),   // 'available' | 'teaser'
      title:       a.string().required(),
      description: a.string(),
      emoji:       a.string(),
      coverS3Key:  a.string(),               // themes/{id}/cover.jpg
      position:    a.integer(),              // ordre d'affichage (croissant)
      itemCount:   a.integer(),              // nombre de cartes / sons
    })
    .identifier(['themeId'])
    .authorization(allow => [
      allow.groups([CONTRIBUTORS_GROUP]),
      allow.groups([FLASH_ONLY_GROUP]).to(['read']),
      allow.publicApiKey(),
    ]),

  // ── Build jobs ──────────────────────────────────────────────────────────────

  BuildJob: a
    .model({
      themeId:       a.id().required(),
      themeName:     a.string().required(),
      // 'queued' | 'running' | 'success' | 'failed'
      status:        a.string().required(),
      workflowRunId: a.string(),   // ID du run GitHub Actions
      startedAt:     a.datetime(),
      completedAt:   a.datetime(),
      errorMessage:  a.string(),
      imageS3Key:    a.string(),   // "images/{themeId}/la_machine.img" si success
    })
    .authorization(allow => [allow.groups([CONTRIBUTORS_GROUP]), allow.publicApiKey()]),

  // ── Mutation custom : déclencher un build d'image firmware ─────────────────

  TriggerBuildResult: a.customType({
    buildJobId:  a.string(),
    workflowUrl: a.string(),
  }),

  triggerBuild: a
    .mutation()
    .arguments({
      themeId:           a.string().required(),
      themeName:         a.string().required(),
      choreographiesB64: a.string().required(),
    })
    .returns(a.ref('TriggerBuildResult'))
    .authorization(allow => [allow.groups([CONTRIBUTORS_GROUP])])
    .handler(a.handler.function(triggerBuild)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
    // Clé API pour le script seed et les appels non-authentifiés (développement)
    apiKeyAuthorizationMode: { expiresInDays: 365 },
  },
});
