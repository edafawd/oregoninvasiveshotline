import { join, resolve } from "node:path";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), "");

	const port = Number(env.DJANGO_VITE_DEV_SERVER_PORT) || 5173;
	// In a GitHub Codespace the browser loads Vite from the forwarded https address, not localhost.
	const codespace =
		env.CODESPACE_NAME && env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
			? {
					viteHost: `${env.CODESPACE_NAME}-${port}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`,
					appOrigin: `https://${env.CODESPACE_NAME}-${env.APP_PORT || 8000}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`,
				}
			: null;

	const INPUT_DIR = "./frontend";
	const OUTPUT_DIR = "./frontend/dist";

	return {
		plugins: [
			react(),
			babel({
				presets: [reactCompilerPreset()],
			}),
		],
		resolve: {
			alias: {
				"@": resolve(INPUT_DIR, "src"),
			},
		},
		root: resolve(INPUT_DIR),
		base: "/static/",
		server: {
			host: "0.0.0.0",
			port,
			watch: {
				usePolling: true,
			},
			...(codespace && {
				origin: `https://${codespace.viteHost}`,
				allowedHosts: [codespace.viteHost],
				cors: { origin: codespace.appOrigin },
				hmr: { host: codespace.viteHost, protocol: "wss", clientPort: 443 },
			}),
		},
		build: {
			manifest: "manifest.json",
			emptyOutDir: true,
			outDir: resolve(OUTPUT_DIR),
			rollupOptions: {
				input: {
					main: join(INPUT_DIR, "/src/main.tsx"),
					css: join(INPUT_DIR, "/src/main.css"),
				},
			},
		},
	};
});
