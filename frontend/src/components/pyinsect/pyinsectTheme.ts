const NIGHT_START_HOUR = 20;
const NIGHT_END_HOUR = 6;

/** Returns the classes of Pyinsect's look, which has a night sky from 8 PM to 6 AM. */
export function getPyinsectTheme(): string {
	const hour = new Date().getHours();
	const isNight = hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
	return isNight ? "pyinsect pyinsect-night" : "pyinsect";
}
