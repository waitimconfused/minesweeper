import camera from "./camera.js";
import * as cursor from "./cursor.js";
import { html, loadImage } from "./index.js";
import * as section from "./section_cache.js"

const TILE = {
	UNSET: Symbol("TILE.UNSET"),
	FLAG: Symbol("TILE.FLAG"),
	SAFE: Symbol("TILE.SAFE"),
	MAYBE: Symbol("TILE.MAYBE"),
	BOMB: Symbol("TILE.BOMB")
} as const;

type ValueOf<T> = T[keyof T];


export var tiles: (number | ValueOf<typeof TILE>)[] = [];
export var tilesDiscovered: number = 0;
export var flagsUsed: number = 0;

export var width: number = 0;
export var height: number = 0;

export var targetBombCount: number = 0;
export var bombTileIndexes: number[] = [];

export const option = {
	is_playing: false,
	autoclear: {
		empty: false,
		flag: false,
	},
	scale: 100,
	safeZone: { width: 3, height: 3 }
}

export const styles = {

	colour: {
		unchecked: ["#A2D149", "#AAD751"],
		unchecked_edge: "#87af3a",

		safe: ["#D7B899", "#E5C29F"],
		safe_edge: "#B89572",

		bomb: ["#DB3236", "#F4840D", "#F4C20D", "#48E6F1", "#B648F2", "#ED44B5"],
		numbers: [null, "#2d2dbd", "#158515", "#d33535", "#26268f", "#681d1d", "#258383", "#363131", "#808080"]
	},

	image: {
		bomb: await loadImage("./assets/bomb.svg"),
		flag: await loadImage("./assets/flag.svg"),
		maybe: await loadImage("./assets/maybe.svg")
	}

};

export async function reset(count_x: number, count_y: number) {
	width = count_x;
	height = count_y;

	let isGliding = true;

	if (tiles.length == 0) isGliding = false;

	tiles = new Array(count_x * count_y);

	for (let i = 0; i < tiles.length; i ++) {
		tiles[i] = TILE.UNSET;
	}

	tilesDiscovered = 0;
	flagsUsed = 0;

	bombTileIndexes = [];

	html.gameoverScreen.removeAttribute("show");
	html.winScreen.removeAttribute("show");

	targetBombCount = Math.floor(width * height / 4);

	for (let i = 0; i < targetBombCount; i++) {
		let randomIndex = Math.floor(Math.random() * tiles.length);

		while (bombTileIndexes.includes(randomIndex)) {
			randomIndex = Math.floor(Math.random() * tiles.length);
		}

		bombTileIndexes[i] = randomIndex;
	}

	html.tile_count.innerText = "?";
	html.tiles_shown.innerText = "0";
	html.flag_count.innerText = "?";
	html.flags_used.innerText = "0";

	section.redraw(true);

	let zoom = 1;
	let x = (width * option.scale) / -2;
	let y = (height * option.scale) / -2;

	if (isGliding) {
		let zoomOffset = zoom - camera.zoom;
		camera.glideByZoom(zoomOffset);
		
		await camera.glideByOffset(
			x - camera.x,
			y - camera.y
		)
	} else {
		camera.zoom = zoom;
		camera.x = x;
		camera.y = y;
	}
	
	
	option.is_playing = true;
	camera.enabled = true;
	cursor.input.enabled = true;

}

export function drawMap(context: CanvasRenderingContext2D) {

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			drawTile(x, y, context);
		}
	}
		

}

