import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// Cau hinh Vitest cho cac bo kiem thu don vi cua GraphLint
export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared')
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts']
  }
});
