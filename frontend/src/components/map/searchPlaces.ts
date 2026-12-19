import type { LatLng } from "../wizard/types";

const SEARCH_URL = "https://nominatim.openstreetmap.org/search";
/** West, north, east, and south edges of Oregon, used to rank nearby places first. */
const OREGON_VIEWBOX = "-124.7,46.3,-116.4,41.9";

/** A place found by name or address. */
export interface Place {
	/** Unique id of the search result. */
	id: number;
	/** Full name of the place. */
	name: string;
	/** Middle of the place. */
	location: LatLng;
}

interface NominatimResult {
	place_id: number;
	display_name: string;
	lat: string;
	lon: string;
}

/**
 * Finds places in the US with OpenStreetMap's Nominatim service.
 * Its usage policy forbids searching while the user types.
 * @param query - Place name or address.
 */
export async function searchPlaces(query: string): Promise<Place[]> {
	const params = new URLSearchParams({
		q: query,
		format: "jsonv2",
		countrycodes: "us",
		viewbox: OREGON_VIEWBOX,
		limit: "5",
	});
	// The Sentry script in base.html hides the global `fetch` name.
	const response = await window.fetch(`${SEARCH_URL}?${params}`);
	if (!response.ok) throw new Error(`Place search failed: ${response.status}`);

	const results: NominatimResult[] = await response.json();
	return results.map((result) => ({
		id: result.place_id,
		name: result.display_name,
		location: { lat: Number(result.lat), lng: Number(result.lon) },
	}));
}
