/// <reference lib="dom" />

import { expect, type Page, test } from "@playwright/test";
import { TEST_COORDS } from "../wizard/shared";
import {
	blockModels,
	clickButton,
	EAB_PHOTO,
	expectStep,
	PYINSECT_URL,
	STEP_TITLES,
	skipSteps,
} from "./shared";

const AI_WARNING = "AI might not always be correct";

test.use({
	geolocation: TEST_COORDS,
	permissions: ["geolocation"],
});

/** Skips the tree and damage steps, then checks a photo of an emerald ash borer. */
async function checkBeetlePhoto(page: Page) {
	await expectStep(page, STEP_TITLES[0]);
	await expect(page.getByText(AI_WARNING)).toBeVisible();
	await skipSteps(page, 2);
	await expectStep(page, STEP_TITLES[2]);

	await page.getByTestId("pyinsect-file-input").setInputFiles(EAB_PHOTO);
	await expect(page.getByTestId("crop-box")).toBeVisible();
	await clickButton(page, "Next");
	await expect(page.getByText("Your photos (1 of 3)")).toBeVisible();
	await clickButton(page, "See results");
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
		await blockModels(page);
		await page.goto(PYINSECT_URL);

		await expect(page.getByTestId("ai-status")).toContainText(
			"The AI couldn't load",
		);
		await expect(main.getByRole("button", { name: "Try again" })).toBeVisible();
		await skipSteps(page, 3);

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

	test("lets the user start before the AI has loaded", async ({ page }) => {
		let continueDownload = () => {};
		const downloadAllowed = new Promise<void>((resolve) => {
			continueDownload = resolve;
		});
		await page.route("**/*.onnx", async (route) => {
			await downloadAllowed;
			await route.abort();
		});
		await page.goto(PYINSECT_URL);

		await expect(page.getByTestId("ai-status")).toHaveText(
			"Loading the AI… 0%",
		);
		await skipSteps(page, 2);
		await page.getByTestId("pyinsect-file-input").setInputFiles(EAB_PHOTO);
		await clickButton(page, "Next");
		await clickButton(page, "See results");
		await expect(page.getByText("Getting the AI ready…")).toBeVisible();

		continueDownload();
		await expect(
			page.getByRole("heading", { name: "The AI couldn't check your photos" }),
		).toBeVisible();
		await clickButton(page, "Continue without AI");
		await expect(page.locator("#category")).toHaveValue("Insects");
		await expect(page.locator("#is_species_unknown")).toBeChecked();
	});

	test("goes back, shows examples, and keeps the photos of each step", async ({
		page,
	}) => {
		await blockModels(page);
		await page.goto(PYINSECT_URL);
		const main = page.getByRole("main");
		await expect(main.getByText("Detect 1 of 3")).toBeVisible();
		await expect(main.getByRole("button", { name: "Back" })).toHaveCount(0);

		await main.getByRole("button", { name: "Next example" }).click();
		await expect(
			main.getByRole("button", { name: /^Example 2:/ }),
		).toHaveAttribute("aria-current", "true");

		await skipSteps(page, 1);
		await page
			.getByTestId("pyinsect-file-input")
			.setInputFiles([EAB_PHOTO, EAB_PHOTO]);
		await expect(main.getByText("Your photos (2 of 3)")).toBeVisible();
		const hole = main
			.getByRole("button", { name: "D-shaped hole", exact: true })
			.first();
		await hole.click();
		await expect(hole).toHaveAttribute("aria-pressed", "true");
		await main.getByRole("button", { name: "Remove photo 2" }).click();

		await clickButton(page, "Back");
		await expectStep(page, STEP_TITLES[0]);
		await clickButton(page, "Skip");
		await expect(main.getByText("Your photos (1 of 3)")).toBeVisible();
		await expect(hole).toHaveAttribute("aria-pressed", "true");
	});

	test("uses the night look only between 8 PM and 6 AM", async ({ page }) => {
		await blockModels(page);
		for (const [time, textColor] of [
			["2026-07-01T12:00:00", "rgb(21, 36, 27)"],
			["2026-07-01T21:00:00", "rgb(232, 239, 233)"],
			["2026-07-01T05:00:00", "rgb(232, 239, 233)"],
		]) {
			await page.clock.setFixedTime(new Date(time));
			await page.goto(PYINSECT_URL);
			await expect(
				page.getByRole("heading", { name: STEP_TITLES[0] }),
			).toHaveCSS("color", textColor);
		}
	});
});
