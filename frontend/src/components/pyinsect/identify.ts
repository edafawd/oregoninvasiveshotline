import * as ort from "onnxruntime-web/wasm";
import { PYINSECT_CLASSES, PYINSECT_MODEL } from "./data";

// Runs the Pyinsect insect model in the browser. This is a TypeScript copy of identify() in
// wizkidzai/pyinsect assets/app.js: the photo is prepared exactly like Pillow does in training
// (resize the short side to 256, centre crop 224, ImageNet colours), so the answers match the Pyinsect site.

// The runtime's WebAssembly files come from the CDN, so they don't have to be bundled.
ort.env.wasm.wasmPaths =
	"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
ort.env.wasm.numThreads = 1;

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];
const SIZE = 224;
// The photo is read in strips of this many rows, so big phone photos don't run out of memory.
const BAND = 64;

/** One of the model's guesses. */
export type Guess = {
	/** Model class, like "agrilus_planipennis". */
	species: string;
	/** Common name, like "Emerald Ash Borer". */
	name: string;
	/** Scientific name, like "Agrilus planipennis". */
	scientific: string;
	/** How sure the model is, in percent. */
	confidence: number;
};

/**
 * What the model thinks of a photo.
 * "not_listed": not like any insect it knows. "unable": less than 50% sure. "ok": a real answer.
 */
export type Verdict = "ok" | "unable" | "not_listed";

/**
 * The model's answer for one photo. lowQuality: the photo is blurry or very small, so the answer
 * may be shakier (it is still used).
 */
export type Identification = {
	top3: Guess[];
	verdict: Verdict;
	lowQuality: boolean;
};

// Below this the photo counts as blurry: the same check and number as the Pyinsect site
// (sharpness() in wizkidzai/pyinsect assets/app.js, calibrated on 300 photos).
const BLUR_THRESHOLD = 40;

/**
 * How sharp a photo is: the strongest edge detail (Laplacian variance) in a 4×4 grid of tiles of a
 * grey copy at most 512 px long, so a sharp insect on a soft background still counts as sharp.
 * @param bmp - The photo.
 */
function sharpness(bmp: ImageBitmap) {
	const s = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
	const w = Math.max(3, Math.round(bmp.width * s));
	const h = Math.max(3, Math.round(bmp.height * s));
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) return Number.POSITIVE_INFINITY;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(bmp, 0, 0, w, h);
	const d = ctx.getImageData(0, 0, w, h).data;
	canvas.width = 0;
	canvas.height = 0;
	const g = new Float32Array(w * h);
	for (let i = 0; i < w * h; i++) {
		g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
	}
	const sum = new Float64Array(16);
	const sq = new Float64Array(16);
	const n = new Float64Array(16);
	for (let y = 1; y < h - 1; y++) {
		const ty = Math.min(3, Math.floor(((y - 1) * 4) / (h - 2)));
		for (let x = 1; x < w - 1; x++) {
			const i = y * w + x;
			const v = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
			const t = ty * 4 + Math.min(3, Math.floor(((x - 1) * 4) / (w - 2)));
			sum[t] += v;
			sq[t] += v * v;
			n[t]++;
		}
	}
	let best = 0;
	for (let t = 0; t < 16; t++) {
		if (n[t]) best = Math.max(best, sq[t] / n[t] - (sum[t] / n[t]) ** 2);
	}
	return best;
}

type Weights = { min: number; w: number[] };

let mainSession: Promise<ort.InferenceSession> | null = null;
let lowresSession: Promise<ort.InferenceSession> | null = null;

/**
 * Downloads a model file, reporting how far along it is (0 to 100).
 * @param url - Where the model file is.
 * @param expectedSize - Size in bytes, used when the server doesn't say.
 * @param onProgress - Called with the percent downloaded.
 */
async function download(
	url: string,
	expectedSize: number,
	onProgress?: (percent: number) => void,
) {
	const res = await fetch(url);
	if (!res.ok || !res.body) {
		throw new Error(`Could not download the AI (${res.status}).`);
	}
	const size = Number(res.headers.get("content-length")) || expectedSize;
	const reader = res.body.getReader();
	const chunks: Uint8Array[] = [];
	let got = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		got += value.length;
		onProgress?.(Math.min(100, Math.round((got / size) * 100)));
	}
	const buf = new Uint8Array(got);
	let offset = 0;
	for (const chunk of chunks) {
		buf.set(chunk, offset);
		offset += chunk.length;
	}
	return buf;
}

