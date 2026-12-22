import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/design-systems.test.ts', 'tests/page-planner.test.ts'],
    exclude: ['data/**', 'node_modules/**', 'dist/**']
  }
});
