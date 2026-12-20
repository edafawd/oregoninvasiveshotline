/** The three Detect steps, in order. */
export type DetectStep = "tree" | "damage" | "bug";

/** A sign of damage the user can mark on a photo. */
export type DamageSign = "holes" | "galleries";

/** A photo the user added to a Detect step. */
export interface DetectPhoto {
	id: string;
	step: DetectStep;
	/** The whole photo, which is attached to the report. */
	original: File;
	/** The part of the photo the user zoomed in on, if any. */
	zoomed?: File;
	/** Object URL of the photo the AI looks at. */
	previewUrl: string;
	/** The damage the user says is in the photo. */
	sign?: DamageSign;
}

/** One of the model's answers for a photo. */
export interface Guess {
	/** Class id, like "agrilus_planipennis". */
	id: string;
	commonName: string;
	scientificName: string;
	invasive: boolean;
	/** How sure the model is, from 0 to 100. */
	confidence: number;
}

/** What the AI made of a photo. */
export interface Identification {
	/** The three most likely answers, best first. */
	guesses: Guess[];
	/** Whether the best answer is reliable enough to use. */
	reliable: boolean;
}

/** A photo after the AI looked at it. */
export interface CheckedPhoto extends DetectPhoto {
	/** Missing when the AI did not run. */
	identification?: Identification;
	/** Whether the file is labeled as made by an AI image generator. */
	aiGenerated: boolean;
}

/** Outcome of the Detect steps. */
export interface DetectResult {
	photos: CheckedPhoto[];
	/** Report-sized copies of the photos, without AI-generated ones. */
	images: File[];
	/** Captions, parallel to images. */
	captions: string[];
}

/** Crop box, as fractions of the photo's width and height. */
export interface CropBox {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Whether the AI can be used yet. */
export type ModelState = "loading" | "ready" | "failed";

/** Where a photo came from: this page's camera, the phone's camera app, or the photo library. */
export type PhotoSource = "camera" | "phone" | "library";
