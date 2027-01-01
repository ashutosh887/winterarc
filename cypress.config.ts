import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    // The tests run against the production build served by `vite preview`, not the dev server.
    baseUrl: 'http://localhost:4399',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    setupNodeEvents() {},
  },
})
