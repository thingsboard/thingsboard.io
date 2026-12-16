/** Runs `run` once the browser has painted the current tap, so heavy work stays out of the tap itself. */
export function afterPaint(run: () => void): void {
	requestAnimationFrame(() => setTimeout(run));
}