export function drawTile(x: number, y: number, context: CanvasRenderingContext2D) {

	if (!context) return;

	if (x < 0) return;
	if (y < 0) return;

	if (x > width-1) return;
	if (y > height-1) return;

	let tile = tiles[y * width + x];

	let colourIndex = (x + y % 2) % 2;

	if (tile == TILE.UNSET || tile == TILE.FLAG || tile == TILE.MAYBE) {
		context.fillStyle = styles.colour.unchecked[colourIndex]!;
	} else {
		context.fillStyle = styles.colour.safe[colourIndex]!;
	}

	context.save();
	context.scale(option.scale, option.scale);
	context.translate(x, y);

	context.beginPath();
	context.rect(0, 0, 1, 1);
	context.closePath();
	context.fill();

	let offset = 1 / 2;
	
	if (tile == TILE.FLAG) {
		let size = 3 / 4;
		context.drawImage(styles.image.flag, -size / 2 + offset, -size / 2 + offset, size, size);
	}
	else if (tile == TILE.MAYBE) {
		let size = 1 / 2;
		context.drawImage(styles.image.maybe, -size / 2 + offset, -size / 2 + offset, size, size);
	}
	else if (tile == TILE.BOMB) {
		let padding = 0.25;
		let radius = 0;
		let size = 3 / 5;
		let index = (x * y) % styles.colour.bomb.length;

		context.fillStyle = styles.colour.bomb[index]!;

		context.beginPath();
		context.roundRect(padding / 2, padding / 2, 1 - padding, 1 - padding, radius);
		context.closePath();
		context.fill();
		context.drawImage(styles.image.bomb, -size / 2 + offset, -size / 2 + offset, size, size);
	}
	else if (typeof tile == "number") {

		context.save();
		context.translate(offset, offset);
		context.scale(1 / option.scale, 1 / option.scale);
		context.fillStyle = styles.colour.numbers[tile]!;
		context.font = "800 32px Inter"
		context.textAlign = "center";
		context.textBaseline = "middle";
		context.fillText(tile.toString(), offset, offset);
		context.restore();
		
	}
	
	outlineTile(x, y, context);

	context.restore();
}

function outlineTile(x: number, y: number, context: CanvasRenderingContext2D) {
	
	let thickness = 0.04;
	let offset = thickness/2;
	context.strokeStyle = "#87af3a";
	context.lineWidth = thickness;
	context.lineCap = "butt";
	
	let tile = getTileFromPos(x, y);
	
	if (x == 0) {
		context.strokeStyle = (typeof tile == "number" || tile == TILE.BOMB) ? styles.colour.safe_edge : styles.colour.unchecked_edge;
		context.beginPath();
		context.moveTo(offset, 0);
		context.lineTo(offset, 1);
		context.stroke();
	}
	
	if (x == width-1) {
		context.strokeStyle = (typeof tile == "number" || tile == TILE.BOMB) ? styles.colour.safe_edge : styles.colour.unchecked_edge;
		context.beginPath();
		context.moveTo(1-offset, 0);
		context.lineTo(1-offset, 1);
		context.stroke();
	}
	
	if (y == 0) {
		context.strokeStyle = (typeof tile == "number" || tile == TILE.BOMB) ? styles.colour.safe_edge : styles.colour.unchecked_edge;
		context.beginPath();
		context.moveTo(0, offset);
		context.lineTo(1, offset);
		context.stroke();
	}
	
	if (y == height-1) {
		context.strokeStyle = (typeof tile == "number" || tile == TILE.BOMB) ? styles.colour.safe_edge : styles.colour.unchecked_edge;
		context.beginPath();
		context.moveTo(0, 1-offset);
		context.lineTo(1, 1-offset);
		context.stroke();
	}
	
	if ( tile != TILE.BOMB && typeof tile != "number") return;
	
	
	let north_unrevealed = (y > 0 && typeof tiles[(y-1) * width + x] != "number" && tiles[(y-1) * width + x] != TILE.BOMB);
	let northEast_unrevealed = (y > 0 && x < width-1 && typeof tiles[(y-1) * width + x+1] != "number" && tiles[(y-1) * width + x+1] != TILE.BOMB);
	let east_unrevealed = (x < width-1 && typeof tiles[y * width + x+1] != "number" && tiles[y * width + x+1] != TILE.BOMB);
	let southEast_unrevealed = (y < height-1 && x < width-1 && typeof tiles[(y+1) * width + x+1] != "number" && tiles[(y+1) * width + x+1] != TILE.BOMB);
	let south_unrevealed = (y < height-1 && typeof tiles[(y+1) * width + x] != "number" && tiles[(y+1) * width + x] != TILE.BOMB);
	let southWest_unrevealed = (y < height-1 && x > 0 && typeof tiles[(y+1) * width + x-1] != "number" && tiles[(y+1) * width + x-1] != TILE.BOMB);
	let west_unrevealed = (x > 0 && typeof tiles[y * width + x-1] != "number" && tiles[y * width + x-1] != TILE.BOMB);
	let northWest_unrevealed = (y > 0 && x > 0 && typeof tiles[(y-1) * width + x-1] != "number" && tiles[(y-1) * width + x-1] != TILE.BOMB);
	
	context.strokeStyle = "#87af3a";
	context.beginPath();

	if (north_unrevealed) {
		context.moveTo(offset, offset);
		context.lineTo(1 - offset, offset);
	}
	if (south_unrevealed) {
		context.moveTo(offset, 1-offset);
		context.lineTo(1-offset, 1-offset);
	}
	if (west_unrevealed) {
		context.moveTo(offset, offset);
		context.lineTo(offset, 1 - offset);
	}
	if (east_unrevealed) {
		context.moveTo(1-offset, offset);
		context.lineTo(1-offset, 1 - offset);
	}

	if (!north_unrevealed && northEast_unrevealed && !east_unrevealed) {
		context.moveTo(1-offset, 0);
		context.lineTo(1-offset, offset);
		context.lineTo(1, offset);
	}
	else if (north_unrevealed && east_unrevealed) {
		context.moveTo(0.5, offset);
		context.lineTo(1-offset, offset);
		context.lineTo(1-offset, 0.5);
	}
	else if (!north_unrevealed && east_unrevealed) {
		context.moveTo(1-offset, offset);
		context.lineTo(1-offset, 0);
	}
	else if (north_unrevealed && !east_unrevealed) {
		context.moveTo(1-offset, offset);
		context.lineTo(1, offset);
	}

	if (!east_unrevealed && southEast_unrevealed && !south_unrevealed) {
		context.moveTo(1, 1-offset);
		context.lineTo(1-offset, 1-offset);
		context.lineTo(1-offset, 1);
	}
	else if (east_unrevealed && south_unrevealed) {
		context.moveTo(1-offset, 0.5);
		context.lineTo(1-offset, 1-offset);
		context.lineTo(0.5, 1-offset);	
	}
	else if (!east_unrevealed && south_unrevealed) {
		context.moveTo(1-offset, 1-offset);
		context.lineTo(1, 1-offset);
	}
	else if (east_unrevealed && !south_unrevealed) {
		context.moveTo(1-offset, 1-offset);
		context.lineTo(1-offset, 1);
	}

	if (!south_unrevealed && southWest_unrevealed && !west_unrevealed) {
		context.moveTo(0, 1-offset);
		context.lineTo(offset, 1-offset);
		context.lineTo(offset, 1);
	}
	else if (south_unrevealed && west_unrevealed) {
		context.moveTo(offset, 0.5);
		context.lineTo(offset, 1-offset);
		context.lineTo(0.5, 1-offset);
	}
	else if (!south_unrevealed && west_unrevealed) {
		context.moveTo(offset, 1-offset);
		context.lineTo(offset, 1);
	}
	else if (south_unrevealed && !west_unrevealed) {
		context.moveTo(0, 1-offset);
		context.lineTo(offset, 1-offset);
	}

	if (!west_unrevealed && northWest_unrevealed && !north_unrevealed) {
		context.moveTo(0, offset);
		context.lineTo(offset, offset);
		context.lineTo(offset,0);
	}
	else if (west_unrevealed && north_unrevealed) {
		context.moveTo(offset, 0.5);
		context.lineTo(offset, offset);
		context.lineTo(0.5,offset);
	}
	else if (!west_unrevealed && north_unrevealed) {
		context.moveTo(0, offset);
		context.lineTo(offset, offset);
	}
	else if (west_unrevealed && !north_unrevealed) {
		context.moveTo(offset, 0);
		context.lineTo(offset, offset);
	}

	context.stroke();
}

