import {
	classes,
	classifierConfig,
	EMERALD_ASH_BORER_ID,
	EMERALD_ASH_BORER_MIN_CONFIDENCE,
	isWholePhotoClass,
	lowResClassifierConfig,
	MIN_CONFIDENCE,
	OTHER_INSECT_ID,
} from "./modelConfig";
import { loadModel, loadRuntime } from "./modelSession";
import { preprocess } from "./preprocess";
import type { DetectPhoto, Guess, Identification } from "./types";

/** Converts raw model scores to probabilities. */
function softmax(scores: number[]) {
	const max = Math.max(...scores);
	const exponentials = scores.map((score) => Math.exp(score - max));
	const total = exponentials.reduce((sum, value) => sum + value, 0);
	return exponentials.map((value) => value / total);
}

/** Decides whether the best guess can be trusted. */
function isReliable(best: Guess, similarity: number, minSimilarity: number) {
	if (
		best.id === EMERALD_ASH_BORER_ID &&
		best.confidence >= EMERALD_ASH_BORER_MIN_CONFIDENCE
	) {
		return true;
	}
	return (
		best.id !== OTHER_INSECT_ID &&
		similarity >= minSimilarity &&
		best.confidence >= MIN_CONFIDENCE
	);
}

/** Runs the classifier on one image file. */
async function classify(file: File, baseUrl: string): Promise<Identification> {
	// The model was trained on raw colors, without color profiles applied.
	const photo = await createImageBitmap(file, { colorSpaceConversion: "none" });
	const isSmall =
		Math.min(photo.width, photo.height) < lowResClassifierConfig.maxPhotoSide;
	const config = isSmall ? lowResClassifierConfig : classifierConfig;

	const [ort, session] = await Promise.all([
		loadRuntime(),
		loadModel(baseUrl, config),
	]);
	const input = new ort.Tensor("float32", preprocess(photo), [1, 3, 224, 224]);
	photo.close();
	const output = await session.run({ [session.inputNames[0]]: input });

	const guesses = softmax(Array.from(output.logits.data as Float32Array))
		.map((probability, index) => ({
			...classes[index],
			invasive: classes[index].invasive ?? false,
			confidence: probability * 100,
		}))
		.sort((a, b) => b.confidence - a.confidence)
		.slice(0, 3);

	return {
		guesses,
		reliable: isReliable(
			guesses[0],
			Number(output.sim.data[0]),
			config.minSimilarity,
		),
	};
}

/**
 * Identifies the insect or damage in a photo.
 * @param photo - Photo to check.
 * @param baseUrl - Folder the models are served from.
 */
export async function identifyPhoto(
	photo: DetectPhoto,
	baseUrl: string,
): Promise<Identification> {
	if (!photo.zoomed) return classify(photo.original, baseUrl);

	const zoomed = await classify(photo.zoomed, baseUrl);
	const whole = await classify(photo.original, baseUrl);
	// Damage and egg masses are easier to recognize with their surroundings.
	const isScene = [zoomed, whole].some(({ guesses }) =>
		isWholePhotoClass(guesses[0].id),
	);
	return isScene ? whole : zoomed;
}
