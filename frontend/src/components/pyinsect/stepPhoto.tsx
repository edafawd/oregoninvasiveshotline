import clsx from "clsx";
import NotInsectMessage, {
	BadQualityMessage,
	GoodPhotoMessage,
} from "./notInsectMessage";
import {
	describeResult,
	isGoodInsectPhoto,
	isInvasive,
	sureGuess,
} from "./results";
import type { DetectPhoto } from "./types";

interface StepPhotoProps {
	/** The photo and what the AI found. */
	photo: DetectPhoto;
	/** Its number in the step, starting at 1. */
	number: number;
	/** True on the insect step, where non-insect photos get a warning. */
	insectStep: boolean;
	/** Called when the person removes the photo. */
	onRemove: () => void;
}

/** One added photo: a thumbnail, a remove button, and what the AI found. */
export default function StepPhoto({
	photo,
	number,
	insectStep,
	onRemove,
}: StepPhotoProps) {
	const guess = sureGuess(photo);
	// On the insect step, a photo the AI read but isn't sure shows an insect gets the "not a good insect photo" message.
	const notInsect =
		insectStep && photo.result != null && !isGoodInsectPhoto(photo);

	return (
		<div
			className="d-flex gap-2 align-items-start"
			data-testid="pyinsect-photo"
		>
			<div
				className="position-relative flex-shrink-0"
				style={{ width: "6rem", height: "6rem" }}
			>
				<img
					src={photo.url}
					alt={`What you found, number ${number}`}
					className="h-100 w-100 rounded-3 border object-fit-cover"
				/>
				<button
					type="button"
					className="btn btn-sm position-absolute d-flex justify-content-center rounded-2 bg-danger bg-opacity-75 p-0 align-items-center text-white"
					style={{ width: 22, height: 22, right: 3, top: 3 }}
					onClick={onRemove}
					aria-label={`Remove photo ${number}`}
				>
					✕
				</button>
			</div>
			<div className="small flex-grow-1">
				{photo.checking ? (
					<span className="text-muted" role="status">
						Checking with the AI…
					</span>
				) : notInsect ? (
					<NotInsectMessage />
				) : (
					<>
						<span className={clsx(guess && isInvasive(guess) && "fw-semibold")}>
							{describeResult(photo) || "Photo added."}
						</span>
						{guess && isInvasive(guess) && (
							<span className="d-block text-danger">
								This is an invasive species.
							</span>
						)}
						{/* On the insect step, a good insect photo gets praise; a blurry or tiny one gets a tip. */}
						{insectStep &&
							photo.result != null &&
							(photo.result.lowQuality ? (
								<BadQualityMessage />
							) : (
								<GoodPhotoMessage />
							))}
					</>
				)}
			</div>
		</div>
	);
}
