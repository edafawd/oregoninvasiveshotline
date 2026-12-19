import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import CameraCapture from "./cameraCapture";
import { detectSteps, MAX_STEP_PHOTOS, stepContents } from "./detectSteps";
import ExampleCarousel from "./exampleCarousel";
import PhotoCard from "./photoCard";
import PhotoCrop from "./photoCrop";
import type { DetectPhoto, DetectStep } from "./types";

interface PhotoStepProps {
	/** Step to show. */
	step: DetectStep;
	/** Photos added to this step. */
	photos: DetectPhoto[];
	/** Folder the models are served from. */
	modelUrl: string;
	/** Called when this step's photos change. */
	onChange: (photos: DetectPhoto[]) => void;
	/** Goes to the previous step. Missing on the first step. */
	onBack?: () => void;
	/** Goes to the next step. */
	onNext: () => void;
}

/** One Detect step: examples of what to look for, and up to three photos. */
export default function PhotoStep({
	step,
	photos,
	modelUrl,
	onChange,
	onBack,
	onNext,
}: PhotoStepProps) {
	const fileInputId = useId();
	const phoneCameraRef = useRef<HTMLInputElement>(null);
	const [cameraOpen, setCameraOpen] = useState(false);
	const [fileToCrop, setFileToCrop] = useState<File>();
	const content = stepContents[step];
	const stepNumber = detectSteps.indexOf(step) + 1;
	const roomLeft = MAX_STEP_PHOTOS - photos.length;

	const createPhoto = (original: File, zoomed?: File): DetectPhoto => ({
		id: `${original.name}-${performance.now()}-${Math.random()}`,
		step,
		original,
		zoomed,
		previewUrl: URL.createObjectURL(zoomed ?? original),
	});

	/** A single photo can be zoomed in on. Several are added as they are. */
	const addFiles = (files: File[]) => {
		const images = files.filter((file) => file.type.startsWith("image/"));
		if (images.length < files.length) toast.error("Only photos can be added.");
		if (images.length === 1) {
			setFileToCrop(images[0]);
			return;
		}
		if (images.length > roomLeft) {
			toast.error(`Each step can have up to ${MAX_STEP_PHOTOS} photos.`);
		}
		onChange([
			...photos,
			...images.slice(0, roomLeft).map((file) => createPhoto(file)),
		]);
	};

	const openCamera = () => {
		// A phone's camera app focuses and zooms better than a web page can.
		if (window.matchMedia("(pointer: coarse)").matches) {
			phoneCameraRef.current?.click();
		} else {
			setCameraOpen(true);
		}
	};

	if (fileToCrop) {
		return (
			<PhotoCrop
				file={fileToCrop}
				modelUrl={modelUrl}
				onCancel={() => setFileToCrop(undefined)}
				onDone={(zoomed) => {
					onChange([...photos, createPhoto(fileToCrop, zoomed)]);
					setFileToCrop(undefined);
				}}
			/>
		);
	}

	if (cameraOpen) {
		return (
			<CameraCapture
				onCancel={() => setCameraOpen(false)}
				onCapture={(photo) => {
					setCameraOpen(false);
					setFileToCrop(photo);
				}}
			/>
		);
	}

	return (
		<div>
			<p className="small mb-1 text-muted">
				Detect {stepNumber} of {detectSteps.length}
			</p>
			<h2 className="h5">{content.title}</h2>
			<ExampleCarousel key={step} examples={content.examples} />
			<p>{content.tip}</p>

			{photos.length > 0 && (
				<div className="d-flex mb-3 flex-column gap-2">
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
			)}

			{roomLeft > 0 && (
				<>
					<p className="fw-medium mb-2">
						{content.prompt} ({photos.length} of {MAX_STEP_PHOTOS})
					</p>
					<div className="d-flex gap-2">
						<button
							type="button"
							className="btn btn-outline-primary w-50"
							onClick={openCamera}
						>
							<i className="bi bi-camera" /> Camera
						</button>
						<label
							htmlFor={fileInputId}
							className="btn btn-outline-primary w-50"
						>
							<i className="bi bi-images" /> Choose photos
						</label>
					</div>
				</>
			)}
			<input
				id={fileInputId}
				type="file"
				accept="image/*"
				multiple
				className="visually-hidden"
				data-testid="pyinsect-file-input"
				onChange={(event) => {
					addFiles(Array.from(event.target.files ?? []));
					event.target.value = "";
				}}
			/>
			<input
				ref={phoneCameraRef}
				type="file"
				accept="image/*"
				capture="environment"
				className="d-none"
				onChange={(event) => {
					addFiles(Array.from(event.target.files ?? []));
					event.target.value = "";
				}}
			/>

			<div className="d-flex justify-content-end mt-4 gap-2">
				{onBack && (
					<button type="button" className="btn btn-secondary" onClick={onBack}>
						Back
					</button>
				)}
				<button type="button" className="btn btn-primary px-4" onClick={onNext}>
					{photos.length > 0 ? "Next" : "Skip"}
				</button>
			</div>
		</div>
	);
}
