import * as map from "./map.js";

const inputs = {
	toggleMenu: document.getElementById("opt-toggle") as HTMLButtonElement,
	menu: document.getElementById("options") as HTMLElement,
	newGame: document.getElementById("opt-reset") as HTMLButtonElement,

	sizeX: document.getElementById("opt-size-x") as HTMLInputElement,
	sizeY: document.getElementById("opt-size-y") as HTMLInputElement,
	autoclear: document.getElementById("opt-autoclear") as HTMLInputElement
}

function toggleMenu() {
	let state = inputs.menu.hasAttribute("show");

	if (state == false) inputs.menu.setAttribute("show", "");
	else inputs.menu.removeAttribute("show");
}

inputs.toggleMenu.addEventListener("click", toggleMenu);

document.addEventListener("keyup", (e: KeyboardEvent) => {
	if (e.key == "Escape") {
		inputs.menu.removeAttribute("show");
	}

	if (e.ctrlKey == false) return;
	if (e.key != ",") return;
	

	toggleMenu();

});

inputs.sizeX.addEventListener("input", () => {

	if (inputs.sizeY.value != "") return;

	inputs.sizeY.setAttribute("placeholder", inputs.sizeX.value || inputs.sizeX.placeholder);
});

inputs.newGame.addEventListener("click", newGame);
inputs.sizeX.addEventListener("keyup", (e) => {
	if (e.key == "Enter") newGame();
});
inputs.sizeY.addEventListener("keyup", (e) => {
	if (e.key == "Enter") newGame();
});

function newGame() {

	let sizeX = inputs.sizeX.valueAsNumber || 16;
	let sizeY = inputs.sizeY.valueAsNumber || sizeX;

	sizeX = Math.max(sizeX, 8);
	sizeY = Math.max(sizeY, 8);

	localStorage.setItem("option-map-size", `${sizeX}x${sizeY}`);

	map.reset(sizeX, sizeY);
	inputs.menu.removeAttribute("show");

	inputs.sizeX.placeholder = sizeX.toString();
	inputs.sizeY.placeholder = sizeY.toString();
}

inputs.autoclear.addEventListener("change", () => {

	let state = inputs.autoclear.checked;
	map.option.autoclear = state;

	localStorage.setItem("option-autoclear", String(state));

});

inputs.autoclear.checked = localStorage.getItem("option-autoclear") == "true";
map.option.autoclear = inputs.autoclear.checked;