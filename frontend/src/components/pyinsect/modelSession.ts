import wasmPath from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import type { InferenceSession } from "onnxruntime-web/wasm";

/** Called with the share of a download that is done, from 0 to 1. */
export type ProgressCallback = (progress: number) => void;

interface ModelFile {
	fileName: string;
	bytes: number;
}

const sessions = new Map<string, Promise<InferenceSession>>();

/** Loads the AI runtime on demand, because it is large. */
export async function loadRuntime() {
	const ort = await import("onnxruntime-web/wasm");
	// The dev server runs on another origin, so resolve against this module.
	ort.env.wasm.wasmPaths = { wasm: new URL(wasmPath, import.meta.url).href };
	// More threads need cross-origin isolation, which would block other content.
	ort.env.wasm.numThreads = 1;
	return ort;
}

/** Downloads a file while reporting progress. */
async function download(
	url: string,
	expectedBytes: number,
	onProgress?: ProgressCallback,
) {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error(`Model download failed: ${response.status}`);
	}

	const chunks: Uint8Array<ArrayBuffer>[] = [];
	let received = 0;
	const reader = response.body.getReader();
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		received += value.length;
		onProgress?.(Math.min(1, received / expectedBytes));
	}
	return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/**
 * Downloads and starts a model. Later calls share the same session.
 * @param baseUrl - Folder the models are served from.
 * @param model - Model to load.
 * @param onProgress - Receives download progress, if this call starts the download.
 */
export function loadModel(
	baseUrl: string,
	model: ModelFile,
	onProgress?: ProgressCallback,
): Promise<InferenceSession> {
	const url = baseUrl + model.fileName;
	const existing = sessions.get(url);
	if (existing) return existing;

	const session = Promise.all([
		loadRuntime(),
		download(url, model.bytes, onProgress),
	]).then(([ort, data]) =>
		ort.InferenceSession.create(data, { executionProviders: ["wasm"] }),
	);
	sessions.set(url, session);
	// Forget failures so that the user can try again.
	session.catch(() => sessions.delete(url));
	return session;
}
