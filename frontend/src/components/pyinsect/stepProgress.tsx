import { detectSteps } from "./detectSteps";
import type { DetectStep } from "./types";

interface StepProgressProps {
	/** Step the user is on. */
	step: DetectStep;
}

/** Shows how many of the Detect steps are done. */
export default function StepProgress({ step }: StepProgressProps) {
	const currentIndex = detectSteps.indexOf(step);

	return (
		<div className="step-count">
			<span>
				Detect {currentIndex + 1} of {detectSteps.length}
			</span>
			<div className="step-bar" aria-hidden="true">
				{detectSteps.map((name, index) => (
					<span
						key={name}
						className={
							index < currentIndex
								? "done"
								: index === currentIndex
									? "now"
									: undefined
						}
					/>
				))}
			</div>
		</div>
	);
}
