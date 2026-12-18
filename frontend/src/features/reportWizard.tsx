import { useForm } from "@inertiajs/react";
import type { LatLngLiteral } from "leaflet";
import { useState } from "react";
import { toast } from "sonner";
import { readExifLocation } from "../components/forms/images/exifLocation";
import { resizeImage } from "../components/forms/images/resizeImage";
import PyinsectFlow from "../components/pyinsect/pyinsectFlow";
import {
	identificationFields,
	insectCategoryId,
} from "../components/pyinsect/results";
import type { PyinsectResult } from "../components/pyinsect/types";
import AnnouncementBanner from "../components/wizard/announcementBanner";
import ConfirmNoImagesDialog from "../components/wizard/confirmNoImagesDialog";
import {
	initialWizardData,
	OfficialSteps,
	Steps,
	type WizardFormData,
} from "../components/wizard/fields";
import ReporterSwitch, {
	reporterFromUrl,
} from "../components/wizard/reporterSwitch";
import StepFour from "../components/wizard/steps/four";
import StepOne from "../components/wizard/steps/one";
import StepThree from "../components/wizard/steps/three";
import StepTwo from "../components/wizard/steps/two";
import type {
	CategoryWithSpecies,
	ContactInfo,
} from "../components/wizard/types";

interface FormWizardProps {
	/** Logged-in user's contact info, pre-fills the contact step. */
	user: ContactInfo;
	/** Category + species tree from the backend. */
	categories: CategoryWithSpecies[];
	/** Endpoint for precognition validation and the final submit. */
	submit_url: string;
}

/** Multi-step report form with progress bar and per-step validation. */
export default function FormWizard(props: FormWizardProps) {
	const [step, setStep] = useState(0);
	const [showNoImagesDialog, setShowNoImagesDialog] = useState(false);
	const [exifLocation, setExifLocation] = useState<LatLngLiteral>();
	const [isResizingImages, setIsResizingImages] = useState(false);
	// Our reporter (Pyinsect steps first) or the official Hotline reporter (?reporter=official).
	const [reporter] = useState(reporterFromUrl);
	const official = reporter === "official";
	const steps = official ? OfficialSteps : Steps;
	// The Pyinsect Detect steps come first; the normal form steps show after them.
	const [pyinsectDone, setPyinsectDone] = useState(official);

	const form = useForm<WizardFormData>({
		...initialWizardData,
		// The official reporter starts on the Insects category (it can still be changed).
		...(official && { category: insectCategoryId(props.categories) }),
		...(props.user && {
			first_name: props.user.first_name ?? "",
			last_name: props.user.last_name ?? "",
			email: props.user.email,
			phone: props.user.phone,
		}),
	})
		.withPrecognition("post", props.submit_url)
		.setValidationTimeout(250);

	const currentStep = steps[step];
	// Fields shown on a step. Errors for other fields (like the identification that Pyinsect fills
	// in) show below the form.
	const wizardFieldNames = new Set<string>(steps.flatMap((s) => s.fields));

	/**
	 * Puts the Pyinsect photos, their captions and the AI's species into the form, then shows the form.
	 * @param result - What the Pyinsect steps found.
	 */
	const applyPyinsectResult = async (result: PyinsectResult) => {
		try {
			const images = await Promise.all(
				result.photos.map((photo) => resizeImage(photo.file)),
			);
			// Resizing strips EXIF data, so the location is read from the original photos.
			const locations = await Promise.allSettled(
				result.photos.map((photo) => readExifLocation(photo.file)),
			);
			const location = locations
				.map((l) => (l.status === "fulfilled" ? l.value : undefined))
				.find((l) => l != null);
			form.setData((prev) => ({
				...prev,
				...identificationFields(props.categories, result.best),
				images,
				image_captions: result.photos.map((photo) => photo.caption),
			}));
			setExifLocation(location);
			setPyinsectDone(true);
		} catch (error) {
			toast.error(
				"Something went wrong while adding your photos. Please try again.",
			);
			throw error;
		}
	};

	/** Handles the Next button click, prompting if step one has no images. */

	return (
		<div className="report-wizard-backdrop flex-grow-1 bg-hotline-green py-4">
			<div className="container flex-grow-1 bg-transparent">
				<div className="row justify-content-center">
					<div className="col-12 col-lg-10 col-md-12 col-xxl-7">
						<h1 className="h3 mb-2 text-center text-white">
							Report an Invader
						</h1>
						<ReporterSwitch current={reporter} />
						{official && (
							<AnnouncementBanner>
								<a href="/reports/create-old">
									Click here to use the Hotline classic reporting tool.
								</a>
							</AnnouncementBanner>
						)}
						<div className="card rounded-4 shadow-md">
							<div className="card-body p-3 p-md-4">
								{pyinsectDone && (
									<div
										className="progress mb-4"
										role="progressbar"
										aria-label="Form progress"
										aria-valuenow={(step / steps.length) * 100}
										aria-valuemin={0}
										aria-valuemax={100}
										style={{ height: "0.5rem" }}
									>
										<div
											className="progress-bar"
											style={{ width: `${(step / steps.length) * 100}%` }}
										/>
									</div>
								)}

								{!pyinsectDone ? (
									<PyinsectFlow onDone={applyPyinsectResult} />
								) : step >= steps.length ? (
									<div>
										You reached a page that shouldn't be possible.... please
										refresh.
									</div>
								) : (
									<>
										<h2 className="h6 mb-1">{currentStep.title}</h2>
										<p className="small mb-2 text-muted">
											{currentStep.description}
										</p>

										{currentStep.key === "photos" && (
											<StepOne
												form={form}
												hasImages={form.data.images.length > 0}
												onExifLocationChange={setExifLocation}
												onResizingChange={setIsResizingImages}
												canAdd={official}
											/>
										)}
										{currentStep.key === "identification" && (
											<StepTwo form={form} items={props.categories} />
										)}
										{currentStep.key === "location" && (
											<StepThree
												form={form}
												exifLocation={exifLocation}
												hasImages={form.data.images.length > 0}
											/>
										)}
										{currentStep.key === "contact" && <StepFour form={form} />}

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

											{step === steps.length - 1 ? (
												<button
													type="button"
													className="btn btn-primary px-4"
													data-testid="wizard-submit-button"
													onClick={() => {
														if (!currentStep) return;
														form.validate({
															only: currentStep.fields,
															onSuccess: () =>
																form.post(props.submit_url, {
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
							</div>
						</div>
					</div>
				</div>
			</div>

			<ConfirmNoImagesDialog
				open={showNoImagesDialog}
				onOpenChange={setShowNoImagesDialog}
				onConfirm={() => {
					setExifLocation(undefined);
					setStep((s) => s + 1);
				}}
			/>
		</div>
	);
}
