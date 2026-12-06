#!/usr/bin/env node
// One-time database setup â€” runs schema.sql, then the three migrations, in
// the required order (see README "Deploying to production" for why the
// order matters). Exists so `railway run npm run migrate` (or the local
// equivalent) works without needing psql installed, which is especially
// handy on Windows or a fresh Railway/Render shell.
//
// Usage:
//   npm run migrate            # schema + migrations only
//   npm run migrate -- --seed  # also load database/seed.sql (demo data â€” do
//                               # NOT use this against a real production DB)
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.join(__dirname, '..', '..', 'database');

const withSeed = process.argv.includes('--seed');

const files = [
  'schema.sql',
  ...(withSeed ? ['seed.sql'] : []),
  'migration_001_elibrary_research_alerts.sql',
  'migration_002_fix_research_sources.sql',
  'migration_003_subscription_index.sql',
  'migration_004_clinical_reference_cards.sql',
  'migration_005_assignment_workflow.sql',
  'migration_006_simulation_engine.sql',
  'migration_007_subscription_refinement.sql',
  'migration_008_final_release_modules.sql',
  'migration_010_mcq_module_assessments.sql',
  'migration_011_kenya_case_studies.sql',
  'migration_012_case_progress_jsonb.sql',
  'migration_013_clinical_reference_cards.sql',
  'migration_014_clinical_reference_cards_schema_alignment.sql',
  'migration_013_case_progress_responses.sql',
  'migration_014_case_content_manager.sql',
  'migration_015_case_content_uploader_compatibility.sql',
  'migration_016_clinical_reference_cards_upload.sql',
  'migration_017_clinical_reference_cards_pdf_documents.sql',
  'migration_018_kenya_ems_case_progress.sql',
  'migration_019_logbook_pdf_upload.sql',
  'migration_020_medprohub_ems_generator.sql',
  'migration_021_user_communications_admin.sql',
  'migration_022_tatua_student_subscription.sql',
  'migration_023_ai_generator_v2.sql',
  'migration_026_content_management_registry.sql',
  'migration_027_question_program_scope.sql',
  'migration_028_paramedic_curriculum.sql',
  'migration_029_simulation_capsules.sql',
];

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Run this with the same environment as the server (e.g. `railway run npm run migrate`).');
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } : false,
});

async function run() {
  await client.connect();
  console.log(`Connected. Running ${files.length} file(s)${withSeed ? ' (including demo seed data)' : ''}...\n`);

  for (const file of files) {
    const filePath = path.join(dbDir, file);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing file: ${filePath}`);
      process.exitCode = 1;
      break;
    }
    const sql = fs.readFileSync(filePath, 'utf8');
    process.stdout.write(`-> ${file} ... `);
    try {
      await client.query(sql);
      console.log('done');
    } catch (err) {
      console.log('FAILED');
      console.error(err.message);
      process.exitCode = 1;
      break;
    }
  }

  await client.end();
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
