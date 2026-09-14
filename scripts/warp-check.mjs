/**
 * Headless check for the starfield warp — no browser or WebGL render needed.
 * Bundles src/lib/starfield/warp.ts with esbuild (no test deps required),
 * then drives the real module with an injected wall clock. Envelope constants
 * are read from warpTuningDefaults so retuning the defaults keeps this green.
 *
 *   node scripts/warp-check.mjs
 */
import { build } from 'esbuild';
import assert from 'node:assert';
import { rm } from 'node:fs/promises';

const BUNDLE = 'node_modules/.cache/warp-check.mjs';

await build({
	entryPoints: ['src/lib/starfield/warp.ts'],
	bundle: true,
	format: 'esm',
	outfile: BUNDLE,
	logLevel: 'silent'
});

const { createWarp, WARP_TUNING: D } = await import(`../${BUNDLE}`);
const CAP = D.duration;
const ATK = D.streak.attack;

// ── Harness: injected wall clock (ms, like performance.now) ──────────────
let t = 0; // seconds
const now = () => t * 1000;
const N = 4000;
const colors = new Float32Array(N * 3).fill(0.5);
const warp = createWarp(N, colors, now);

// Stars on a line: first 5 near the camera, the rest far away.
const pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
	pos[i * 3] = (i % 10) - 5;
	pos[i * 3 + 2] = i < 5 ? 0 : -900;
}

function step(dt) {
	t += dt;
	const r = warp.update();
	warp.animateStreaks(pos, r.streakLen);
	return r;
}

/** Runs one full warp cycle and returns its wall-clock duration. */
function runUntilSettled(dt, { onFrame } = {}) {
	const t0 = t;
	warp.start();
	let guard = 0;
	while (guard++ < 600) {
		const r = step(dt);
		if (onFrame) onFrame(r);
		if (!r.active) return t - t0;
	}
	throw new Error('warp never settled');
}

// ── 1. Duration: settles ≈ the tuning cap ──
const duration60 = runUntilSettled(1 / 60);
assert.ok(
	duration60 > CAP - 1 / 60 && duration60 <= CAP + 1 / 60 + 1e-9,
	`settles at ${duration60.toFixed(4)}s, cap ${CAP}s`
);

// ── 2. Onset rate + peak ──
let maxSlope = 0;
let prev = 0;
let peakWarp = 0;
runUntilSettled(1 / 60, {
	onFrame(r) {
		maxSlope = Math.max(maxSlope, Math.abs(r.warp - prev));
		prev = r.warp;
		peakWarp = Math.max(peakWarp, r.warp);
	}
});
// smoothstep peak slope = 1.5/attack; sampled per frame at 60fps
const slopeCap = 1.5 / ATK / 60;
assert.ok(maxSlope > slopeCap * 0.8, `attack unexpectedly slow: ${maxSlope.toFixed(4)}/frame`);
assert.ok(maxSlope <= slopeCap + 1e-9, `attack slope too steep: ${maxSlope.toFixed(4)}/frame`);
assert.equal(peakWarp, 1, 'warp must reach full intensity');

// ── 3. Retrigger while active is ignored ──
warp.start();
const midWarp = step(ATK / 2).warp;
warp.start(); // no-op
const after = step(ATK / 2).warp;
assert.ok(after > midWarp, 'warp must keep advancing past a re-trigger');
let guard = 0;
while (warp.update().active && guard++ < 600) step(1 / 60);

// ── 4. Depth falloff + tail fade at mid-attack ──
warp.start();
step(ATK / 2); // warp = smoothstep(0.5) = 0.5
const arr = warp.object3d.geometry.attributes.position.array;
const col = warp.object3d.geometry.attributes.color.array;
const near = [0, 1, 2, 3, 4].map((i) => arr[i * 6 + 2] - arr[i * 6 + 5]);
const far = [5, 6, 7].map((i) => arr[i * 6 + 2] - arr[i * 6 + 5]);
assert.ok(Math.min(...near) > Math.max(...far), 'near stars must smear further than far ones');
assert.ok(arr[6 * 6 + 5] < arr[6 * 6 + 2], 'tail must trail behind head in z');
assert.ok(col[6 * 6 + 5] === 0, 'tail vertex must stay black (gradient fade)');
guard = 0;
while (warp.update().active && guard++ < 600) step(1 / 60);

// ── 5. Framerate independence: 20 fps and 10 fps still cap at CAP ──
const lowFps = [];
for (const fps of [20, 10]) {
	const d = runUntilSettled(1 / fps);
	assert.ok(d <= CAP + 1 / fps + 1e-9, `warp at ${fps}fps ran ${d.toFixed(3)}s — cap is ${CAP}s`);
	lowFps.push(`${fps}fps → ${d.toFixed(3)}s`);
}

await rm(BUNDLE, { force: true });
console.log('warp-check: all assertions passed');
console.log(
	`  settles at ${duration60.toFixed(
		3
	)}s (cap ${CAP}s) · peak warp ${peakWarp} · slope ${maxSlope.toFixed(
		3
	)}/frame (cap ${slopeCap.toFixed(3)})`
);
console.log(
	`  near streaks ${near[0].toFixed(0)}u vs far ${Math.max(...far).toFixed(0)}u at warp=0.5`
);
console.log(`  low-fps caps: ${lowFps.join(' · ')}`);
