import { getMainFinding } from "./detectResult";
import PhotoResult from "./photoResult";
import type { DetectResult } from "./types";

interface DetectSummaryProps {
	/** Outcome of the Detect steps. */
	result: DetectResult;
	/** Classes of Pyinsect's look. */
	theme: string;
}

/** Explains what the AI found, above the pre-filled identification fields. */
export default function DetectSummary({ result, theme }: DetectSummaryProps) {
	const finding = getMainFinding(result.photos);
	const checkedPhotos = result.photos.filter(
		(photo) => photo.aiGenerated || photo.identification,
	);

	let heading = "The AI didn't identify a species";
	if (finding) {
		heading = finding.invasive
			? `Possible invasive species: ${finding.commonName}`
			: `The AI suggests: ${finding.commonName}`;
	}

	return (
		<section
			className={`${theme} pyinsect-summary mb-3`}
			data-testid="pyinsect-summary"
		>
			<h3 className={`h5 mb-1 ${finding?.invasive ? "invasive-heading" : ""}`}>
				{heading}
			</h3>
			<p className="small mb-0">
				We filled in the fields below and your field notes. Please check them,
				and change anything that's wrong.
			</p>
			{checkedPhotos.map((photo) => (
				<PhotoResult key={photo.id} photo={photo} />
			))}
		</section>
	);
}
