import L from "leaflet";
import type { LatLng } from "../components/wizard/types";

/**
 * Creates a marker with a report's icon.
 * The sizes must match `generate_icon` in `oregoninvasiveshotline/reports/utils.py`.
 */
export function createReportMarker(
	location: LatLng,
	iconUrl: string,
	options?: L.MarkerOptions,
): L.Marker {
	return L.marker(location, {
		icon: L.icon({
			iconUrl,
			iconSize: [30, 45],
			iconAnchor: [15, 45],
			popupAnchor: [0, -45],
		}),
		...options,
	});
}
