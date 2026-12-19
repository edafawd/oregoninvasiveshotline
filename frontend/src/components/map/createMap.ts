import L from "leaflet";
import "leaflet/dist/leaflet.css";

/** Creates an OpenStreetMap map inside an element. */
export function createMap(
	container: HTMLElement,
	options?: L.MapOptions,
): L.Map {
	// Keeps Leaflet's high z-indexes from covering dropdowns and dialogs.
	container.style.isolation = "isolate";

	// Scrolling the page should not get stuck zooming the map.
	const map = L.map(container, { scrollWheelZoom: false, ...options });
	L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
		maxZoom: 19,
		attribution:
			'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
	}).addTo(map);
	return map;
}
