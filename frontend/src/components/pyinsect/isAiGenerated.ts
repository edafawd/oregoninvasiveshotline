import ExifReader from "exifreader";

const HEAD_BYTES = 4 * 1024 * 1024;
const TAIL_BYTES = 512 * 1024;

const generatorPattern =
	/dall[-·]e|openai|chatgpt|gpt-4o|midjourney|firefly|stable ?diffusion|stability\.ai|sdxl|comfyui|automatic1111|invokeai|novelai|leonardo\.ai|ideogram|black forest labs|flux\.1|imagen|gemini|bing image creator|microsoft designer|image creator|meta ai|grok|playground ai|nightcafe|craiyon|dreamstudio|runway|kling|recraft/i;

/** Labels and saved settings that AI image generators write into files. */
const labelPatterns = [
	/trainedalgorithmicmedia/i,
	/parameters\0[\s\S]{0,6000}?steps: ?\d+[\s\S]{0,300}?(sampler|cfg scale)/i,
	/"class_type"\s*:\s*"(ksampler|checkpointloadersimple|cliptextencode)/i,
	/invokeai_metadata|sd-metadata|"sui_image_params"|novelai/i,
];

/** Reads the start and end of a file, where labels are stored. */
async function readLabels(file: File) {
	const parts =
		file.size <= HEAD_BYTES + TAIL_BYTES
			? [file]
			: [file.slice(0, HEAD_BYTES), file.slice(-TAIL_BYTES)];
	const decoder = new TextDecoder("latin1");
	const buffers = await Promise.all(parts.map((part) => part.arrayBuffer()));
	return buffers.map((buffer) => decoder.decode(buffer)).join("\n");
}

/** Reads the photo details that can name the tool that made it. */
async function readCreator(file: File) {
	try {
		const tags = await ExifReader.load(file);
		return [tags.Software, tags.Artist, tags.ImageDescription, tags.Make]
			.map((tag) => tag?.description ?? "")
			.join(" ");
	} catch {
		// Many files have no details.
		return "";
	}
}

/**
 * Checks whether a file is labeled as made by an AI image generator.
 * Labels can be removed, so false does not prove that a photo is real.
 * @param file - Original photo file.
 */
export async function isAiGenerated(file: File): Promise<boolean> {
	const [labels, creator] = await Promise.all([
		readLabels(file),
		readCreator(file),
	]);
	if (labelPatterns.some((pattern) => pattern.test(labels))) return true;
	if (generatorPattern.test(creator)) return true;

	// Content Credentials name the tool right after "claim_generator".
	return labels
		.split("claim_generator")
		.slice(1)
		.some((text) => generatorPattern.test(text.slice(0, 300)));
}
