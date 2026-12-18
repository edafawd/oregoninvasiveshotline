import type { LatLngLiteral } from "leaflet";
import Field from "../../forms/field";
import { REPORT_LONG_TEXT_MAX_LENGTH } from "../limits";
import LocationMap from "../locationMap";
import type { WizardStepProps } from "../types";

const defaultCenter = { lat: 44, lng: -120.578333 };

interface StepThreeProps extends WizardStepProps {
	/** EXIF-based location from uploaded photos, if any. */
	exifLocation?: LatLngLiteral;
	/** Whether any images are currently attached. */
	hasImages?: boolean;
}

/** Step 3: Location details and map pin. */
export default function StepThree({
	form,
	exifLocation,
	hasImages,
}: StepThreeProps) {
	const locationError = form.invalid("latitude")
		? form.errors.latitude
		: undefined;

	const lat = Number.parseFloat(form.data.latitude);
	const lng = Number.parseFloat(form.data.longitude);
	const marker: LatLngLiteral | null =
		Number.isNaN(lat) || Number.isNaN(lng) ? null : { lat, lng };

	return (
		<div className="row g-3">
			<div className="col-12">
				<LocationMap
					defaultCenter={defaultCenter}
					exifLocation={hasImages ? exifLocation : undefined}
					marker={marker}
					onLocationChange={(next) => {
						form.setData("latitude", String(next.lat));
						form.setData("longitude", String(next.lng));
						form.clearErrors("latitude", "longitude");
					}}
				/>
				{locationError && (
					<div className="invalid-feedback d-block">{locationError}</div>
				)}
				<div className="d-flex small mt-2 gap-3 text-muted">
					<span>Lat: {marker ? marker.lat.toFixed(6) : "--"}</span>
					<span>Lng: {marker ? marker.lng.toFixed(6) : "--"}</span>
				</div>
			</div>

			<div className="col-12">
				<Field
					form={form}
					name="location_description"
					label="Anything else you can tell us about where you found this?"
					as="textarea"
					textareaProps={{
						maxLength: REPORT_LONG_TEXT_MAX_LENGTH,
						rows: 4,
						placeholder:
							"Note where in the area you spotted it (ditch, fence line, field edge, along water), any hazards nearby (power lines, soft ground, locked gates), and landmarks or access points.",
					}}
				/>
			</div>
		</div>
	);
}
