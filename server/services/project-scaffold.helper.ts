import type { BuildexCustomization, ProjectSpecification } from '../../src/types/buildex';
import type { ArchitecturePlan } from './design-intelligence.service';

export interface GeneratedScaffoldFile {
  path: string;
  content: string;
  language: string;
}

export interface ScaffoldContext {
  brand: string;
  slug: string;
  purpose: string;
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  arch: ArchitecturePlan;
  routes: Array<{ slug: string; name: string; purpose: string }>;
  seedItems: Array<{ id: string; title: string; subtitle: string; category: string; price: number; metric: string }>;
}

export function slugifyProjectName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'buildex-app';
}

export function buildPackageManifestData(ctx: ScaffoldContext) {
  const { slug, customization: c } = ctx;
  const tsExt = c.techStack.language === 'TypeScript' ? 'ts' : 'js';
  const isTS = c.techStack.language === 'TypeScript';
  const isNext = c.techStack.frontend === 'Next.js';
  const isVue = c.techStack.frontend === 'Vue' || c.techStack.frontend === 'Nuxt';
  const isNuxt = c.techStack.frontend === 'Nuxt';
  const isSvelte = c.techStack.frontend === 'Svelte' || c.techStack.frontend === 'SvelteKit';
  const isAngular = c.techStack.frontend === 'Angular';
  const hasNodeBackend = ['Node.js', 'Express', 'NestJS'].includes(c.techStack.backend);
  const isNest = c.techStack.backend === 'NestJS';
  const hasPythonBackend = ['Python', 'FastAPI', 'Django'].includes(c.techStack.backend);
  const isDjango = c.techStack.backend === 'Django';
  const hasDatabase = c.techStack.database !== 'None';
  const useTailwind = c.techStack.styling === 'Tailwind CSS';
  const useStyledComponents = c.techStack.styling === 'Styled Components';

  const deps: Record<string, string> = {};
  if (isVue) {
    deps.vue = '^3.5.13';
    if (isNuxt) deps.nuxt = '^3.15.0';
  } else if (isSvelte) {
    deps.svelte = '^5.19.0';
  } else if (isAngular) {
    deps['@angular/core'] = '^19.1.0';
    deps['@angular/common'] = '^19.1.0';
    deps['@angular/platform-browser'] = '^19.1.0';
  } else {
    deps.react = '^19.1.0';
    deps['react-dom'] = '^19.1.0';
    deps['lucide-react'] = '^0.475.0';
    if (isNext) deps.next = '^15.2.0';
    if (useStyledComponents) deps['styled-components'] = '^6.1.15';
  }

  if (c.techStack.database === 'Supabase') {
    deps['@supabase/supabase-js'] = '^2.48.0';
  }

  if (hasNodeBackend) {
    deps.express = '^4.21.2';
    deps.cors = '^2.8.5';
    deps.dotenv = '^16.4.7';
    if (isNest) {
      deps['@nestjs/common'] = '^11.0.0';
      deps['@nestjs/core'] = '^11.0.0';
      deps['reflect-metadata'] = '^0.2.2';
    }
  }

  const devDeps: Record<string, string> = {};
  if (!isNext && !isNuxt && !isAngular) {
    devDeps.vite = '^6.2.0';
    if (isVue) devDeps['@vitejs/plugin-vue'] = '^5.2.1';
    else if (isSvelte) devDeps['@sveltejs/vite-plugin-svelte'] = '^5.0.0';
    else devDeps['@vitejs/plugin-react'] = '^4.3.4';
  }

  if (useTailwind) {
    devDeps.tailwindcss = '^3.4.17';
    devDeps.postcss = '^8.4.49';
    devDeps.autoprefixer = '^10.4.20';
  }

  if (isTS) {
    devDeps.typescript = '^5.8.2';
    devDeps['@types/node'] = '^22.13.10';
    if (!isVue && !isSvelte && !isAngular) {
      devDeps['@types/react'] = '^19.0.10';
      devDeps['@types/react-dom'] = '^19.0.4';
    }
    if (hasNodeBackend) {
      devDeps['@types/express'] = '^4.17.21';
      devDeps['@types/cors'] = '^2.8.17';
    }
  }

  if (hasNodeBackend) {
    devDeps.tsx = '^4.19.3';
    devDeps.concurrently = '^9.1.2';
  }

  const scripts: Record<string, string> = {};
  const backendEntry = isNest ? `server/main.${tsExt}` : `server/server.${tsExt}`;
  if (isNext) {
    if (hasNodeBackend) {
      scripts.dev = `concurrently -n WEB,API -c cyan,magenta "next dev" "npm run dev:backend"`;
      scripts['dev:frontend'] = 'next dev';
      scripts['dev:backend'] = `tsx watch ${backendEntry}`;
      scripts.build = 'next build';
      scripts.start = 'next start';
      scripts['start:backend'] = `tsx ${backendEntry}`;
    } else {
      scripts.dev = 'next dev';
      scripts.build = 'next build';
      scripts.start = 'next start';
    }
  } else if (isNuxt) {
    scripts.dev = 'nuxt dev';
    scripts.build = 'nuxt build';
    scripts.start = 'nuxt preview';
  } else if (isAngular) {
    scripts.dev = 'ng serve';
    scripts.build = 'ng build';
    scripts.start = 'ng serve';
  } else {
    if (hasNodeBackend) {
      scripts.dev = `concurrently -n WEB,API -c cyan,magenta "vite" "npm run dev:backend"`;
      scripts['dev:frontend'] = 'vite';
      scripts['dev:backend'] = `tsx watch ${backendEntry}`;
      scripts.server = `tsx ${backendEntry}`;
      scripts.build = isTS && !isVue && !isSvelte ? 'tsc --noEmit && vite build' : 'vite build';
      scripts.preview = 'vite preview';
      scripts.start = `tsx ${backendEntry}`;
    } else {
      scripts.dev = 'vite';
      scripts.build = isTS && !isVue && !isSvelte ? 'tsc --noEmit && vite build' : 'vite build';
      scripts.preview = 'vite preview';
      scripts.start = 'vite preview --port 4173';
      if (hasPythonBackend) {
        scripts['dev:backend'] = isDjango
          ? 'python backend/manage.py runserver 4000'
          : 'uvicorn backend.main:app --reload --port 4000';
      }
    }
  }

  if (isTS) {
    scripts.typecheck = 'tsc --noEmit';
  }
  if (hasDatabase) {
    scripts['db:setup'] = 'node database/setup.mjs';
  }
  scripts.test = `node --test tests/app.test.${tsExt}`;

  const manifest: Record<string, any> = {
    name: slug,
    version: '1.0.0',
    private: true,
    type: 'module',
    scripts,
    dependencies: deps,
    devDependencies: devDeps
  };

  if (!isNext && !isAngular) {
    manifest.overrides = {
      rollup: 'npm:@rollup/wasm-node@4.70.1'
    };
  }

  return manifest;
}

