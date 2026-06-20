/**
 * Seed DynamoDB production avec les données correctes de La Machititine.
 *
 * Usage : npx tsx scripts/seed-prod.ts
 *
 * Prérequis :
 *   - scripts/amplify_outputs.json généré via :
 *     npx ampx generate outputs --branch main --app-id de9filwtfatc6 --out-dir scripts/
 *   - ../la_machine/choreographies.json et ../la_machine/sounds/ présents
 */

import { randomUUID }           from 'node:crypto';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join }        from 'node:path';
import { Amplify }              from 'aws-amplify';
import { generateClient }       from 'aws-amplify/data';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import outputs                  from './amplify_outputs.json';

Amplify.configure(outputs);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = generateClient<any>({ authMode: 'apiKey' });

const S3_BUCKET = outputs.storage.bucket_name;
const S3_REGION = outputs.storage.aws_region;
const s3 = new S3Client({ region: S3_REGION });

const LA_MACHINE_DIR = resolve(process.cwd(), '..', 'la_machine');
const SOUNDS_DIR     = join(LA_MACHINE_DIR, 'sounds');
const CHOREOS_JSON   = join(LA_MACHINE_DIR, 'choreographies.json');

// ─── Parser Erlang (inline) ───────────────────────────────────────────────────

interface ServoPoint { id: string; timeMs: number; position: number; durationMs: number; }

function parseErlang(def: string): { servoPoints: ServoPoint[]; mp3File: string; durationMs: number } {
  const tokens: string[] = [];
  let depth = 0, start = -1;
  for (let i = 0; i < def.length; i++) {
    if (def[i] === '{') { if (depth === 0) start = i; depth++; }
    else if (def[i] === '}') {
      depth--;
      if (depth === 0 && start >= 0) { tokens.push(def.slice(start, i + 1)); start = -1; }
    }
  }
  // Supprimer séquence de fin ({servo,100},{wait,300},{servo,0,1500})
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (tokens[i].trim() === '{servo, 0, 1500}' && i >= 2
        && tokens[i-1].trim() === '{wait, 300}'
        && tokens[i-2].trim() === '{servo, 100}') {
      tokens.splice(i - 2, 3);
      break;
    }
  }

  let cursor = 0; let mp3File = ''; let soundDuration = 0;
  const servoPoints: ServoPoint[] = [];

  for (const token of tokens) {
    const inner = token.slice(1, -1).trim();
    const ci    = inner.indexOf(',');
    const cmd   = ci >= 0 ? inner.slice(0, ci).trim() : inner.trim();
    if (cmd === 'servo') {
      const args = inner.slice(ci + 1).split(',').map((s: string) => s.trim());
      const pos = parseInt(args[0]); const dur = args[1] ? parseInt(args[1]) : 0;
      if (!isNaN(pos)) servoPoints.push({ id: randomUUID(), timeMs: cursor, position: pos, durationMs: isNaN(dur) ? 0 : dur });
    } else if (cmd === 'wait') {
      const arg = inner.slice(ci + 1).trim();
      if (arg !== 'sound') { const ms = parseInt(arg); if (!isNaN(ms)) cursor += ms; }
      else cursor += soundDuration;
    } else if (cmd === 'mp3') {
      const m = inner.match(/<<"([^"]+)">>/);
      if (m) mp3File = m[1];
    } else if (cmd === 'volume') {
      // ignore
    }
  }
  return { servoPoints, mp3File, durationMs: cursor };
}

// ─── Upload tous les sons locaux vers S3 prod ─────────────────────────────────

async function uploadSoundsDir(localDir: string, s3Prefix: string): Promise<number> {
  if (!existsSync(localDir)) return 0;
  let count = 0;
  const entries = readdirSync(localDir);
  for (const entry of entries) {
    const localPath = join(localDir, entry);
    const stat = statSync(localPath);
    if (stat.isDirectory()) {
      count += await uploadSoundsDir(localPath, `${s3Prefix}${entry}/`);
    } else if (entry.endsWith('.mp3')) {
      const key = `sounds/${s3Prefix}${entry}`;
      try {
        await s3.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key: key }));
        process.stdout.write('.');
      } catch {
        const body = readFileSync(localPath);
        await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: body, ContentType: 'audio/mpeg' }));
        process.stdout.write('+');
        count++;
      }
    }
  }
  return count;
}

