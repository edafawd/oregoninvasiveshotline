import { type PointerEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
	type Corner,
	cropPhoto,
	dragCorner,
	FULL_PHOTO,
	fitBox,
	getMinimumSize,
	scaleBox,
} from "./cropBox";
import { findInsect } from "./findInsect";
import type { CropBox } from "./types";
import { useArrival } from "./useArrival";

const corners: Corner[] = ["nw", "ne", "sw", "se"];
const KEY_STEP = 0.02;

const arrowMoves: Record<string, [number, number]> = {
	ArrowLeft: [-KEY_STEP, 0],
	ArrowRight: [KEY_STEP, 0],
	ArrowUp: [0, -KEY_STEP],
	ArrowDown: [0, KEY_STEP],
};

const keyScales: Record<string, number> = {
	"+": 1.1,
	"=": 1.1,
	"-": 0.9,
};

/** A finger or mouse on the photo. */
interface Pointer {
	x: number;
	y: number;
}

/** What the pointers are doing, and the box from before they started. */
type Gesture =
	| { type: "move" | Corner; start: Pointer; startBox: CropBox }
	| { type: "pinch"; startSpread: number; startBox: CropBox };

/** Returns the distance between the first two fingers. */
function getSpread(pointers: Map<number, Pointer>) {
	const [a, b] = [...pointers.values()];
	return Math.hypot(a.x - b.x, a.y - b.y) || 1;
}

interface PhotoCropProps {
	/** Photo to zoom in on. */
	file: File;
	/** Folder the models are served from. */
	modelUrl: string;
	/** Text of the button that replaces the photo. */
	retryLabel: string;
	/** Lets the user replace the photo. */
	onRetry: () => void;
	/** Called with the zoomed-in part, or undefined for the whole photo. */
	onDone: (zoomed?: File) => void;
	/** Drops the photo. */
	onCancel: () => void;
}