export function buildEnvExampleContent(ctx: ScaffoldContext): string {
  const { customization: c } = ctx;
  const lines: string[] = [
    '# Environment Configuration Template',
    '# Copy this file to `.env` before starting the application: cp .env.example .env',
    '# IMPORTANT: Never commit `.env` or share private API keys or database credentials.',
    '',
    '# Server runtime & frontend dev URL',
    'NODE_ENV=development',
    'PORT=4000',
    'CORS_ORIGIN=http://localhost:5173',
    'VITE_API_URL=http://localhost:4000',
    ''
  ];

  if (c.techStack.database === 'SQLite') {
    lines.push(
      '# SQLite Database Path (local file created automatically by `npm run db:setup`)',
      'SQLITE_PATH=./database/app.db',
      ''
    );
  } else if (c.techStack.database === 'Supabase') {
    lines.push(
      '# Supabase Configuration',
      'SUPABASE_URL=https://YOUR_PROJECT.supabase.co',
      'SUPABASE_ANON_KEY=your-supabase-anon-key',
      'VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co',
      'VITE_SUPABASE_ANON_KEY=your-supabase-anon-key',
      ''
    );
  } else if (c.techStack.database !== 'None') {
    const sampleUrl =
      c.techStack.database === 'PostgreSQL'
        ? 'postgresql://USER:PASSWORD@localhost:5432/APP_DB'
        : c.techStack.database === 'MySQL'
        ? 'mysql://USER:PASSWORD@localhost:3306/APP_DB'
        : 'mongodb://USER:PASSWORD@localhost:27017/APP_DB';
    lines.push(
      `# ${c.techStack.database} Connection String`,
      `# Replace placeholders with your local or hosted ${c.techStack.database} credentials`,
      `DATABASE_URL=${sampleUrl}`,
      ''
    );
  }

  if (c.techStack.auth !== 'None' || c.ux.authFlows) {
    lines.push(
      '# Authentication & Session Security',
      '# Generate a random 32+ character string before deploying to production',
      'JWT_SECRET=replace-with-secure-random-secret',
      'SESSION_TTL_HOURS=24',
      ''
    );
  }

  if (c.techStack.auth === 'Google OAuth') {
    lines.push(
      '# Google OAuth 2.0 Credentials (configure in Google Cloud Console)',
      'GOOGLE_CLIENT_ID=',
      'GOOGLE_CLIENT_SECRET=',
      'GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback',
      ''
    );
  }

  return lines.join('\n');
}

