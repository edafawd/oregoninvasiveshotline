import { createMap } from "../components/map/createMap";
import { readMapReports } from "./mapReports";
import { OREGON_VIEW } from "./oregonView";
import { createReportMarker } from "./reportMarker";

const MAX_MARKER_DELAY_MS = 1500;

/** Shows the latest reports on a still map that links to the report search. */
export function showHomeMap(container: HTMLElement) {
	const map = createMap(container, {
		...OREGON_VIEW,
		zoomControl: false,
		dragging: false,
		touchZoom: false,
		doubleClickZoom: false,
		boxZoom: false,
		keyboard: false,
	});
	map.on("click", () => {
		window.location.assign(container.dataset.url ?? "/");
	});

	for (const report of readMapReports()) {
		const marker = createReportMarker(report, report.icon_url, {
			interactive: false,
		});
		// Markers appear one by one.
		setTimeout(() => marker.addTo(map), Math.random() * MAX_MARKER_DELAY_MS);
	}
}
