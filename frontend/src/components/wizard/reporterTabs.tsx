import clsx from "clsx";

const tabs = [
	{
		id: "pyinsect",
		label: "PyInsect Detect",
		href: "/reports/create-pyinsect",
	},
	{ id: "new", label: "New Hotline", href: "/reports/create" },
	{ id: "old", label: "Old Hotline", href: "/reports/create-old" },
] as const;

/** Identifies one of the reporting tools. */
export type ReporterTab = (typeof tabs)[number]["id"];

interface ReporterTabsProps {
	/** The reporting tool currently open. */
	activeTab: ReporterTab;
}

/**
 * Switches between the reporting tools.
 * These are full page loads because each page has its own content security policy.
 */
export default function ReporterTabs({ activeTab }: ReporterTabsProps) {
	return (
		<nav aria-label="Reporting tools" className="btn-group mb-3 w-100">
			{tabs.map((tab) => (
				<a
					key={tab.id}
					href={tab.href}
					aria-current={tab.id === activeTab ? "page" : undefined}
					className={clsx(
						"btn d-flex justify-content-center align-items-center",
						tab.id === activeTab ? "btn-warning" : "btn-light",
					)}
					style={{ flexBasis: 0 }}
				>
					{tab.label}
				</a>
			))}
		</nav>
	);
}
