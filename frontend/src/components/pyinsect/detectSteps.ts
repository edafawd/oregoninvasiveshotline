import type { DamageSign, DetectStep } from "./types";

/** An example photo that shows what to look for. */
export interface ExamplePhoto {
	src: string;
	alt: string;
	label: string;
	/** Author and license. Our own drawings have none. */
	credit?: string;
	/** Page the photo comes from. */
	creditUrl?: string;
}

interface StepContent {
	title: string;
	tip: string;
	/** Asks the user for a photo. */
	prompt: string;
	/** Caption for the step's photos in the report. */
	caption: string;
	examples: ExamplePhoto[];
}

/** The Detect steps, in order. */
export const detectSteps: DetectStep[] = ["tree", "damage", "bug"];

/** Most photos a step can have. Three steps stay within the report's limit of ten. */
export const MAX_STEP_PHOTOS = 3;

/** Names of the damage signs. */
export const signLabels: Record<DamageSign, string> = {
	holes: "D-shaped hole",
	galleries: "Gallery (wavy tunnel)",
};

const IMAGE_PATH = "/static/img/pyinsect";

/** Words and example photos of each Detect step. */
export const stepContents: Record<DetectStep, StepContent> = {
	tree: {
		title: "Check your tree",
		tip: "Is it an ash tree? Look for leaves made of 5 to 11 small leaflets, and branches and leaves in pairs, right across from each other.",
		prompt: "Take a picture of the tree",
		caption: "The tree",
		examples: [
			{
				src: `${IMAGE_PATH}/ash-whole-tree.jpg`,
				label: "A whole Oregon ash tree",
				alt: "A tall, leafy Oregon ash tree with bunches of pale seeds, against a blue sky",
				credit: "born1945, CC BY 2.0, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Oregon_Ash,_Oregon_01.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-leaves.jpg`,
				label: "Leaves: 5 to 11 leaflets on one stem",
				alt: "An ash leaf against the sky: 7 leaflets on one stem",
				credit: "born1945, CC BY 2.0, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Oregon_Ash,_Oregon_03.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-opposite.svg`,
				label: "Drawing: branches grow in pairs",
				alt: "Two drawings: on an ash tree, twigs grow in pairs right across from each other. On other trees, they can take turns in a zigzag",
			},
			{
				src: `${IMAGE_PATH}/ash-twig-pairs.jpg`,
				label: "Buds in pairs (green ash)",
				alt: "A green ash twig in winter with round brown buds sitting across from each other",
				credit: "Dimitar Naydenov, CC BY-SA 3.0, cropped and made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B5%D0%BD%D1%81%D0%B8%D0%BB%D0%B2%D0%B0%D0%BD%D1%81%D0%BA%D0%B8_%D1%8F%D1%81%D0%B5%D0%BD_-_%D0%BA%D0%BB%D0%BE%D0%BD%D0%BA%D0%B0.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-green-leaf.jpg`,
				label: "Green ash leaves",
				alt: "A green ash leaf with pointed leaflets in pairs and one at the tip, held in a hand",
				credit:
					"Keith Kanoti, Maine Forest Service, CC BY 3.0 US, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Fraxinus_pennsylvanica_leaf.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-white-leaves.jpg`,
				label: "White ash leaves",
				alt: "Branches of a white ash covered in leaves made of several wide leaflets",
				credit: "Virens, CC BY 2.0, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Fraxinus_americana_-_White_Ash_leaves,_New_York_1.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-narrowleaf-leaf.jpg`,
				label: "Narrowleaf ash leaf",
				alt: "A narrowleaf ash leaf with slim leaflets in pairs, resting on an open hand",
				credit: "Etrusko25, public domain, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Fraxinus.sp.rid_rid_1.jpg",
			},
		],
	},
	damage: {
		title: "Check for signs of damage",
		tip: "Look for small D-shaped holes in the bark (about 1/8 inch wide), and wavy tunnels called galleries where the bark is split, loose, or peeled.",
		prompt: "Take a picture of the damage",
		caption: "Signs of damage",
		examples: [
			{
				src: `${IMAGE_PATH}/ash-gallery-oregon.jpg`,
				label: "A gallery (wavy tunnel) in Oregon",
				alt: "Bark peeled off an Oregon ash tree, showing one winding S-shaped tunnel",
				credit: "Tom Brumbelow, U.S. Fish and Wildlife Service, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Emerald_ash_borer_path_(52485411368).jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-bark-split.svg`,
				label: "Drawing: split bark with a gallery inside",
				alt: "Drawing of a tree trunk where the bark has split open, showing a winding tunnel inside",
			},
			{
				src: `${IMAGE_PATH}/ash-exit-holes.jpg`,
				label: "D-shaped holes",
				alt: "Gray ash bark with four small D-shaped holes next to a fingertip",
				credit:
					"Daniel Herms, The Ohio State University, Bugwood.org, CC BY 3.0, made smaller",
				creditUrl: "https://commons.wikimedia.org/wiki/File:Eabexithole.jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-exit-hole-oregon.jpg`,
				label: "A D-shaped hole in Oregon",
				alt: "Close-up of gray bark with one small hole, round on top and flat on the bottom",
				credit: "Tom Brumbelow, U.S. Fish and Wildlife Service, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Emerald_ash_borer_hole_(52484864986).jpg",
			},
			{
				src: `${IMAGE_PATH}/ash-galleries-closeup.jpg`,
				label: "Lots of galleries, close up",
				alt: "Wood under peeled bark covered in many winding tunnels",
				credit: "ImagePerson, CC BY 4.0, made smaller",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Trackways_of_Emerald_Ash_Borer_Agrilus_planipennis_1164.jpg",
			},
		],
	},
	bug: {
		title: "Check for an EAB",
		tip: "The emerald ash borer is shiny metallic green, slim, and about 1/2 inch long. Under its wings, its body is purple-red.",
		prompt: "Take a picture of the EAB",
		caption: "The insect",
		examples: [
			{
				src: `${IMAGE_PATH}/eab-on-bark.jpg`,
				label: "On ash bark",
				alt: "A slim, shiny green emerald ash borer on pale tree bark",
				credit: "USDA APHIS, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Plant_Protection_and_Quarantine_(34954841290).jpg",
			},
			{
				src: `${IMAGE_PATH}/eab-on-leaf.jpg`,
				label: "On a leaf",
				alt: "An emerald ash borer on the edge of a green leaf",
				credit: "USDA APHIS, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Plant_Protection_and_Quarantine_(34954851500).jpg",
			},
			{
				src: `${IMAGE_PATH}/eab-wings-open.jpg`,
				label: "Wings open: a purple-red body",
				alt: "An emerald ash borer from above with its green wing covers open, showing a shiny purple-red body",
				credit: "USDA APHIS, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:EmeraldAshBorerdorsal.jpg",
			},
			{
				src: `${IMAGE_PATH}/eab-top.jpg`,
				label: "Real size: about 1/2 inch long",
				alt: "An emerald ash borer on a white table",
				credit: "Shenandoah National Park, public domain",
				creditUrl:
					"https://commons.wikimedia.org/wiki/File:Emerald_Ash_Borer_(45568489611).jpg",
			},
		],
	},
};
