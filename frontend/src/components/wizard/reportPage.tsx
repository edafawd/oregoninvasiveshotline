import clsx from "clsx";
import type { ReactNode } from "react";
import ReporterTabs, { type ReporterTab } from "./reporterTabs";

interface ReportPageProps {
	/** The reporting tool this page belongs to. */
	activeTab: ReporterTab;
	/** Extra class for the page's card. */
	cardClassName?: string;
	/** Content of the page's card. */
	children: ReactNode;
}

/** Shared frame for the reporting tools: heading, tabs, and a card. */
export default function ReportPage({
	activeTab,
	cardClassName,
	children,
}: ReportPageProps) {
	return (
		<div className="report-wizard-backdrop flex-grow-1 bg-hotline-green py-4">
			<div className="container flex-grow-1 bg-transparent">
				<div className="row justify-content-center">
					<div className="col-12 col-lg-10 col-md-12 col-xxl-7">
						<h1 className="h3 mb-3 text-center text-white">
							Report an Invader
						</h1>
						<ReporterTabs activeTab={activeTab} />
						<div className={clsx("card rounded-4 shadow-md", cardClassName)}>
							<div className="card-body p-3 p-md-4">{children}</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
