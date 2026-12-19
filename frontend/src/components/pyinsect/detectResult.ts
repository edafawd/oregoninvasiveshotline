import { resizeImage } from "../forms/images/resizeImage";
import type { WizardFormData } from "../wizard/fields";
import type { CategoryWithSpecies } from "../wizard/types";
import { signLabels, stepContents } from "./detectSteps";
import { identifyPhoto } from "./identifyPhoto";
import { isAiGenerated } from "./isAiGenerated";
import { EMERALD_ASH_BORER_ID, getSpeciesId } from "./modelConfig";
import type { CheckedPhoto, DetectPhoto, DetectResult, Guess } from "./types";

/** Names the Hotline uses for species that the model knows by another name. */
const hotlineNames: Record<string, string[]> = {
	// The Hotline's species list has a spelling mistake.
	exomala_orientalis: ["anomala orientalis", "anomala orientlis"],
};

/**
 * Runs the AI on every photo and prepares the photos for the report.
 * @param photos - Photos from all Detect steps.
 * @param modelUrl - Folder the models are served from, or null to skip the AI.
 * @param onProgress - Called with the number of the photo being checked.
 */
export async function checkPhotos(
	photos: DetectPhoto[],
	modelUrl: string | null,
	onProgress?: (photoNumber: number) => void,
): Promise<DetectResult> {
	const checked: CheckedPhoto[] = [];
	for (const [index, photo] of photos.entries()) {
		onProgress?.(index + 1);
		checked.push({
			...photo,
			aiGenerated: await isAiGenerated(photo.original),
			// The model only knows insects and damage, not trees.
			identification:
				modelUrl && photo.step !== "tree"
					? await identifyPhoto(photo, modelUrl)
					: undefined,
		});
	}

	// The same photo can be used in two steps but is only attached once.
	const reported = checked.filter(
		(photo, index) =>
			!photo.aiGenerated &&
			checked.findIndex(
				({ original }) =>
					original.name === photo.original.name &&
					original.lastModified === photo.original.lastModified,
			) === index,
	);
	return {
		photos: checked,
		images: await Promise.all(
			reported.map(({ original }) => resizeImage(original)),
		),
		captions: reported.map(({ step, sign }) =>
			sign ? signLabels[sign] : stepContents[step].caption,
		),
	};
}

/**
 * Picks the AI's main finding: the emerald ash borer first, then other invasive species.
 * @param photos - Checked photos.
 */
export function getMainFinding(photos: CheckedPhoto[]): Guess | null {
	const rank = (guess: Guess) => {
		if (getSpeciesId(guess.id) === EMERALD_ASH_BORER_ID) return 2;
		return guess.invasive ? 1 : 0;
	};
	const findings = photos
		.filter((photo) => !photo.aiGenerated && photo.identification?.reliable)
		.flatMap((photo) => photo.identification?.guesses.slice(0, 1) ?? [])
		.sort((a, b) => rank(b) - rank(a) || b.confidence - a.confidence);
	return findings[0] ?? null;
}

/** Finds the Hotline species for a model class by its full scientific name. */
function findHotlineSpecies(
	finding: Guess | null,
	category?: CategoryWithSpecies,
) {
	if (!finding) return undefined;

	const speciesId = getSpeciesId(finding.id);
	const names = [
		speciesId.replaceAll("_", " "),
		...(hotlineNames[speciesId] ?? []),
	];
	// Only whole names match, so a honey bee is not taken for its Africanized subspecies.
	return category?.species.find((species) =>
		species.scientific_name
			.toLowerCase()
			.split(",")
			.some((name) => names.includes(name.trim())),
	);
}

/**
 * Turns the Detect result into pre-filled wizard answers.
 * @param result - Outcome of the Detect steps.
 * @param categories - The Hotline's categories and species.
 */
export function getWizardData(
	result: DetectResult,
	categories: CategoryWithSpecies[],
): Partial<WizardFormData> {
	const finding = getMainFinding(result.photos);
	const category = categories.find(({ name }) => /^insect/i.test(name.trim()));
	const species = findHotlineSpecies(finding, category);
	const signs = new Set(
		result.photos.flatMap(({ sign }) => (sign ? [signLabels[sign]] : [])),
	);

	return {
		images: result.images,
		image_captions: result.captions,
		find_description: [
			`Reported with PyInsect Detect. Photos attached: ${result.images.length}.`,
			...(signs.size > 0 ? [`Damage I saw: ${[...signs].join(", ")}.`] : []),
		].join("\n"),
		category: category ? String(category.category_id) : "",
		species: species ? String(species.species_id) : "",
		is_species_unknown: category && !species ? "true" : "",
		identification_process: finding
			? `PyInsect's AI suggested ${finding.commonName} (${finding.scientificName}), ${finding.confidence.toFixed(0)}% sure. AI might not always be correct.`
			: "",
	};
}
