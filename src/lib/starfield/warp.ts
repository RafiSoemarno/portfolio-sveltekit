import * as THREE from 'three';

const BASE_SPEED = 24; // world units / sec (≈ 0.4/frame @ 60fps)
export const BASE_FOV = 45;

// Tuning knobs — the shipped warp feel. scripts/warp-check.mjs asserts
// against this object, so retune there AND here together.
export const WARP_TUNING = {
	/** Hard cap on the whole effect (seconds). */
	duration: 0.5,
	/** Streak/speed envelope: 0 → 1 → 0. The only time-shaping cue. */
	streak: { attack: 0.07, hold: 0.19, release: 0.24 },
	/** Peaks. */
	speedMult: 40,
	streakLen: 140,
	opacity: 0.25,
	/** Depth falloff: far stars smear less than near ones. */
	depthMin: 0.3,
	depthMax: 1.0
};

// Structural constants — geometry of the scene, not feel.
const NEAR_Z = 5; // camera z (closest a visible star can be)
const FAR_Z = -1000; // wrap boundary / far plane of the field

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

function smoothstep(x: number) {
	return x * x * (3 - 2 * x);
}

/** 0 → 1 → 0, flat-topped and C1 at every seam, so nothing snaps on or off. */
function envelope(t: number, { attack, hold, release }: typeof WARP_TUNING.streak) {
	if (t <= 0) return 0;
	if (t < attack) return smoothstep(t / attack);
	if (t < attack + hold) return 1;
	if (t < attack + hold + release) return 1 - smoothstep((t - attack - hold) / release);
	return 0;
}

export function createWarp(
	starCount: number,
	starColors: Float32Array,
	// Wall-clock source: update() advances on this, not on the render loop's
	// delta, so the duration holds even when frames are clamped or drop.
	now: () => number = () => performance.now()
) {
	let active = false;
	let startedAt = 0;
	let time = 0;
	let warp = 0;

	const streakPositions = new Float32Array(starCount * 2 * 3);
	// Head vertex = the star's color, tail = black: the gradient fades each
	// segment out under additive blending. Colors are static — all motion
	// comes from the positions below.
	const streakColors = new Float32Array(starCount * 2 * 3);
	for (let i = 0; i < starCount; i++) {
		const h = i * 6;
		streakColors[h] = starColors[i * 3];
		streakColors[h + 1] = starColors[i * 3 + 1];
		streakColors[h + 2] = starColors[i * 3 + 2];
	}

	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
	geometry.setAttribute('color', new THREE.BufferAttribute(streakColors, 3));

	const material = new THREE.LineBasicMaterial({
		vertexColors: true,
		transparent: true,
		opacity: WARP_TUNING.opacity,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	});

	const object3d = new THREE.LineSegments(geometry, material);
	object3d.visible = false;
	object3d.frustumCulled = false;

	function start() {
		if (active) return; // ignore re-trigger while active
		active = true;
		startedAt = now();
	}

	function update() {
		if (active) {
			time = (now() - startedAt) / 1000;
			if (time >= WARP_TUNING.duration) {
				active = false;
				time = 0; // envelope evaluates to 0 → everything resets below
			}
			warp = envelope(time, WARP_TUNING.streak);
		}

		const speed = BASE_SPEED * (1 + warp * WARP_TUNING.speedMult);
		const streakLen = warp * WARP_TUNING.streakLen;
		const showStreaks = warp > 0.001;
		object3d.visible = showStreaks;

		return { warp, speed, streakLen, showStreaks, active };
	}

	function animateStreaks(starPositions: Float32Array, streakLen: number) {
		if (!object3d.visible) return;

		const streak = geometry.attributes.position.array as Float32Array;

		for (let i = 0; i < starCount; i++) {
			const o = i * 3;
			const head = i * 6;
			const tail = head + 3;

			// Nearer stars sweep further per frame: real motion-blur falloff,
			// so the field smears in depth instead of uniformly.
			const z = starPositions[o + 2];
			const nearness = clamp01((z - FAR_Z) / (NEAR_Z - FAR_Z));
			const len =
				streakLen *
				(WARP_TUNING.depthMin + (WARP_TUNING.depthMax - WARP_TUNING.depthMin) * nearness);

			streak[head] = starPositions[o];
			streak[head + 1] = starPositions[o + 1];
			streak[head + 2] = z;
			streak[tail] = starPositions[o];
			streak[tail + 1] = starPositions[o + 1];
			streak[tail + 2] = z - len;
		}

		geometry.attributes.position.needsUpdate = true;
	}

	function dispose() {
		geometry.dispose();
		material.dispose();
	}

	return { start, update, animateStreaks, object3d, dispose };
}
