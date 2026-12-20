import { expect, type Page, test } from "@playwright/test";
import { mockCurrentLocationFailure } from "../wizard/shared";
import { blockModels, clickButton, PYINSECT_URL, skipSteps } from "./shared";

/** Opens the location step without photos or a current location. */
async function openLocationStep(page: Page) {
	await mockCurrentLocationFailure(page, "Location is blocked.");
	await blockModels(page);
	await page.goto(PYINSECT_URL);
	await skipSteps(page, 3);
	await clickButton(page, "Next");
	await expect(page.getByTestId("location-map")).toBeVisible();
}

test.describe("pyinsect location map", () => {
	test("lets the user pick a location without Google Maps", async ({
		page,
	}) => {
		const googleRequests: string[] = [];
		page.on("request", (request) => {
			if (/google|gstatic/.test(new URL(request.url()).hostname)) {
				googleRequests.push(request.url());
			}
		});

		await openLocationStep(page);
		await expect(page.getByText("Lat: --")).toBeVisible();
		await expect(page.getByText("OpenStreetMap")).toBeVisible();

		await page.getByTestId("location-map").click();
		await expect(page.getByText(/^Lat: 4\d\.\d+/)).toBeVisible();
		await expect(page.getByText(/^Lng: -12\d\.\d+/)).toBeVisible();
		expect(googleRequests).toEqual([]);
	});

	test("finds a place by name", async ({ page }) => {
		await page.route("https://nominatim.openstreetmap.org/**", (route) =>
			route.fulfill({
				headers: { "access-control-allow-origin": "*" },
				json: [
					{
						place_id: 1,
						display_name: "Forest Grove, Oregon",
						lat: "45.5198",
						lon: "-123.1107",
					},
				],
			}),
		);
		await openLocationStep(page);

		await page.getByLabel("Search for a place").fill("Forest Grove");
		await page.getByRole("button", { name: "Find", exact: true }).click();
		await page.getByRole("button", { name: "Forest Grove, Oregon" }).click();

		await expect(page.getByText("Lat: 45.519800")).toBeVisible();
		await expect(page.getByText("Lng: -123.110700")).toBeVisible();
	});
});
