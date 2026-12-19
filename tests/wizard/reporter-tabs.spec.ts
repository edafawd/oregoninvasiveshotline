import { expect, test } from "@playwright/test";
import { openWizard } from "./shared";

test.describe("reporter tabs", () => {
	test("switches between the reporting tools", async ({ page }) => {
		await page.goto("/");
		await page
			.locator("#headline-buttons")
			.getByRole("link", { name: "Report Now" })
			.click();
		await expect(page).toHaveURL(/\/reports\/create$/);

		const tabs = page.getByRole("navigation", { name: "Reporting tools" });
		await expect(tabs.getByRole("link")).toHaveText([
			"PyInsect Detect",
			"New Hotline",
			"Old Hotline",
		]);
		await expect(
			tabs.getByRole("link", { name: "New Hotline" }),
		).toHaveAttribute("aria-current", "page");
		await expect(page.getByText(/classic reporting tool/)).toHaveCount(0);

		await tabs.getByRole("link", { name: "PyInsect Detect" }).click();
		await expect(page).toHaveURL(/\/reports\/create-pyinsect$/);
		await expect(
			tabs.getByRole("link", { name: "PyInsect Detect" }),
		).toHaveAttribute("aria-current", "page");

		await tabs.getByRole("link", { name: "New Hotline" }).click();
		await expect(page).toHaveURL(/\/reports\/create$/);
	});

	test("opens the old hotline", async ({ page }) => {
		await openWizard(page);
		await page.getByRole("link", { name: "Old Hotline" }).click();
		await expect(page).toHaveURL(/\/reports\/create-old$/);
	});
});
