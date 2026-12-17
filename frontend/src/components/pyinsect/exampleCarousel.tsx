/** An example photo from the Pyinsect site. */
export type ExamplePhoto = {
	src: string;
	label: string;
	alt: string;
	/** Photo credit; null for Pyinsect's own drawings. */
	credit: string | null;
	/** Where the photo came from. */
	url: string | null;
};

interface ExampleCarouselProps {
	/** The photos to show. */
	photos: readonly ExamplePhoto[];
}

/** A row of example photos you can swipe through, each with its label and credit. */
export default function ExampleCarousel({ photos }: ExampleCarouselProps) {
	return (
		<ul
			className="d-flex mb-2 list-unstyled gap-2 overflow-auto pb-2"
			style={{ scrollSnapType: "x mandatory" }}
			aria-label="Example photos. Swipe to see more."
		>
			{photos.map((photo, i) => (
				<li
					key={photo.src}
					className="flex-shrink-0"
					style={{ width: "14rem", scrollSnapAlign: "start" }}
				>
					<img
						src={photo.src}
						alt={photo.alt}
						loading={i === 0 ? "eager" : "lazy"}
						className="w-100 rounded-3 border object-fit-cover"
						style={{ height: "10rem" }}
					/>
					<div className="small fw-medium mt-1">{photo.label}</div>
					{photo.credit && photo.url && (
						<a
							href={photo.url}
							target="_blank"
							rel="noopener"
							className="d-block text-muted"
							style={{ fontSize: "0.7rem" }}
						>
							Photo: {photo.credit}
						</a>
					)}
				</li>
			))}
		</ul>
	);
}
