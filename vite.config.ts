import { fontSubsets } from './scripts/font-subsets.js';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { appTemplatePlugin } from './scripts/app-template.js';

export default defineConfig(({ isPreview }) => ({
	plugins: [fontSubsets(), react(), tailwindcss(), appTemplatePlugin()],
	publicDir: 'static',
	appType: isPreview ? 'mpa' : 'spa',
	build: {
		modulePreload: { polyfill: false },
		outDir: 'build',
		assetsDir: '_app/assets',
		rolldownOptions: {
			output: {
				codeSplitting: {
					includeDependenciesRecursively: false,
					groups: [
						{
							name: 'configuration',
							test: /\/src\/.*\/(?:atom|atom-geometry|configuration|notation|electron-configuration)\.ts$/
						}
					]
				}
			}
		}
	}
}));
