import ReportPage from "../components/wizard/reportPage";
import WizardForm, {
	type WizardPageProps,
} from "../components/wizard/wizardForm";

/** Report page that starts with the photos step of the wizard. */
export default function ReportWizard(props: WizardPageProps) {
	return (
		<ReportPage activeTab="new">
			<WizardForm {...props} />
		</ReportPage>
	);
}
