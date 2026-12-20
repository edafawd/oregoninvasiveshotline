import L from "leaflet";
import { useEffect, useEffectEvent, useRef } from "react";
import type { LatLng } from "./types";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
	className: "pyinsect-map-pin",
	html: '<i class="bi bi-geo-alt-fill"></i>',
	iconSize: [40, 40],
	iconAnchor: [20, 38],
});

/** Area of the map to show. */
export interface MapView {
	/** Middle of the map. */
	center: LatLng;
	/** Zoom level, from 0 (the world) to 19 (a building). */
	zoom: number;
}

interface PinMapProps {
	/** Area to show. The map moves whenever this changes. */
	view: MapView;
	/** Pin position, or null for no pin. */
	marker: LatLng | null;
	/** Called when the user clicks the map or drags the pin. */
	onSelect: (next: LatLng) => void;
}

/** OpenStreetMap map with a single draggable pin. */
export default function PinMap({ view, marker, onSelect }: PinMapProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map>(null);
	const pinRef = useRef<L.Marker>(null);

	const selectLocation = useEffectEvent(({ lat, lng }: LatLng) =>
		onSelect({ lat, lng }),
	);

	useEffect(() => {
		if (!containerRef.current) return;

		// Scrolling the page should not get stuck zooming the map.
		const map = L.map(containerRef.current, { scrollWheelZoom: false });
		L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxZoom: 19,
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);
		map.on("click", (event) => selectLocation(event.latlng.wrap()));
		mapRef.current = map;

		return () => {
			map.remove();
			mapRef.current = null;
			pinRef.current = null;
		};
	}, []);

	useEffect(() => {
		mapRef.current?.setView(view.center, view.zoom);
	}, [view]);

	useEffect(() => {
		if (!mapRef.current) return;

		if (!marker) {
			pinRef.current?.remove();
			pinRef.current = null;
			return;
		}
		if (pinRef.current) {
			pinRef.current.setLatLng(marker);
			return;
		}

		const pin = L.marker(marker, {
			icon: pinIcon,
			draggable: true,
			title: "Drag to adjust the location",
			alt: "Selected location",
		}).addTo(mapRef.current);
		pin.on("dragend", () => selectLocation(pin.getLatLng().wrap()));
		pinRef.current = pin;
	}, [marker]);

	return (
		<div
			ref={containerRef}
			data-testid="location-map"
			className="rounded border"
			// Keeps Leaflet's high z-indexes from covering dropdowns and dialogs.
			style={{ height: "360px", isolation: "isolate" }}
		/>
	);
}
