import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss()
  ],
  server: {
    https: {
      key: fs.readFileSync(new URL('../backend/certs/key.pem', import.meta.url)),
      cert: fs.readFileSync(new URL('../backend/certs/cert.pem', import.meta.url)),
      minVersion: 'TLSv1.2'
    },
    host: 'localhost',
    port: 5413
  }
})
