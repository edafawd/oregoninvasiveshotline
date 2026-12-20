import type { CheckedPhoto } from "./types";

interface PhotoResultProps {
	/** Checked photo to explain. */
	photo: CheckedPhoto;
}

/** The AI's top guesses for one photo. */
export default function PhotoResult({ photo }: PhotoResultProps) {
	const { aiGenerated, identification, previewUrl } = photo;

	return (
		<div className="result-row">
			<img src={previewUrl} alt="Checked by the AI" />
			<div>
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
						<div key={guess.id} className="guess">
							<span>
								{guess.commonName} <i>({guess.scientificName})</i>
							</span>
							<span>{guess.confidence.toFixed(1)}%</span>
							<div className="guess-track">
								<div style={{ width: `${guess.confidence}%` }} />
							</div>
						</div>
					))}
			</div>
		</div>
	);
}
