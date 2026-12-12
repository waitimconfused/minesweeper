import * as map from "./map.js";
import camera from "./camera.js";
import * as cursor from "./cursor.js";
import * as section from "./section_cache.js";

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

var timestamp = performance.now();
var delta = 0;

function tick() {

	let time = performance.now();
	delta = time - timestamp;

	let width = roundToNearest(canvas.clientWidth * window.devicePixelRatio, 2);
	let height = roundToNearest(canvas.clientHeight * window.devicePixelRatio, 2);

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

	if (DEBUG) {
		context.beginPath();
		context.strokeStyle = "black";
		context.lineWidth = 2;
		context.rect(
			section.offset.x,
			section.offset.y,
			section.canvas.width / camera.zoom,
			section.canvas.height / camera.zoom
		);
		context.closePath();
		context.stroke();
	}


	if (map.option.is_playing) cursor.draw(context);

	context.restore();

	if (DEBUG) showDebug();

	timestamp = performance.now();
	window.requestAnimationFrame(tick);
}

tick();

function roundToNearest(value: number, interval: number): number {
	return Math.floor(value / interval) * interval;
}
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


function showDebug() {
	context.fillStyle = "black";
	context.font = "16px monospace";
	context.textAlign = "left";
	context.textBaseline = "top";

	let lines = [
		"DEBUG STATS",
		"---",
		"Rendering:",
		`\tDelta-Time (ms): ${delta}`,
		`\tFrames per Second: ${roundToNearest(1000 / delta, 10)}`,
		"---",
		"Camera:",
		`\tPosition (in world-space): ${camera.x/map.option.scale} x ${camera.y/map.option.scale}`,
		`\tZoom (in screen-space): ${camera.zoom} [min=${camera.minZoom}, max=${camera.maxZoom}]`,
		"---",
		"Section:",
		`\tSize (tiles): ${section.canvas.width/map.option.scale} x ${section.canvas.height/map.option.scale}`,
		`\tPadding (tiles): ${section.padding.horizontal} x ${section.padding.vertical}`,
		`\tVisual offset (in world-space): ${section.offset.x}, ${section.offset.y}`,
		"---",
		"Map:",
		`\tIs playing? ${map.option.is_playing ? "yes" : "no"}`,
		`\tAutoclear enabled? ${map.option.autoclear ? "yes" : "no"}`,
		`\tSize (tiles): ${map.width} x ${map.height}`,
		`\tInitial bomb count: ${map.targetBombCount}`,
		`\tSafe zone size (tiles): ${map.option.safeZone.width} x ${map.option.safeZone.height}`,
		`\tBomb count: ${ (map.bombTileIndexes.length==map.targetBombCount) ? "unsure" : map.bombTileIndexes.length } // Post "safe zone" processing`,
		`\tFlag count: ${map.flagsUsed}`,
		`\tTiles revealed: ${map.tilesDiscovered}`,
		`\tNon-bomb tiles: ${map.tiles.length - map.bombTileIndexes.length}`,
		`\tSize (tiles): ${map.width} x ${map.height}`,
		"---",
		"Cursor:",
		`\tPosition (in screen-space): ${cursor.position.x} x ${cursor.position.y}`,
		`\tPosition (in world-space): ${Object.values(cursor.getWorldPosition()).join(" x ")}`,
		"\tInput",
		`\t\tMethod: ${cursor.input.method}`,
		`\t\tEnabled: ${cursor.input.enabled ? "yes" : "no"}`
	];

	let position = { x: 16, y: 16 };

	for (let i = 0; i < lines.length; i ++) {

		let line = lines[i]!;
		
		if (line == "---") {
			context.beginPath();
			context.moveTo(position.x, position.y + 8);
			context.lineTo(position.x+100, position.y + 8);
			context.closePath();
			context.stroke();
			position.y += 16;
		} else {
			context.fillText(line, position.x, position.y);
		}

		position.y += 16;
	}

	context.save();
	context.translate(canvas.width / 2, canvas.height / 2);
	context.strokeStyle = "black";
	context.lineWidth = 2;
	context.beginPath();
	context.moveTo(0, -10);
	context.lineTo(0, 10);
	context.moveTo(-10, 0);
	context.lineTo(10, 0);
	context.closePath();
	context.stroke();
	context.restore();

	context.fillStyle = "black";
	context.beginPath();
	context.arc(cursor.position.x, cursor.position.y, 4, 0, Math.PI * 2);
	context.closePath();
	context.fill();

	if (cursor.input.method == "touch") {
		let worldPoint = cursor.getWorldPosition();
		let domPoint = new DOMPoint(worldPoint.x * map.option.scale, worldPoint.y * map.option.scale);
		domPoint = domPoint.matrixTransform(canvasTransformations.worldToCamera);
		context.beginPath();
		context.rect(domPoint.x, domPoint.y, map.option.scale * camera.zoom, map.option.scale * camera.zoom);
		context.stroke();
	}
}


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
