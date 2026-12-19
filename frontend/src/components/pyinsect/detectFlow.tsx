import { useEffect, useEffectEvent, useState } from "react";
import CheckingPhotos from "./checkingPhotos";
import { checkPhotos } from "./detectResult";
import { detectSteps } from "./detectSteps";
import { classifierConfig } from "./modelConfig";
import ModelLoading from "./modelLoading";
import { loadModel } from "./modelSession";
import PhotoStep from "./photoStep";
import type { DetectPhoto, DetectResult } from "./types";

type Screen = "loading" | "steps" | "checking";

interface DetectFlowProps {
	/** Folder the models are served from. */
	modelUrl: string;
	/** Called when every photo is checked. */
	onComplete: (result: DetectResult) => void;
}

/** Pyinsect's Detect screens: loading, three photo steps, and the AI check. */
export default function DetectFlow({ modelUrl, onComplete }: DetectFlowProps) {
	const [screen, setScreen] = useState<Screen>("loading");
	const [progress, setProgress] = useState(0);
	const [failed, setFailed] = useState(false);
	const [stepIndex, setStepIndex] = useState(0);
	const [photos, setPhotos] = useState<DetectPhoto[]>([]);
	const [photoNumber, setPhotoNumber] = useState(1);
	const step = detectSteps[stepIndex];

	const startModel = async () => {
		setFailed(false);
		try {
			await loadModel(modelUrl, classifierConfig, setProgress);
			setScreen((current) => (current === "loading" ? "steps" : current));
		} catch {
			// Later screens load the model again when they need it.
			setScreen((current) => {
				if (current === "loading") setFailed(true);
				return current;
			});
		}
	};

	const startModelOnce = useEffectEvent(startModel);
	useEffect(() => {
		startModelOnce();
	}, []);

	/** Checks the photos and hands over the result. */
	const finish = async (useAi: boolean) => {
		setFailed(false);
		setPhotoNumber(1);
		setScreen("checking");
		try {
			onComplete(
				await checkPhotos(photos, useAi ? modelUrl : null, setPhotoNumber),
			);
		} catch {
			setFailed(true);
		}
	};

	if (screen === "loading") {
		return (
			<ModelLoading
				progress={progress}
				failed={failed}
				onRetry={startModel}
				onSkip={() => {
					setFailed(false);
					setScreen("steps");
				}}
			/>
		);
	}

	if (screen === "checking") {
		return (
			<CheckingPhotos
				photoNumber={photoNumber}
				total={photos.length}
				failed={failed}
				onRetry={() => finish(true)}
				onSkip={() => finish(false)}
			/>
		);
	}

	return (
		<PhotoStep
			step={step}
			photos={photos.filter((photo) => photo.step === step)}
			modelUrl={modelUrl}
			onChange={(stepPhotos) =>
				setPhotos((current) => [
					...current.filter((photo) => photo.step !== step),
					...stepPhotos,
				])
			}
			onBack={
				stepIndex > 0 ? () => setStepIndex((index) => index - 1) : undefined
			}
			onNext={() => {
				if (stepIndex < detectSteps.length - 1) {
					setStepIndex((index) => index + 1);
				} else {
					finish(true);
				}
			}}
		/>
	);
}
