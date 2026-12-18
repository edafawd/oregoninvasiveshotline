import type { CategoryWithSpecies } from "../wizard/types";
import { PYINSECT_INVASIVE, PYINSECT_MODEL } from "./data";
import type { Guess, Identification } from "./identify";
import {
	DETECT_STEPS,
	type DetectPhoto,
	type DetectStep,
	type PyinsectResult,
} from "./types";

const INVASIVE = new Set(PYINSECT_INVASIVE);

/** Short names for the steps, used in photo captions. */
const STEP_CAPTION: Record<DetectStep, string> = {
	tree: "Pyinsect step 1, the tree",
	damage: "Pyinsect step 2, signs of damage",
	bug: "Pyinsect step 3, the insect",
};

/**
 * The AI's answer for a photo when it was sure enough, or null.
 * @param photo - A checked photo.
 */
export function sureGuess(photo: DetectPhoto): Guess | null {
	return photo.result?.verdict === "ok" ? photo.result.top3[0] : null;
}

/**
 * True if the guess is an invasive insect (or emerald ash borer damage).
 * @param guess - One of the AI's guesses.
 */
export function isInvasive(guess: Guess) {
	return (
		INVASIVE.has(guess.species) || guess.species === PYINSECT_MODEL.damageClass
	);
}

/**
 * True if the AI is sure the photo shows an invasive insect (not tree damage). Sets off the alarm.
 * @param result - What the AI found.
 */
export function foundInvasiveInsect(result: Identification) {
	return result.verdict === "ok" && INVASIVE.has(result.top3[0].species);
}

/**
 * Says in plain words what the AI found in a photo, like "Emerald Ash Borer (Agrilus planipennis), 92%".
 * @param photo - A checked photo.
 */
export function describeResult(photo: DetectPhoto) {
	if (photo.failed) return "The AI couldn't read this photo.";
	if (!photo.result) return "";
	if (photo.result.verdict === "not_listed") {
		return "The AI doesn't think this is an insect it knows.";
	}
	const guess = sureGuess(photo);
	if (!guess)
		return "The AI isn't sure what this is. The experts will look at it.";
	return `${guess.name} (${guess.scientific}), ${guess.confidence.toFixed(0)}% sure`;
}

/**
 * True if the class is tree damage, not an insect (like "agrilus_planipennis_damage").
 * @param species - A model class.
 */
function isDamage(species: string) {
	return (
		species.endsWith("_damage") ||
		(PYINSECT_MODEL.wholeScene as readonly string[]).includes(species)
	);
}

/**
 * True if the AI is sure the photo shows an insect. Photos of other things (trees, bark, firewood)
 * come out as "not listed", "not sure", or tree damage.
 * @param photo - A checked photo.
 */
export function isGoodInsectPhoto(photo: DetectPhoto) {
	const guess = sureGuess(photo);
	return guess != null && !isDamage(guess.species);
}

/**
 * True if the insect step has at least one good insect photo.
 * @param photos - The insect step's photos.
 */
export function hasUsableInsectPhoto(photos: DetectPhoto[]) {
	return photos.some(isGoodInsectPhoto);
}

/**
 * Builds what the report form needs from the Detect steps: captioned photos and the best insect guess.
 * @param photos - Every step's photos.
 */
export function buildResult(
	photos: Record<DetectStep, DetectPhoto[]>,
): PyinsectResult {
	const list = DETECT_STEPS.flatMap((step) =>
		photos[step].map((photo) => {
			const found = step === "tree" ? "" : describeResult(photo);
			const caption = found
				? `${STEP_CAPTION[step]}. AI: ${found}`
				: STEP_CAPTION[step];
			return { file: photo.file, caption: caption.slice(0, 255) };
		}),
	);
	const best =
		photos.bug
			.filter(isGoodInsectPhoto)
			.map((photo) => photo.result?.top3[0])
			.filter((guess) => guess != null)
			.sort((a, b) => b.confidence - a.confidence)[0] ?? null;
	return { photos: list, best };
}

/** The Hotline category used when the AI's insect isn't on the Hotline's species list. */
const INSECT_CATEGORY_NAME = "insects";

/**
 * The Insects category's id as a form value, or "" when the Hotline has no Insects category.
 * @param categories - The Hotline's categories and species.
 */
export function insectCategoryId(categories: CategoryWithSpecies[]) {
	const insects = categories.find(
		(category) => category.name.trim().toLowerCase() === INSECT_CATEGORY_NAME,
	);
	return insects ? String(insects.category_id) : "";
}

/**
 * Fills the report's identification fields from the AI's guess, since the form has no
 * "Identify the species" step any more. A species on the Hotline's list is picked by scientific
 * name; any other insect goes in the Insects category, marked "species unknown".
 * @param categories - The Hotline's categories and species.
 * @param guess - The AI's best insect guess.
 */
export function identificationFields(
	categories: CategoryWithSpecies[],
	guess: Guess | null,
) {
	if (!guess) return {};
	const identification_process = `Identified by the Pyinsect AI: ${guess.name} (${guess.scientific}), ${guess.confidence.toFixed(0)}% sure.`;
	const wanted = guess.scientific.trim().toLowerCase();
	for (const category of categories) {
		for (const species of category.species) {
			if (species.scientific_name.trim().toLowerCase() === wanted) {
				return {
					category: String(category.category_id),
					species: String(species.species_id),
					is_species_unknown: "",
					identification_process,
				};
			}
		}
	}
	return {
		category: insectCategoryId(categories),
		species: "",
		is_species_unknown: "true",
		identification_process,
	};
}
