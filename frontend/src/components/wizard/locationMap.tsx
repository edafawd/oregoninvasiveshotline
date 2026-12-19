import { useAtom } from "jotai";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import PinMap, { type MapView } from "../map/pinMap";
import PlaceSearch from "../map/placeSearch";
import { locationPlacementTypeAtom } from "./atoms";
import LocationErrorDialog from "./locationErrorDialog";
import { type LatLng, LocationPlacementType } from "./types";

const OVERVIEW_ZOOM = 6;
const PLACE_ZOOM = 14;
const PIN_ZOOM = 17;

const locationErrorMessage =
	"Unable to retrieve your location. Please allow location access and try again.";

export interface LocationMapProps {
	/** Initial center used when no marker is selected yet. */
	defaultCenter: LatLng;
	/** Current marker position, or null before selection. */
	marker: LatLng | null;
	/** EXIF-based location from uploaded photos, if any. */
	exifLocation?: LatLng;
	/** Called when the user selects a new map location. */
	onLocationChange: (next: LatLng) => void;
}

/** Interactive location picker with map click, drag pin, search, and geolocation support. */
export default function LocationMap({
	defaultCenter,
	marker,
	exifLocation,
	onLocationChange,
}: LocationMapProps) {
	const [locationPlacementType, setLocationPlacementType] = useAtom(
		locationPlacementTypeAtom,
	);
	const [showLocationErrorDialog, setShowLocationErrorDialog] = useState(false);
	const [view, setView] = useState<MapView>(
		marker
			? { center: marker, zoom: PIN_ZOOM }
			: { center: defaultCenter, zoom: OVERVIEW_ZOOM },
	);

	/** Moves the pin and the map to a location. */
	const goToLocation = (
		next: LatLng,
		placementType: LocationPlacementType,
		zoom = PIN_ZOOM,
	) => {
		onLocationChange(next);
		setLocationPlacementType(placementType);
		setView({ center: next, zoom });
	};

	const setToCurrentLocation = (showNotificationInsteadOfPopup?: boolean) => {
		navigator.geolocation.getCurrentPosition(
			(position) => {
				setShowLocationErrorDialog(false);
				goToLocation(
					{ lat: position.coords.latitude, lng: position.coords.longitude },
					LocationPlacementType.GPS,
				);
			},
			() => {
				if (showNotificationInsteadOfPopup) {
					setShowLocationErrorDialog(false);
					toast.error(locationErrorMessage);
				} else {
					setShowLocationErrorDialog(true);
				}
				setLocationPlacementType(LocationPlacementType.OTHER);
			},
			{ maximumAge: 0, timeout: 10_000 },
		);
	};

	const setToExifLocation = () => {
		if (!exifLocation) return;
		goToLocation(exifLocation, LocationPlacementType.EXIF);
	};

	const placeInitialPin = useEffectEvent(() => {
		// A pin from a photo that was since removed has to be placed again.
		const isPinStale =
			locationPlacementType === LocationPlacementType.EXIF && !exifLocation;
		if (marker && !isPinStale) return;

		if (exifLocation) {
			setToExifLocation();
		} else {
			setToCurrentLocation(true);
		}
	});

	useEffect(() => {
		placeInitialPin();
	}, []);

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

			{locationPlacementType === LocationPlacementType.OTHER && (
				<PlaceSearch
					onSelect={(place) =>
						goToLocation(
							place.location,
							LocationPlacementType.OTHER,
							PLACE_ZOOM,
						)
					}
				/>
			)}

			<PinMap
				view={view}
				marker={marker}
				onSelect={(next) => {
					onLocationChange(next);
					setLocationPlacementType(LocationPlacementType.OTHER);
				}}
			/>

			<LocationErrorDialog
				open={showLocationErrorDialog}
				onOpenChange={setShowLocationErrorDialog}
				description={locationErrorMessage}
			/>
		</div>
	);
}