/**
 * Loads the main model once. Later calls reuse it.
 * @param onProgress - Called with the percent downloaded.
 */
export function loadModel(onProgress?: (percent: number) => void) {
	if (!mainSession) {
		mainSession = download(PYINSECT_MODEL.url, PYINSECT_MODEL.size, onProgress)
			.then((buf) =>
				ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }),
			)
			.catch((error) => {
				mainSession = null;
				throw error;
			});
	}
	return mainSession;
}

/** Loads the model for small photos the first time one comes along. */
function loadLowresModel() {
	if (!lowresSession) {
		lowresSession = download(
			PYINSECT_MODEL.lowres.url,
			PYINSECT_MODEL.lowres.size,
		)
			.then((buf) =>
				ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }),
			)
			.catch((error) => {
				lowresSession = null;
				throw error;
			});
	}
	return lowresSession;
}

/**
 * Pillow's bilinear resize weights for one axis (antialiased when shrinking).
 * @param inSize - Source length in pixels.
 * @param outSize - Resized length in pixels.
 * @param from - First output pixel wanted.
 * @param count - How many output pixels.
 */
function pilCoeffs(
	inSize: number,
	outSize: number,
	from: number,
	count: number,
) {
	const scale = inSize / outSize;
	const fscale = Math.max(scale, 1);
	const res: Weights[] = [];
	for (let o = from; o < from + count; o++) {
		const center = (o + 0.5) * scale;
		const min = Math.max(Math.trunc(center - fscale + 0.5), 0);
		const max = Math.min(Math.trunc(center + fscale + 0.5), inSize);
		const w: number[] = [];
		let sum = 0;
		for (let x = min; x < max; x++) {
			const t = Math.abs((x - center + 0.5) / fscale);
			const v = t < 1 ? 1 - t : 0;
			w.push(v);
			sum += v;
		}
		res.push({ min, w: w.map((v) => v / sum) });
	}
	return res;
}

/**
 * Rounds like Python's round(): halves go to the even number.
 * @param v - Number to round.
 */
function roundHalfEven(v: number) {
	const f = Math.floor(v);
	const d = v - f;
	return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f;
}

/**
 * Turns a photo into the model's input: short side 256, centre 224×224, ImageNet colours, CHW.
 * @param bmp - The photo, decoded without colour conversion.
 */
function preprocess(bmp: ImageBitmap) {
	const { width: w, height: h } = bmp;
	const [nw, nh] =
		w < h ? [256, Math.trunc((h * 256) / w)] : [Math.trunc((w * 256) / h), 256];
	const cx = pilCoeffs(w, nw, roundHalfEven((nw - SIZE) / 2), SIZE);
	const cy = pilCoeffs(h, nh, roundHalfEven((nh - SIZE) / 2), SIZE);

	// Horizontal pass, rounded to 8 bits like Pillow, only over the rows the crop needs.
	const y0 = cy[0].min;
	const y1 = cy[SIZE - 1].min + cy[SIZE - 1].w.length;
	const mid = new Uint8ClampedArray((y1 - y0) * SIZE * 3);
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = Math.min(BAND, y1 - y0);
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) throw new Error("This browser can't read photos.");
	ctx.imageSmoothingEnabled = false;
	for (let top = y0; top < y1; top += BAND) {
		const rows = Math.min(BAND, y1 - top);
		ctx.clearRect(0, 0, w, canvas.height);
		ctx.drawImage(bmp, 0, top, w, rows, 0, 0, w, rows);
		const src = ctx.getImageData(0, 0, w, rows).data;
		for (let y = top; y < top + rows; y++) {
			const row = (y - top) * w * 4;
			const outRow = (y - y0) * SIZE * 3;
			for (let x = 0; x < SIZE; x++) {
				const { min, w: k } = cx[x];
				let r = 0;
				let g = 0;
				let b = 0;
				for (let i = 0; i < k.length; i++) {
					const p = row + (min + i) * 4;
					r += src[p] * k[i];
					g += src[p + 1] * k[i];
					b += src[p + 2] * k[i];
				}
				mid[outRow + x * 3] = Math.round(r);
				mid[outRow + x * 3 + 1] = Math.round(g);
				mid[outRow + x * 3 + 2] = Math.round(b);
			}
		}
	}
	canvas.width = 0;
	canvas.height = 0;

	// Vertical pass, then normalise into CHW.
	const out = new Float32Array(3 * SIZE * SIZE);
	const plane = SIZE * SIZE;
	for (let y = 0; y < SIZE; y++) {
		const { min, w: k } = cy[y];
		for (let x = 0; x < SIZE; x++) {
			for (let ch = 0; ch < 3; ch++) {
				let v = 0;
				for (let i = 0; i < k.length; i++) {
					v += mid[((min - y0 + i) * SIZE + x) * 3 + ch] * k[i];
				}
				v = Math.min(255, Math.max(0, Math.round(v)));
				out[ch * plane + y * SIZE + x] = (v / 255 - MEAN[ch]) / STD[ch];
			}
		}
	}
	return new ort.Tensor("float32", out, [1, 3, SIZE, SIZE]);
}

