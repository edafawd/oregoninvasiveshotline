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

const corners: Corner[] = ["nw", "ne", "sw", "se"];
const KEY_STEP = 0.02;
const ZOOM_STEP = 0.8;

const arrowMoves: Record<string, [number, number]> = {
	ArrowLeft: [-KEY_STEP, 0],
	ArrowRight: [KEY_STEP, 0],
	ArrowUp: [0, -KEY_STEP],
	ArrowDown: [0, KEY_STEP],
};

interface Drag {
	/** Dragged corner, or null when the whole box moves. */
	corner: Corner | null;
	startX: number;
	startY: number;
	startBox: CropBox;
}

interface PhotoCropProps {
	/** Photo to zoom in on. */
	file: File;
	/** Folder the models are served from. */
	modelUrl: string;
	/** Called with the zoomed-in part, or undefined for the whole photo. */
	onDone: (zoomed?: File) => void;
	/** Drops the photo. */
	onCancel: () => void;
}

/** Lets the user zoom in on what they found, starting with the AI's suggestion. */
export default function PhotoCrop({
	file,
	modelUrl,
	onDone,
	onCancel,
}: PhotoCropProps) {
	const imageRef = useRef<HTMLImageElement>(null);
	const dragRef = useRef<Drag>(null);
	const userMovedBox = useRef(false);
	const [photoUrl, setPhotoUrl] = useState<string>();
	const [box, setBox] = useState(FULL_PHOTO);
	const [minimum, setMinimum] = useState({ width: 1, height: 1 });
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		const url = URL.createObjectURL(file);
		setPhotoUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	const suggestBox = async (image: HTMLImageElement) => {
		const nextMinimum = getMinimumSize(image.naturalWidth, image.naturalHeight);
		setMinimum(nextMinimum);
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

	const startDrag = (event: PointerEvent, corner: Corner | null) => {
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragRef.current = {
			corner,
			startX: event.clientX,
			startY: event.clientY,
			startBox: box,
		};
	};

	const drag = (event: PointerEvent) => {
		const image = imageRef.current;
		if (!dragRef.current || !image) return;

		event.stopPropagation();
		const { corner, startX, startY, startBox } = dragRef.current;
		const dx = (event.clientX - startX) / image.clientWidth;
		const dy = (event.clientY - startY) / image.clientHeight;
		changeBox(
			corner
				? dragCorner(startBox, corner, dx, dy, minimum)
				: fitBox(
						{ ...startBox, x: startBox.x + dx, y: startBox.y + dy },
						minimum,
					),
		);
	};

	const endDrag = () => {
		dragRef.current = null;
	};

	const finish = async () => {
		setSaving(true);
		try {
			onDone(await cropPhoto(file, box));
		} catch {
			toast.error("We couldn't zoom in, so the whole photo will be used.");
			onDone();
		}
	};

	return (
		<div>
			<h2 className="h5">Zoom in on what you found</h2>
			<p className="small text-muted">
				Drag the box onto the tree, damage, or insect. Pull the corners to
				change its size.
			</p>
			<div className="text-center">
				<div className="position-relative d-inline-block overflow-hidden">
					<img
						ref={imageRef}
						src={photoUrl}
						alt="What you are reporting"
						className="d-block mw-100"
						style={{ maxHeight: "55vh" }}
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
						// biome-ignore lint/a11y/noNoninteractiveTabindex: Arrow keys move the box.
						tabIndex={0}
						aria-label="Zoom box. Arrow keys move it."
						data-testid="crop-box"
						style={{
							left: `${box.x * 100}%`,
							top: `${box.y * 100}%`,
							width: `${box.width * 100}%`,
							height: `${box.height * 100}%`,
						}}
						onPointerDown={(event) => startDrag(event, null)}
						onPointerMove={drag}
						onPointerUp={endDrag}
						onPointerCancel={endDrag}
						onKeyDown={(event) => {
							const move = arrowMoves[event.key];
							if (!move) return;
							event.preventDefault();
							changeBox(
								fitBox(
									{ ...box, x: box.x + move[0], y: box.y + move[1] },
									minimum,
								),
							);
						}}
					>
						{corners.map((corner) => (
							<span
								key={corner}
								className={`crop-handle crop-handle-${corner}`}
								onPointerDown={(event) => startDrag(event, corner)}
								onPointerMove={drag}
								onPointerUp={endDrag}
								onPointerCancel={endDrag}
							/>
						))}
					</div>
				</div>
			</div>
			<div className="d-flex justify-content-between mt-3 flex-wrap gap-2">
				<div className="btn-group">
					<button
						type="button"
						className="btn btn-outline-secondary"
						aria-label="Smaller box"
						onClick={() => changeBox(scaleBox(box, ZOOM_STEP, minimum))}
					>
						<i className="bi bi-dash-lg" />
					</button>
					<button
						type="button"
						className="btn btn-outline-secondary"
						aria-label="Bigger box"
						onClick={() => changeBox(scaleBox(box, 1 / ZOOM_STEP, minimum))}
					>
						<i className="bi bi-plus-lg" />
					</button>
					<button
						type="button"
						className="btn btn-outline-secondary"
						onClick={() => changeBox(FULL_PHOTO)}
					>
						Whole photo
					</button>
				</div>
				<div className="d-flex gap-2">
					<button
						type="button"
						className="btn btn-secondary"
						onClick={onCancel}
					>
						Cancel
					</button>
					<button
						type="button"
						className="btn btn-primary"
						onClick={finish}
						disabled={saving}
					>
						Use photo
					</button>
				</div>
			</div>
		</div>
	);
}
