import { defineConfig } from 'vitest/config';

// On ne teste QUE les sources de tests/ : sans ce fichier, vitest exécute
// aussi les fichiers compilés de dist/ et chaque test tourne deux fois
// (les compteurs étaient gonflés en double).
export default defineConfig({
  test: {
    include: ['tests/**/*.spec.ts'],
  },
});
