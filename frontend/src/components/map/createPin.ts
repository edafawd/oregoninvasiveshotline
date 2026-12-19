import L from "leaflet";
import type { LatLng } from "../wizard/types";
import "./map.css";

const pinIcon = L.divIcon({
	className: "map-pin",
	html: '<i class="bi bi-geo-alt-fill"></i>',
	iconSize: [40, 40],
	iconAnchor: [20, 38],
});

/** Creates the draggable pin that marks where a species was found. */
export function createPin(location: LatLng): L.Marker {
	return L.marker(location, {
		icon: pinIcon,
		draggable: true,
		title: "Drag to adjust the location",
		alt: "Selected location",
	});
}
