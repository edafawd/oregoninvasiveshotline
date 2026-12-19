const OUTPUT_SIZE = 224;
const RESIZED_SIDE = 256;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];
/** Rows read at once. Reading a whole phone photo can run a phone out of memory. */
const BAND_ROWS = 64;

interface PixelWeights {
	/** First source pixel that contributes. */
	start: number;
	/** Contribution of each source pixel from start on. */
	weights: number[];
}

/** Rounds halves to the nearest even number, like Python. */
function roundHalfEven(value: number) {
	const floor = Math.floor(value);
	const rest = value - floor;
	return rest > 0.5 || (rest === 0.5 && floor % 2 === 1) ? floor + 1 : floor;
}

/** Computes Pillow's bilinear resize weights for the centered output pixels of one axis. */
function getResizeWeights(
	sourceSize: number,
	resizedSize: number,
): PixelWeights[] {
	const offset = roundHalfEven((resizedSize - OUTPUT_SIZE) / 2);
	const scale = sourceSize / resizedSize;
	const support = Math.max(scale, 1);

	return Array.from({ length: OUTPUT_SIZE }, (_, index) => {
		const center = (index + offset + 0.5) * scale;
		const start = Math.max(Math.trunc(center - support + 0.5), 0);
		const end = Math.min(Math.trunc(center + support + 0.5), sourceSize);
		const raw = Array.from({ length: end - start }, (_, i) =>
			Math.max(0, 1 - Math.abs((start + i - center + 0.5) / support)),
		);
		const total = raw.reduce((sum, weight) => sum + weight, 0);
		return { start, weights: raw.map((weight) => weight / total) };
	});
}

/**
 * Turns a photo into the classifier's input.
 * Browser resizing differs between browsers, so this repeats the training pipeline exactly:
 * shorter side to 256, center 224x224, ImageNet normalization, channels first.
 * @param photo - Decoded photo.
 */
export function preprocess(photo: ImageBitmap): Float32Array {
	const { width, height } = photo;
	const isPortrait = width < height;
	const columns = getResizeWeights(
		width,
		isPortrait ? RESIZED_SIDE : Math.trunc((width * RESIZED_SIDE) / height),
	);
	const rows = getResizeWeights(
		height,
		isPortrait ? Math.trunc((height * RESIZED_SIDE) / width) : RESIZED_SIDE,
	);

	const firstRow = rows[0].start;
	const lastRow = rows[OUTPUT_SIZE - 1];
	const endRow = lastRow.start + lastRow.weights.length;

	// Resize horizontally, one band of rows at a time.
	const narrowed = new Uint8ClampedArray((endRow - firstRow) * OUTPUT_SIZE * 3);
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = BAND_ROWS;
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) throw new Error("Canvas is not available");

	for (let top = firstRow; top < endRow; top += BAND_ROWS) {
		const bandRows = Math.min(BAND_ROWS, endRow - top);
		context.clearRect(0, 0, width, BAND_ROWS);
		context.drawImage(photo, 0, top, width, bandRows, 0, 0, width, bandRows);
		const source = context.getImageData(0, 0, width, bandRows).data;
		for (let y = 0; y < bandRows; y++) {
			for (let x = 0; x < OUTPUT_SIZE; x++) {
				const { start, weights } = columns[x];
				const target = ((top - firstRow + y) * OUTPUT_SIZE + x) * 3;
				for (let channel = 0; channel < 3; channel++) {
					let value = 0;
					for (let i = 0; i < weights.length; i++) {
						value += source[(y * width + start + i) * 4 + channel] * weights[i];
					}
					narrowed[target + channel] = Math.round(value);
				}
			}
		}
	}
	// Free the canvas memory right away.
	canvas.width = 0;
	canvas.height = 0;

	// Resize vertically and normalize.
	const plane = OUTPUT_SIZE * OUTPUT_SIZE;
	const output = new Float32Array(3 * plane);
	for (let y = 0; y < OUTPUT_SIZE; y++) {
		const { start, weights } = rows[y];
		for (let x = 0; x < OUTPUT_SIZE; x++) {
			for (let channel = 0; channel < 3; channel++) {
				let value = 0;
				for (let i = 0; i < weights.length; i++) {
					const row = start - firstRow + i;
					value += narrowed[(row * OUTPUT_SIZE + x) * 3 + channel] * weights[i];
				}
				output[channel * plane + y * OUTPUT_SIZE + x] =
					(Math.round(value) / 255 - MEAN[channel]) / STD[channel];
			}
		}
	}
	return output;
}
