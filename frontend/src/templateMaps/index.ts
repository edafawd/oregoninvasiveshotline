import { showHomeMap } from "./homeMap";
import { showReportFormMap } from "./reportFormMap";
import { showReportListMap } from "./reportListMap";
import { showReportMap } from "./reportMap";

/** Maps in Django templates, by the `data-map` value of their element. */
const templateMaps: Record<string, (container: HTMLElement) => void> = {
	home: showHomeMap,
	report: showReportMap,
	"report-form": showReportFormMap,
	"report-list": showReportListMap,
};

for (const container of document.querySelectorAll<HTMLElement>("[data-map]")) {
	templateMaps[container.dataset.map ?? ""]?.(container);
}
