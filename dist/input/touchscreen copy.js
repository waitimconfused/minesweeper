import camera from "../camera.js";
import { html } from "../index.js";
const pointers = new Map();
let gesture = null;
function getGesture() {
    let points = [...pointers.values()];
    if (points.length < 2)
        return null;
    let a = points[0];
    let b = points[1];
    let x = (a.x + b.x) / 2;
    let y = (a.y + b.y) / 2;
    let distance = Math.hypot(b.x - a.x, b.y - a.y);
    return { x, y, distance };
}
function pointerDown(event) {
    camera.inputMethod = "touch";
    html.canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size == 1) {
        let points = [...pointers.values()];
        camera.mouse.x = points[0].x;
        camera.mouse.y = points[0].y;
    }
    gesture = getGesture();
}
function pointerMove(event) {
    if (!pointers.has(event.pointerId))
        return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    let points = [...pointers.values()];
    camera.mouse.x = points[0].x;
    camera.mouse.y = points[0].y;
    let current = getGesture();
    if (!current || !gesture) {
        gesture = current;
        return;
    }
    let zoomFactor = current.distance / gesture.distance;
    let newScale = Math.max(camera.minZoom, Math.min(camera.maxZoom, camera.zoom * zoomFactor));
    let worldX = (gesture.x - html.canvas.width / 2) / camera.zoom - camera.x;
    let worldY = (gesture.y - html.canvas.height / 2) / camera.zoom - camera.y;
    camera.zoom = newScale;
    camera.x = (current.x - html.canvas.width / 2) / newScale - worldX;
    camera.y = (current.y - html.canvas.height / 2) / newScale - worldY;
    gesture = current;
}
function pointerUp(event) {
    pointers.delete(event.pointerId);
    gesture = getGesture();
}
html.canvas.addEventListener("pointerdown", pointerDown);
html.canvas.addEventListener("pointermove", pointerMove);
html.canvas.addEventListener("pointerup", pointerUp);
html.canvas.addEventListener("pointercancel", pointerUp);
html.canvas.addEventListener("lostpointercapture", pointerUp);
//# sourceMappingURL=touchscreen%20copy.js.map