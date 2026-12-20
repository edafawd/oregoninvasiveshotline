import { useRef, useState } from "react";
import { toast } from "sonner";
import CameraCapture from "./cameraCapture";
import { MAX_STEP_PHOTOS } from "./detectSteps";
import PhotoCrop from "./photoCrop";
import StepOverview, { type StepArrival } from "./stepOverview";
import type { DetectPhoto, DetectStep, PhotoSource } from "./types";

interface PhotoToCrop {
	file: File;
	source: PhotoSource;
	/** Changes with every photo, so that each one starts with a new crop box. */
	id: number;
}

interface PhotoStepProps {
	/** Step to show. */
	step: DetectStep;
	/** Photos added to this step. */
	photos: DetectPhoto[];
	/** Folder the models are served from. */
	modelUrl: string;
	/** Whether the page just opened, so it should not scroll. */
	isFirstScreen: boolean;
	/** Called when this step's photos change. */
	onChange: (photos: DetectPhoto[]) => void;
	/** Goes to the previous step. Missing on the first step. */
	onBack?: () => void;
	/** Goes to the next step. */
	onNext: () => void;
}

/** One Detect step: its overview, the camera, and the crop screen. */
export default function PhotoStep({
	step,
	photos,
	modelUrl,
	isFirstScreen,
	onChange,
	onBack,
	onNext,
}: PhotoStepProps) {
	const libraryRef = useRef<HTMLInputElement>(null);
	const phoneCameraRef = useRef<HTMLInputElement>(null);
	const [cameraOpen, setCameraOpen] = useState(false);
	const [photoToCrop, setPhotoToCrop] = useState<PhotoToCrop>();
	const [arrival, setArrival] = useState<StepArrival>(
		isFirstScreen ? "page" : "step",
	);
	const roomLeft = MAX_STEP_PHOTOS - photos.length;

	const createPhoto = (original: File, zoomed?: File): DetectPhoto => ({
		id: `${original.name}-${performance.now()}-${Math.random()}`,
		step,
		original,
		zoomed,
		previewUrl: URL.createObjectURL(zoomed ?? original),
	});

	const closeCrop = () => {
		setArrival("photo");
		setPhotoToCrop(undefined);
	};

	/** A single photo can be zoomed in on. Several are added as they are. */
	const addFiles = (files: File[], source: PhotoSource) => {
		const images = files.filter((file) => file.type.startsWith("image/"));
		if (images.length < files.length) toast.error("Only photos can be added.");
		if (images.length === 0) return;
		if (images.length === 1) {
			setPhotoToCrop({ file: images[0], source, id: performance.now() });
			return;
		}
		if (images.length > roomLeft) {
			toast.error(`Each step can have up to ${MAX_STEP_PHOTOS} photos.`);
		}
		onChange([
			...photos,
			...images.slice(0, roomLeft).map((file) => createPhoto(file)),
		]);
		closeCrop();
	};

	const openCamera = () => {
		// A phone's camera app focuses and zooms better than a web page can.
		if (window.matchMedia("(pointer: coarse)").matches) {
			phoneCameraRef.current?.click();
		} else {
			setCameraOpen(true);
		}
	};

	let screen = (
		<StepOverview
			// Opens again after adding photos, so that the page moves to them.
			key={arrival}
			step={step}
			photos={photos}
			arrival={arrival}
			onChange={onChange}
			onOpenCamera={openCamera}
			onOpenLibrary={() => libraryRef.current?.click()}
			onBack={onBack}
			onNext={onNext}
		/>
	);
	if (cameraOpen) {
		screen = (
			<CameraCapture
				onCancel={() => {
					setArrival("step");
					setCameraOpen(false);
				}}
				onCapture={(photo) => {
					setCameraOpen(false);
					addFiles([photo], "camera");
				}}
			/>
		);
	} else if (photoToCrop) {
		const { file, source, id } = photoToCrop;
		screen = (
			<PhotoCrop
				key={id}
				file={file}
				modelUrl={modelUrl}
				retryLabel={source === "library" ? "Choose another" : "Retake"}
				onRetry={() => {
					// The photo stays open in case the user doesn't pick a new one.
					if (source === "library") libraryRef.current?.click();
					else openCamera();
				}}
				onCancel={closeCrop}
				onDone={(zoomed) => {
					onChange([...photos, createPhoto(file, zoomed)]);
					closeCrop();
				}}
			/>
		);
	}

	return (
		<>
			{screen}
			{/* Always on the page, because some phones drop the photo if its input is removed. */}
			<input
				ref={libraryRef}
				type="file"
				accept="image/*"
				multiple
				className="d-none"
				data-testid="pyinsect-file-input"
				onChange={(event) => {
					addFiles(Array.from(event.target.files ?? []), "library");
					event.target.value = "";
				}}
			/>
			<input
				ref={phoneCameraRef}
				type="file"
				accept="image/*"
				capture="environment"
				className="d-none"
				data-testid="pyinsect-camera-input"
				onChange={(event) => {
					addFiles(Array.from(event.target.files ?? []), "phone");
					event.target.value = "";
				}}
			/>
		</>
	);
}
