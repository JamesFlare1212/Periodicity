import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { appTemplatePlugin } from './scripts/app-template.js';

export default defineConfig(({ isPreview }) => ({
	plugins: [react(), tailwindcss(), appTemplatePlugin()],
	publicDir: 'static',
	appType: isPreview ? 'mpa' : 'spa',
	build: { outDir: 'build', assetsDir: '_app/assets' }
}));
