import { useEffect } from "react";

/** How long the alarm stays on screen, like the Pyinsect site. */
const ALARM_MS = 7000;

/**
 * A fast, high fire-alarm beeping made by the browser (no sound file), like the Pyinsect site's
 * invasiveAlarm(): 14 beeps, 0.1 s on and 0.1 s off. Silent if the browser blocks sound.
 */
export function playSiren() {
	try {
		const ctx = new AudioContext();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "sawtooth";
		osc.frequency.value = 1500;
		gain.gain.setValueAtTime(0, ctx.currentTime);
		for (let i = 0; i < 14; i++) {
			gain.gain.setValueAtTime(0.1, ctx.currentTime + i * 0.2);
			gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.2 + 0.1);
		}
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start();
		osc.stop(ctx.currentTime + 2.8);
		osc.onended = () => ctx.close();
	} catch {
		// No sound in this browser: the red screen still shows.
	}
}

interface InvasiveAlarmProps {
	/** Called when the alarm closes (tapped, or after a few seconds). */
	onClose: () => void;
}

/**
 * Invasive species alarm, like the Pyinsect site: a pulsing red glow around the screen, big red
 * words, and a siren. Tap anywhere to close it.
 */
export default function InvasiveAlarm({ onClose }: InvasiveAlarmProps) {
	useEffect(() => {
		playSiren();
		const timer = setTimeout(onClose, ALARM_MS);
		return () => clearTimeout(timer);
	}, [onClose]);

	return (
		<div
			className="pyinsect-alarm"
			role="alert"
			data-testid="pyinsect-alarm"
			onClick={onClose}
			onKeyDown={(e) => e.key === "Escape" && onClose()}
		>
			<div className="pyinsect-alarm-text">Invasive species detected</div>
			<div className="pyinsect-alarm-hint">Tap to close</div>
		</div>
	);
}
