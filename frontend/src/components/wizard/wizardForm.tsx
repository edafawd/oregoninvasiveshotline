import { useForm } from "@inertiajs/react";
import { type ComponentType, type ReactNode, useState } from "react";
import ConfirmNoImagesDialog from "./confirmNoImagesDialog";
import {
	allFields,
	initialWizardData,
	Steps,
	type WizardFormData,
} from "./fields";
import type { LocationMapProps } from "./locationMap";
import StepFour from "./steps/four";
import StepOne from "./steps/one";
import StepThree from "./steps/three";
import StepTwo from "./steps/two";
import type { CategoryWithSpecies, ContactInfo } from "./types";

const wizardFieldNames = new Set<string>(allFields);

/** Props every report wizard page receives from the backend. */
export interface WizardPageProps {
	/** Logged-in user's contact info, pre-fills step 4. */
	user: ContactInfo;
	/** Category + species tree from the backend. */
	categories: CategoryWithSpecies[];
	/** Endpoint for precognition validation and the final submit. */
	submit_url: string;
}

interface WizardFormProps extends WizardPageProps {
	/** Index of the step to open first. */
	initialStep?: number;
	/** Answers to pre-fill. */
	initialData?: Partial<WizardFormData>;
	/** Content shown above the identification step's fields. */
	identificationNotice?: ReactNode;
	/** Google Maps API key for the location step. */
	googleApiKey?: string;
	/** Google Map ID for advanced marker support. */
	googleMapId?: string;
	/** Map to show in the location step instead of Google Maps. */
	customMap?: ComponentType<LocationMapProps>;
}

/** Multi-step report form with progress bar and per-step validation. */
export default function WizardForm({
	user,
	categories,
	submit_url,
	initialStep = 0,
	initialData,
	identificationNotice,
	googleApiKey,
	googleMapId,
	customMap,
}: WizardFormProps) {
	const [step, setStep] = useState(initialStep);
	const [showNoImagesDialog, setShowNoImagesDialog] = useState(false);
	const [exifLocation, setExifLocation] = useState<google.maps.LatLngLiteral>();
	const [isResizingImages, setIsResizingImages] = useState(false);

	const form = useForm<WizardFormData>({
		...initialWizardData,
		...(user && {
			first_name: user.first_name ?? "",
			last_name: user.last_name ?? "",
			email: user.email,
			phone: user.phone,
		}),
		...initialData,
	})
		.withPrecognition("post", submit_url)
		.setValidationTimeout(250);

	const currentStep = Steps[step];

	return (
		<>
			<div
				className="progress mb-4"
				role="progressbar"
				aria-label="Form progress"
				aria-valuenow={(step / Steps.length) * 100}
				aria-valuemin={0}
				aria-valuemax={100}
				style={{ height: "0.5rem" }}
			>
				<div
					className="progress-bar"
					style={{ width: `${(step / Steps.length) * 100}%` }}
				/>
			</div>

			{step >= Steps.length ? (
				<div>
					You reached a page that shouldn't be possible.... please refresh.
				</div>
			) : (
				<>
					<h2 className="h6 mb-1">{currentStep.title}</h2>
					<p className="small mb-2 text-muted">{currentStep.description}</p>

					{step === 0 && (
						<StepOne
							form={form}
							hasImages={form.data.images.length > 0}
							onExifLocationChange={setExifLocation}
							onResizingChange={setIsResizingImages}
						/>
					)}
					{step === 1 && (
						<>
							{identificationNotice}
							<StepTwo form={form} items={categories} />
						</>
					)}
					{step === 2 && (
						<StepThree
							form={form}
							exifLocation={exifLocation}
							hasImages={form.data.images.length > 0}
							googleApiKey={googleApiKey}
							googleMapId={googleMapId}
							customMap={customMap}
						/>
					)}
					{step === 3 && <StepFour form={form} />}

					<div className="d-flex justify-content-end mt-4 gap-2">
						{step > 0 && (
							<button
								type="button"
								className="btn btn-secondary"
								data-testid="wizard-back-button"
								style={{ width: "5rem" }}
								onClick={() => setStep((step) => step - 1)}
								disabled={form.processing}
							>
								Back
							</button>
						)}

						{step === Steps.length - 1 ? (
							<button
								type="button"
								className="btn btn-primary px-4"
								data-testid="wizard-submit-button"
								onClick={() => {
									if (!currentStep) return;
									form.validate({
										only: currentStep.fields,
										onSuccess: () =>
											form.post(submit_url, {
												// Forces form data to be always submitted as a formdata object for consistancy.
												// see https://inertiajs.com/docs/v2/the-basics/file-uploads
												forceFormData: true,
											}),
									});
								}}
								disabled={form.processing}
							>
								{form.processing ? "Submitting…" : "Submit"}
							</button>
						) : (
							<button
								type="button"
								className="btn btn-primary px-4"
								data-testid="wizard-next-button"
								onClick={() => {
									if (!currentStep) return;
									if (isResizingImages) return;

									if (step === 0 && form.data.images.length === 0) {
										// Validate first, then show the dialog only if validation passes.
										form.validate({
											only: currentStep.fields,
											onSuccess: () => {
												setExifLocation(undefined);
												setShowNoImagesDialog(true);
											},
										});
										return;
									}

									form.validate({
										only: currentStep.fields,
										onSuccess: () => setStep((s) => s + 1),
									});
								}}
								disabled={form.validating || isResizingImages}
							>
								{isResizingImages
									? "Resizing…"
									: form.validating
										? "Validating…"
										: "Next"}
							</button>
						)}
					</div>
				</>
			)}
			{/* Show errors that are not tied to a wizard field. */}
			{Object.entries(form.errors)
				.filter(([field]) => !wizardFieldNames.has(field))
				.map(([field, error]) => (
					<div
						key={field}
						role="alert"
						className="alert alert-danger mt-3 mb-0"
					>
						{String(error)}
					</div>
				))}
			<ConfirmNoImagesDialog
				open={showNoImagesDialog}
				onOpenChange={setShowNoImagesDialog}
				onConfirm={() => {
					setExifLocation(undefined);
					setStep((s) => s + 1);
				}}
			/>
		</>
	);
}
