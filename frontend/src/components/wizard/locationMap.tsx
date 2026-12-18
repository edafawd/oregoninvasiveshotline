import clsx from "clsx";
import { useAtom } from "jotai";
import L, { type LatLngLiteral, type Map as LeafletMap } from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";
import { type SyntheticEvent, useEffect, useId, useRef, useState } from "react";
import { LayersControl, MapContainer, Marker, TileLayer } from "react-leaflet";
import { toast } from "sonner";
import { locationPlacementTypeAtom } from "./atoms";
import LocationErrorDialog from "./locationErrorDialog";
import { LocationPlacementType } from "./types";

// Bundlers break Leaflet's built-in marker image paths, so point at the bundled files.
const pinIcon = L.icon({
	iconUrl: markerIcon,
	iconRetinaUrl: markerIcon2x,
	shadowUrl: markerShadow,
	iconSize: [25, 41],
	iconAnchor: [12, 41],
	shadowSize: [41, 41],
});

// Free OpenStreetMap place search. Its rules allow searches people start, not search-as-you-type.
const searchUrl = "https://nominatim.openstreetmap.org/search";

/** One place from the OpenStreetMap search. */
interface SearchResult {
	lat: string;
	lon: string;
	/** South, north, west, east. */
	boundingbox?: [string, string, string, string];
}

export interface LocationMapProps {
	/** Initial center used when no marker is selected yet. */
	defaultCenter: LatLngLiteral;
	/** Current marker position, or null before selection. */
	marker: LatLngLiteral | null;
	/** EXIF-based location from uploaded photos, if any. */
	exifLocation?: LatLngLiteral;
	/** Called when the user selects a new map location. */
	onLocationChange: (next: LatLngLiteral) => void;
	/** Default zoom level when the map first loads. */
	defaultZoom?: number;
}

