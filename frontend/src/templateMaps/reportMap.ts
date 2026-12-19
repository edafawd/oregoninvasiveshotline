import { createMap } from "../components/map/createMap";
import { OREGON_VIEW } from "./oregonView";
import { createReportMarker } from "./reportMarker";

/** Shows where a single report was located. */
export function showReportMap(container: HTMLElement) {
	const { lat, lng, iconUrl = "" } = container.dataset;
	const location = { lat: Number(lat), lng: Number(lng) };
	const map = createMap(container, { ...OREGON_VIEW, center: location });
	createReportMarker(location, iconUrl, {
		alt: "Report location",
		interactive: false,
	}).addTo(map);
}
