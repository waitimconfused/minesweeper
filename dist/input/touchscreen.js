import camera from "../camera.js";
import * as cursor from "../cursor.js";
import { html } from "../index.js";
const pointers = new Map();
var gesture = null;
const REVEAL_DURATION = 200;
const FLAG_DURATION = 500;
var fingerHoldStart = null;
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
    if (event.target != html.canvas)
        return;
    if (event.pointerType != "touch")
        return;
    camera.inputMethod = "touch";
    html.canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size == 1) {
        let points = [...pointers.values()];
        camera.mouse.x = points[0].x;
        camera.mouse.y = points[0].y;
        fingerHoldStart = performance.now();
    }
    else {
        fingerHoldStart = null;
    }
    gesture = getGesture();
}
function pointerMove(event) {
    if (event.pointerType != "touch")
        return;
    if (!pointers.has(event.pointerId))
        return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    let points = [...pointers.values()];
    camera.mouse.x = points[0].x;
    camera.mouse.y = points[0].y;
    fingerHoldStart = null;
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
    if (event.pointerType != "touch")
        return;
    pointers.delete(event.pointerId);
    if (pointers.size == 0 && fingerHoldStart) {
        let fingerHoldDuration = performance.now() - fingerHoldStart;
        if (fingerHoldDuration < REVEAL_DURATION) {
            cursor.click("reveal");
        }
    }
    fingerHoldStart = null;
    gesture = getGesture();
}
document.addEventListener("pointerdown", pointerDown);
document.addEventListener("pointermove", pointerMove);
document.addEventListener("pointerup", pointerUp);
document.addEventListener("pointercancel", pointerUp);
document.addEventListener("lostpointercapture", pointerUp);
function holdFingers() {
    if (fingerHoldStart != null) {
        let fingerHoldDuration = performance.now() - fingerHoldStart;
        if (fingerHoldDuration < REVEAL_DURATION) {
            window.requestAnimationFrame(holdFingers);
            return;
        }
        if (fingerHoldDuration < FLAG_DURATION) {
            cursor.click("flag");
            fingerHoldStart = null;
        }
    }
    window.requestAnimationFrame(holdFingers);
}
holdFingers();
//# sourceMappingURL=touchscreen.js.map