/** Interactive location picker with map click, drag pin, search, and geolocation support. */
export default function LocationMap({
	defaultCenter,
	marker,
	exifLocation,
	onLocationChange,
	defaultZoom = 18,
}: LocationMapProps) {
	const [map, setMap] = useState<LeafletMap | null>(null);
	const [locationPlacementType, setLocationPlacementType] = useAtom(
		locationPlacementTypeAtom,
	);
	const locationRanYet = useRef(false);
	const searchInputId = useId();
	const [searchText, setSearchText] = useState("");
	const [searching, setSearching] = useState(false);
	const [showLocationErrorDialog, setShowLocationErrorDialog] = useState(false);
	const locationErrorMessage =
		"Unable to retrieve your location. Please allow location access and try again.";

	const onLocationChangeEvent = (latLng: LatLngLiteral | null) => {
		if (!latLng) return;
		onLocationChange(latLng);
		setLocationPlacementType(LocationPlacementType.OTHER);
	};

	const changeLocation = (next: LatLngLiteral) => {
		onLocationChangeEvent(next);
		map?.panTo(next);
	};

	const setToCurrentLocation = (showNotificationInsteadOfPopup?: boolean) => {
		navigator.geolocation.getCurrentPosition(
			(position) => {
				setShowLocationErrorDialog(false);
				changeLocation({
					lat: position.coords.latitude,
					lng: position.coords.longitude,
				});
				setLocationPlacementType(LocationPlacementType.GPS);
			},
			() => {
				if (showNotificationInsteadOfPopup) {
					setShowLocationErrorDialog(false);
					toast.error(locationErrorMessage);
				} else {
					setShowLocationErrorDialog(true);
				}
				setLocationPlacementType(LocationPlacementType.OTHER);
				map?.setZoom(6);
			},
			{ maximumAge: 0, timeout: 10_000 },
		);
	};

	const setToExifLocation = () => {
		if (!exifLocation) return;
		changeLocation(exifLocation);
		setLocationPlacementType(LocationPlacementType.EXIF);
	};

	useEffect(() => {
		if (!map || locationRanYet.current) return;

		if (
			(locationPlacementType === LocationPlacementType.EXIF && exifLocation) ||
			locationPlacementType !== LocationPlacementType.EXIF
		) {
			if (marker) {
				locationRanYet.current = true;
				map.panTo(marker);
				return;
			}
		}

		locationRanYet.current = true;
		if (exifLocation) {
			setToExifLocation();
		} else {
			setToCurrentLocation(true);
		}
	}, [
		map,
		marker,
		// biome-ignore lint/correctness/useExhaustiveDependencies: It does not run on every re-render like this claims
		setToCurrentLocation,
		exifLocation,
		// biome-ignore lint/correctness/useExhaustiveDependencies: It does not run on every re-render like this claims
		setToExifLocation,
		locationPlacementType,
	]);

	// Clicking the map moves the pin there.
	useEffect(() => {
		if (!map) return;
		const handleClick = (event: L.LeafletMouseEvent) => {
			onLocationChangeEvent({ lat: event.latlng.lat, lng: event.latlng.lng });
		};
		map.on("click", handleClick);
		return () => {
			map.off("click", handleClick);
		};
	}, [
		map,
		// biome-ignore lint/correctness/useExhaustiveDependencies: It does not run on every re-render like this claims
		onLocationChangeEvent,
	]);

	/**
	 * Looks up the typed place and moves the pin to the best match.
	 * @param event - The click or Enter key press that started the search.
	 */
	const search = async (event: SyntheticEvent) => {
		event.preventDefault();
		const query = searchText.trim();
		if (!query || searching) return;

		setSearching(true);
		try {
			const params = new URLSearchParams({
				q: query,
				format: "jsonv2",
				limit: "1",
				countrycodes: "us",
			});
			const response = await fetch(`${searchUrl}?${params}`);
			if (!response.ok) throw new Error(`Search failed: ${response.status}`);
			const [place] = (await response.json()) as SearchResult[];
			if (!place) {
				toast.error("No place found. Try adding the city or county.");
				return;
			}

			const next = { lat: Number(place.lat), lng: Number(place.lon) };
			onLocationChangeEvent(next);
			if (!map) return;
			if (place.boundingbox) {
				const [south, north, west, east] = place.boundingbox.map(Number);
				map.fitBounds([
					[south, west],
					[north, east],
				]);
				return;
			}
			map.setView(next, Math.max(map.getZoom(), 15));
		} catch {
			toast.error(
				"The place search isn't working right now. Click the map instead.",
			);
		} finally {
			setSearching(false);
		}
	};

	const locationModes = [
		...(exifLocation
			? [
					{
						id: LocationPlacementType.EXIF,
						label: "From photo",
						icon: "bi-image",
						onClick: setToExifLocation,
					},
				]
			: []),
		{
			id: LocationPlacementType.GPS,
			label: "Current location",
			icon: "bi-crosshair",
			onClick: setToCurrentLocation,
		},
		{
			id: LocationPlacementType.OTHER,
			label: "Search",
			icon: "bi-search",
			onClick: () => setLocationPlacementType(LocationPlacementType.OTHER),
		},
	];

	return (
		<div
			className="d-grid gap-2"
			style={{ gridTemplateColumns: "minmax(0, 1fr)" }}
		>
			{/* Location mode toggle group. */}
			<div>
				<p
					className="form-label fw-medium small mb-1 text-body"
					data-label="set-location"
				>
					Set location
				</p>
				<div className="d-flex w-100 flex-column flex-sm-row gap-2">
					{locationModes.map((mode) => (
						<button
							key={mode.id}
							type="button"
							aria-pressed={locationPlacementType === mode.id}
							className={`btn btn-sm w-100 ${
								locationPlacementType === mode.id
									? "btn-secondary"
									: "btn-outline-secondary"
							} d-inline-flex justify-content-center gap-1 align-items-center`}
							onClick={() => mode.onClick(false)}
						>
							<i className={`bi ${mode.icon}`} />
							{mode.label}
						</button>
					))}
				</div>
			</div>

			{/* Search box, shown in Search mode. Not a form: it sits inside the report form. */}
			<div
				className={clsx(
					"d-flex flex-column gap-1 text-body",
					locationPlacementType !== LocationPlacementType.OTHER && "d-none",
				)}
			>
				<label
					htmlFor={searchInputId}
					className="form-label fw-medium small visually-hidden mb-0"
				>
					Search for a place
				</label>
				<div className="input-group">
					<input
						id={searchInputId}
						type="search"
						className="form-control"
						placeholder="Search for a place..."
						value={searchText}
						onChange={(event) => setSearchText(event.target.value)}
						onKeyDown={(event) => {
							// Enter searches instead of submitting the report form.
							if (event.key === "Enter") search(event);
						}}
					/>
					<button
						type="button"
						className="btn btn-outline-secondary"
						disabled={searching}
						onClick={search}
					>
						{searching ? "Searching..." : "Search"}
					</button>
				</div>
				<p className="small mb-0 text-muted">
					Search, click the map, or drag the pin to adjust.
				</p>
			</div>

			<div style={{ height: "360px" }}>
				<MapContainer
					ref={setMap}
					center={defaultCenter}
					zoom={defaultZoom}
					scrollWheelZoom={false}
					style={{ height: "100%" }}
				>
					<LayersControl position="topright">
						<LayersControl.BaseLayer checked name="Map">
							<TileLayer
								attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
								url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
								maxZoom={19}
							/>
						</LayersControl.BaseLayer>
						<LayersControl.BaseLayer name="Satellite">
							<TileLayer
								attribution="Tiles &copy; Esri, Maxar, Earthstar Geographics"
								url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
								maxZoom={19}
							/>
						</LayersControl.BaseLayer>
					</LayersControl>
					{marker && (
						<Marker
							position={marker}
							icon={pinIcon}
							draggable
							eventHandlers={{
								dragend: (event) => {
									const latLng = (event.target as L.Marker).getLatLng();
									onLocationChangeEvent({ lat: latLng.lat, lng: latLng.lng });
								},
							}}
						/>
					)}
				</MapContainer>
			</div>

			<LocationErrorDialog
				open={showLocationErrorDialog}
				onOpenChange={setShowLocationErrorDialog}
				description={locationErrorMessage}
			/>
		</div>
	);
}
