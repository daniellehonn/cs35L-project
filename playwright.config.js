import { defineConfig } from '@playwright/test'

export default defineConfig({
  testIgnore: ['src/**', 'node_modules/**'],
})