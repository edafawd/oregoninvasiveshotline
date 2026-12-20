import { useEffect, useEffectEvent, useState } from "react";
import CheckingPhotos from "./checkingPhotos";
import { checkPhotos } from "./detectResult";
import { detectSteps } from "./detectSteps";
import { classifierConfig } from "./modelConfig";
import { loadModel } from "./modelSession";
import ModelStatus from "./modelStatus";
import PhotoStep from "./photoStep";
import type { DetectPhoto, DetectResult, ModelState } from "./types";

interface DetectFlowProps {
	/** Folder the models are served from. */
	modelUrl: string;
	/** Called when every photo is checked. */
	onComplete: (result: DetectResult) => void;
}

/** Pyinsect's Detect screens: three photo steps and the AI check. */
export default function DetectFlow({ modelUrl, onComplete }: DetectFlowProps) {
	const [checking, setChecking] = useState(false);
	const [checkFailed, setCheckFailed] = useState(false);
	const [modelState, setModelState] = useState<ModelState>("loading");
	const [progress, setProgress] = useState(0);
	const [stepIndex, setStepIndex] = useState(0);
	const [hasChangedStep, setHasChangedStep] = useState(false);
	const [photos, setPhotos] = useState<DetectPhoto[]>([]);
	const [photoNumber, setPhotoNumber] = useState(1);
	const step = detectSteps[stepIndex];

	/** Loads the AI in the background. A failure shows in the label. */
	const startModel = () => {
		setModelState("loading");
		return loadModel(modelUrl, classifierConfig, setProgress).then(
			() => setModelState("ready"),
			() => setModelState("failed"),
		);
	};

	const startModelOnce = useEffectEvent(startModel);
	useEffect(() => {
		startModelOnce();
	}, []);

	const changeStep = (nextIndex: number) => {
		setHasChangedStep(true);
		setStepIndex(nextIndex);
	};

	/** Checks the photos and hands over the result. */
	const finish = async (useAi: boolean) => {
		setCheckFailed(false);
		setPhotoNumber(1);
		setChecking(true);
		// Only damage and insect photos need the AI.
		if (useAi && photos.some((photo) => photo.step !== "tree")) {
			await startModel();
		}
		try {
			onComplete(
				await checkPhotos(photos, useAi ? modelUrl : null, setPhotoNumber),
			);
		} catch {
			setCheckFailed(true);
		}
	};

	return (
		<>
			<ModelStatus
				state={modelState}
				progress={progress}
				onRetry={startModel}
			/>
			{checking ? (
				<CheckingPhotos
					photoNumber={photoNumber}
					total={photos.length}
					waitingForAi={modelState === "loading"}
					failed={checkFailed}
					onRetry={() => finish(true)}
					onSkip={() => finish(false)}
				/>
			) : (
				<PhotoStep
					key={step}
					step={step}
					photos={photos.filter((photo) => photo.step === step)}
					modelUrl={modelUrl}
					isFirstScreen={!hasChangedStep}
					onChange={(stepPhotos) =>
						setPhotos((current) => [
							...current.filter((photo) => photo.step !== step),
							...stepPhotos,
						])
					}
					onBack={stepIndex > 0 ? () => changeStep(stepIndex - 1) : undefined}
					onNext={() => {
						if (stepIndex < detectSteps.length - 1) {
							changeStep(stepIndex + 1);
						} else {
							finish(true);
						}
					}}
				/>
			)}
		</>
	);
}
