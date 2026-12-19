import { useRef } from "react";
import type { ExamplePhoto } from "./detectSteps";

interface ExampleCarouselProps {
	/** Photos to show. */
	examples: ExamplePhoto[];
}

/** Example photos the user can swipe through. */
export default function ExampleCarousel({ examples }: ExampleCarouselProps) {
	const trackRef = useRef<HTMLUListElement>(null);

	/** Scrolls by one photo, forward (1) or back (-1). */
	const scroll = (direction: 1 | -1) => {
		const track = trackRef.current;
		track?.scrollBy({
			left: direction * track.clientWidth,
			behavior: "smooth",
		});
	};

	return (
		<div className="position-relative mb-3">
			<ul
				ref={trackRef}
				className="example-track d-flex mb-0 list-unstyled rounded border"
				aria-label="Example photos"
			>
				{examples.map((example, index) => (
					<li key={example.src} className="w-100 flex-shrink-0">
						<img
							src={example.src}
							alt={example.alt}
							loading={index === 0 ? "eager" : "lazy"}
							className="d-block w-100 bg-light object-fit-contain"
							style={{ height: "240px" }}
						/>
						<div className="small px-3 py-2 text-center">
							<strong>{example.label}</strong> ({index + 1} of {examples.length}
							)
							{example.credit && (
								<a
									href={example.creditUrl}
									target="_blank"
									rel="noopener"
									className="d-block text-muted"
								>
									Photo: {example.credit}
								</a>
							)}
						</div>
					</li>
				))}
			</ul>
			<button
				type="button"
				className="btn btn-light position-absolute start-0 ms-2 border"
				style={{ top: "100px" }}
				aria-label="Previous example"
				onClick={() => scroll(-1)}
			>
				<i className="bi bi-chevron-left" />
			</button>
			<button
				type="button"
				className="btn btn-light position-absolute end-0 me-2 border"
				style={{ top: "100px" }}
				aria-label="Next example"
				onClick={() => scroll(1)}
			>
				<i className="bi bi-chevron-right" />
			</button>
		</div>
	);
}
