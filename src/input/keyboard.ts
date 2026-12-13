import camera from "../camera.js";
import { canvasTransformations, html } from "../index.js";
import * as map from "../map.js";
import * as cursor from "../cursor.js";

const canvas: HTMLCanvasElement = document.getElementById("screen") as HTMLCanvasElement;

function button_keydown(e: KeyboardEvent) {

	let key = e.key.toLowerCase();

	switch (key) {
		case "n":
			map.reset(map.width, map.height);
			break;
		case "m":
			map.reset(map.width, map.height);
			break;
		case "space":
			map.reset(map.width, map.height);
			break;
	}

}


for (let reset_button of html.reset) {
	reset_button.addEventListener("keydown", button_keydown);
}


document.addEventListener("keydown", (e) => {

	cursor.input.method = "keyboard";

	// Move mouse to center + a tiny tiny little bit (stabilization)
	let nudge = 1 * camera.zoom;
	cursor.position.x = canvas.width / 2 + nudge;
	cursor.position.y = canvas.height / 2 + nudge;

	let key = e.key;

	switch (key.toLowerCase()) {
		case "a":
			key = "ArrowLeft";
			break;
		case "d":
			key = "ArrowRight";
			break;
		case "w":
			key = "ArrowUp";
			break;
		case "s":
			key = "ArrowDown";
			break;
	}

	if (
		key == "ArrowUp" ||
		key == "ArrowDown" ||
		key == "ArrowLeft" ||
		key == "ArrowRight"
	) {
		let cameraPoint = new DOMPoint(canvas.width/2, canvas.height/2).matrixTransform(canvasTransformations.cameraToWorld);
		let offsetPoint = DOMPoint.fromPoint(cameraPoint);
		
		offsetPoint.y += map.option.scale * Number(key == "ArrowUp");
		offsetPoint.y -= map.option.scale * Number(key == "ArrowDown");
		offsetPoint.x += map.option.scale * Number(key == "ArrowLeft");
		offsetPoint.x -= map.option.scale * Number(key == "ArrowRight");
		
		let difference = {
			x: offsetPoint.x - cameraPoint.x,
			y: offsetPoint.y - cameraPoint.y
		};

		camera.glideByOffset(difference.x, difference.y);
		return;

	}
	
	if (e.repeat) return;
	key = key.toLowerCase();
	
	switch (key) {

		case "n":
			cursor.click("reveal");
			break;

		case "m":
			cursor.click("flag");
			break;

		case "b":
			cursor.click("maybe");
			break;

		case "j":
			camera.glideByZoom(-0.25);
			nudge -= 0.25;
			nudge = Math.max(nudge, camera.minZoom);
			cursor.position.x = canvas.width / 2 + nudge;
			cursor.position.y = canvas.height / 2 + nudge;
			break;

		case "k":
			camera.glideByZoom(0.25);
			nudge += 0.25;
			nudge = Math.min(nudge, camera.maxZoom);
			cursor.position.x = canvas.width / 2 + nudge;
			cursor.position.y = canvas.height / 2 + nudge;
			break;

		default:
			break;
	}

});