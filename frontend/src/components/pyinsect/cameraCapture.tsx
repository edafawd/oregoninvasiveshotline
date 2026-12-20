import { useEffect, useRef, useState } from "react";
import { canvasToFile } from "./cropBox";
import { useArrival } from "./useArrival";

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
	const titleRef = useArrival<HTMLHeadingElement>();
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
		<div className="detect-step">
			<h2 ref={titleRef} className="screen-title" tabIndex={-1}>
				Take a photo
			</h2>
			<div className="glass-panel">
				<div className="viewfinder">
					<video
						ref={videoRef}
						autoPlay
						playsInline
						muted
						onLoadedData={() => setStatus("ready")}
					/>
					{status === "failed" && (
						<p className="camera-message" role="alert">
							The camera couldn't open. Allow camera access, or close this and
							choose a photo.
						</p>
					)}
				</div>
				<div className="camera-bar">
					<button type="button" className="glass-button" onClick={onCancel}>
						Close
					</button>
					<button
						type="button"
						className="shutter"
						aria-label="Take photo"
						onClick={takePhoto}
						disabled={status !== "ready"}
					/>
				</div>
			</div>
		</div>
	);
}
