import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['test/bench/spend-live.bench.ts'], testTimeout: 5_400_000, hookTimeout: 600_000 } });