// ─── Seed principal ───────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 La Machititine Studio — Seed Production\n');
  console.log(`   Bucket : ${S3_BUCKET}`);
  console.log(`   API    : ${outputs.data.url}\n`);

  // ── 1. Upload sons ─────────────────────────────────────────────────────────
  if (existsSync(SOUNDS_DIR)) {
    console.log('🎵 Upload sons vers S3 (. = déjà présent, + = uploadé)');
    const uploaded = await uploadSoundsDir(SOUNDS_DIR, '');
    console.log(`\n   ${uploaded} son(s) uploadé(s)\n`);
  } else {
    console.warn(`⚠  Répertoire sounds introuvable : ${SOUNDS_DIR}`);
    console.warn('   Les sons ne seront pas uploadés.\n');
  }

  // ── 2. Vérification doublons DynamoDB ─────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: existingThemes } = await (client as any).models.ChoreographyTheme.list();
  if (existingThemes.length > 0) {
    console.log(`ℹ️  ${existingThemes.length} thème(s) déjà présent(s). Seed annulé pour éviter les doublons.`);
    console.log('   Supprimez les items DynamoDB depuis la console AWS puis relancez.');
    return;
  }

  // ── 3. ImageTheme "Original Paul Guyot" (stub — sans .img pour l'instant) ─
  console.log('📦 Création ImageTheme original...');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: origImage, errors: imgErr } = await (client as any).models.ImageTheme.create({
    name:        'Original Paul Guyot',
    description: "Firmware officiel de La Machine. Tous les sons d'origine, inchangés.",
    buildDate:   new Date('2024-01-01').toISOString(),
    s3Key:       'images/original/la_machine.img', // placeholder — Flash désactivé jusqu'au build
    isOriginal:  true,
    sizeKb:      0,
  });
  if (imgErr?.length) throw new Error(`ImageTheme: ${imgErr[0].message}`);
  console.log(`  ✓ ImageTheme "${origImage.name}" (id: ${origImage.id})`);

  for (const s of [
    { name: 'batterylow', filename: '_other/00043.mp3',         isSystem: true },
    { name: 'welcome',    filename: '_system/travel_enter.mp3', isSystem: true },
    { name: 'meuh',       filename: 'meuh/03676.mp3',           isSystem: true },
  ]) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (client as any).models.Sound.create({ imageThemeId: origImage.id, ...s });
  }
  console.log('  ✓ Sons système liés\n');

  // ── 4. ChoreographyThemes ──────────────────────────────────────────────────
  console.log('📚 Création des thèmes de chorégraphies...');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: origTheme, errors: ote } = await (client as any).models.ChoreographyTheme.create({
    name: 'Original Paul Guyot', description: 'Chorégraphies du firmware original de La Machine',
    emoji: '🎭', isBuiltIn: true,
  });
  if (ote?.length) throw new Error(ote[0].message);
  console.log(`  ✓ Thème "🎭 ${origTheme.name}" (id: ${origTheme.id})`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: psgTheme, errors: pte } = await (client as any).models.ChoreographyTheme.create({
    name: 'PSG', description: 'Chorégraphies PSG Champions League', emoji: '⚽', isBuiltIn: false,
  });
  if (pte?.length) throw new Error(pte[0].message);
  console.log(`  ✓ Thème "⚽ ${psgTheme.name}" (id: ${psgTheme.id})\n`);

  // ── 5. ChoreographyRecords depuis choreographies.json ─────────────────────
  if (!existsSync(CHOREOS_JSON)) {
    console.warn(`⚠  choreographies.json introuvable : ${CHOREOS_JSON}`);
    return;
  }

  console.log('🎬 Import des chorégraphies depuis choreographies.json...');
  const choreos = JSON.parse(readFileSync(CHOREOS_JSON, 'utf-8')) as Record<string, string>;
  const names   = Object.keys(choreos);

  let countOrig = 0; let countPsg = 0;

  for (const name of names) {
    const def = choreos[name];
    const { servoPoints, mp3File, durationMs } = parseErlang(def);

    // Chorés PSG = celles qui référencent personal/
    const isPersonal = mp3File.startsWith('personal/');
    const themeId    = isPersonal ? psgTheme.id : origTheme.id;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { errors: ce } = await (client as any).models.ChoreographyRecord.create({
      id: randomUUID(),
      themeId,
      name,
      mp3File: mp3File || undefined,
      mp3DurationMs: durationMs || undefined,
      servoPointsJson: JSON.stringify(servoPoints),
    });
    if (ce?.length) {
      console.warn(`  ⚠ Erreur "${name}": ${ce[0].message}`);
      continue;
    }
    if (isPersonal) { countPsg++; process.stdout.write('P'); }
    else            { countOrig++; process.stdout.write('.'); }
  }

  console.log(`\n\n  ✓ ${countOrig} chorégraphies → Original Paul Guyot`);
  console.log(`  ✓ ${countPsg} chorégraphies → PSG\n`);

  console.log('✅ Seed production terminé !');
  console.log('');
  console.log('ℹ️  NOTE : Le bouton Flash de l\'image originale restera désactivé');
  console.log('   jusqu\'à ce qu\'un build GitHub Actions génère le firmware et');
  console.log('   mette à jour le champ s3Key de l\'ImageTheme "Original Paul Guyot".');
}

seed().catch(err => {
  console.error('\n❌ Erreur :', err.message ?? err);
  process.exit(1);
});