/**
 * Turns the model's raw scores into probabilities.
 * @param logits - Raw scores.
 */
function softmax(logits: number[]) {
	const max = Math.max(...logits);
	const e = logits.map((v) => Math.exp(v - max));
	const sum = e.reduce((a, b) => a + b, 0);
	return e.map((v) => v / sum);
}

/**
 * Decides what the answer means, like the Pyinsect site.
 * @param best - The top guess.
 * @param sim - How close the photo is to the nearest known insect, if the model says.
 * @param cutoff - Below this closeness the photo is "not listed".
 */
function verdictFor(best: Guess, sim: number | null, cutoff: number): Verdict {
	const always = (PYINSECT_MODEL.alwaysReport as Record<string, number>)[
		best.species
	];
	if (always != null && best.confidence >= always) return "ok";
	if (best.species === PYINSECT_MODEL.otherClass) return "not_listed";
	if (sim != null && sim < cutoff) return "not_listed";
	if (best.confidence < PYINSECT_MODEL.minConfidence) return "unable";
	return "ok";
}

// Photos are checked one at a time: the model can't run twice at once.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs the model on one photo, after any photos already waiting.
 * @param file - The photo, as the person took or chose it.
 */
export function identify(file: Blob): Promise<Identification> {
	const run = queue.then(() => identifyNow(file));
	queue = run.catch(() => undefined);
	return run;
}

/**
 * Runs the model on one photo right away.
 * @param file - The photo, as the person took or chose it.
 */
async function identifyNow(file: Blob): Promise<Identification> {
	// The model gets the photo's raw colours, like Pillow in training (no colour profile conversion).
	const raw = await createImageBitmap(file, { colorSpaceConversion: "none" });
	try {
		const small =
			Math.min(raw.width, raw.height) < PYINSECT_MODEL.lowres.smallPx;
		const session = await (small ? loadLowresModel() : loadModel());
		const out = await session.run({ [session.inputNames[0]]: preprocess(raw) });
		const logits = out.logits ?? out[session.outputNames[0]];
		const probs = softmax(Array.from(logits.data as Float32Array));
		const cutoff = small
			? PYINSECT_MODEL.lowres.notInListCutoff
			: PYINSECT_MODEL.notInListCutoff;
		const sim = out.sim ? Number((out.sim.data as Float32Array)[0]) : null;
		const top3 = [...probs.keys()]
			.sort((a, b) => probs[b] - probs[a])
			.slice(0, 3)
			.map((i) => {
				const [species, name, scientific] = PYINSECT_CLASSES[i] ?? [
					`idx_${i}`,
					`Class ${i}`,
					"",
				];
				return { species, name, scientific, confidence: probs[i] * 100 };
			});
		// Small photos (the low-resolution model) and blurry photos are "bad quality".
		const lowQuality = small || sharpness(raw) < BLUR_THRESHOLD;
		return { top3, verdict: verdictFor(top3[0], sim, cutoff), lowQuality };
	} finally {
		raw.close();
	}
}
