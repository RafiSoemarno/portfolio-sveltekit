<script>
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import * as THREE from 'three';
	import { spring } from 'svelte/motion';
	import { warpTick, panPulse, PAN_SETTLE_MS } from '$lib/starfieldStore';
	import { createStarMaterial } from '$lib/starfield/starMaterial';
	import { BASE_FOV, createWarp } from '$lib/starfield/warp';
	import { perfFlagEnabled } from '$lib/perfFlags';

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// Keep rAF ticking at display rate, but only advance and draw the scene
	// every ~30fps. The 1ms slack makes a 60Hz display land on every second
	// frame (16.7 * 2 = 33.3ms, which would otherwise miss a 33.33ms gate and
	// stretch to 50ms). Skipping means clock.getDelta() covers the skipped
	// time, so motion speed is unchanged; the 0.05 clamp still holds.
	const FPS_30 = perfFlagEnabled('30fps');
	const FRAME_MS = 1000 / 30 - 1;
	let lastRender = 0;

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// panpause: during a carousel pan the starfield is behind the moving deck,
	// so its draw call buys nothing visible. PAN_SETTLE_MS (480ms) covers the
	// 420ms tween plus settle slack. A warp always overrides this (streaks must
	// not freeze).
	const PANPAUSE = perfFlagEnabled('panpause');
	let lastPanAt = -Infinity;

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// softstars replaces the full-viewport #cover blur with a cheaper softness:
	// the star canvas renders into a lower-resolution backing store, so each
	// star is rasterised larger than a device pixel and the browser's bilinear
	// upscale blurs its edge. That is the same perceived softness as the 4px
	// backdrop blur, without any full-screen sampling pass. 0.65 of the clamped
	// DPR keeps the stars' core discs crisp enough to read as stars; below ~0.5
	// they turn into blobs. uScale derives star size from getPixelRatio(), so
	// the stars keep their CSS size; only the drawn resolution drops.
	const SOFT_STARS = perfFlagEnabled('softstars');
	// Fraction of the clamped DPR the star canvas is rasterised at. Tuned
	// against the blurred baseline in screenshots: lower is softer and cheaper,
	// 0.5 is the floor before the stars lose their core discs.
	const SOFT_RATIO = 0.5;

	// Called from init(), browser-only: the SSR pass must not touch window.
	function starPixelRatio() {
		const base = Math.min(window.devicePixelRatio, 2);
		return SOFT_STARS ? Math.max(0.5, base * SOFT_RATIO) : base;
	}

	let container;
	let rafId;
	let renderer, scene, geometry, material, points;
	let clock;
	let unsubWarp;
	let unsubPan;
	let warp;
	let observer;
	let resizeRaf;
	let size = { w: 0, h: 0 };

	const STAR_COUNT = 2000;

	const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 1, 1000);

	// The container is sized to the large viewport (100lvh), so its box never
	// changes while a mobile toolbar slides. Read that box, not the window: the
	// window's height tracks the toolbar, so sizing from it reallocates the
	// drawing buffer mid-scroll — one blank frame plus a visible star-size jump.
	function resizeBox() {
		if (!container) return;
		const w = container.clientWidth;
		const h = container.clientHeight;
		if (w < 1 || h < 1) return;
		if (w === size.w && h === size.h) return;
		size = { w, h };

		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		// updateStyle = false: CSS owns the canvas size; this only resizes the
		// drawing buffer, so a buffer reallocation cannot force a layout.
		renderer.setSize(w, h, false);
		material.uniforms.uScale.value = h * 0.5 * renderer.getPixelRatio();
	}

	function scheduleResize() {
		if (resizeRaf) return;
		resizeRaf = requestAnimationFrame(() => {
			resizeRaf = 0;
			resizeBox();
		});
	}

	function init() {
		camera.position.z = 5;

		scene = new THREE.Scene();
		clock = new THREE.Clock();

		renderer = new THREE.WebGLRenderer({ antialias: false });
		// Set once: a DPR change only accompanies browser zoom, and reallocating
		// the buffer for it would reintroduce the churn this component avoids.
		renderer.setPixelRatio(starPixelRatio());
		container.appendChild(renderer.domElement);

		// Single draw call: BufferGeometry + Points
		const positions = new Float32Array(STAR_COUNT * 3);
		const colors = new Float32Array(STAR_COUNT * 3);
		const sizes = new Float32Array(STAR_COUNT);
		const seeds = new Float32Array(STAR_COUNT);

		// Subtle colour palette: white, warm, cool
		const palette = [
			[1.0, 1.0, 1.0], // white
			[1.0, 0.95, 0.8], // warm white
			[0.8, 0.9, 1.0], // cool blue-white
			[1.0, 0.85, 0.7], // warm amber
			[0.85, 0.85, 1.0] // soft lavender
		];

		for (let i = 0; i < STAR_COUNT; i++) {
			positions[i * 3] = Math.random() * 1000 - 500;
			positions[i * 3 + 1] = Math.random() * 1000 - 500;
			positions[i * 3 + 2] = Math.random() * 2000 - 1000;

			const c = palette[Math.floor(Math.random() * palette.length)];
			colors[i * 3] = c[0];
			colors[i * 3 + 1] = c[1];
			colors[i * 3 + 2] = c[2];

			sizes[i] = 2.5 + Math.random() * 4.5; // 2.5–7px
			seeds[i] = Math.random();
		}

		geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
		geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

		material = createStarMaterial(container.clientHeight * 0.5 * renderer.getPixelRatio());
		points = new THREE.Points(geometry, material);
		scene.add(points);

		warp = createWarp(STAR_COUNT, colors);
		scene.add(warp.object3d);

		resizeBox();
		observer = new ResizeObserver(scheduleResize);
		observer.observe(container);
	}

	function animateStars(dt, speed, streakLen) {
		const positions = geometry.attributes.position.array;
		for (let i = 0; i < STAR_COUNT; i++) {
			const o = i * 3;
			positions[o + 2] += speed * dt;
			if (positions[o + 2] > 1000) positions[o + 2] -= 2000;
		}
		geometry.attributes.position.needsUpdate = true;
		warp.animateStreaks(positions, streakLen);
	}

	function render(now = performance.now()) {
		rafId = requestAnimationFrame(render);
		if (FPS_30 && now - lastRender < FRAME_MS) {
			// While panpause is freezing draws, keep the clock advancing so the
			// first frame after a switch resumes with a real delta (otherwise the
			// whole freeze collapses into the 0.05 clamp and stars jump).
			if (PANPAUSE && now - lastPanAt < PAN_SETTLE_MS) clock.getDelta();
			return;
		}
		lastRender = now;
		const dt = Math.min(clock.getDelta(), 0.05); // clamp tab-switch jumps
		const { speed, streakLen, warp: warpLevel } = warp.update(); // wall-clocked inside warp
		// panpause: idle the canvas while a pan settles. warp.update() is
		// wall-clocked, so this freeze never stretches the warp; a live warp
		// (level > 0.001) keeps drawing.
		if (PANPAUSE && warpLevel <= 0.001 && now - lastPanAt < PAN_SETTLE_MS) return;
		material.uniforms.uTime.value = clock.elapsedTime;
		animateStars(dt, speed, streakLen);
		renderer.render(scene, camera);
	}

	onMount(() => {
		init();
		render();
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
		let lastTick = 0;
		unsubWarp = warpTick.subscribe((n) => {
			if (n !== lastTick && !reducedMotion.matches) warp.start();
			lastTick = n;
		});

		// Timestamp each pan pulse. The store replays its current value on
		// subscribe; seed the tick so that initial 0 is not read as a pan.
		let lastPanTick = 0;
		unsubPan = panPulse.subscribe((n) => {
			if (n !== lastPanTick) lastPanAt = performance.now();
			lastPanTick = n;
		});
	});

	onDestroy(() => {
		if (!browser) return;
		unsubWarp?.();
		unsubPan?.();
		cancelAnimationFrame(rafId);
		if (resizeRaf) cancelAnimationFrame(resizeRaf);
		observer?.disconnect();
		geometry?.dispose();
		material?.dispose();
		warp?.dispose();
		renderer?.dispose();
	});

	const mousePan = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.25, precision: 0.00001 });

	// pointermove + a pointerType gate, not mousemove: touch taps fire a
	// synthetic mousemove, so on phones every tap would re-aim the camera for
	// seconds while the spring settles. Pan on real mouse motion only.
	function panToPointer(event) {
		if (event.pointerType !== 'mouse') return;
		// Normalise against the canvas box so the starfield parallax origin
		// matches the surface actually being panned, and stays put while a
		// mobile toolbar moves.
		const w = container?.clientWidth || window.innerWidth;
		const h = container?.clientHeight || window.innerHeight;
		mousePan.set({
			x: -((event.clientX / w - 0.5) / 10),
			y: -((event.clientY / h - 0.5) / 10)
		});
	}

	$: if (camera) {
		camera.rotation.y = $mousePan.x;
		camera.rotation.x = $mousePan.y;
	}
</script>

<svelte:window on:pointermove={panToPointer} />

<div bind:this={container} class="starfield opacity-80 pointer-events-none" style="z-index: 1;" />

<style>
	/* A backdrop always covers, so it is sized to the large viewport: 100lvh is
	   constant while a mobile toolbar slides and is at least as tall as the
	   visible area in every toolbar state. 100svh would leave a strip at the
	   bottom when the toolbar retracts. */
	.starfield {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		height: 100vh;
		height: 100lvh;
	}

	.starfield :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
