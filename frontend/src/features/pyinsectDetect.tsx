import { useState } from "react";
import AiWarning from "../components/pyinsect/aiWarning";
import DetectFlow from "../components/pyinsect/detectFlow";
import { getWizardData } from "../components/pyinsect/detectResult";
import DetectSummary from "../components/pyinsect/detectSummary";
import OpenStreetLocationMap from "../components/pyinsect/map/openStreetLocationMap";
import { getPyinsectTheme } from "../components/pyinsect/pyinsectTheme";
import type { DetectResult } from "../components/pyinsect/types";
import { Steps } from "../components/wizard/fields";
import ReportPage from "../components/wizard/reportPage";
import WizardForm, {
	type WizardPageProps,
} from "../components/wizard/wizardForm";
import "../components/pyinsect/pyinsect.css";

const identificationStep = Steps.findIndex(({ fields }) =>
	fields.includes("species"),
);

interface PyinsectDetectProps extends WizardPageProps {
	/** Folder the AI models are served from. */
	model_url: string;
}

/** Checks photos with the Pyinsect AI, then continues in the report wizard. */
export default function PyinsectDetect({
	model_url,
	...wizardProps
}: PyinsectDetectProps) {
	const [result, setResult] = useState<DetectResult>();
	const [theme] = useState(getPyinsectTheme);

	return (
		<ReportPage activeTab="pyinsect" cardClassName={result ? undefined : theme}>
			<AiWarning />
			{result ? (
				<WizardForm
					{...wizardProps}
					initialStep={identificationStep}
					initialData={getWizardData(result, wizardProps.categories)}
					identificationNotice={<DetectSummary result={result} theme={theme} />}
					customMap={OpenStreetLocationMap}
				/>
			) : (
				<DetectFlow modelUrl={model_url} onComplete={setResult} />
			)}
		</ReportPage>
	);
}
