import { canvasTransformations } from "./index.js";
import * as map from "./map.js";
import * as section from "./section_cache.js";
import { html} from "./index.js";

export const mouseButtons = [ "left", "right", "wheel", "back", "forward", "eraser" ] as const;
export type MouseButtons = typeof mouseButtons[number];

export const position = { x: 0, y: 0 };
export const input = {
	method: "mouse" as "mouse" | "keyboard" | "touch",
	enabled: false
}

var cursorTransformation: DOMMatrix | null = null;


export function getWorldPosition() {
	let domPoint = new DOMPoint(position.x, position.y);
	domPoint = domPoint.matrixTransform(canvasTransformations.cameraToWorld);

	return {
		x: Math.floor(domPoint.x / map.option.scale),
		y: Math.floor(domPoint.y / map.option.scale)
	};
}

export function draw(context: CanvasRenderingContext2D) {

	cursorTransformation = context.getTransform().inverse();
	
	if (input.method == "touch") return;

	let point = getWorldPosition();
	
	context.strokeStyle = "white";
	context.lineWidth = map.option.scale / 20;
	context.globalAlpha = 0.5;
	
	context.setLineDash([20, 20]);
	context.lineDashOffset = performance.now() / 100;
	context.lineCap = "round";
	context.lineJoin = "round";
	
	context.beginPath();
	context.rect(
		point.x * map.option.scale,
		point.y * map.option.scale,
		map.option.scale,
		map.option.scale
	);
	context.closePath();
	context.stroke();
	context.globalAlpha = 1;

}
	
export function click(type: "reveal" | "flag" | "maybe") {

	if (input.enabled == false) return;

	let domPoint = new DOMPoint(position.x, position.y);
	domPoint = domPoint.matrixTransform(cursorTransformation!);

	let point = {
		x: Math.floor(domPoint.x / map.option.scale),
		y: Math.floor(domPoint.y / map.option.scale)
	};

	if (point.x < 0 || point.x >= map.width) return;
	if (point.y < 0 || point.y >= map.height) return;

	if (type == "reveal") {

		if (map.tilesDiscovered == 0) {

			let autoclearInitialState_empty = map.option.autoclear.empty;
			let autoclearInitialState_flag = map.option.autoclear.flag;
			map.option.autoclear.empty = true;
			map.option.autoclear.flag = true;

			for (let y = 0; y < map.option.safeZone.height; y++) {

				for (let x = 0; x < map.option.safeZone.width; x++) {

					let position = {
						x: point.x - Math.floor(map.option.safeZone.width / 2) + x,
						y: point.y - Math.floor(map.option.safeZone.height / 2) + y
					}

					let tileIndex = position.y * map.width + position.x;
					let bombIndex = map.bombTileIndexes.indexOf(tileIndex);

					map.bombTileIndexes.splice(bombIndex, 1);

				}

			}

			html.tile_count.innerText = String(map.tiles.length - map.bombTileIndexes.length);
			html.flag_count.innerText = String(map.bombTileIndexes.length);
			
			map.exploreTile(point.x, point.y, section.context);
			map.option.autoclear.empty = autoclearInitialState_empty;
			map.option.autoclear.flag = autoclearInitialState_flag;
		}

		map.exploreTile(point.x, point.y, section.context);
		// section.redraw(true);

	} else if (type == "flag") {
		map.toggleFlag(point.x, point.y, section.context);
		// section.redraw(true);

	} else if (type == "maybe") {
		map.toggleMaybe(point.x, point.y, section.context);
		// section.redraw(true);
	}

}