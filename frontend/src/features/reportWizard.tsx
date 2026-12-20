import ReportPage from "../components/wizard/reportPage";
import WizardForm, {
	type WizardPageProps,
} from "../components/wizard/wizardForm";

interface ReportWizardProps extends WizardPageProps {
	/** Google Maps API key for location step. */
	google_api_key?: string;
	/** Google Map ID for advanced marker support. */
	google_map_id?: string;
}

/** Report page that starts with the photos step of the wizard. */
export default function ReportWizard({
	google_api_key,
	google_map_id,
	...wizardProps
}: ReportWizardProps) {
	return (
		<ReportPage activeTab="new">
			<WizardForm
				{...wizardProps}
				googleApiKey={google_api_key}
				googleMapId={google_map_id}
			/>
		</ReportPage>
	);
}
