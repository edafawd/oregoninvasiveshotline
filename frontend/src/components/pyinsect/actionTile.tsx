interface ActionTileProps {
	/** Bootstrap icon name, without "bi-". */
	icon: string;
	/** Text under the icon. */
	label: string;
	/** Whether this is the step's main button. */
	isMain?: boolean;
	onClick: () => void;
}

/** Big icon button at the bottom of a Detect step. */
export default function ActionTile({
	icon,
	label,
	isMain = false,
	onClick,
}: ActionTileProps) {
	return (
		<button
			type="button"
			className={`step-tile ${isMain ? "step-tile-main" : ""}`}
			onClick={onClick}
		>
			<i className={`bi bi-${icon}`} aria-hidden="true" />
			{label}
		</button>
	);
}
