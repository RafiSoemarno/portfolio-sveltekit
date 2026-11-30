<script>
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import * as THREE from 'three';
	import { spring } from 'svelte/motion';
	import { warpTick } from '$lib/starfieldStore';
	import { createStarMaterial } from '$lib/starfield/starMaterial';
	import { BASE_FOV, createWarp } from '$lib/starfield/warp';

	let container;
	let rafId;
	let renderer, scene, geometry, material, points;
	let clock;
	let unsubWarp;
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
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

	function render() {
		rafId = requestAnimationFrame(render);
		const dt = Math.min(clock.getDelta(), 0.05); // clamp tab-switch jumps
		material.uniforms.uTime.value = clock.elapsedTime;
		const { speed, streakLen } = warp.update(); // wall-clocked inside warp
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
	});

	onDestroy(() => {
		if (!browser) return;
		unsubWarp?.();
		cancelAnimationFrame(rafId);
		if (resizeRaf) cancelAnimationFrame(resizeRaf);
		observer?.disconnect();
		geometry?.dispose();
		material?.dispose();
		warp?.dispose();
		renderer?.dispose();
	});

	const mousePan = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.25, precision: 0.00001 });

	function panToPointer(event) {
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

<svelte:window on:mousemove={panToPointer} />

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
