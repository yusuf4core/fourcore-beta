import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)), "bun:test": "vitest" } },
  test: { include: ["tests/**/*.test.mjs"], maxWorkers: 2 },
});