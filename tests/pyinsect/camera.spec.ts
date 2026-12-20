import { devices, expect, test } from "@playwright/test";
import {
	blockModels,
	clickButton,
	EAB_PHOTO,
	OTHER_PHOTO,
	PYINSECT_URL,
} from "./shared";

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } =
	devices["Pixel 5"];

test.skip(
	({ browserName }) => browserName !== "chromium",
	"Only Chromium has a fake camera and phone emulation.",
);
test.use({
	launchOptions: {
		args: [
			"--use-fake-device-for-media-stream",
			"--use-fake-ui-for-media-stream",
		],
	},
});

test.beforeEach(async ({ page }) => {
	await blockModels(page);
	await page.goto(PYINSECT_URL);
});

test("takes, retakes, and adds a photo with a computer's camera", async ({
	page,
}) => {
	const main = page.getByRole("main");
	const shutter = main.getByRole("button", { name: "Take photo" });
	await clickButton(page, "Camera");
	await shutter.click();
	await expect(page.getByTestId("crop-box")).toBeVisible();

	await clickButton(page, "Retake");
	await shutter.click();
	await clickButton(page, "Next");
	await expect(main.getByText("Your photos (1 of 3)")).toBeVisible();

	await clickButton(page, "Camera");
	await clickButton(page, "Close");
	await expect(main.getByText("Your photos (1 of 3)")).toBeVisible();
});

test.describe("on a phone", () => {
	test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

	test("opens the phone's camera app for a photo and a retake", async ({
		page,
	}) => {
		for (const [button, photo] of [
			["Camera", EAB_PHOTO],
			["Retake", OTHER_PHOTO],
		]) {
			const chooserPromise = page.waitForEvent("filechooser");
			await clickButton(page, button);
			const chooser = await chooserPromise;
			expect(await chooser.element().getAttribute("capture")).toBe(
				"environment",
			);
			await chooser.setFiles(photo);
			await expect(page.getByTestId("crop-box")).toBeVisible();
		}
		await clickButton(page, "Next");
		await expect(page.getByText("Your photos (1 of 3)")).toBeVisible();
	});
});
