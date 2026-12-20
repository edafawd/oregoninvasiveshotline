import { expect, type Locator, type Page, test } from "@playwright/test";
import {
	blockModels,
	clickButton,
	EAB_PHOTO,
	OTHER_PHOTO,
	PYINSECT_URL,
} from "./shared";

/** Opens a photo of the first step in the crop screen. */
async function openCrop(page: Page) {
	// Without the AI's suggestion, the box starts on the whole photo.
	await blockModels(page);
	await page.goto(PYINSECT_URL);
	await page.getByTestId("pyinsect-file-input").setInputFiles(EAB_PHOTO);
	const box = page.getByTestId("crop-box");
	await expect(box).toBeVisible();
	await expect(
		page.getByRole("main").getByRole("button", { name: "Next", exact: true }),
	).toBeEnabled();
	// The box shrinks and grows once when it opens.
	await box.evaluate((element) =>
		Promise.all(element.getAnimations().map(({ finished }) => finished)),
	);
	return box;
}

/** Reads a side of the crop box as a percentage of the photo. */
function getPercent(box: Locator, side: "left" | "top" | "width" | "height") {
	return box.evaluate(
		(element, name) => Number.parseFloat(element.style[name]),
		side,
	);
}

/** Drags with the mouse between two points, given as fractions of the photo. */
async function drag(page: Page, from: [number, number], to: [number, number]) {
	const stage = page.getByTestId("crop-stage");
	await stage.scrollIntoViewIfNeeded();
	const area = await stage.boundingBox();
	if (!area) throw new Error("The photo is not visible");
	const toPoint = ([x, y]: [number, number]) =>
		[area.x + area.width * x, area.y + area.height * y] as const;
	await page.mouse.move(...toPoint(from));
	await page.mouse.down();
	await page.mouse.move(...toPoint(to), { steps: 5 });
	await page.mouse.up();
}

test.describe("pyinsect crop", () => {
	test("drags the corners and the box, and goes back to the whole photo", async ({
		page,
	}) => {
		const box = await openCrop(page);
		await expect(page.getByRole("slider")).toHaveCount(0);

		await drag(page, [0.04, 0.04], [0.44, 0.34]);
		await expect.poll(() => getPercent(box, "left")).toBeCloseTo(40, 0);
		await expect.poll(() => getPercent(box, "top")).toBeCloseTo(30, 0);
		await expect.poll(() => getPercent(box, "width")).toBeCloseTo(60, 0);

		await drag(page, [0.7, 0.65], [0.5, 0.55]);
		await expect.poll(() => getPercent(box, "left")).toBeCloseTo(20, 0);
		await expect.poll(() => getPercent(box, "top")).toBeCloseTo(20, 0);
		await expect.poll(() => getPercent(box, "width")).toBeCloseTo(60, 0);

		await clickButton(page, "Whole photo");
		await expect.poll(() => getPercent(box, "width")).toBe(100);
		await clickButton(page, "Next");
		await expect(page.getByText("Your photos (1 of 3)")).toBeVisible();
	});

	test("moves and resizes the box with the keyboard", async ({ page }) => {
		const box = await openCrop(page);
		await box.focus();
		await page.keyboard.press("-");
		await expect.poll(() => getPercent(box, "width")).toBeCloseTo(90, 0);
		await page.keyboard.press("ArrowRight");
		await expect.poll(() => getPercent(box, "left")).toBeCloseTo(7, 0);
	});

	test("replaces the photo with Choose another, or drops it with Cancel", async ({
		page,
	}) => {
		const box = await openCrop(page);
		const photo = page.getByAltText("What you are reporting");
		const firstUrl = await photo.getAttribute("src");
		await drag(page, [0.04, 0.04], [0.44, 0.34]);

		const chooserPromise = page.waitForEvent("filechooser");
		await clickButton(page, "Choose another");
		const chooser = await chooserPromise;
		// The photo stays until there is a new one.
		await expect(photo).toBeVisible();
		await chooser.setFiles(OTHER_PHOTO);

		await expect(photo).not.toHaveAttribute("src", firstUrl ?? "");
		await expect.poll(() => getPercent(box, "width")).toBe(100);
		await clickButton(page, "Cancel");
		await expect(page.getByText("Detect 1 of 3")).toBeVisible();
		await expect(page.getByText(/^Your photos/)).toHaveCount(0);
	});
});

test.describe("pyinsect crop on a touch screen", () => {
	test.skip(
		({ browserName }) => browserName !== "chromium",
		"Only Chromium can send touches from two fingers.",
	);
	test.use({ hasTouch: true, viewport: { width: 393, height: 851 } });

	test("pinches the box smaller and bigger", async ({ page }) => {
		const box = await openCrop(page);
		const stage = page.getByTestId("crop-stage");
		await stage.scrollIntoViewIfNeeded();
		const area = await stage.boundingBox();
		if (!area) throw new Error("The photo is not visible");
		const client = await page.context().newCDPSession(page);
		const middleX = area.x + area.width / 2;
		const y = area.y + area.height / 2;

		/** Moves two fingers from one distance to another. */
		const pinch = async (from: number, to: number) => {
			const getTouches = (spread: number) => [
				{ x: middleX - spread / 2, y, id: 1 },
				{ x: middleX + spread / 2, y, id: 2 },
			];
			const send = (type: "touchStart" | "touchMove", spread: number) =>
				client.send("Input.dispatchTouchEvent", {
					type,
					touchPoints: getTouches(spread),
				});
			await send("touchStart", from);
			await send("touchMove", (from + to) / 2);
			await send("touchMove", to);
			await client.send("Input.dispatchTouchEvent", {
				type: "touchEnd",
				touchPoints: [],
			});
		};

		await pinch(100, 200);
		await expect.poll(() => getPercent(box, "width")).toBeCloseTo(50, 0);
		await pinch(200, 160);
		await expect.poll(() => getPercent(box, "width")).toBeCloseTo(62.5, 0);
	});
});
