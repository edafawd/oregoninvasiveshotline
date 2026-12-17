import type { Guess, Identification } from "./identify";

/** The three Pyinsect Detect steps, in order. */
export const DETECT_STEPS = ["tree", "damage", "bug"] as const;

/** One Detect step: the ash tree, signs of damage, or the insect. */
export type DetectStep = (typeof DETECT_STEPS)[number];

/** A photo added in one of the Detect steps. */
export type DetectPhoto = {
	/** Unique id, for React keys and updates. */
	id: number;
	/** The photo as the person took or chose it. */
	file: File;
	/** Object URL for the thumbnail. */
	url: string;
	/** True while the AI is looking at it. */
	checking: boolean;
	/** What the AI found, once it's done (tree photos are not checked). */
	result?: Identification;
	/** True if the AI couldn't read the photo. */
	failed?: boolean;
};

/** What the Pyinsect steps hand to the report form. */
export type PyinsectResult = {
	/** Every photo, in step order, with a caption saying what the AI found. */
	photos: { file: File; caption: string }[];
	/** The AI's best answer for the insect photos, if it was sure. */
	best: Guess | null;
};
