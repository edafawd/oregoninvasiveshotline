import { useRef, useState } from "react";
import type { ExamplePhoto } from "./detectSteps";

interface ExampleCarouselProps {
	/** Photos to show. */
	examples: ExamplePhoto[];
}

/** Example photos the user can swipe through. */
export default function ExampleCarousel({ examples }: ExampleCarouselProps) {
	const trackRef = useRef<HTMLUListElement>(null);
	const [current, setCurrent] = useState(0);

	/** Scrolls to a photo by its index. */
	const goTo = (index: number) => {
		const track = trackRef.current;
		track?.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
	};

	return (
		<div>
			<div className="carousel-frame">
				<ul
					ref={trackRef}
					className="carousel-track"
					aria-label="Example photos"
					onScroll={({ currentTarget: track }) =>
						setCurrent(Math.round(track.scrollLeft / track.clientWidth))
					}
				>
					{examples.map((example, index) => (
						<li key={example.src} className="slide">
							<img
								src={example.src}
								alt={example.alt}
								loading={index === 0 ? "eager" : "lazy"}
							/>
							<div className="slide-caption">
								<strong>{example.label}</strong>
								{example.credit && (
									<a href={example.creditUrl} target="_blank" rel="noopener">
										Photo: {example.credit}
									</a>
								)}
							</div>
						</li>
					))}
				</ul>
				<button
					type="button"
					className="carousel-arrow carousel-arrow-previous"
					aria-label="Previous example"
					onClick={() => goTo(current - 1)}
				>
					<i className="bi bi-chevron-left" aria-hidden="true" />
				</button>
				<button
					type="button"
					className="carousel-arrow carousel-arrow-next"
					aria-label="Next example"
					onClick={() => goTo(current + 1)}
				>
					<i className="bi bi-chevron-right" aria-hidden="true" />
				</button>
			</div>
			<div className="carousel-dots">
				{examples.map((example, index) => (
					<button
						key={example.src}
						type="button"
						aria-label={`Example ${index + 1}: ${example.label}`}
						aria-current={index === current}
						onClick={() => goTo(index)}
					/>
				))}
			</div>
		</div>
	);
}
