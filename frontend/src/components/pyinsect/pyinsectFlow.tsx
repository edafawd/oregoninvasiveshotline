import { useCallback, useEffect, useRef, useState } from "react";
import AiFinePrint from "./aiFinePrint";
import { PYINSECT_STEPS } from "./data";
import ExampleCarousel from "./exampleCarousel";
import { identify, loadModel } from "./identify";
import InvasiveAlarm from "./invasiveAlarm";
import LoadingScreen from "./loadingScreen";
import {
	buildResult,
	foundInvasiveInsect,
	hasUsableInsectPhoto,
} from "./results";
import StepPhoto from "./stepPhoto";
import {
	DETECT_STEPS,
	type DetectPhoto,
	type DetectStep,
	type PyinsectResult,
} from "./types";

/** Most photos per step, like the Pyinsect site. */
const MAX_PHOTOS = 3;

interface PyinsectFlowProps {
	/** Called with the photos and the AI's answer when the person continues to the report form. */
	onDone: (result: PyinsectResult) => Promise<void>;
}

/**
 * Pyinsect's Detect steps before the report form: 1 the ash tree, 2 signs of damage, 3 the insect.
 * Steps 1 and 2 can be skipped; step 3 needs a photo the AI accepts as an insect.
 */
export default function PyinsectFlow({ onDone }: PyinsectFlowProps) {
	const [attempt, setAttempt] = useState(0);
	const [percent, setPercent] = useState(0);
	const [ready, setReady] = useState(false);
	const [loadError, setLoadError] = useState<string>();
	const [started, setStarted] = useState(false);
	const [step, setStep] = useState(0);
	const [photos, setPhotos] = useState<Record<DetectStep, DetectPhoto[]>>({
		tree: [],
		damage: [],
		bug: [],
	});
	const [finishing, setFinishing] = useState(false);
	// The invasive species alarm (red screen + beeping), like the Pyinsect site.
	const [alarm, setAlarm] = useState(false);
	const closeAlarm = useCallback(() => setAlarm(false), []);
	const nextId = useRef(0);
	const urls = useRef(new Set<string>());
	const cameraInput = useRef<HTMLInputElement>(null);
	const pickInput = useRef<HTMLInputElement>(null);

	// Downloads the AI as soon as the report page opens (again after Try again).
	// biome-ignore lint/correctness/useExhaustiveDependencies: attempt changing is what re-runs the download.
	useEffect(() => {
		let live = true;
		loadModel((p) => live && setPercent(p))
			.then(() => live && setReady(true))
			.catch(() => {
				if (live) {
					setLoadError(
						"The AI couldn't load. Check your internet connection and try again.",
					);
				}
			});
		return () => {
			live = false;
		};
	}, [attempt]);

	// Frees the thumbnails' memory when the steps close.
	useEffect(() => {
		const open = urls.current;
		return () => {
			for (const url of open) URL.revokeObjectURL(url);
			open.clear();
		};
	}, []);

	if (!started) {
		return (
			<LoadingScreen
				percent={percent}
				ready={ready}
				error={loadError}
				onStart={() => setStarted(true)}
				onRetry={() => {
					setLoadError(undefined);
					setPercent(0);
					setAttempt((n) => n + 1);
				}}
			/>
		);
	}

	const key = DETECT_STEPS[step];
	const words = PYINSECT_STEPS[key];
	const list = photos[key];
	const insectStep = key === "bug";
	const checking = list.some((photo) => photo.checking);
	const canFinish = hasUsableInsectPhoto(list) && !checking;

	/**
	 * Changes one photo of a step.
	 * @param stepKey - The step the photo belongs to.
	 * @param id - The photo's id.
	 * @param change - What to change.
	 */
	const updatePhoto = (
		stepKey: DetectStep,
		id: number,
		change: Partial<DetectPhoto>,
	) => {
		setPhotos((prev) => ({
			...prev,
			[stepKey]: prev[stepKey].map((photo) =>
				photo.id === id ? { ...photo, ...change } : photo,
			),
		}));
	};

	/**
	 * Adds photos to the current step and has the AI check them (not tree photos).
	 * @param files - Photos from the camera or the photo picker.
	 */
	const addFiles = (files: FileList | null) => {
		const room = MAX_PHOTOS - list.length;
		const added = Array.from(files ?? [])
			.filter((file) => file.type.startsWith("image/"))
			.slice(0, room)
			.map((file) => {
				const url = URL.createObjectURL(file);
				urls.current.add(url);
				return { id: nextId.current++, file, url, checking: key !== "tree" };
			});
		if (!added.length) return;
		setPhotos((prev) => ({ ...prev, [key]: [...prev[key], ...added] }));
		if (key === "tree") return;
		for (const photo of added) {
			identify(photo.file)
				.then((result) => {
					updatePhoto(key, photo.id, { result, checking: false });
					if (foundInvasiveInsect(result)) setAlarm(true);
				})
				.catch(() =>
					updatePhoto(key, photo.id, { failed: true, checking: false }),
				);
		}
	};

	/**
	 * Removes one photo from the current step.
	 * @param photo - The photo to remove.
	 */
	const removePhoto = (photo: DetectPhoto) => {
		URL.revokeObjectURL(photo.url);
		urls.current.delete(photo.url);
		setPhotos((prev) => ({
			...prev,
			[key]: prev[key].filter((p) => p.id !== photo.id),
		}));
	};

	/** Moves to another step and back to the top of the page. */
	const goTo = (next: number) => {
		setStep(next);
		window.scrollTo(0, 0);
	};

	const finish = async () => {
		setFinishing(true);
		try {
			await onDone(buildResult(photos));
		} catch {
			setFinishing(false);
		}
	};

	return (
		<div data-testid={`pyinsect-step-${key}`}>
			<div className="d-flex small mb-2 gap-2 align-items-center text-muted">
				<span>
					Pyinsect step {step + 1} of {DETECT_STEPS.length}
				</span>
				<span
					className={
						insectStep ? "badge text-bg-warning" : "badge border text-bg-light"
					}
				>
					{insectStep ? "Required" : "Optional"}
				</span>
			</div>
			<h2 className="h5 mb-2">{words.title}</h2>
			<ExampleCarousel photos={words.photos} />
			<p className="small mb-3">{words.tip}</p>

			{list.length > 0 && (
				<div className="d-flex mb-3 flex-column gap-2">
					<p className="small fw-medium mb-0">
						Your photos ({list.length} of {MAX_PHOTOS})
					</p>
					{list.map((photo, i) => (
						<StepPhoto
							key={photo.id}
							photo={photo}
							number={i + 1}
							insectStep={insectStep}
							onRemove={() => removePhoto(photo)}
						/>
					))}
				</div>
			)}

			{list.length < MAX_PHOTOS && (
				<>
					<p className="small fw-medium mb-2">{words.button}</p>
					<div className="d-flex mb-3 flex-wrap gap-2">
						<button
							type="button"
							className="btn btn-outline-primary"
							onClick={() => cameraInput.current?.click()}
						>
							📷 Camera
						</button>
						<button
							type="button"
							className="btn btn-outline-primary"
							onClick={() => pickInput.current?.click()}
						>
							🖼️ Choose photos
						</button>
					</div>
				</>
			)}
			<input
				ref={cameraInput}
				type="file"
				accept="image/*"
				capture="environment"
				className="d-none"
				data-testid="pyinsect-camera-input"
				onChange={(e) => {
					addFiles(e.target.files);
					e.target.value = "";
				}}
			/>
			<input
				ref={pickInput}
				type="file"
				accept="image/*"
				multiple
				className="d-none"
				data-testid="pyinsect-photo-input"
				onChange={(e) => {
					addFiles(e.target.files);
					e.target.value = "";
				}}
			/>

			<div className="d-flex justify-content-end mt-4 gap-2">
				{step > 0 && (
					<button
						type="button"
						className="btn btn-secondary"
						style={{ width: "5rem" }}
						onClick={() => goTo(step - 1)}
						disabled={finishing}
					>
						Back
					</button>
				)}
				{insectStep ? (
					<button
						type="button"
						className="btn btn-primary px-4"
						data-testid="pyinsect-finish"
						onClick={finish}
						disabled={!canFinish || finishing}
					>
						{finishing ? "Adding your photos…" : "Continue to the report"}
					</button>
				) : (
					<button
						type="button"
						className="btn btn-primary px-4"
						data-testid="pyinsect-next"
						onClick={() => goTo(step + 1)}
					>
						{list.length ? "Next" : "Skip"}
					</button>
				)}
			</div>
			{insectStep && !canFinish && !checking && (
				<p className="small mt-2 mb-0 text-end text-muted">
					Add a photo of the insect to continue.
				</p>
			)}

			<AiFinePrint />
			{alarm && <InvasiveAlarm onClose={closeAlarm} />}
		</div>
	);
}
