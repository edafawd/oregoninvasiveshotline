/** Report data that Django templates pass to the maps. */
export interface MapReport {
	/** Latitude of the report. */
	lat: number;
	/** Longitude of the report. */
	lng: number;
	/** Short name of the report. */
	title: string;
	/** Image to mark the report with. */
	icon_url: string;
	/** HTML summary of the report, escaped by Django. */
	content: string;
}

/** Reads the reports that the template put in the page. */
export function readMapReports(): MapReport[] {
	return JSON.parse(
		document.getElementById("map-reports")?.textContent ?? "[]",
	);
}
