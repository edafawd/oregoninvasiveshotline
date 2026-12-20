import { useEffect, useEffectEvent, useRef } from "react";

/**
 * Moves the focus and the page to an element when its screen opens.
 * @param enabled - Whether to move there at all.
 */
export function useArrival<T extends HTMLElement>(enabled = true) {
	const ref = useRef<T>(null);

	const arrive = useEffectEvent(() => {
		if (!enabled) return;
		ref.current?.focus({ preventScroll: true });
		ref.current?.scrollIntoView({ block: "start" });
	});

	useEffect(() => {
		arrive();
	}, []);

	return ref;
}