export function buildGitignoreContent(ctx: ScaffoldContext): string {
  const isPython = ctx.customization.techStack.backend === 'Python';
  const base = [
    '# Dependencies & build outputs',
    'node_modules/',
    'dist/',
    '.next/',
    'out/',
    'coverage/',
    '',
    '# Environment variables & secrets (NEVER commit .env)',
    '.env',
    '.env.local',
    '.env.*.local',
    '',
    '# Local SQLite databases',
    '*.db',
    '*.sqlite',
    '*.sqlite-wal',
    '*.sqlite-shm',
    '',
    '# Logs & OS files',
    '*.log',
    '.DS_Store',
    'Thumbs.db'
  ];

  if (isPython) {
    base.push('', '# Python virtual environments & bytecode', '.venv/', 'venv/', '__pycache__/', '*.pyc');
  }

  return base.join('\n') + '\n';
}

export function buildConfigAndDeployFiles(ctx: ScaffoldContext): GeneratedScaffoldFile[] {
  const { customization: c } = ctx;
  const files: GeneratedScaffoldFile[] = [];
  const isTS = c.techStack.language === 'TypeScript';
  const tsExt = isTS ? 'ts' : 'js';
  const isNext = c.techStack.frontend === 'Next.js';
  const isVue = c.techStack.frontend === 'Vue';
  const hasBackend = c.techStack.backend !== 'None';
  const useTailwind = c.techStack.styling === 'Tailwind CSS';

  if (isTS) {
    const compilerOptions: Record<string, any> = isNext
      ? {
          target: 'ES2022',
          lib: ['dom', 'dom.iterable', 'esnext'],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: 'esnext',
          moduleResolution: 'bundler',
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: 'preserve',
          incremental: true
        }
      : {
          target: 'ES2022',
          useDefineForClassFields: true,
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          skipLibCheck: true,
          moduleResolution: 'bundler',
          allowImportingTsExtensions: false,
          esModuleInterop: true,
          resolveJsonModule: true,
          isolatedModules: true,
          noEmit: true,
          jsx: isVue ? 'preserve' : 'react-jsx',
          strict: true,
          noUnusedLocals: false,
          noUnusedParameters: false
        };

    files.push({
      path: 'tsconfig.json',
      language: 'json',
      content: JSON.stringify(
        {
          compilerOptions,
          include: isNext ? ['app', 'src'] : ['src', ...(c.techStack.backend === 'Node.js' ? ['server'] : [])]
        },
        null,
        2
      )
    });

    if (isVue) {
      files.push({
        path: 'src/vite-env.d.ts',
        language: 'typescript',
        content: `/// <reference types="vite/client" />\n\ndeclare module '*.vue' {\n  import type { DefineComponent } from 'vue';\n  const component: DefineComponent<{}, {}, any>;\n  export default component;\n}\n`
      });
    }
  }

  if (isNext) {
    files.push({
      path: 'next.config.mjs',
      language: 'javascript',
      content: `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true${
    hasBackend
      ? `,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: \`\${process.env.VITE_API_URL || 'http://localhost:4000'}/api/:path*\`
      }
    ];
  }`
      : ''
  }
};

export default nextConfig;
`
    });
  } else {
    const pluginImport = isVue
      ? `import vue from '@vitejs/plugin-vue';`
      : `import react from '@vitejs/plugin-react';`;
    const pluginCall = isVue ? 'vue()' : 'react()';

    files.push({
      path: `vite.config.${tsExt}`,
      language: isTS ? 'typescript' : 'javascript',
      content: `import { defineConfig } from 'vite';
${pluginImport}

export default defineConfig({
  plugins: [${pluginCall}],
  server: {
    port: 5173${
      hasBackend
        ? `,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }`
        : ''
    }
  }
});
`
    });
  }

  if (useTailwind) {
    files.push({
      path: 'tailwind.config.js',
      language: 'javascript',
      content: `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx,vue}',
    './app/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {}
  },
  plugins: []
};
`
    });
    files.push({
      path: 'postcss.config.js',
      language: 'javascript',
      content: `export default {\n  plugins: {\n    tailwindcss: {},\n    autoprefixer: {}\n  }\n};\n`
    });
  }

  // VS Code recommended extensions & workspace comfort defaults
  const recExtensions = ['bradlc.vscode-tailwindcss', 'esbenp.prettier-vscode', 'dbaeumer.vscode-eslint'];
  if (isVue) recExtensions.push('Vue.volar');
  if (c.techStack.backend === 'Python') recExtensions.push('ms-python.python');

  files.push({
    path: '.vscode/extensions.json',
    language: 'json',
    content: JSON.stringify({ recommendations: recExtensions }, null, 2)
  });

  files.push({
    path: '.vscode/settings.json',
    language: 'json',
    content: JSON.stringify(
      {
        'editor.formatOnSave': true,
        'editor.tabSize': 2,
        'files.eol': '\n'
      },
      null,
      2
    )
  });

  // Deployment configuration tailored to target & stack (ALWAYS preserve SPA rewrites so direct URLs never 404!)
  if (c.techStack.deployment === 'Vercel' || c.techStack.frontend === 'Next.js' || !isNext) {
    files.push({
      path: 'vercel.json',
      language: 'json',
      content: JSON.stringify(
        isNext
          ? {
              framework: 'nextjs',
              buildCommand: 'npm run build',
              outputDirectory: '.next'
            }
          : {
              framework: 'vite',
              buildCommand: 'npm run build',
              outputDirectory: 'dist',
              rewrites: [{ source: '/(.*)', destination: '/index.html' }]
            },
        null,
        2
      )
    });
  }

  if (c.techStack.deployment === 'Netlify' || !isNext) {
    files.push({
      path: 'netlify.toml',
      language: 'ini',
      content: `[build]\n  command = "npm run build"\n  publish = "${isNext ? '.next' : 'dist'}"\n\n[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 200\n`
    });
  }

  const hasNodeBackend = ['Node.js', 'Express', 'NestJS'].includes(c.techStack.backend);
  const hasPythonBackend = ['Python', 'FastAPI', 'Django'].includes(c.techStack.backend);
  if (hasNodeBackend || hasPythonBackend || c.techStack.deployment === 'Node Server' || c.techStack.deployment === 'Render') {
    files.push({
      path: 'render.yaml',
      language: 'yaml',
      content: hasPythonBackend
        ? `services:\n  - type: web\n    name: ${ctx.slug}-api\n    runtime: python\n    buildCommand: pip install -r backend/requirements.txt\n    startCommand: uvicorn backend.main:app --host 0.0.0.0 --port $PORT\n`
        : `services:\n  - type: web\n    name: ${ctx.slug}\n    runtime: node\n    buildCommand: npm install && npm run build\n    startCommand: npm start\n`
    });
  }

  files.push({
    path: 'Dockerfile',
    language: 'dockerfile',
    content: hasPythonBackend
      ? `FROM node:22-alpine AS frontend-builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nRUN npm run build\n\nFROM python:3.12-slim\nWORKDIR /app\nCOPY backend/requirements.txt ./backend/\nRUN pip install --no-cache-dir -r backend/requirements.txt\nCOPY backend/ ./backend/\nCOPY --from=frontend-builder /app/dist ./dist\nEXPOSE 4000\nCMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "4000"]\n`
      : `FROM node:22-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nRUN npm run build\n\nFROM node:22-alpine AS runner\nWORKDIR /app\nENV NODE_ENV=production\nCOPY --from=builder /app ./\nEXPOSE 4000\nCMD ["npm", "start"]\n`
  });

  files.push({
    path: 'docker-compose.yml',
    language: 'yaml',
    content: `services:\n  app:\n    build: .\n    ports:\n      - "4000:4000"\n    env_file:\n      - .env\n`
  });

  return files;
}

export function buildDatabaseFiles(ctx: ScaffoldContext): GeneratedScaffoldFile[] {
  const { brand, spec, customization: c, arch, seedItems } = ctx;
  const db = c.techStack.database;
  if (db === 'None') return [];

  const files: GeneratedScaffoldFile[] = [];

  if (db === 'MongoDB') {
    const mongoSchema = `// MongoDB Collection Definitions & Validation Plan for ${brand}
