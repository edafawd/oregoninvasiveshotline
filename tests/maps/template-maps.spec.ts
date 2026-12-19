import { expect, type Page, test } from "@playwright/test";

const POINT_PATTERN = /^POINT\(-1\d\d\.\d+ 4\d\.\d+\)$/;

/** Fails the test if the page asks Google for anything. */
async function expectNoGoogle(page: Page, action: () => Promise<void>) {
	const googleRequests: string[] = [];
	page.on("request", (request) => {
		if (/google|gstatic/.test(new URL(request.url()).hostname)) {
			googleRequests.push(request.url());
		}
	});
	await action();
	expect(googleRequests).toEqual([]);
}

/** Checks that the page shows an OpenStreetMap map. */
async function expectOpenStreetMap(page: Page) {
	const map = page.locator("#map-canvas");
	await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
	await expect(map.locator(".leaflet-tile").first()).toHaveAttribute(
		"src",
		/tile\.openstreetmap\.org/,
	);
}

test.describe("maps in Django templates", () => {
	test("links the home page map to the report search", async ({ page }) => {
		await expectNoGoogle(page, async () => {
			await page.goto("/");
			await expectOpenStreetMap(page);
			await page.locator("#map-canvas").click();
			await expect(page).toHaveURL(/\/reports\/list/);
		});
	});

	test("finds an address in the classic form", async ({ page }) => {
		await page.route("https://nominatim.openstreetmap.org/**", (route) => {
			const isKnown = route.request().url().includes("Corvallis");
			return route.fulfill({
				headers: { "access-control-allow-origin": "*" },
				json: [
					{
						place_id: 1,
						display_name: isKnown
							? "Corvallis, Benton County, Oregon, United States"
							: "Boise, Ada County, Idaho, United States",
						lat: "44.5646",
						lon: "-123.262",
					},
				],
			});
		});
		await page.goto("/reports/create-old");
		await expectOpenStreetMap(page);

		const address = page.getByLabel("Address", { exact: true });
		await address.fill("Boise");
		await address.press("Enter");
		await expect(page.getByText("No results found in Oregon.")).toBeVisible();
		await expect(page.locator("#id_point")).toHaveValue("");

		await address.fill("Corvallis");
		await address.press("Enter");
		await expect(page.locator("#id_point")).toHaveValue(
			"POINT(-123.262 44.5646)",
		);
		await expect(page.getByText("No results found in Oregon.")).toBeHidden();
	});

	test("shows a classic report on the report page and in the search", async ({
		page,
	}) => {
		await expectNoGoogle(page, async () => {
			await page.goto("/reports/create-old");
			await expectOpenStreetMap(page);
			await page.getByLabel("First name").fill("Map");
			await page.getByLabel("Last name").fill("Tester");
			await page.locator("#id_email").fill("map-tester@example.com");
			await page.locator("#id_location").fill("Near the river");
			await page.locator("#id_description").fill("A single plant.");
			await page.locator("#id_reported_category").selectOption({ index: 1 });
			await page.locator("#map-canvas").click({ position: { x: 200, y: 200 } });
			await expect(page.locator("#id_point")).toHaveValue(POINT_PATTERN);
			await page.getByRole("button", { name: "Submit" }).click();

			await expect(page).toHaveURL(/\/reports\/detail\/\d+/);
			await expectOpenStreetMap(page);
			await expect(page.getByAltText("Report location")).toBeVisible();

			await page.goto("/reports/list?source=reported");
			await expectOpenStreetMap(page);
			await page.locator(".report-location-click").first().click();
			await expect(page.locator(".leaflet-popup-content")).toBeVisible();
		});
	});
});
