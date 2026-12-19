import type { CheckedPhoto } from "./types";

interface PhotoResultProps {
	/** Checked photo to explain. */
	photo: CheckedPhoto;
}

/** The AI's top guesses for one photo. */
export default function PhotoResult({ photo }: PhotoResultProps) {
	const { aiGenerated, identification, previewUrl } = photo;

	return (
		<div className="d-flex mt-3 gap-3">
			<img
				src={previewUrl}
				alt="Checked by the AI"
				className="rounded object-fit-cover"
				style={{ width: "5rem", height: "5rem" }}
			/>
			<div className="small flex-grow-1">
				{aiGenerated && (
					<p className="mb-0">
						This picture looks AI-made, so it isn't part of your report.
					</p>
				)}
				{!aiGenerated && !identification?.reliable && (
					<p className="mb-0">The AI couldn't tell what this is.</p>
				)}
				{!aiGenerated &&
					identification?.reliable &&
					identification.guesses.map((guess) => (
						<div key={guess.id} className="mb-1">
							<div className="d-flex justify-content-between gap-2">
								<span>
									{guess.commonName} <i>({guess.scientificName})</i>
								</span>
								<span>{guess.confidence.toFixed(1)}%</span>
							</div>
							<div className="progress" style={{ height: "0.25rem" }}>
								<div
									className="progress-bar"
									style={{ width: `${guess.confidence}%` }}
								/>
							</div>
						</div>
					))}
			</div>
		</div>
	);
}