export const COLLECTION_DEFINITIONS = {
${c.techStack.auth !== 'None' ? `  users: { fields: ['_id', 'email', 'passwordHash', 'name', 'role', 'createdAt'], uniqueIndexes: ['email'] },\n` : ''}  records: { fields: ['_id', 'title', 'subtitle', 'category', 'price', 'metric', 'status', 'createdAt'], indexes: ['category', 'status'] },
  inquiries: { fields: ['_id', 'name', 'email', 'message', 'createdAt'], indexes: ['createdAt'] }
};
`;
    files.push({ path: 'database/schema/collections.js', language: 'javascript', content: mongoSchema });
    files.push({
      path: 'database/migrations/001_create_indexes.js',
      language: 'javascript',
      content: `// Run with mongosh "$DATABASE_URL" database/migrations/001_create_indexes.js\n${c.techStack.auth !== 'None' ? 'db.users.createIndex({ email: 1 }, { unique: true });\n' : ''}db.records.createIndex({ category: 1, status: 1 });\ndb.inquiries.createIndex({ createdAt: -1 });\nprint('MongoDB indexes verified.');\n`
    });
    files.push({
      path: 'database/seed/001_seed_data.js',
      language: 'javascript',
      content: `// Sample domain catalog seed (zero private credentials or passwords)\nconst seedItems = ${JSON.stringify(seedItems, null, 2)};\nif (typeof db !== 'undefined') {\n  seedItems.forEach(item => {\n    db.records.updateOne({ id: item.id }, { $setOnInsert: { ...item, status: 'active', createdAt: new Date() } }, { upsert: true });\n  });\n  print('Seeded ' + seedItems.length + ' catalog items.');\n}\n`
    });
    files.push({
      path: 'database/setup.mjs',
      language: 'javascript',
      content: `import 'dotenv/config';\nconsole.log('MongoDB Setup Guide for ${brand}:');\nif (!process.env.DATABASE_URL) {\n  console.log('1. Set DATABASE_URL in .env (see .env.example)');\n}\nconsole.log('2. Apply indexes: mongosh "$DATABASE_URL" database/migrations/001_create_indexes.js');\nconsole.log('3. Seed sample records: mongosh "$DATABASE_URL" database/seed/001_seed_data.js');\n`
    });
    return files;
  }

  // SQL Dialects (SQLite, PostgreSQL, MySQL)
  const mapColType = (type: string) => {
    if (db === 'PostgreSQL') {
      if (type === 'DATETIME') return 'TIMESTAMPTZ';
      return type;
    }
    if (db === 'MySQL') {
      if (type === 'TEXT') return 'VARCHAR(255)';
      return type;
    }
    return type;
  };

  const escapeSql = (val: string) => val.replace(/'/g, "''");
  const mainTable =
    spec.category === 'Ecommerce'
      ? 'products'
      : spec.category === 'Blog'
      ? 'articles'
      : spec.category === 'Education'
      ? 'courses'
      : 'workspace_items';

  const tablesSql = arch.databaseTables
    .map(t => {
      const cols = t.columns.map(col => {
        let notes = col.notes;
        if (db === 'MySQL' && col.name === 'id' && notes === 'PRIMARY KEY') {
          return `  ${col.name} VARCHAR(64) PRIMARY KEY`;
        }
        if (db === 'PostgreSQL') {
          notes = notes.replace(/"([^"]+)"/g, "'$1'");
        } else {
          notes = notes.replace(/"([^"]+)"/g, "'$1'");
        }
        return `  ${col.name} ${mapColType(col.type)} ${notes}`.trimEnd();
      });
      return `CREATE TABLE IF NOT EXISTS ${t.name} (\n${cols.join(',\n')}\n);`;
    })
    .join('\n\n');

  const migration001 = `-- Migration 001: Initial Tables (${db}) for ${brand}\n-- Generated cleanly with zero sensitive seed credentials\n\n${tablesSql}\n`;
  const migration002Lines = [
    `-- Migration 002: Relational Indexes & Audit Columns (${db})`,
    `CREATE INDEX IF NOT EXISTS idx_${mainTable}_category ON ${mainTable}(category);`,
    `CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at);`
  ];
  if (c.techStack.auth !== 'None') {
    migration002Lines.push(
      `ALTER TABLE ${mainTable} ADD COLUMN owner_id ${db === 'MySQL' ? 'VARCHAR(64)' : 'TEXT'};`
    );
  }
  const migration002 = migration002Lines.join('\n') + '\n';

  const seedSqlLines = [
    `-- Non-sensitive domain catalog seed data for ${brand} (${spec.category})`,
    ...seedItems.map(
      item =>
        `INSERT INTO ${mainTable} (id, title, category, status) VALUES ('${escapeSql(item.id)}', '${escapeSql(item.title)}', '${escapeSql(item.category)}', 'active') ON CONFLICT DO NOTHING;`
    )
  ];
  const seedSql =
    db === 'MySQL'
      ? seedSqlLines.map(l => l.replace('INSERT INTO', 'INSERT IGNORE INTO').replace(' ON CONFLICT DO NOTHING;', ';')).join('\n') + '\n'
      : seedSqlLines.join('\n') + '\n';

  files.push({ path: 'database/schema/001_schema.sql', language: 'sql', content: migration001 });
  files.push({ path: 'database/migrations/001_initial_tables.sql', language: 'sql', content: migration001 });
  files.push({ path: 'database/migrations/002_indexes_and_relationships.sql', language: 'sql', content: migration002 });
  files.push({ path: 'database/seed/001_seed_data.sql', language: 'sql', content: seedSql });
  // Keep server/db/schema.sql for workspace convenience
  files.push({ path: 'server/db/schema.sql', language: 'sql', content: migration001 + '\n' + migration002 });

  if (db === 'SQLite') {
    files.push({
      path: 'database/setup.mjs',
      language: 'javascript',
      content: `import fs from 'node:fs';
import path from 'node:path';

const dbPath = process.env.SQLITE_PATH || path.resolve(process.cwd(), 'database', 'app.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

try {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dbPath);
  const files = [
    'database/migrations/001_initial_tables.sql',
    'database/migrations/002_indexes_and_relationships.sql',
    'database/seed/001_seed_data.sql'
  ];
  for (const rel of files) {
    const sql = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    try {
      db.exec(sql);
    } catch (err) {
      if (!String(err.message).includes('duplicate column')) throw err;
    }
  }
  console.log(\`[DB Setup] SQLite initialized cleanly at \${dbPath}\`);
} catch (err) {
  console.error('[DB Setup] Requires Node.js v22.5+ (node:sqlite) or sqlite3 CLI:', err.message);
  process.exit(1);
}
`
    });
  } else {
    files.push({
      path: 'database/setup.mjs',
      language: 'javascript',
      content: `import 'dotenv/config';\nconsole.log('${db} Migration & Seed Checklist for ${brand}:');\nconsole.log('1. Configure connection environment variables in .env (.env.example)');\nconsole.log('2. Apply schema migration: database/migrations/001_initial_tables.sql');\nconsole.log('3. Apply indexes migration: database/migrations/002_indexes_and_relationships.sql');\nconsole.log('4. Run sample seed script: database/seed/001_seed_data.sql');\n`
    });
  }

  return files;
}

