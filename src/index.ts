import * as map from "./map.js";
import camera from "./camera.js";
import * as cursor from "./cursor.js";
import * as section from "./section_cache.js";
import * as debug from "./debug.js";

const canvas: HTMLCanvasElement = document.getElementById("screen") as HTMLCanvasElement;
const context: CanvasRenderingContext2D = canvas.getContext("2d") as CanvasRenderingContext2D;

export const DEBUG = (new URL( location.toString() )).searchParams.has("debug");

export const html = {
	canvas,

	flag_count: document.getElementById("flag-count") as HTMLSpanElement,
	flags_used: document.getElementById("flags-used") as HTMLSpanElement,

	tile_count: document.getElementById("tile-count") as HTMLSpanElement,
	tiles_shown: document.getElementById("tiles-shown") as HTMLSpanElement,

	gameoverScreen: document.getElementById("gameover") as HTMLElement,
	gameoverScreen_score: document.getElementById("score") as HTMLSpanElement,

	winScreen: document.getElementById("win") as HTMLElement,

	reset: document.querySelectorAll("[role=reset]") as NodeListOf<HTMLButtonElement>,
};

export const canvasTransformations = {
	cameraToWorld: new DOMMatrix,
	worldToCamera: new DOMMatrix
}


let size = (localStorage.getItem("option-map-size") ?? "16x16").split("x") as [ string, string ];
map.reset(
	Number(size[0] ?? 16),
	Number(size[1] ?? 16)
);

camera.init();

export const stats = {
	timestamp: performance.now(),
	delta: 0
}

function tick() {

	let time = performance.now();
	stats.delta = time - stats.timestamp;

	let width = Math.round(canvas.clientWidth * window.devicePixelRatio);
	let height = Math.round(canvas.clientHeight * window.devicePixelRatio);

	let forceRedraw = false;

	if (canvas.width != width) {
		canvas.width = width;
		forceRedraw = true;
	}
	if (canvas.height != height) {
		canvas.height = height;
		forceRedraw = true;
	}

	if (cursor.input.method == "mouse" || map.option.is_playing == false) {
		canvas.style.setProperty("cursor", "crosshair");
	} else {
		canvas.style.setProperty("cursor", "none");
	}

	context.resetTransform();
	context.clearRect(0, 0, canvas.width, canvas.height);

	context.save();
	context.translate(canvas.width / 2, canvas.height / 2);
	context.scale(camera.zoom, camera.zoom);
	context.translate(camera.x, camera.y);

	canvasTransformations.worldToCamera = context.getTransform();
	canvasTransformations.cameraToWorld = canvasTransformations.worldToCamera.inverse();

	if (forceRedraw) section.redraw(true);
	else section.redraw();

	context.drawImage(
		section.canvas,

		section.offset.x,
		section.offset.y,

		section.size.width,
		section.size.height
	);

	if (DEBUG) debug.pre_show(context);


	if (map.option.is_playing) cursor.draw(context);

	context.restore();

	if (DEBUG) debug.show(context);

	stats.timestamp = performance.now();
	window.requestAnimationFrame(tick);
}

tick();

export function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve) => {
		let image = new Image;
		image.src = src;
		image.addEventListener("load", () => resolve(image));
	})
}

for (let reset_button of html.reset) {
	reset_button.addEventListener("click", () => {
		camera.x = (map.width * map.option.scale) / -2;
		camera.y = (map.height * map.option.scale) / -2;
		map.reset(map.width, map.height);
	});

}

window.addEventListener("resize", () => {
	section.redraw();
});


async function registerServiceWorker(){
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register("./service-worker.js", {
        scope: "./",
      });
      if (registration.installing) {
        console.log("Service worker installing");
      } else if (registration.waiting) {
        console.log("Service worker installed");
      } else if (registration.active) {
        console.log("Service worker active");
      }
    } catch (error) {
      console.error(`Registration failed with ${error}`);
    }
  }
};

// …

registerServiceWorker();
