import ExifReader from "exifreader";
import type { LatLngLiteral } from "leaflet";

/**
 * Reads where a photo was taken from its EXIF GPS data, if it has any.
 * Read it from the original file: resizing strips EXIF data.
 * @param file - The original photo.
 */
export async function readExifLocation(
	file: File,
): Promise<LatLngLiteral | undefined> {
	const tags = await ExifReader.load(file, { expanded: true });

	/**
	 * Android may redact EXIF location metadata, resulting in NaN values.
	 * Missing values also become NaN through Number(undefined).
	 */
	const lat = Number(tags.gps?.Latitude);
	const lng = Number(tags.gps?.Longitude);
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
	return { lat, lng };
}