export function buildFolderTreeDiagram(ctx: ScaffoldContext): string {
  const { slug, customization: c } = ctx;
  const ext = c.techStack.language === 'TypeScript' ? 'tsx' : 'jsx';
  const tsExt = c.techStack.language === 'TypeScript' ? 'ts' : 'js';
  const isVue = c.techStack.frontend === 'Vue';
  const isNext = c.techStack.frontend === 'Next.js';
  const lines = [`${slug}/`];

  if (isNext) {
    lines.push('├── app/');
    lines.push(`│   └── page.${ext}`);
  } else {
    lines.push('├── index.html');
    lines.push(`├── vite.config.${tsExt}`);
  }

  lines.push('├── src/');
  lines.push('│   ├── assets/');
  lines.push('│   │   └── brand-mark.svg');
  if (!isVue) {
    lines.push('│   ├── components/');
    lines.push(`│   │   ├── Navbar.${ext}`);
    lines.push(`│   │   ├── HeroSection.${ext}`);
    lines.push(`│   │   └── InteractiveCatalog.${ext}`);
    lines.push('│   ├── pages/');
    lines.push(`│   │   └── PageRouterView.${ext}`);
    lines.push('│   ├── hooks/');
    lines.push(`│   │   └── useThemeTokens.${tsExt}`);
  }
  lines.push('│   ├── services/');
  lines.push(`│   │   └── apiClient.${tsExt}`);
  lines.push('│   ├── data/');
  lines.push(`│   │   └── siteConfig.${tsExt}`);
  lines.push('│   ├── styles/');
  lines.push('│   │   ├── tokens.css');
  lines.push('│   │   └── index.css');
  lines.push(`│   └── ${isVue ? 'App.vue' : `App.${ext}`}`);

  if (c.techStack.backend === 'Node.js') {
    lines.push('├── server/');
    lines.push(`│   └── server.${tsExt}`);
  } else if (c.techStack.backend === 'Python') {
    lines.push('├── backend/');
    lines.push('│   ├── main.py');
    lines.push('│   └── requirements.txt');
  }

  if (c.techStack.database !== 'None') {
    lines.push('├── database/');
    lines.push('│   ├── schema/');
    lines.push('│   ├── migrations/');
    lines.push('│   ├── seed/');
    lines.push('│   └── setup.mjs');
  }

  lines.push('├── docs/');
  lines.push('│   ├── INSTALLATION.md');
  lines.push('│   ├── DEVELOPMENT.md');
  lines.push('│   ├── DEPLOYMENT.md');
  lines.push('│   └── API_DOCUMENTATION.md');
  lines.push('├── tests/');
  lines.push(`│   └── app.test.${tsExt}`);
  lines.push('├── .vscode/');
  lines.push('├── .env.example');
  lines.push('├── .gitignore');
  lines.push('├── package.json');
  lines.push('└── README.md');
  return lines.join('\n');
}

