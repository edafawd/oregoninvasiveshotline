import { signLabels } from "./detectSteps";
import type { DamageSign, DetectPhoto } from "./types";

const signs = Object.entries(signLabels) as [DamageSign, string][];

interface PhotoCardProps {
	/** Photo to show. */
	photo: DetectPhoto;
	/** Position of the photo in its step, starting at 1. */
	number: number;
	/** Called when the user marks or unmarks a sign of damage. */
	onSignChange: (sign?: DamageSign) => void;
	/** Removes the photo. */
	onRemove: () => void;
}

/** A photo in a Detect step, with a remove button and damage choices. */
export default function PhotoCard({
	photo,
	number,
	onSignChange,
	onRemove,
}: PhotoCardProps) {
	return (
		<div className="thumb">
			<img src={photo.previewUrl} alt={`${number} of yours`} />
			<button
				type="button"
				className="thumb-remove"
				aria-label={`Remove photo ${number}`}
				onClick={onRemove}
			>
				<i className="bi bi-x-lg" aria-hidden="true" />
			</button>
			{photo.step === "damage" && (
				<div className="sign-choices">
					<span>What is it?</span>
					{signs.map(([sign, label]) => (
						<button
							key={sign}
							type="button"
							aria-pressed={photo.sign === sign}
							onClick={() =>
								onSignChange(photo.sign === sign ? undefined : sign)
							}
						>
							{label}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
