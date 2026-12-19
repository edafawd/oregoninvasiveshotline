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
		<div className="d-flex gap-3 rounded border p-2 align-items-center">
			<img
				src={photo.previewUrl}
				alt={`${number} of yours`}
				className="rounded object-fit-cover"
				style={{ width: "5rem", height: "5rem" }}
			/>
			<div className="flex-grow-1">
				{photo.step === "damage" && (
					<>
						<p className="small mb-1">What does it show?</p>
						<div className="d-flex flex-wrap gap-1">
							{signs.map(([sign, label]) => (
								<button
									key={sign}
									type="button"
									aria-pressed={photo.sign === sign}
									className={`btn btn-sm ${photo.sign === sign ? "btn-secondary" : "btn-outline-secondary"}`}
									onClick={() =>
										onSignChange(photo.sign === sign ? undefined : sign)
									}
								>
									{label}
								</button>
							))}
						</div>
					</>
				)}
			</div>
			<button
				type="button"
				className="btn btn-outline-danger btn-sm"
				aria-label={`Remove photo ${number}`}
				onClick={onRemove}
			>
				<i className="bi bi-trash" />
			</button>
		</div>
	);
}
