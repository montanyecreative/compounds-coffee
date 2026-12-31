import { Star } from "lucide-react";
import { getPlaceReviews } from "@/lib/googlePlaces";
import { getTranslations } from "@/lib/i18n";

function Stars({ rating, label }: { rating: number; label: string }) {
	return (
		<span role="img" aria-label={label} className="inline-flex">
			{[1, 2, 3, 4, 5].map((n) => (
				<Star key={n} aria-hidden="true" className={`h-4 w-4 text-brown ${n <= Math.round(rating) ? "fill-current" : ""}`} />
			))}
		</span>
	);
}

// Google rating and reviews, loaded live for each visit. Shows nothing when Google has none.
export default async function RoasterReviews({ placeId, lang }: { placeId: string; lang?: string }) {
	const data = await getPlaceReviews(placeId, lang);
	if (!data) return null;

	const translations = getTranslations(lang);
	const starsLabel = (rating: number) => translations("roasters.reviews.stars").replace("{rating}", String(rating));

	return (
		<section className="mb-10">
			<h2 className="mb-4 text-2xl font-semibold text-brown">{translations("roasters.reviews.title")}</h2>
			<p className="mb-6 flex flex-wrap items-center gap-2">
				<strong>{data.rating}</strong>
				<Stars rating={data.rating} label={starsLabel(data.rating)} />
				<span>{translations("roasters.reviews.count").replace("{count}", String(data.reviewCount))}</span>
				{data.mapsUrl && (
					<a href={data.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-lightRoast hover:underline">
						{translations("roasters.reviews.seeAll")}
					</a>
				)}
			</p>
			<ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{data.reviews.map((review) => (
					<li key={review.id} className="rounded-lg border border-navBorder p-4">
						<p className="font-semibold">
							{review.authorUrl ? (
								<a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
									{review.author}
								</a>
							) : (
								review.author
							)}
						</p>
						<p className="mb-2 flex items-center gap-2 text-sm text-charcoal">
							<Stars rating={review.rating} label={starsLabel(review.rating)} /> {review.when}
						</p>
						<p className="whitespace-pre-line text-sm leading-relaxed">{review.text}</p>
					</li>
				))}
			</ul>
		</section>
	);
}
