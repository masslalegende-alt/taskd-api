import { existsSync } from 'node:fs';
import { z } from 'zod';

// Le README dit « copier .env.example puis pnpm dev », mais rien ne lisait
// ce fichier : les variables étaient absentes au démarrage. Node sait le
// faire tout seul (process.loadEnvFile, sans dépendance). Les variables
// déjà présentes dans l'environnement restent prioritaires, donc les tests
// et les conteneurs ne sont pas perturbés.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const schema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3002),
  DATABASE_URL: z.string().url(),
  AUTH_SERVICE_URL: z
    .string()
    .url()
    .transform((value) => value.replace(/\/$/, '')),
  INTERNAL_SERVICE_TOKEN: z.string().min(1),
  FILE_SIGNING_SECRET: z.string().min(32),
  FILE_STORAGE_DIR: z.string().default('./uploads'),
  PUBLIC_API_ORIGIN: z
    .string()
    .url()
    .default('http://localhost:8080')
    .transform((value) => value.replace(/\/$/, '')),
});

export const env = schema.parse(process.env);