export function buildDocumentationFiles(
  ctx: ScaffoldContext,
  manifest: ReturnType<typeof buildPackageManifestData>
): GeneratedScaffoldFile[] {
  const { brand, slug, purpose, spec, customization: c, arch, routes } = ctx;
  const scriptKeys = Object.keys(manifest.scripts || {});
  const scriptDocs = scriptKeys
    .map(k => `- \`npm run ${k}\` — runs \`${manifest.scripts[k]}\``)
    .join('\n');

  const folderTree = buildFolderTreeDiagram(ctx);
  const tsExt = c.techStack.language === 'TypeScript' ? 'ts' : 'js';
  const hasNodeBackend = c.techStack.backend === 'Node.js';
  const hasPythonBackend = c.techStack.backend === 'Python';
  const hasDb = c.techStack.database !== 'None';

  const readme = `# ${brand}

${purpose}

## 1. Project Overview
- **Category:** ${spec.category}
- **Target Audience:** ${spec.targetAudience}
- **Design Style:** ${c.uiDesign.style} · Hero: ${c.uiDesign.heroLayout} · Cards: ${c.uiDesign.cardStyle} · Buttons: ${c.uiDesign.buttonStyle}
- **Typography:** Headings \`${c.typography.headingFont}\` (${c.typography.headingSize}px), Body \`${c.typography.bodyFont}\` (${c.typography.bodySize}px)
- **Motion Intensity:** ${c.animations.intensity}

## 2. Technology Stack
- **Frontend:** ${c.techStack.frontend} (${c.techStack.language})
- **Styling:** ${c.techStack.styling}
- **Backend:** ${c.techStack.backend}
- **Database:** ${c.techStack.database}
- **Authentication:** ${c.techStack.auth}
- **Content Language:** ${c.techStack.contentLanguage}
- **Deployment Target:** ${c.techStack.deployment}

## 3. Folder Structure
\`\`\`text
${folderTree}
\`\`\`

## 4. Prerequisites
- **Node.js** v20.x or v22.x+ (\`node -v\`) and **npm** v10+
- **Visual Studio Code** (recommended editor)
${hasPythonBackend ? '- **Python 3.10+** and `pip` (for the FastAPI backend)\n' : ''}${
    c.techStack.database === 'PostgreSQL'
      ? '- PostgreSQL 15+ instance\n'
      : c.techStack.database === 'MySQL'
      ? '- MySQL 8+ instance\n'
      : c.techStack.database === 'MongoDB'
      ? '- MongoDB 7+ instance\n'
      : ''
  }

## 5. Installation & VS Code Quick Start
1. Extract \`${slug}-buildex.zip\` into a clean folder.
2. Open the extracted \`${slug}\` folder in **Visual Studio Code** (\`File -> Open Folder\`).
3. Open the VS Code integrated terminal (\`Ctrl + \`\`).
4. Install dependencies:
\`\`\`bash
npm install
${hasPythonBackend ? 'pip install -r backend/requirements.txt\n' : ''}\`\`\`
5. Create your local environment file from \`.env.example\`:
\`\`\`bash
cp .env.example .env
\`\`\`
${hasDb ? `6. Initialize the database:\n\`\`\`bash\nnpm run db:setup\n\`\`\`\n` : ''}
## 6. Available Commands
Only scripts defined in \`package.json\`:
${scriptDocs}

## 7. Development & Production Workflow
\`\`\`bash
# Start local development
npm run dev

# Validate build & run tests
npm test
npm run build
${manifest.scripts.start ? '\n# Start production server\nnpm start' : ''}
\`\`\`

## 8. Additional Documentation
- [Installation & VS Code Setup](docs/INSTALLATION.md)
- [Development Guide](docs/DEVELOPMENT.md)
- [Deployment Guide (Vercel, Netlify, Render, Railway)](docs/DEPLOYMENT.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
`;

  const installation = `# Installation & Visual Studio Code Setup Guide

Follow these steps to run **${brand}** independently on your machine in Visual Studio Code.

## Step 1 — Extract & Open in VS Code
1. Unzip \`${slug}-buildex.zip\` to a clean working directory (for example \`~/Projects/${slug}\`).
2. Launch **Visual Studio Code**.
3. Click **File → Open Folder...** and select \`${slug}\`.
4. When prompted, install the recommended extensions defined in \`.vscode/extensions.json\`.

## Step 2 — Install Dependencies
Open the integrated terminal in VS Code (**Terminal → New Terminal** or press \`Ctrl + \`\`) and run:

\`\`\`bash
npm install
\`\`\`
${
  hasPythonBackend
    ? `
