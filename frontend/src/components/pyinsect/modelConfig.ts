import modelClasses from "./modelClasses.json";

/** Settings of the Pyinsect 2.8 Oregon model. They must match how the model was trained. */
export const classifierConfig = {
	fileName: "insect_model_2.8_oregon_damagefix2.onnx",
	bytes: 24_608_440,
	/** Photos less similar than this to every known insect are not identified. */
	minSimilarity: 0.49750953912734985,
};

/** Copy of the model trained on low-resolution photos. */
export const lowResClassifierConfig = {
	fileName: "insect_model_2.8_oregon_damagefix2_lowres.onnx",
	bytes: 24_608_440,
	minSimilarity: 0.44701600074768066,
	/** Photos with a shorter side below this many pixels use this model. */
	maxPhotoSide: 200,
};

/** Small model that finds where the insect is in a photo. */
export const finderConfig = {
	fileName: "insect_finder_ssdlite_v2.onnx",
	bytes: 8_906_890,
	inputSize: 320,
	minScore: 0.1,
	/** Space kept around the insect, as a fraction of its size. */
	margin: 0.2,
	/** Insects that fill more of the photo than this need no crop. */
	maxShare: 0.5,
};

/** Answers below this confidence are treated as unsure. */
export const MIN_CONFIDENCE = 50;

/** Class the model uses for insects it does not know. */
export const OTHER_INSECT_ID = "other_insect";

export const EMERALD_ASH_BORER_ID = "agrilus_planipennis";

/** The emerald ash borer always counts at this confidence, even in poor photos. */
export const EMERALD_ASH_BORER_MIN_CONFIDENCE = 60;

/** The model's classes, in output order. */
export const classes: {
	id: string;
	commonName: string;
	scientificName: string;
	invasive?: boolean;
}[] = modelClasses;

const wholePhotoPattern = /_(damage|egg_mass)$|^bark_beetle_damage_other$/;

/**
 * Whether a class describes a scene, like tree damage, rather than one insect.
 * @param id - Model class id.
 */
export const isWholePhotoClass = (id: string) => wholePhotoPattern.test(id);

/**
 * Returns the species a class is about, so damage and egg masses map to their insect.
 * @param id - Model class id.
 */
export const getSpeciesId = (id: string) =>
	id.replace(/_(damage|egg_mass)$/, "");
