import * as map from "./map.js";

export type MouseButtons = "left" | "right" | "wheel" | "back" | "forward" | "eraser";

var actualZoom: number = 1;

const camera = {

	enabled: false,

	inputMethod: "mouse" as "mouse" | "keyboard" | "touch",

	x: 0,
	y: 0,

	mouse: {
		x: 0,
		y: 0,
	},

	buttons: {
		left: false,
		right: false,
		wheel: false,
		back: false,
		forward: false,
		eraser: false,
		ctrl: false,
		shift: false,
		alt: false
	},

	get zoom(): number {
		return actualZoom;
	},

	set zoom(value: number) {
		value = Math.max(value, this.minZoom);
		value = Math.min(value, this.maxZoom);
		actualZoom = value;
	},

	get minZoom(): number {
		return 0.1 * window.devicePixelRatio;
	},

	get maxZoom(): number {
		return 1 * window.devicePixelRatio;
	},

	async glideByOffset(x: number, y: number, steps: number = 4) {

		steps = Math.max(steps, 1);
		steps = Math.ceil(steps);

		for (let i = 0; i < steps; i++) {
			this.x += x / steps;
			this.y += y / steps;
			await timeout();
		}
	},

	async glideByBlockOffset(x: number, y: number, steps?: number) {
		await this.glideByOffset(-x * map.option.scale, -y * map.option.scale, steps);
	},

	async glideByZoom(zoomOffset: number, steps: number = 4) {
		steps = Math.max(steps, 1);
		steps = Math.ceil(steps);

		for (let i = 0; i < steps; i++) {
			this.zoom += zoomOffset / steps;

			this.zoom = Math.min(this.zoom, this.maxZoom);
			this.zoom = Math.max(this.zoom, this.minZoom);

			await timeout();
		}

	},

	async init() {
		this.zoom = this.minZoom;
		await timeout(250);
		this.glideByZoom(this.maxZoom - this.minZoom, 30);
	}
};
export default camera;

document.addEventListener("keydown", (e) => {
	if (e.repeat) return;
	camera.buttons.ctrl = e.ctrlKey;
	camera.buttons.shift = e.shiftKey;
	camera.buttons.alt = e.altKey;

});

document.addEventListener("keyup", (e) => {
	if (e.repeat) return;

	camera.buttons.ctrl = e.ctrlKey;
	camera.buttons.shift = e.shiftKey;
	camera.buttons.alt = e.altKey;

});

/**
 * Wraps `setTimeout(handler, timeout)` to be a `Promise`
 * 
 * @param timeout	Duration in *milliseconds*
 */
function timeout(timeout?: number): Promise<void> {
	return new Promise((resolve) => {

		if (timeout) setTimeout(resolve, timeout);
		else window.requestAnimationFrame(() => resolve());
	})
}