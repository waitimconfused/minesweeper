import { stats, html, canvasTransformations } from "./index.js";
import * as section from "./section_cache.js";
import camera from "./camera.js";
import * as map from "./map.js";
import * as cursor from "./cursor.js";

var lines: string[] = [];

export function pre_show(context: CanvasRenderingContext2D) {
	context.beginPath();
	context.strokeStyle = "black";
	context.lineWidth = 2;
	context.rect(
		section.offset.x,
		section.offset.y,
		section.size.width,
		section.size.height
	);
	context.closePath();
	context.stroke();

	let cursorPosition_world = cursor.getWorldPosition();
	let hoveredTile = map.getTileFromPos(cursorPosition_world.x, cursorPosition_world.y);
	let hoveredTile_display = "";
	if (typeof hoveredTile == "symbol") hoveredTile_display = hoveredTile.description ?? "undefined";
	else hoveredTile_display = hoveredTile.toString();

	lines = [
		"DEBUG STATS",
		"---",
		"Rendering:",
		`\tDelta-Time (ms): ${stats.delta}`,
		`\tFrames per Second: ${roundToNearest(1000 / stats.delta, 10)}`,
		`\tCanvas size: ${html.canvas.width} x ${html.canvas.height} (density: ${window.devicePixelRatio})`,
		"---",
		"Camera:",
		`\tPosition (in world-space): ${camera.x/map.option.scale} x ${camera.y/map.option.scale}`,
		`\tZoom (in screen-space): ${camera.zoom} [min=${camera.minZoom}, max=${camera.maxZoom}]`,
		"---",
		"Section:",
		`\tSize (tiles): ${Math.ceil(section.canvas.width/map.option.scale)} x ${Math.ceil(section.canvas.height/map.option.scale)}`,
		`\tSize (in world-space): ${section.canvas.width} x ${section.canvas.height}`,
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
		`\tPosition (in world-space): ${cursorPosition_world.x} x ${cursorPosition_world.y}`,
		`\tTile: ${hoveredTile_display}`,
		"\tInput",
		`\t\tMethod: ${cursor.input.method}`,
		`\t\tEnabled: ${cursor.input.enabled ? "yes" : "no"}`
	];
}

export function show(context: CanvasRenderingContext2D) {
	context.fillStyle = "black";
	context.font = "16px monospace";
	context.textAlign = "left";
	context.textBaseline = "top";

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
	context.translate(html.canvas.width / 2, html.canvas.height / 2);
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

function roundToNearest(value: number, interval: number): number {
	return Math.floor(value / interval) * interval;
}