Install Python backend dependencies:

\`\`\`bash
python -m venv .venv
# On Windows PowerShell: .venv\\Scripts\\Activate.ps1
# On macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
\`\`\`
`
    : ''
}
## Step 3 — Configure Environment Variables
Copy the safe template and customize values locally:

\`\`\`bash
cp .env.example .env
\`\`\`

Edit \`.env\` in VS Code and supply your own local configuration values (never commit \`.env\`).

## Step 4 — Database Setup
${
  hasDb
    ? `Run the included setup helper:

\`\`\`bash
npm run db:setup
\`\`\`

- SQLite databases are created locally using \`database/migrations/\` and seeded cleanly from \`database/seed/001_seed_data.sql\`.
- Managed PostgreSQL/MySQL/MongoDB instances use \`DATABASE_URL\` from \`.env\` and the migration scripts under \`database/migrations/\`.`
    : 'No external database configuration is required for this project configuration.'
}

## Step 5 — Run Locally
\`\`\`bash
npm run dev
\`\`\`
${hasPythonBackend ? '\nIn a second VS Code terminal tab, run the FastAPI backend:\n```bash\nnpm run dev:backend\n```\n' : ''}
`;

  const development = `# Development Guide — ${brand}

## Architecture Overview
- **Zero Platform Lock-In:** This project runs cleanly standalone using standard ${c.techStack.frontend}, ${c.techStack.styling}, and ${c.techStack.backend === 'None' ? 'static client state' : c.techStack.backend}.
- **Design Tokens:** All visual variables live in \`src/styles/tokens.css\` (\`--primary-color\`, \`--secondary-color\`, \`--accent-color\`, \`--background-color\`, \`--heading-color\`, \`--body-color\`, \`--font-heading\`, \`--font-body\`, \`--motion-duration\`). Updating tokens updates the entire UI consistently.

## Configured Pages
${routes.map(r => `- \`${r.slug}\` — **${r.name}** (${r.purpose})`).join('\n')}

