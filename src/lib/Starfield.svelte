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

	const STAR_COUNT = 2000;

	const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 1, 1000);

	function init() {
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		camera.position.z = 5;

		scene = new THREE.Scene();
		clock = new THREE.Clock();

		renderer = new THREE.WebGLRenderer({ antialias: false });
		renderer.setSize(window.innerWidth, window.innerHeight);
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

		material = createStarMaterial(window.innerHeight * 0.5 * renderer.getPixelRatio());
		points = new THREE.Points(geometry, material);
		scene.add(points);

		warp = createWarp(STAR_COUNT, colors);
		scene.add(warp.object3d);

		window.addEventListener('resize', onResize);
	}

	function onResize() {
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize(window.innerWidth, window.innerHeight);
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		material.uniforms.uScale.value = window.innerHeight * 0.5 * renderer.getPixelRatio();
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
		window.removeEventListener('resize', onResize);
		geometry?.dispose();
		material?.dispose();
		warp?.dispose();
		renderer?.dispose();
	});

	const mousePan = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.25, precision: 0.00001 });

	function panToPointer(event) {
		mousePan.set({
			x: -((event.clientX / window.innerWidth - 0.5) / 10),
			y: -((event.clientY / window.innerHeight - 0.5) / 10)
		});
	}

	$: if (camera) {
		camera.rotation.y = $mousePan.x;
		camera.rotation.x = $mousePan.y;
	}
</script>

<svelte:window on:mousemove={panToPointer} />

<div
	bind:this={container}
	class="fixed inset-0 opacity-80 pointer-events-none"
	style="z-index: 1;"
/>
