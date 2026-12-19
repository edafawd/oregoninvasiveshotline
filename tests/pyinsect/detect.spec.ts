/// <reference lib="dom" />

import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { TEST_COORDS } from "../wizard/shared";

const PYINSECT_URL = "/reports/create-pyinsect";
const EAB_PHOTO = path.resolve(
	process.cwd(),
	"oregoninvasiveshotline/static/img/pyinsect/eab-on-leaf.jpg",
);
const AI_WARNING = "AI might not always be correct";

test.use({
	geolocation: TEST_COORDS,
	permissions: ["geolocation"],
});

/** Skips the tree and damage steps, then checks a photo of an emerald ash borer. */
async function checkBeetlePhoto(page: Page) {
	const main = page.getByRole("main");
	await expect(
		page.getByRole("heading", { name: "Check your tree" }),
	).toBeVisible({ timeout: 60_000 });
	await expect(page.getByText(AI_WARNING)).toBeVisible();
	await main.getByRole("button", { name: "Skip" }).click();
	await expect(
		page.getByRole("heading", { name: "Check for signs of damage" }),
	).toBeVisible();
	await main.getByRole("button", { name: "Skip" }).click();
	await expect(
		page.getByRole("heading", { name: "Check for an EAB" }),
	).toBeVisible();

	await page.getByTestId("pyinsect-file-input").setInputFiles(EAB_PHOTO);
	await expect(page.getByTestId("crop-box")).toBeVisible();
	await main.getByRole("button", { name: "Use photo" }).click();
	await main.getByRole("button", { name: "Next", exact: true }).click();
	await expect(page.getByTestId("pyinsect-summary")).toContainText(
		"Emerald Ash Borer",
		{ timeout: 60_000 },
	);
}

test.describe("pyinsect detect", () => {
	test("selects the detected species and loads the current location", async ({
		page,
	}) => {
		test.slow();
		const main = page.getByRole("main");
		await page.goto(PYINSECT_URL);
		await checkBeetlePhoto(page);

		await expect(
			page.getByRole("heading", { name: "Identify the species" }),
		).toBeVisible();
		await expect(page.getByText(AI_WARNING, { exact: true })).toBeVisible();
		await expect(page.locator("#category")).toHaveValue("Insects");
		await expect(page.locator("#species")).toHaveValue("Ash Borer, emerald");
		await expect(page.locator("#is_species_unknown")).not.toBeChecked();

		await main.getByRole("button", { name: "Next", exact: true }).click();
		await expect(page.getByText(`Lat: ${TEST_COORDS.latitude}`)).toBeVisible();

		await main.getByRole("button", { name: "Back" }).click();
		await main.getByRole("button", { name: "Back" }).click();
		await expect(page.getByText("1 / 10 images")).toBeVisible();
		await expect(page.locator("#find_description")).not.toHaveValue("");
	});

	test("marks a detected species that is not in the list as unknown", async ({
		page,
	}) => {
		test.slow();
		// Rename the species in the page's data before the app reads it.
		await page.addInitScript(() => {
			document.addEventListener("DOMContentLoaded", () => {
				const app = document.getElementById("app");
				if (!app?.dataset.page) return;
				app.dataset.page = app.dataset.page.replaceAll(
					"Agrilus planipennis",
					"Agrilus unlisted",
				);
			});
		});
		await page.goto(PYINSECT_URL);
		await checkBeetlePhoto(page);

		await expect(page.locator("#category")).toHaveValue("Insects");
		await expect(page.locator("#species")).toHaveValue("");
		await expect(page.locator("#is_species_unknown")).toBeChecked();
	});

	test("submits a report when the AI cannot load", async ({ page }) => {
		const main = page.getByRole("main");
		await page.route("**/*.onnx", (route) => route.abort());
		await page.goto(PYINSECT_URL);

		await expect(
			page.getByRole("heading", { name: "The AI couldn't load" }),
		).toBeVisible();
		await main.getByRole("button", { name: "Continue without" }).click();
		for (const title of [
			"Check your tree",
			"Check for signs of damage",
			"Check for an EAB",
		]) {
			await expect(page.getByRole("heading", { name: title })).toBeVisible();
			await main.getByRole("button", { name: "Skip" }).click();
		}

		await expect(page.locator("#category")).toHaveValue("Insects");
		await expect(page.locator("#is_species_unknown")).toBeChecked();
		await main.getByRole("button", { name: "Next", exact: true }).click();

		await expect(page.getByText(`Lat: ${TEST_COORDS.latitude}`)).toBeVisible();
		await page.locator("#location_description").fill("Next to the trail.");
		await main.getByRole("button", { name: "Next", exact: true }).click();

		await page.locator("#first_name").fill("Playwright");
		await page.locator("#last_name").fill("Tester");
		await page.locator("#email").fill("playwright@example.com");
		await main.getByRole("button", { name: "Submit" }).click();
		await page.waitForURL(/\/reports\/detail\/\d+\/?$/, {
			waitUntil: "commit",
		});
		await expect(page.getByText("Report submitted successfully")).toBeVisible();
	});
});
