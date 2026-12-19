import { type Place, searchPlaces } from "../components/map/searchPlaces";

/**
 * Finds an Oregon address when the user presses Enter in the report form's address field.
 * @param onFound - Called with the best match.
 */
export function setUpAddressSearch(onFound: (place: Place) => void) {
	const input = document.querySelector<HTMLInputElement>("#address");
	const status = document.querySelector<HTMLElement>("#address-status");
	const loader = document.querySelector<HTMLElement>("#address + .loader");
	if (!input || !status || !loader) return;

	let searching = false;
	const setSearching = (next: boolean) => {
		searching = next;
		loader.style.display = next ? "" : "none";
	};

	const search = async () => {
		const query = input.value.trim();
		if (!query || searching) return;

		setSearching(true);
		try {
			const places = await searchPlaces(query);
			const place = places.find(({ name }) => name.includes(", Oregon,"));
			if (place) {
				input.value = place.name;
				onFound(place);
			} else {
				status.textContent = "No results found in Oregon.";
			}
		} catch {
			status.textContent =
				"Address search isn't working right now. Use the map instead.";
		}
		setSearching(false);
	};

	input.addEventListener("keydown", (event) => {
		status.textContent = "";
		if (event.key !== "Enter") return;
		event.preventDefault();
		search();
	});

	// The pin is about to move, so the form has to wait.
	input.form?.addEventListener("submit", (event) => {
		if (searching) event.preventDefault();
	});
}
