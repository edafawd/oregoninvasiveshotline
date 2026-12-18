/** Oregon Department of Forestry's page on how to identify the emerald ash borer. */
export const ODF_IDENTIFY_URL =
	"https://oregon-eab-geo.hub.arcgis.com/pages/identify#destination1";

/** The link to the ODF identify page. */
function IdentifyLink() {
	return (
		<a href={ODF_IDENTIFY_URL} target="_blank" rel="noopener">
			{ODF_IDENTIFY_URL}
		</a>
	);
}

/** Shown when the AI thinks a photo isn't a good insect photo. */
export default function NotInsectMessage() {
	return (
		<div role="alert" className="alert alert-warning small mb-0 py-2">
			Hmmm, this does not make a good insect photo. Try taking a better photo,
			you can do it! Also, you can check out these resources to identify an EAB:{" "}
			<IdentifyLink />
		</div>
	);
}

/** Shown under the AI's answer when the insect photo is blurry or very small. */
export function BadQualityMessage() {
	return (
		<span className="d-block text-body-secondary">
			Next time, try taking a better photo, but it's fine! You can check out
			resources like: <IdentifyLink />
		</span>
	);
}

/** Shown under the AI's answer when the insect photo is good. */
export function GoodPhotoMessage() {
	return <span className="d-block fw-semibold text-success">Good job!</span>;
}
