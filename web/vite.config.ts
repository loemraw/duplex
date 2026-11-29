/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// The interface is built to plain files that any server can hand out. An address that
			// is not one of those files gets 200.html, and the view is drawn on the device.
			adapter: adapter({ fallback: '200.html' })
		})
	],

	// One fixed address, so a second server fails loudly beside one that is already running.
	server: { host: '127.0.0.1', port: 5174, strictPort: true },

	// Tests run in a time zone behind UTC, so code that reads a date as UTC fails them.
	test: { include: ['src/**/*.test.ts'], env: { TZ: 'America/Los_Angeles' } },

	// Tests draw components with the browser's build of Svelte.
	...(mode === 'test' ? { resolve: { conditions: ['browser'] } } : {})
}));
