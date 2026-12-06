/**
 * Seed du jeu de cartes « La Machine à cris » (thème Animaux) :
 * 3 ChoreographyThemes (un par niveau) contenant card_01…card_N, card_intro_01 et card_bravo_01,
 * sans son ni mouvement : à alimenter ensuite depuis l'éditeur.
 *
 * Usage : npx tsx scripts/seed-card-game.ts            (simulation, n'écrit rien)
 *         npx tsx scripts/seed-card-game.ts --apply    (écrit dans le backend de scripts/amplify_outputs.json)
 *
 * Prérequis : scripts/amplify_outputs.json (production) :
 *   npx ampx generate outputs --branch main --app-id de9filwtfatc6 --out-dir scripts/
 *
 * Idempotent : un thème ou une chorégraphie du même nom n'est jamais recréé.
 */

import { randomUUID }     from 'node:crypto';
import { Amplify }        from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import outputs            from './amplify_outputs.json';
import {
  CARTES, NIVEAUX, NOM_BRAVO, NOM_INTRO, TEXTE_BRAVO, TEXTE_INTRO, nomCarte,
} from './data/animaux-cris';

const APPLY = process.argv.includes('--apply');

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

async function seed() {
  console.log(`🃏 Jeu de cartes — ${APPLY ? 'ÉCRITURE' : 'simulation (ajouter --apply pour écrire)'}\n`);
  console.log(`   Backend : ${outputs.data.url}`);
  console.log(`   Pool    : ${outputs.auth.user_pool_id}\n`);

  const themes = await listAll(client.models.ChoreographyTheme);
  let created = 0; let skipped = 0;

  for (const niveau of NIVEAUX) {
    const themeName = `Animaux · ${niveau.nom}`;
    let theme = themes.find(t => t.name === themeName);

    const description = `Jeu de cartes — niveau ${niveau.index} (${niveau.age}) : ${niveau.nbCartes} cartes`;

    if (theme) {
      console.log(`↷ Thème existant : ${theme.emoji ?? ''} ${themeName} (${theme.id})`);
      if (theme.description !== description) {
        console.log(`  ${APPLY ? '✎' : '~'} description : « ${theme.description ?? ''} » → « ${description} »`);
        if (APPLY) {
          const { errors } = await client.models.ChoreographyTheme.update({ id: theme.id, description });
          if (errors?.length) throw new Error(`Thème "${themeName}": ${errors[0].message}`);
        }
      }
    } else if (APPLY) {
      const { data, errors } = await client.models.ChoreographyTheme.create({
        name:        themeName,
        description,
        emoji:       niveau.emoji,
        isBuiltIn:   false,
      });
      if (errors?.length) throw new Error(`Thème "${themeName}": ${errors[0].message}`);
      theme = data;
      console.log(`✓ Thème créé : ${niveau.emoji} ${themeName} (${theme.id})`);
    } else {
      console.log(`+ Thème à créer : ${niveau.emoji} ${themeName}`);
    }

    const existing = theme ? await listAll(client.models.ChoreographyRecord, { themeId: { eq: theme.id } }) : [];
    const have = new Set(existing.map(r => r.name as string));

    const wanted: { name: string; description: string }[] = [
      { name: NOM_INTRO, description: `Voix d'annonce du niveau — à enregistrer : « ${TEXTE_INTRO[niveau.index]} »` },
      ...CARTES.filter(c => c.n <= niveau.nbCartes).map(c => ({
        name:        nomCarte(c.n),
        description: `${String(c.n).padStart(2, '0')} · ${c.animal} — ${c.ono} (${c.phrase})`,
      })),
      { name: NOM_BRAVO, description: `Voix de fin de série — à enregistrer : « ${TEXTE_BRAVO} »` },
    ];

    let n = 0;
    for (const w of wanted) {
      if (have.has(w.name)) { skipped++; continue; }
      n++;
      if (!APPLY || !theme) continue;
      const { errors } = await client.models.ChoreographyRecord.create({
        id:              randomUUID(),
        themeId:         theme.id,
        name:            w.name,
        description:     w.description,
        servoPointsJson: '[]',
      });
      if (errors?.length) {
        console.warn(`  ⚠ "${w.name}": ${errors[0].message}`);
        continue;
      }
      created++;
    }
    console.log(`  ${APPLY ? '✓' : '+'} ${n} chorégraphie(s) ${APPLY ? 'créée(s)' : 'à créer'} (${wanted.length - n} déjà présente(s))\n`);
  }

  console.log(APPLY
    ? `✅ Terminé : ${created} créée(s), ${skipped} ignorée(s).`
    : '✅ Simulation terminée — rien n\'a été écrit.');
}

seed().catch(err => {
  console.error('\n❌ Erreur :', err.message ?? err);
  process.exit(1);
});
