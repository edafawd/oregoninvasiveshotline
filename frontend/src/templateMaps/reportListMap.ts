import { createMap } from "../components/map/createMap";
import { readMapReports } from "./mapReports";
import { OREGON_VIEW } from "./oregonView";
import { createReportMarker } from "./reportMarker";

/** Shows the found reports, with a summary when a report is clicked. */
export function showReportListMap(container: HTMLElement) {
	const map = createMap(container, OREGON_VIEW);
	const markers = readMapReports().map((report) =>
		createReportMarker(report, report.icon_url, {
			title: report.title,
			alt: report.title,
		})
			.bindPopup(report.content)
			.addTo(map),
	);

	for (const link of document.querySelectorAll<HTMLElement>(
		".report-location-click",
	)) {
		link.addEventListener("click", () => {
			markers[Number(link.dataset.reportIndex)]?.openPopup();
		});
	}
}
