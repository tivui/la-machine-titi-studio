/**
 * Recopie card_01…card_12 du niveau « Petite Souris » vers les autres niveaux du jeu de cartes
 * (P'tit Lapin, Renard Futé, Hibou Savant) : son (mp3File + durée), chorégraphie servo et volume.
 *
 * Le volume est intégré au MP3 : la cible pointe sur le même fichier S3 que la source,
 * donc le réglage de volume est repris tel quel (et un futur réglage s'appliquera aux 4 niveaux).
 *
 * Usage : npx tsx scripts/copy-cards.ts            (simulation, n'écrit rien)
 *         npx tsx scripts/copy-cards.ts --apply    (écrit dans le backend de scripts/amplify_outputs.json)
 */

import { Amplify }        from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import outputs            from './amplify_outputs.json';

const APPLY   = process.argv.includes('--apply');
const SOURCE  = 'Animaux · Petite Souris';
const TARGETS = ["Animaux · P'tit Lapin", 'Animaux · Renard Futé', 'Animaux · Hibou Savant'];
const CARDS   = Array.from({ length: 12 }, (_, i) => `card_${String(i + 1).padStart(2, '0')}`);

Amplify.configure(outputs);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = generateClient<any>({ authMode: 'apiKey' });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function listAll(model: any, filter?: unknown): Promise<any[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await model.list({ filter, limit: 1000, nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    items.push(...res.data);
    nextToken = res.nextToken;
  } while (nextToken);
  return items;
}

const pts = (json: string | null | undefined) => {
  try { return (JSON.parse(json ?? '[]') as unknown[]).length; } catch { return 0; }
};

async function run() {
  console.log(`🃏 Copie des cartes — ${APPLY ? 'ÉCRITURE' : 'simulation (ajouter --apply pour écrire)'}`);
  console.log(`   Backend : ${outputs.data.url}\n`);

  const themes = await listAll(client.models.ChoreographyTheme);
  const byName = (n: string) => {
    const t = themes.find(x => x.name === n);
    if (!t) throw new Error(`Thème introuvable : ${n}`);
    return t;
  };

  const src     = byName(SOURCE);
  const srcRecs = await listAll(client.models.ChoreographyRecord, { themeId: { eq: src.id } });
  console.log(`Source : ${SOURCE}`);
  for (const name of CARDS) {
    const r = srcRecs.find(x => x.name === name);
    console.log(`  ${name}  ${r?.mp3File || '(pas de son)'}  ${pts(r?.servoPointsJson)} pts`);
  }
  console.log();

  let updated = 0;
  for (const tName of TARGETS) {
    const t    = byName(tName);
    const recs = await listAll(client.models.ChoreographyRecord, { themeId: { eq: t.id } });
    console.log(`→ ${tName}`);
    for (const name of CARDS) {
      const s = srcRecs.find(x => x.name === name);
      const d = recs.find(x => x.name === name);
      if (!s) { console.log(`  ⚠ ${name} absent de la source`); continue; }
      if (!d) { console.log(`  ⚠ ${name} absent de la cible`); continue; }
      if (!s.mp3File && pts(s.servoPointsJson) === 0) { console.log(`  · ${name} vide dans la source, ignoré`); continue; }

      const same = d.mp3File === s.mp3File && d.servoPointsJson === s.servoPointsJson
        && (d.volume ?? null) === (s.volume ?? null) && d.mp3DurationMs === s.mp3DurationMs;
      if (same) { console.log(`  = ${name} déjà identique`); continue; }

      const overwrite = d.mp3File || pts(d.servoPointsJson) > 0
        ? `  (écrase : ${d.mp3File || 'pas de son'}, ${pts(d.servoPointsJson)} pts)` : '';
      console.log(`  ${APPLY ? '✓' : '~'} ${name} ← ${s.mp3File || '(pas de son)'}, ${pts(s.servoPointsJson)} pts${overwrite}`);

      if (APPLY) {
        const { errors } = await client.models.ChoreographyRecord.update({
          id:              d.id,
          mp3File:         s.mp3File ?? null,
          mp3DurationMs:   s.mp3DurationMs ?? null,
          volume:          s.volume ?? null,
          servoPointsJson: s.servoPointsJson ?? '[]',
        });
        if (errors?.length) throw new Error(`${tName} / ${name} : ${errors[0].message}`);
      }
      updated++;
    }
    console.log();
  }

  console.log(APPLY
    ? `✅ Terminé : ${updated} chorégraphie(s) mise(s) à jour. Rebuild les images concernées.`
    : `✅ Simulation : ${updated} chorégraphie(s) à mettre à jour — rien n'a été écrit.`);
}

run().catch(err => {
  console.error('\n❌ Erreur :', err.message ?? err);
  process.exit(1);
});