/** Lets the user zoom in on what they found, starting with the AI's suggestion. */
export default function PhotoCrop({
	file,
	modelUrl,
	retryLabel,
	onRetry,
	onDone,
	onCancel,
}: PhotoCropProps) {
	const titleRef = useArrival<HTMLHeadingElement>();
	const pointersRef = useRef(new Map<number, Pointer>());
	const gestureRef = useRef<Gesture>(null);
	const userMovedBox = useRef(false);
	const [photoUrl, setPhotoUrl] = useState<string>();
	const [box, setBox] = useState(FULL_PHOTO);
	const [minimum, setMinimum] = useState({ width: 1, height: 1 });
	const [ready, setReady] = useState(false);

	useEffect(() => {
		const url = URL.createObjectURL(file);
		setPhotoUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	const suggestBox = async (image: HTMLImageElement) => {
		const nextMinimum = getMinimumSize(image.naturalWidth, image.naturalHeight);
		setMinimum(nextMinimum);
		setReady(true);
		try {
			const suggestion = await findInsect(image, modelUrl);
			if (suggestion && !userMovedBox.current) {
				setBox(fitBox(suggestion, nextMinimum));
			}
		} catch {
			// The box stays on the whole photo, and the user can still move it.
		}
	};

	const changeBox = (next: CropBox) => {
		userMovedBox.current = true;
		setBox(next);
	};

	/** Starts moving the box, dragging a corner, or pinching with two fingers. */
	const startGesture = (event: PointerEvent<HTMLElement>) => {
		const pointers = pointersRef.current;
		const start = { x: event.clientX, y: event.clientY };
		pointers.set(event.pointerId, start);
		// Keeps the gesture going when the finger slides off the photo.
		event.currentTarget.setPointerCapture(event.pointerId);

		if (pointers.size === 2) {
			gestureRef.current = {
				type: "pinch",
				startSpread: getSpread(pointers),
				startBox: box,
			};
			return;
		}
		const part = (event.target as HTMLElement).dataset.cropPart;
		if (pointers.size > 2 || !part) return;
		gestureRef.current = {
			type: part as "move" | Corner,
			start,
			startBox: box,
		};
	};

	const continueGesture = (event: PointerEvent<HTMLElement>) => {
		const pointers = pointersRef.current;
		const gesture = gestureRef.current;
		if (!pointers.has(event.pointerId)) return;
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		if (!gesture) return;

		if (gesture.type === "pinch") {
			// Spreading the fingers zooms in, which makes the box smaller.
			const scale = gesture.startSpread / getSpread(pointers);
			changeBox(scaleBox(gesture.startBox, scale, minimum));
			return;
		}

		const { type, start, startBox } = gesture;
		const stage = event.currentTarget.getBoundingClientRect();
		const dx = (event.clientX - start.x) / stage.width;
		const dy = (event.clientY - start.y) / stage.height;
		changeBox(
			type === "move"
				? fitBox(
						{ ...startBox, x: startBox.x + dx, y: startBox.y + dy },
						minimum,
					)
				: dragCorner(startBox, type, dx, dy, minimum),
		);
	};

	const endGesture = (event: PointerEvent) => {
		pointersRef.current.delete(event.pointerId);
		gestureRef.current = null;
	};

	const finish = async () => {
		setReady(false);
		try {
			onDone(await cropPhoto(file, box));
		} catch {
			toast.error("We couldn't zoom in, so the whole photo will be used.");
			onDone();
		}
	};

	return (
		<div className="detect-step">
			<h2 ref={titleRef} className="screen-title" tabIndex={-1}>
				Zoom in on what you found
			</h2>
			<p>
				Drag the box onto the tree, damage, or bug. Pull the corners (or pinch)
				to make it bigger or smaller. Then press <strong>Next</strong>.
			</p>
			<div className="glass-panel">
				<div
					className="crop-stage"
					data-testid="crop-stage"
					onPointerDown={startGesture}
					onPointerMove={continueGesture}
					onPointerUp={endGesture}
					onPointerCancel={endGesture}
				>
					<img
						src={photoUrl}
						alt="What you are reporting"
						draggable={false}
						onLoad={(event) => suggestBox(event.currentTarget)}
						onError={() => {
							// React renders once before the photo's URL exists.
							if (!photoUrl) return;
							toast.error("We couldn't open that photo. Try another one.");
							onCancel();
						}}
					/>
					{/* biome-ignore lint/a11y/useSemanticElements: A fieldset can't be dragged and resized like this. */}
					<div
						className="crop-box"
						role="group"
						// biome-ignore lint/a11y/noNoninteractiveTabindex: Keys move and resize the box.
						tabIndex={0}
						aria-label="Zoom box. Arrow keys move it. Plus and minus make it bigger or smaller."
						data-testid="crop-box"
						data-crop-part="move"
						style={{
							left: `${box.x * 100}%`,
							top: `${box.y * 100}%`,
							width: `${box.width * 100}%`,
							height: `${box.height * 100}%`,
						}}
						onKeyDown={(event) => {
							const move = arrowMoves[event.key];
							const scale = keyScales[event.key];
							if (!move && !scale) return;
							event.preventDefault();
							changeBox(
								move
									? fitBox(
											{ ...box, x: box.x + move[0], y: box.y + move[1] },
											minimum,
										)
									: scaleBox(box, scale, minimum),
							);
						}}
					>
						{corners.map((corner) => (
							<span
								key={corner}
								className={`crop-handle crop-handle-${corner}`}
								data-crop-part={corner}
							/>
						))}
					</div>
				</div>
				<div className="button-row">
					<button type="button" className="glass-button" onClick={onCancel}>
						Cancel
					</button>
					<button type="button" className="glass-button" onClick={onRetry}>
						{retryLabel}
					</button>
					<button
						type="button"
						className="glass-button"
						onClick={() => changeBox(FULL_PHOTO)}
					>
						Whole photo
					</button>
					<button
						type="button"
						className="glass-button glass-button-main"
						onClick={finish}
						disabled={!ready}
					>
						Next
					</button>
				</div>
			</div>
		</div>
	);
}
