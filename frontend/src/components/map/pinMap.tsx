import type L from "leaflet";
import { useEffect, useEffectEvent, useRef } from "react";
import type { LatLng } from "../wizard/types";
import { createMap } from "./createMap";
import { createPin } from "./createPin";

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

		const map = createMap(containerRef.current);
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

		const pin = createPin(marker).addTo(mapRef.current);
		pin.on("dragend", () => selectLocation(pin.getLatLng().wrap()));
		pinRef.current = pin;
	}, [marker]);

	return (
		<div
			ref={containerRef}
			data-testid="location-map"
			className="rounded border"
			style={{ height: "360px" }}
		/>
	);
}
