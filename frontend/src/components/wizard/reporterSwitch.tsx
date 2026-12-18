/** The report forms you can switch between. */
export type Reporter = "pyinsect" | "official" | "classic";

/** Each reporter's button: its words and its page. */
const REPORTERS: { key: Reporter; label: string; href: string }[] = [
	{ key: "pyinsect", label: "Pyinsect (ours)", href: "/reports/create" },
	{
		key: "official",
		label: "Official Hotline",
		href: "/reports/create?reporter=official",
	},
	{ key: "classic", label: "Classic (very old)", href: "/reports/create-old" },
];

/** Which reporter the page's link asks for: ?reporter=official, or ours by default. */
export function reporterFromUrl(): Reporter {
	const wanted = new URLSearchParams(window.location.search).get("reporter");
	return wanted === "official" ? "official" : "pyinsect";
}

/**
 * Buttons for switching between our Pyinsect reporter, the official Hotline reporter, and the
 * very old classic form. Switching opens a fresh form.
 * @param current - The reporter on screen now.
 */
export default function ReporterSwitch({ current }: { current: Reporter }) {
	return (
		<nav
			aria-label="Choose a report form"
			className="d-flex justify-content-center mb-3"
			data-testid="reporter-switch"
		>
			<div className="btn-group flex-wrap">
				{REPORTERS.map((reporter) => (
					<a
						key={reporter.key}
						href={reporter.href}
						className={
							reporter.key === current
								? "btn btn-light"
								: "btn btn-outline-light"
						}
						aria-current={reporter.key === current ? "page" : undefined}
					>
						{reporter.label}
					</a>
				))}
			</div>
		</nav>
	);
}
