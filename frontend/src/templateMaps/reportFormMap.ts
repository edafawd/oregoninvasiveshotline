import { createMap } from "../components/map/createMap";
import { createPin } from "../components/map/createPin";
import type { LatLng } from "../components/wizard/types";
import { setUpAddressSearch } from "./addressSearch";
import { OREGON_VIEW } from "./oregonView";

const CURRENT_LOCATION_ZOOM = 10;
const PLACE_ZOOM = 15;

/** Reads a location from text like `POINT(-122.83 44.79)`. */
function parsePoint(text: string): LatLng | null {
	const match = text.match(/POINT\s*\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/);
	return match && { lng: Number(match[1]), lat: Number(match[2]) };
}

/** Lets the user pick the location of a report in the classic form. */
export function showReportFormMap(container: HTMLElement) {
	const pointField = document.querySelector<HTMLInputElement>("#id_point");
	if (!pointField) return;

	// The form keeps its point when it is shown again because of an error.
	const savedLocation = parsePoint(pointField.value);
	const map = createMap(
		container,
		savedLocation ? { center: savedLocation, zoom: PLACE_ZOOM } : OREGON_VIEW,
	);
	const pin = createPin(savedLocation ?? OREGON_VIEW.center).addTo(map);

	/** Moves the pin and saves its location in the form. */
	const selectLocation = (location: LatLng) => {
		pin.setLatLng(location);
		pointField.value = `POINT(${location.lng} ${location.lat})`;
	};

	map.on("click", (event) => selectLocation(event.latlng.wrap()));
	pin.on("dragend", () => selectLocation(pin.getLatLng().wrap()));

	setUpAddressSearch(({ location }) => {
		selectLocation(location);
		map.setView(location, PLACE_ZOOM);
	});

	if (savedLocation) return;
	navigator.geolocation?.getCurrentPosition(({ coords }) => {
		// A location that the user already picked is more accurate.
		if (pointField.value) return;
		const location = { lat: coords.latitude, lng: coords.longitude };
		selectLocation(location);
		map.setView(location, CURRENT_LOCATION_ZOOM);
	});
}
