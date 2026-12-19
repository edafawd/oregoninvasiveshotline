import type { CropBox } from "./types";

/** Smallest side of a crop in photo pixels, because the AI looks at 224x224 pixels. */
const MIN_CROP_PIXELS = 224;

export const FULL_PHOTO: CropBox = { x: 0, y: 0, width: 1, height: 1 };

/** Corner of the crop box that is dragged. */
export type Corner = "nw" | "ne" | "sw" | "se";

const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max);

/** Returns the smallest allowed crop, as fractions of the photo. */
export function getMinimumSize(photoWidth: number, photoHeight: number) {
	return {
		width: Math.min(1, MIN_CROP_PIXELS / photoWidth),
		height: Math.min(1, MIN_CROP_PIXELS / photoHeight),
	};
}

type MinimumSize = ReturnType<typeof getMinimumSize>;

/** Keeps a box inside the photo and above the minimum size. */
export function fitBox(box: CropBox, minimum: MinimumSize): CropBox {
	const width = clamp(box.width, minimum.width, 1);
	const height = clamp(box.height, minimum.height, 1);
	return {
		width,
		height,
		x: clamp(box.x, 0, 1 - width),
		y: clamp(box.y, 0, 1 - height),
	};
}

/** Moves one corner while the opposite corner stays in place. */
export function dragCorner(
	box: CropBox,
	corner: Corner,
	dx: number,
	dy: number,
	minimum: MinimumSize,
): CropBox {
	const right = box.x + box.width;
	const bottom = box.y + box.height;
	const left = corner.endsWith("w")
		? clamp(box.x + dx, 0, right - minimum.width)
		: box.x;
	const top = corner.startsWith("n")
		? clamp(box.y + dy, 0, bottom - minimum.height)
		: box.y;
	const nextRight = corner.endsWith("e")
		? clamp(right + dx, box.x + minimum.width, 1)
		: right;
	const nextBottom = corner.startsWith("s")
		? clamp(bottom + dy, box.y + minimum.height, 1)
		: bottom;
	return { x: left, y: top, width: nextRight - left, height: nextBottom - top };
}

/** Grows or shrinks a box around its middle. */
export function scaleBox(
	box: CropBox,
	scale: number,
	minimum: MinimumSize,
): CropBox {
	const width = clamp(box.width * scale, minimum.width, 1);
	const height = clamp(box.height * scale, minimum.height, 1);
	return fitBox(
		{
			width,
			height,
			x: box.x + (box.width - width) / 2,
			y: box.y + (box.height - height) / 2,
		},
		minimum,
	);
}

/**
 * Cuts the box out of a photo. Returns undefined when the box covers the whole photo.
 * @param file - Photo to crop.
 * @param box - Part of the photo to keep.
 */
export async function cropPhoto(
	file: File,
	box: CropBox,
): Promise<File | undefined> {
	if (box.width > 0.999 && box.height > 0.999) return undefined;

	const photo = await createImageBitmap(file);
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(box.width * photo.width);
	canvas.height = Math.round(box.height * photo.height);
	canvas
		.getContext("2d")
		?.drawImage(
			photo,
			-Math.round(box.x * photo.width),
			-Math.round(box.y * photo.height),
		);
	photo.close();
	return canvasToFile(canvas, file.name);
}

/** Saves a canvas as a JPEG file and frees its memory. */
export async function canvasToFile(
	canvas: HTMLCanvasElement,
	name: string,
): Promise<File> {
	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/jpeg", 0.92),
	);
	canvas.width = 0;
	canvas.height = 0;
	if (!blob) throw new Error("Could not save the photo");
	return new File([blob], name, { type: "image/jpeg" });
}
