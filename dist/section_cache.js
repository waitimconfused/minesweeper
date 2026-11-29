import camera from "./camera.js";
import { canvasTransformations, html } from "./index.js";
import * as map from "./map.js";
export const canvas = document.createElement("canvas");
export const context = canvas.getContext("2d");
export const offset = { x: 0, y: 0 };
export const size = { width: 0, height: 0 };
export const padding = { horizontal: 5, vertical: 5 };
const previousCamera = { x: 0, y: 0, zoom: 0 };
export function redraw(force = false) {
    if (!force && !needsUpdate())
        return;
    console.log("REDRAW");
    let topLeftPoint = new DOMPoint(0, 0);
    topLeftPoint = topLeftPoint.matrixTransform(canvasTransformations.cameraToWorld);
    let bottomRightPoint = new DOMPoint(html.canvas.width, html.canvas.height);
    bottomRightPoint = bottomRightPoint.matrixTransform(canvasTransformations.cameraToWorld);
    let start = {
        x: Math.max(Math.floor(topLeftPoint.x / map.option.scale), 0) - padding.horizontal,
        y: Math.max(Math.floor(topLeftPoint.y / map.option.scale), 0) - padding.vertical
    };
    let end = {
        x: Math.min(Math.floor(bottomRightPoint.x / map.option.scale), map.width - 1) + 1 + padding.horizontal,
        y: Math.min(Math.floor(bottomRightPoint.y / map.option.scale), map.height - 1) + 1 + padding.vertical
    };
    canvas.width = Math.ceil((end.x - start.x) * map.option.scale * camera.zoom);
    canvas.height = Math.ceil((end.y - start.y) * map.option.scale * camera.zoom);
    if (canvas.width <= 0) {
        canvas.width = 1;
    }
    if (canvas.height <= 0) {
        canvas.height = 1;
    }
    offset.x = start.x * map.option.scale;
    offset.y = start.y * map.option.scale;
    size.width = canvas.width / camera.zoom;
    size.height = canvas.height / camera.zoom;
    context.restore();
    context.save();
    context.scale(camera.zoom, camera.zoom);
    context.translate(-start.x * map.option.scale, -start.y * map.option.scale);
    for (let x = start.x; x <= end.x + 1; x++) {
        for (let y = start.y; y <= end.y + 1; y++) {
            map.drawTile(x, y, context);
        }
    }
}
function needsUpdate() {
    let section_topLeft = new DOMPoint(offset.x, offset.y);
    section_topLeft = section_topLeft.matrixTransform(canvasTransformations.worldToCamera);
    let section_bottomRight = new DOMPoint(offset.x + canvas.width, offset.y + canvas.height);
    section_bottomRight = section_bottomRight.matrixTransform(canvasTransformations.worldToCamera);
    let is_revealingSpace = (section_topLeft.x > 0 ||
        section_bottomRight.x < html.canvas.width ||
        section_topLeft.y > 0 ||
        section_bottomRight.y < html.canvas.height ||
        false);
    let cameraHasMoved = (Math.abs(previousCamera.x - camera.x) > (map.option.scale * padding.horizontal) * camera.zoom ||
        Math.abs(previousCamera.y - camera.y) > (map.option.scale * padding.vertical) * camera.zoom);
    let cameraZoomChanged = Math.abs(previousCamera.zoom - camera.zoom) > 0.1;
    if ((is_revealingSpace && cameraHasMoved) ||
        cameraZoomChanged) {
        previousCamera.x = camera.x;
        previousCamera.y = camera.y;
        previousCamera.zoom = camera.zoom;
        return true;
    }
    return false;
}
//# sourceMappingURL=section_cache.js.map