import { yieldToBrowser } from '../../utils/rendering';

interface Point {
    x: number;
    y: number;
}

const point = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
const cubic = (a: Point, b: Point, end: Point) => `C ${point(a)} ${point(b)} ${point(end)}`;
const radians = (degrees: number) => degrees * Math.PI / 180;
export const LEAF_FLIGHT_MS = 4000;
export const LEAF_WAVE_MS = 11000;

const bezierCoordinate = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
function tailProgress(progress: number): number {
    let low = 0, high = 1;
    for (let i = 0; i < 16; i++) {
        const middle = (low + high) / 2;
        if (bezierCoordinate(middle, .25, .58) < progress) low = middle;
        else high = middle;
    }
    return bezierCoordinate((low + high) / 2, .42, 1);
}

async function motionFrames(path: SVGPathElement, length: number, scatterDistance: number, signal: AbortSignal): Promise<Keyframe[]> {
    const frames: Keyframe[] = [];
    const samples = 240;
    let previousAngle: number | undefined;
    let chunkStarted = performance.now();
    for (let i = 0; i <= samples; i++) {
        signal.throwIfAborted();
        const milliseconds = i / samples * LEAF_FLIGHT_MS;
        const progress = milliseconds <= 2640
            ? milliseconds / 2640 * scatterDistance
            : scatterDistance + (1 - scatterDistance) * tailProgress((milliseconds - 2640) / 1360);
        const distance = progress * length;
        const position = path.getPointAtLength(distance);
        const before = path.getPointAtLength(Math.max(0, distance - .25));
        const after = path.getPointAtLength(Math.min(length, distance + .25));
        let angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
        if (previousAngle !== undefined) {
            while (angle - previousAngle > 180) angle -= 360;
            while (angle - previousAngle < -180) angle += 360;
        }
        previousAngle = angle;
        const opacity = .65 * Math.max(0, Math.min(1, milliseconds / 220, (LEAF_FLIGHT_MS - milliseconds) / 260));
        frames.push({
            offset: milliseconds / LEAF_FLIGHT_MS,
            transform: `translate3d(calc(${position.x.toFixed(2)}px - 50%), calc(${position.y.toFixed(2)}px - 50%), 0) rotate(${angle.toFixed(3)}deg)`,
            opacity,
        });
        if (performance.now() - chunkStarted >= 8) {
            await yieldToBrowser();
            chunkStarted = performance.now();
        }
    }
    return frames;
}

/** A curved approach, a broad loop, then a different descending exit for each leaf. */
export async function createLeafTrajectory(width: number, height: number, verticalOffset: number, exitAngle: number, signal: AbortSignal) {
    signal.throwIfAborted();
    const center = { x: width * .67, y: height * .38 + verticalOffset * .6 };
    const radiusX = width * .17;
    const radiusY = height * .25;
    const loopPoint = (angle: number): Point => ({
        x: center.x + radiusX * Math.cos(angle),
        y: center.y + radiusY * Math.sin(angle),
    });
    const entry = loopPoint(radians(-45));
    const start = { x: width + 40, y: height * .82 + verticalOffset };
    const commands = [
        `M ${point(start)}`,
        cubic(
            { x: width * .98, y: height * .78 + verticalOffset },
            { x: entry.x + radiusX * .35, y: entry.y + radiusY * .35 },
            entry,
        ),
    ];

    // Cubic arcs keep the entry, summit and exit tangents smooth, without stopping.
    const angles = [-45, -90, -180, -270, -360, -405];
    for (let i = 1; i < angles.length; i++) {
        const from = radians(angles[i - 1]);
        const to = radians(angles[i]);
        const a = loopPoint(from);
        const b = loopPoint(to);
        const tangent = 4 / 3 * Math.tan((to - from) / 4);
        commands.push(cubic(
            { x: a.x - tangent * radiusX * Math.sin(from), y: a.y + tangent * radiusY * Math.cos(from) },
            { x: b.x + tangent * radiusX * Math.sin(to), y: b.y - tangent * radiusY * Math.cos(to) },
            b,
        ));
    }

    const scatter = { x: width * .34, y: height * .30 + verticalOffset * .4 };
    commands.push(cubic(
        { x: entry.x - radiusX * .25, y: entry.y - radiusY * .25 },
        { x: width * .46, y: height * .24 + verticalOffset * .4 },
        scatter,
    ));
    const commonPath = commands.join(' ');

    const run = scatter.x + 48;
    const availableDrop = height - 28 - scatter.y;
    // Keep the entire fan inside the header, including on very wide screens.
    const fanScale = Math.min(1, availableDrop / (run * Math.tan(radians(Math.max(26, exitAngle)))));
    const drop = run * Math.tan(radians(exitAngle)) * fanScale;
    const end = { x: -48, y: scatter.y + drop };
    commands.push(cubic(
        { x: scatter.x - width * .12, y: scatter.y + height * .06 },
        { x: end.x + run * .2, y: end.y - drop * .2 },
        end,
    ));
    const fullPath = commands.join(' ');

    // Detached SVG geometry is measured only on resize, never on animation frames.
    const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    measure.setAttribute('d', commonPath);
    const commonLength = measure.getTotalLength();
    measure.setAttribute('d', fullPath);
    const totalLength = measure.getTotalLength();

    // The browser interpolates these transform keyframes; JavaScript does not run per frame.
    return motionFrames(measure, totalLength, commonLength / totalLength, signal);
}