## Key Directories
- \`src/components/\` — Reusable navigation, hero section, and interactive catalog views.
- \`src/pages/\` — Route page switchers, pricing, dashboard, contact, FAQ, and auth views.
- \`src/hooks/\` — Shared React hooks (\`useThemeTokens.${tsExt}\`) for reading active CSS tokens and reduced-motion preferences.
- \`src/services/\` — Typed API helper (\`apiClient.${tsExt}\`) with graceful error handling.
${hasNodeBackend ? `- \`server/server.${tsExt}\` — Express REST API and static \`dist/\` production host.\n` : ''}${hasPythonBackend ? '- `backend/main.py` — FastAPI REST service with CORS and Pydantic validation.\n' : ''}- \`tests/\` — Native Node test runner suite (\`npm test\`).
`;

  const deployment = `# Deployment Guide — ${brand}

> **Important:** Downloading the source ZIP packages your code for deployment, but does not deploy your site automatically. Follow the provider steps below matching your chosen architecture.

## Selected Stack Summary
- **Frontend:** ${c.techStack.frontend} (\`npm run build\`)
- **Backend:** ${c.techStack.backend}
- **Database:** ${c.techStack.database}
- **Configured Hosting Preference:** ${c.techStack.deployment}

---

## Option A — Vercel (Frontend / Next.js)
1. Push your extracted repository to GitHub/GitLab.
2. Import the repository in the Vercel dashboard (a preconfigured \`vercel.json\` is included).
3. Verify settings:
   - **Build Command:** \`npm run build\`
   - **Output Directory:** \`${c.techStack.frontend === 'Next.js' ? '.next' : 'dist'}\`
4. Add environment variables from \`.env.example\` (such as \`VITE_API_URL\` pointing to your deployed backend if enabled).

## Option B — Netlify (Static / SPA)
1. Connect your repository in Netlify (a \`netlify.toml\` SPA redirect configuration is included).
2. Set **Build command** to \`npm run build\` and **Publish directory** to \`dist\`.
3. Add environment variables in **Site Configuration → Environment variables**.

## Option C — Render (Full-Stack Web Service)
\`render.yaml\` is included in the project root:
${
  hasPythonBackend
    ? `- **Build Command:** \`pip install -r backend/requirements.txt && npm install && npm run build\`\n- **Start Command:** \`uvicorn backend.main:app --host 0.0.0.0 --port $PORT\``
    : `- **Build Command:** \`npm install && npm run build\`\n- **Start Command:** \`npm start\``
}
- Add required environment variables (\`NODE_ENV=production\`, \`PORT\`, \`DATABASE_URL\`, \`JWT_SECRET\`) in the Render Environment panel.

## Option D — Railway / Docker
1. Connect your Git repository on Railway, or build the included \`Dockerfile\` / \`docker-compose.yml\`:
\`\`\`bash
docker build -t ${slug} .
docker run -p 4000:4000 --env-file .env ${slug}
\`\`\`

## Database Hosting & Custom Domains
${
  hasDb
    ? `- Provision ${c.techStack.database} on Neon, Supabase, Render PostgreSQL, Railway, or MongoDB Atlas.\n- Copy the provider connection string into \`DATABASE_URL\` (never commit it) and apply \`database/migrations/*.sql\`.`
    : '- Configure your custom DNS \`A\` / \`CNAME\` records inside your hosting provider dashboard with automatic TLS/HTTPS.'
}
- Always verify \`npm run build\` locally before pushing to production.
`;

  const apiDocs =
    c.techStack.backend === 'None'
      ? `# API Documentation\n\nThis project is configured as a **Frontend-only** application without a custom backend runtime.\nAll client interactions run locally in the browser. To connect an external API later, set \`VITE_API_URL\` in \`.env\` and update \`src/services/apiClient.${tsExt}\`.\n`
      : `# API Documentation — ${brand}

**Runtime:** ${c.techStack.backend} (Default local port: \`4000\`, proxied under \`/api/*\` during \`npm run dev\`).

## Endpoints
${arch.apiEndpoints
  .map(
    ep => `### \`${ep.method} ${ep.path}\`
- **Purpose:** ${ep.purpose}`
  )
  .join('\n\n')}

## Database Tables / Models
${
  arch.databaseTables.length === 0
    ? 'No persistent tables configured.'
    : arch.databaseTables
        .map(
          t => `### \`${t.name}\`
${t.columns.map(col => `- \`${col.name}\` (${col.type}) — ${col.notes}`).join('\n')}`
        )
        .join('\n\n')
}
`;

  return [
    { path: 'README.md', language: 'markdown', content: readme },
    { path: 'docs/INSTALLATION.md', language: 'markdown', content: installation },
    { path: 'docs/DEVELOPMENT.md', language: 'markdown', content: development },
    { path: 'docs/DEPLOYMENT.md', language: 'markdown', content: deployment },
    { path: 'docs/API_DOCUMENTATION.md', language: 'markdown', content: apiDocs }
  ];
}