export function exploreTile(x: number, y: number, context?: CanvasRenderingContext2D, forceUpdate = false) {

	if (option.is_playing == false && forceUpdate == false) return;

	if (y < 0) return;
	if (x < 0) return;
	if (y >= height) return;
	if (x >= width) return;

	let index = y * width + x;

	if (tiles[index] == TILE.UNSET || tiles[index] == TILE.MAYBE) tilesDiscovered += 1;

	
	if (tiles[index] == TILE.FLAG) return;

	let hasLost = false;
	
	// If tile is a bomb
	if (bombTileIndexes.includes(index)) {
		
		// let randomNumber = Math.floor(Math.random() * styles.colour.bomb.length);
		// tiles[index] = randomNumber
		
		tiles[index] = TILE.BOMB;
		
		if (context) drawTile(x, y, context);
		
		let tileCount = tiles.length - bombTileIndexes.length;
		html.gameoverScreen_score.innerText = "~" + (tilesDiscovered / tileCount * 100).toFixed(3).replace(/\.?0+$/, "") + "%";
	

		html.gameoverScreen.setAttribute("show", "true");
		if (cursor.input.method == "keyboard") {
			let reset_button = html.gameoverScreen.querySelector("[role=reset]") as HTMLButtonElement || undefined;
			reset_button?.focus();
		}

		hasLost = true;
		
		option.is_playing = false;
		camera.enabled = false;
		cursor.input.enabled = false;
		
		// camera.glideByZoom(-0.5);
		
	} else {
		let getIndex = (x: number, y: number) => {
			if (x < 0 || x >= width) return -1;
			if (y < 0 || y >= height) return -1;
			return y * width + x;
		}

		let neighbourIndexes = [
			getIndex(x, y - 1),
			getIndex(x + 1, y - 1),
			getIndex(x + 1, y),
			getIndex(x + 1, y + 1),
			getIndex(x, y + 1),
			getIndex(x - 1, y + 1),
			getIndex(x - 1, y),
			getIndex(x - 1, y - 1)
		];

		let sumOfBombs = 0;
		let sumOfFlags = 0;

		for (let i = 0; i < neighbourIndexes.length; i++) {
			let neighbourIndex = neighbourIndexes[i]!;
			if (bombTileIndexes.includes(neighbourIndex)) sumOfBombs += 1;
			let tile = tiles[neighbourIndex];
			if (tile == TILE.FLAG) sumOfFlags += 1;
		}

		tiles[index] = sumOfBombs;


		if (
			(option.autoclear.flag && sumOfBombs != 0 && sumOfBombs == sumOfFlags) ||
			(option.autoclear.empty && sumOfBombs == 0)
		) {
			for (let i = 0; i < neighbourIndexes.length; i++) {
				let index = neighbourIndexes[i]!;
				let tile = tiles[index];
	
				if (tile != TILE.UNSET && tile != TILE.MAYBE) continue;
	
				let y = Math.floor(index / width);
				let x = index % width;
	
				exploreTile(x, y, context, true);
			}
		} else if (context) {
			for (let i = 0; i < neighbourIndexes.length; i++) {
				let index = neighbourIndexes[i]!;
	
				let y = Math.floor(index / width);
				let x = index % width;
	
				drawTile(x, y, context);
			}
		}
	}
	
	if (hasLost == false) checkForWin();

	if (context) {
		drawTile(x, y - 1, context);
		drawTile(x + 1, y - 1, context);
		drawTile(x + 1, y, context);
		drawTile(x + 1, y + 1, context);
		drawTile(x, y + 1, context);
		drawTile(x - 1, y + 1, context);
		drawTile(x - 1, y, context);
		drawTile(x - 1, y - 1, context);
		drawTile(x, y, context);
	}

	html.tiles_shown.innerText = tilesDiscovered.toString();

}

