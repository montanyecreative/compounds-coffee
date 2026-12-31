import { notFound } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import AltBrewMethodDetail from "@/components/brewLog/altBrewMethodDetail";
// import { getBrewMethodByName, getBrewMethods } from "@/lib/contentful";
import { getBrewMethodByName, getBrewMethods } from "@/lib/neon";
import { gramsToFluidOunces } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n";

interface BrewMethodPageProps {
	params: { brewMethod: string };
	searchParams?: { [key: string]: string | string[] | undefined };
}

export async function generateStaticParams() {
	const brewMethods = await getBrewMethods();
	return brewMethods.map((brewMethod) => ({ brewMethod: encodeURIComponent(brewMethod.fields.brewMethod) }));
}

export default async function BrewMethodPage({ params, searchParams }: BrewMethodPageProps) {
	const decoded = decodeURIComponent(params.brewMethod);
	const langParam = typeof searchParams?.lang === "string" ? searchParams?.lang : undefined;
	const brewMethod = await getBrewMethodByName(decoded, langParam);

	if (!brewMethod) {
		notFound();
	}

	const translations = getTranslations(langParam);
	const hasNinetailTag =
		Array.isArray(brewMethod.metadata?.tags) && brewMethod.metadata.tags.some((tag) => tag.sys.id === "ninetailTest");
	const forceAlt = typeof searchParams?.alt !== "undefined";

	return (
		<main>
			<Navbar />
			<div className="page-banner-filler bg-mediumRoast"></div>
			<div className="container-fluid">
				<div className="container sm:mx-auto md:mx-auto copy text-black">
					<div className="pt-10 md:pt-unset">
						<Link href={{ pathname: "/brew-methods", query: langParam ? { lang: langParam } : {} }}>
							<Button className="rounded-full px-10 mb-10 md:mb-10 text-mediumRoast border hover:bg-brown hover:border-brown hover:text-white cursor-pointer uppercase text-[12px]">
								{translations("brewMethods.back")}
							</Button>
						</Link>

						{hasNinetailTag || forceAlt ? (
							<AltBrewMethodDetail brewMethod={brewMethod} />
						) : (
							<>
								<h1 className="text-4xl font-bold mb-10">{brewMethod.fields.brewMethod}</h1>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
									<section>
										<h2 className="text-2xl font-semibold mb-4 text-brown">{translations("labels.targets")}</h2>
										<div className="space-y-3">
											{brewMethod.fields.brewTempRange && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.tempRange")}:</span>
													<span>
														{brewMethod.fields.brewTempRange}
														{brewMethod.fields.brewTempRange ? "°F" : ""}
													</span>
												</div>
											)}
											{brewMethod.fields.optimalCoffeeDose && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.optimalDose")}:</span>
													<span>
														{brewMethod.fields.optimalCoffeeDose}
														{brewMethod.fields.optimalCoffeeDose ? "g" : ""}
													</span>
												</div>
											)}
											{brewMethod.fields.targetBloomYield && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.targetBloomYield")}:</span>
													<span>
														{brewMethod.fields.targetBloomYield}
														{brewMethod.fields.targetBloomYield ? "g" : ""}
													</span>
												</div>
											)}
											{brewMethod.fields.targetBrewYield && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.targetBrewYield")}:</span>
													<span>
														{brewMethod.fields.targetBrewYield}
														{brewMethod.fields.targetBrewYield
															? `g (${gramsToFluidOunces(brewMethod.fields.targetBrewYield)} fl oz)`
															: ""}
													</span>
												</div>
											)}
										</div>
									</section>

									<section>
										<h2 className="text-2xl font-semibold mb-4 text-brown">{translations("labels.timing")}</h2>
										<div className="space-y-3">
											{brewMethod.fields.targetBloomTime && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.targetBloomTime")}:</span>
													<span>
														{brewMethod.fields.targetBloomTime}
														{brewMethod.fields.targetBloomTime ? " seconds" : ""}
													</span>
												</div>
											)}
											{brewMethod.fields.targetBrewTime && (
												<div className="flex justify-between border-b pb-2">
													<span className="font-medium">{translations("labels.targetBrewTime")}:</span>
													<span>{brewMethod.fields.targetBrewTime}</span>
												</div>
											)}
										</div>
									</section>
								</div>

								<div className="space-y-6 mb-10">
									{brewMethod.fields.textField1 && (
										<section>
											<h2 className="text-2xl font-semibold mb-4 text-brown">{translations("labels.notes")}</h2>
											<p className="text-gray-700 leading-relaxed">{brewMethod.fields.textField1}</p>
											{brewMethod.fields.textField2 && (
												<div>
													<br />
													<p className="text-gray-700 leading-relaxed">{brewMethod.fields.textField2}</p>
												</div>
											)}
										</section>
									)}

									{brewMethod.fields.linkToProduct && (
										<div>
											<a
												href={brewMethod.fields.linkToProduct}
												target="_blank"
												rel="noopener noreferrer"
												className="text-brown hover:underline"
											>
												{translations("labels.recommendedProduct")}
											</a>
										</div>
									)}
								</div>
							</>
						)}

						<Link href={{ pathname: "/brew-methods", query: langParam ? { lang: langParam } : {} }}>
							<Button className="rounded-full px-10 mb-10 md:mb-10 text-mediumRoast border hover:bg-brown hover:border-brown hover:text-white cursor-pointer uppercase text-[12px]">
								{translations("brewMethods.back")}
							</Button>
						</Link>
					</div>
				</div>
			</div>
			<Footer />
		</main>
	);
}
