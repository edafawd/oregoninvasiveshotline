import { finderConfig } from "./modelConfig";
import { loadModel, loadRuntime } from "./modelSession";
import type { CropBox } from "./types";

/**
 * Finds the insect in a photo. Returns null when no crop is needed.
 * @param image - Loaded photo.
 * @param baseUrl - Folder the models are served from.
 */
export async function findInsect(
	image: HTMLImageElement,
	baseUrl: string,
): Promise<CropBox | null> {
	const { inputSize, minScore, margin, maxShare } = finderConfig;
	const photoWidth = image.naturalWidth;
	const photoHeight = image.naturalHeight;

	const canvas = document.createElement("canvas");
	canvas.width = inputSize;
	canvas.height = inputSize;
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) return null;
	context.imageSmoothingQuality = "high";
	context.drawImage(image, 0, 0, inputSize, inputSize);
	const pixels = context.getImageData(0, 0, inputSize, inputSize).data;

	const plane = inputSize * inputSize;
	const data = new Float32Array(3 * plane);
	for (let i = 0; i < plane; i++) {
		for (let channel = 0; channel < 3; channel++) {
			data[channel * plane + i] = pixels[i * 4 + channel] / 255;
		}
	}

	const [ort, session] = await Promise.all([
		loadRuntime(),
		loadModel(baseUrl, finderConfig),
	]);
	const output = await session.run({
		image: new ort.Tensor("float32", data, [1, 3, inputSize, inputSize]),
	});
	const [left, top, right, bottom] = output.box.data as Float32Array;
	if (Number(output.score.data[0]) < minScore) return null;
	if ((right - left) * (bottom - top) > maxShare) return null;

	// Use a square in photo pixels, with some space around the insect.
	const side =
		Math.max((right - left) * photoWidth, (bottom - top) * photoHeight) *
		(1 + 2 * margin);
	const width = side / photoWidth;
	const height = side / photoHeight;
	return {
		width,
		height,
		x: (left + right) / 2 - width / 2,
		y: (top + bottom) / 2 - height / 2,
	};
}
