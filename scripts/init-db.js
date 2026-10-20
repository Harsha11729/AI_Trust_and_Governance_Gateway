// Enterprise PostgreSQL Database Initialization and Migration CLI Script
// Usage: npm run db:init
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { initPostgres, getPostgresPool } from '../server/database/postgres.js';
import { DEFAULT_USERS, DEFAULT_API_KEYS } from '../server/security/userStore.js';

dotenv.config();

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_FILE = path.join(__dirname, '..', 'server', 'database', 'schema.sql');

async function run() {
  console.log('\n================================================================================');
  console.log('🐘 AI TRUST & GOVERNANCE GATEWAY (ATGG) - POSTGRESQL INITIALIZER');
  console.log('================================================================================\n');

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('❌ [Error] DATABASE_URL environment variable is not defined.');
    console.error('\n👉 Please configure DATABASE_URL in your .env file:');
    console.error('   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/atgg_db');
    console.error('   or Cloud PostgreSQL (Neon / Supabase / Railway / Render):');
    console.error('   DATABASE_URL=postgresql://user:pass@ep-hostname.region.neon.tech/neondb?sslmode=require\n');
    process.exit(1);
  }

  // Mask credentials for display
  const maskedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');
  console.log(`🔌 Target Database URL: ${maskedUrl}`);

  try {
    console.log('⏳ Connecting to PostgreSQL cluster...');
    const result = await initPostgres(DEFAULT_USERS, DEFAULT_API_KEYS);

    if (!result.success) {
      throw new Error(result.reason || 'Failed to initialize schema');
    }

    const pool = await getPostgresPool();
    const client = await pool.connect();

    try {
      console.log('\n📊 Verifying PostgreSQL Schema Tables...');
      const tablesRes = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name;
      `);

      const tableNames = tablesRes.rows.map(r => r.table_name);
      console.log(`✅ Detected Tables (${tableNames.length}):`, tableNames.join(', '));

      const usersCountRes = await client.query('SELECT COUNT(*) AS c FROM users');
      const auditCountRes = await client.query('SELECT COUNT(*) AS c FROM audit_logs');
      const keysCountRes = await client.query('SELECT COUNT(*) AS c FROM api_keys');

      console.log('\n📈 Table Row Counts:');
      console.log(`   - users:             ${usersCountRes.rows[0].c} accounts`);
      console.log(`   - audit_logs:        ${auditCountRes.rows[0].c} cryptographically chained logs`);
      console.log(`   - api_keys:          ${keysCountRes.rows[0].c} scoped keys`);

      console.log('\n🔑 Default Admin Account Ready:');
      console.log('   - Email:    admin@atgg.internal');
      console.log('   - Password: Admin@ATGG2026!');
      console.log('   - Role:     ADMIN (Chief Security Officer)');

      console.log('\n🎉 PostgreSQL database initialization complete!');
      console.log('   ATGG is ready for concurrent multi-user public proxy hosting.\n');
    } finally {
      client.release();
      await pool.end();
    }
  } catch (err) {
    console.error('\n❌ [PostgreSQL Initialization Failed]:', err.message);
    if (err.message.includes('password authentication failed') || err.message.includes('SASL')) {
      console.error('👉 Please check your username and password in DATABASE_URL.');
    } else if (err.message.includes('database') && err.message.includes('does not exist')) {
      console.error('👉 The specified database name does not exist. Please create it first via:');
      console.error('   CREATE DATABASE atgg_db;');
    } else if (err.message.includes('ECONNREFUSED')) {
      console.error('👉 Could not connect to PostgreSQL server. Please verify the host and port.');
    }
    process.exit(1);
  }
}

run();
