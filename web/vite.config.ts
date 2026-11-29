import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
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

	server: {
		// One fixed port, so a second copy fails loudly beside one that is already running.
		port: 5174,
		strictPort: true,
		// The stylesheet lives beside the specimen page, outside this folder.
		fs: { allow: ['../design'] }
	}
});
