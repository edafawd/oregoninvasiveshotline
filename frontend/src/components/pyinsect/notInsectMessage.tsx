/** Oregon Department of Forestry's page on how to identify the emerald ash borer. */
export const ODF_IDENTIFY_URL =
	"https://oregon-eab-geo.hub.arcgis.com/pages/identify#destination1";

/** Shown when the AI thinks a photo isn't a good insect photo. */
export default function NotInsectMessage() {
	return (
		<div role="alert" className="alert alert-warning small mb-0 py-2">
			This does not make a great insect photo. Please try to take a clearer
			image. Also, please check out the ODF's identification resources at{" "}
			<a href={ODF_IDENTIFY_URL} target="_blank" rel="noopener">
				{ODF_IDENTIFY_URL}
			</a>
			.
		</div>
	);
}
