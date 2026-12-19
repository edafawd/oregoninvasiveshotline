import { useId, useState } from "react";
import { type Place, searchPlaces } from "./searchPlaces";

interface PlaceSearchProps {
	/** Called when the user picks a search result. */
	onSelect: (place: Place) => void;
}

/** Search box that finds a place by name or address. */
export default function PlaceSearch({ onSelect }: PlaceSearchProps) {
	const inputId = useId();
	const [query, setQuery] = useState("");
	const [places, setPlaces] = useState<Place[]>([]);
	const [message, setMessage] = useState("");
	const [searching, setSearching] = useState(false);

	const search = async () => {
		if (!query.trim() || searching) return;

		setSearching(true);
		setPlaces([]);
		setMessage("");
		try {
			const found = await searchPlaces(query.trim());
			setPlaces(found);
			if (found.length === 0) setMessage("No places found.");
		} catch {
			setMessage("Place search isn't working right now. Use the map instead.");
		}
		setSearching(false);
	};

	return (
		<div className="text-body">
			<label htmlFor={inputId} className="visually-hidden">
				Search for a place
			</label>
			<div className="input-group">
				<input
					id={inputId}
					type="search"
					className="form-control"
					placeholder="Search for a place..."
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter") search();
					}}
				/>
				<button
					type="button"
					className="btn btn-secondary"
					onClick={search}
					disabled={searching}
				>
					{searching ? "Finding…" : "Find"}
				</button>
			</div>
			{places.length > 0 && (
				<div className="mt-1 list-group">
					{places.map((place) => (
						<button
							key={place.id}
							type="button"
							className="small list-group-item list-group-item-action"
							onClick={() => {
								setPlaces([]);
								onSelect(place);
							}}
						>
							{place.name}
						</button>
					))}
				</div>
			)}
			<p className="small mt-1 mb-0 text-muted" role="status">
				{message || "Search, click the map, or drag the pin to adjust."}
			</p>
		</div>
	);
}
