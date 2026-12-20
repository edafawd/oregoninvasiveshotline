import path from "node:path";
import { expect, type Page } from "@playwright/test";

export const PYINSECT_URL = "/reports/create-pyinsect";
export const EAB_PHOTO = path.resolve(
	process.cwd(),
	"oregoninvasiveshotline/static/img/pyinsect/eab-on-leaf.jpg",
);
export const OTHER_PHOTO = path.resolve(
	process.cwd(),
	"oregoninvasiveshotline/static/img/pyinsect/eab-top.jpg",
);

/** Titles of the Detect steps, in order. */
export const STEP_TITLES = [
	"Check your tree",
	"Check for signs of damage",
	"Check for an EAB",
];

/**
 * Asserts that a Detect step is open.
 * @param page - Playwright page instance.
 * @param title - Title of the step.
 */
export async function expectStep(page: Page, title: string) {
	await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

/**
 * Skips Detect steps, starting at the first one.
 * @param page - Playwright page instance.
 * @param count - Number of steps to skip.
 */
export async function skipSteps(page: Page, count: number) {
	for (const title of STEP_TITLES.slice(0, count)) {
		await expectStep(page, title);
		await page
			.getByRole("main")
			.getByRole("button", { name: "Skip", exact: true })
			.click();
	}
}

/**
 * Clicks a button of the page's content.
 * @param page - Playwright page instance.
 * @param name - Exact name of the button.
 */
export async function clickButton(page: Page, name: string) {
	await page
		.getByRole("main")
		.getByRole("button", { name, exact: true })
		.click();
}

/** Stops the AI models from downloading. */
export async function blockModels(page: Page) {
	await page.route("**/*.onnx", (route) => route.abort());
}
