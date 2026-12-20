import ActionTile from "./actionTile";
import { detectSteps, MAX_STEP_PHOTOS, stepContents } from "./detectSteps";
import ExampleCarousel from "./exampleCarousel";
import PhotoCard from "./photoCard";
import StepProgress from "./stepProgress";
import type { DetectPhoto, DetectStep } from "./types";
import { useArrival } from "./useArrival";

/** How the user got to the step: the page opened, they changed steps, or they closed a photo. */
export type StepArrival = "page" | "step" | "photo";

interface StepOverviewProps {
	/** Step to show. */
	step: DetectStep;
	/** Photos added to this step. */
	photos: DetectPhoto[];
	/** How the user got here. */
	arrival: StepArrival;
	/** Called when this step's photos change. */
	onChange: (photos: DetectPhoto[]) => void;
	/** Opens the camera. */
	onOpenCamera: () => void;
	/** Opens the photo library. */
	onOpenLibrary: () => void;
	/** Goes to the previous step. Missing on the first step. */
	onBack?: () => void;
	/** Goes to the next step. */
	onNext: () => void;
}

/** What to look for in a Detect step, the user's photos, and the step's buttons. */
export default function StepOverview({
	step,
	photos,
	arrival,
	onChange,
	onOpenCamera,
	onOpenLibrary,
	onBack,
	onNext,
}: StepOverviewProps) {
	const content = stepContents[step];
	const hasPhotos = photos.length > 0;
	const hasRoom = photos.length < MAX_STEP_PHOTOS;
	const isLastStep = step === detectSteps[detectSteps.length - 1];
	const showPhotosFirst = arrival === "photo" && hasPhotos;
	const titleRef = useArrival<HTMLHeadingElement>(
		arrival !== "page" && !showPhotosFirst,
	);
	const photosRef = useArrival<HTMLParagraphElement>(showPhotosFirst);

	return (
		<div className="detect-step">
			<StepProgress step={step} />
			<h2 ref={titleRef} className="screen-title" tabIndex={-1}>
				{content.title}
			</h2>
			<ExampleCarousel examples={content.examples} />
			<p>{content.tip}</p>

			{hasPhotos && (
				<>
					<p ref={photosRef} className="thumbs-title" tabIndex={-1}>
						Your photos ({photos.length} of {MAX_STEP_PHOTOS})
					</p>
					<div className="thumbs">
						{photos.map((photo, index) => (
							<PhotoCard
								key={photo.id}
								photo={photo}
								number={index + 1}
								onSignChange={(sign) =>
									onChange(
										photos.map((other) =>
											other.id === photo.id ? { ...other, sign } : other,
										),
									)
								}
								onRemove={() => {
									URL.revokeObjectURL(photo.previewUrl);
									onChange(photos.filter((other) => other.id !== photo.id));
								}}
							/>
						))}
					</div>
				</>
			)}

			{hasRoom && <p className="step-ask">{content.prompt}</p>}
			<div className="step-actions">
				{onBack && (
					<ActionTile icon="arrow-left" label="Back" onClick={onBack} />
				)}
				{hasRoom && (
					<>
						<ActionTile icon="camera" label="Camera" onClick={onOpenCamera} />
						<ActionTile
							icon="card-image"
							label="Choose photos"
							onClick={onOpenLibrary}
						/>
					</>
				)}
				{hasPhotos ? (
					<ActionTile
						icon={isLastStep ? "check-lg" : "arrow-right"}
						label={isLastStep ? "See results" : "Next"}
						isMain
						onClick={onNext}
					/>
				) : (
					<ActionTile
						icon="chevron-double-right"
						label="Skip"
						onClick={onNext}
					/>
				)}
			</div>
		</div>
	);
}
