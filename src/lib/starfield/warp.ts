import * as THREE from 'three';

const BASE_SPEED = 24; // world units / sec (≈ 0.4/frame @ 60fps)
const WARP_IN = 0.15; // seconds to reach full warp
const WARP_HOLD = 0.2; // seconds at full warp
const WARP_OUT = 0.15; // seconds to return to idle
const WARP_SPEED_MULT = 120; // extra speed multiplier at full warp
const WARP_STREAK_LEN = 250; // max streak length in world units
export const BASE_FOV = 45;
const WARP_FOV = 80;

type WarpPhase = 'idle' | 'in' | 'hold' | 'out';

function smoothstep(x: number) {
	return x * x * (3 - 2 * x);
}

export function createWarp(
	camera: THREE.PerspectiveCamera,
	starCount: number,
	starColors: Float32Array
) {
	let phase: WarpPhase = 'idle';
	let time = 0;
	let warp = 0;

	const streakPositions = new Float32Array(starCount * 2 * 3);
	const streakColors = new Float32Array(starCount * 2 * 3);
	for (let i = 0; i < starCount; i++) {
		const h = i * 6;
		streakColors[h] = starColors[i * 3];
		streakColors[h + 1] = starColors[i * 3 + 1];
		streakColors[h + 2] = starColors[i * 3 + 2];
		// tail vertex color stays black → fades out under additive blending
	}

	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
	geometry.setAttribute('color', new THREE.BufferAttribute(streakColors, 3));

	const material = new THREE.LineBasicMaterial({
		vertexColors: true,
		transparent: true,
		opacity: 0.9,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	});

	const object3d = new THREE.LineSegments(geometry, material);
	object3d.visible = false;
	object3d.frustumCulled = false;

	function start() {
		if (phase !== 'idle') return; // ignore re-trigger while active
		phase = 'in';
		time = 0;
	}

	function update(dt: number) {
		if (phase !== 'idle') {
			time += dt;
			if (phase === 'in') {
				if (time >= WARP_IN) {
					phase = 'hold';
					time = 0;
					warp = 1;
				} else {
					warp = smoothstep(time / WARP_IN);
				}
			} else if (phase === 'hold') {
				if (time >= WARP_HOLD) {
					phase = 'out';
					time = 0;
				}
			} else if (phase === 'out') {
				if (time >= WARP_OUT) {
					phase = 'idle';
					time = 0;
					warp = 0;
				} else {
					warp = 1 - smoothstep(time / WARP_OUT);
				}
			}
			camera.fov = BASE_FOV + warp * (WARP_FOV - BASE_FOV);
			camera.updateProjectionMatrix();
		}

		const speed = BASE_SPEED * (1 + warp * WARP_SPEED_MULT);
		const streakLen = warp * WARP_STREAK_LEN;
		const showStreaks = streakLen > 0.01;
		object3d.visible = showStreaks;

		return { warp, speed, streakLen, showStreaks };
	}

	function animateStreaks(starPositions: Float32Array, streakLen: number) {
		if (streakLen <= 0.01) return;

		const streak = geometry.attributes.position.array as Float32Array;
		for (let i = 0; i < starCount; i++) {
			const o = i * 3;
			const h = o * 2;
			const t = h + 3;
			streak[h] = starPositions[o];
			streak[h + 1] = starPositions[o + 1];
			streak[h + 2] = starPositions[o + 2];
			streak[t] = starPositions[o];
			streak[t + 1] = starPositions[o + 1];
			streak[t + 2] = starPositions[o + 2] - streakLen;
		}
		geometry.attributes.position.needsUpdate = true;
	}

	function dispose() {
		geometry.dispose();
		material.dispose();
	}

	return { start, update, animateStreaks, object3d, dispose };
}
