import { defineConfig, devices } from '@playwright/test';

// The only part of Node's `process` this file reads.
declare const process: { env: Record<string, string | undefined> };

// The built interface, driven in a real browser. Each test loads the page afresh, and the
// invented data lives in the page, so no test sees what another changed.
const port = 5190;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	use: {
		baseURL: `http://127.0.0.1:${port}`,
		launchOptions: {
			// Extra arguments for the browser, on a machine that needs them to start it.
			args: (process.env.DUPLEX_BROWSER_ARGS ?? '').split(' ').filter(Boolean)
		}
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
		url: `http://127.0.0.1:${port}`,
		reuseExistingServer: false
	}
});
