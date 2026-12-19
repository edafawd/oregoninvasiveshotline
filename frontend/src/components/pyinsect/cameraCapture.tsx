import { useEffect, useRef, useState } from "react";
import { canvasToFile } from "./cropBox";

interface CameraCaptureProps {
	/** Called with the photo that was taken. */
	onCapture: (photo: File) => void;
	/** Closes the camera without a photo. */
	onCancel: () => void;
}

/** Takes a photo with a computer's camera. Phones use their own camera app instead. */
export default function CameraCapture({
	onCapture,
	onCancel,
}: CameraCaptureProps) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const [status, setStatus] = useState<"starting" | "ready" | "failed">(
		"starting",
	);

	useEffect(() => {
		let stream: MediaStream | undefined;
		let closed = false;

		const start = async () => {
			try {
				stream = await navigator.mediaDevices.getUserMedia({
					video: {
						facingMode: "environment",
						width: { ideal: 1920 },
						height: { ideal: 1080 },
					},
				});
				if (closed || !videoRef.current) {
					for (const track of stream.getTracks()) track.stop();
					return;
				}
				videoRef.current.srcObject = stream;
			} catch {
				if (!closed) setStatus("failed");
			}
		};
		start();

		return () => {
			closed = true;
			for (const track of stream?.getTracks() ?? []) track.stop();
		};
	}, []);

	const takePhoto = async () => {
		const video = videoRef.current;
		if (!video) return;

		const canvas = document.createElement("canvas");
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		canvas.getContext("2d")?.drawImage(video, 0, 0);
		onCapture(await canvasToFile(canvas, `camera-${Date.now()}.jpg`));
	};

	return (
		<div>
			<h2 className="h5">Take a photo</h2>
			{status === "failed" ? (
				<div className="alert alert-danger">
					The camera couldn't open. Allow camera access, or go back and choose a
					photo.
				</div>
			) : (
				<video
					ref={videoRef}
					className="w-100 rounded bg-dark"
					autoPlay
					playsInline
					muted
					onLoadedData={() => setStatus("ready")}
				/>
			)}
			<div className="d-flex justify-content-end mt-3 gap-2">
				<button type="button" className="btn btn-secondary" onClick={onCancel}>
					Cancel
				</button>
				<button
					type="button"
					className="btn btn-primary"
					onClick={takePhoto}
					disabled={status !== "ready"}
				>
					Take photo
				</button>
			</div>
		</div>
	);
}