export function toggleFlag(x: number, y: number, context?: CanvasRenderingContext2D) {
	if (y < 0) return;
	if (x < 0) return;
	if (y > height) return;
	if (x > width) return;

	let index = y * width + x;

	if (tiles[index] == TILE.UNSET || tiles[index] == TILE.MAYBE) {
		tiles[index] = TILE.FLAG;
		flagsUsed += 1;
	} else if (tiles[index] == TILE.FLAG) {
		tiles[index] = TILE.UNSET;
		flagsUsed -= 1;
	}

	html.flags_used.innerText = flagsUsed.toString();

	if (context) drawTile(x, y, context);

}

export function toggleMaybe(x: number, y: number, context?: CanvasRenderingContext2D) {
	if (y < 0) return;
	if (x < 0) return;
	if (y > height) return;
	if (x > width) return;

	let index = y * width + x;

	if (tiles[index] == TILE.UNSET) {
		tiles[index] = TILE.MAYBE;
	} else if (tiles[index] == TILE.MAYBE) {
		tiles[index] = TILE.UNSET;
	}

	if (context) drawTile(x, y, context);

}

export function getTileFromPos(x: number, y: number): number | ValueOf<typeof TILE> {
	if (y < 0) return TILE.UNSET;
	if (x < 0) return TILE.UNSET;
	if (y > height - 1) return TILE.UNSET;
	if (x > width - 1) return TILE.UNSET;

	let index = y * width + x;

	if (bombTileIndexes.includes(index) && !tiles[index]) {
		return TILE.BOMB;
	}

	return tiles[index] ?? TILE.UNSET;
}

export function checkForWin(): boolean {
	if (option.is_playing == false) return false;
	if (tilesDiscovered != tiles.length - bombTileIndexes.length) return false;

	html.winScreen.setAttribute("show", "true");
	let reset_button = html.winScreen.querySelector("[role=reset]") as HTMLButtonElement || undefined;
	reset_button?.focus();

	option.is_playing = false;
	camera.enabled = false;
	
	camera.glideByZoom(-0.5);
	return true;
}