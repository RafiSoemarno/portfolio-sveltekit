// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the tier plumbing and hard-code the winning look
//
// Phase 3 adaptive tier. The default stack (tier1 + a2) is only demoted for
// devices that measurably stutter on carousel switches: two consecutive switch
// windows that each contain BOTH a frame worse than 50ms AND at least three
// frames over 33.4ms. Tier 2 swaps the two look-preserving middle grounds that
// still cost real GPU work for their heavy fallbacks (static gradient, flat
// buttons); tier 3 additionally drops the focused card's rest frost. Demotion
// is one-way (no auto-promotion) and persists in localStorage.
//
// The persisted tier is applied pre-paint by the inline script in src/app.html;
// this module only handles live detection after mount. It is a no-op when an
// explicit ?perf= is present: a manual selection always wins.

import { browser } from '$app/environment';
import { panPulse } from './starfieldStore';

const STORAGE_KEY = 'perfTier';
// Mirrors the badge's 700ms window in the src/app.html inline script. That
// script is plain inline JS and cannot import, so the two constants are kept
// in sync by hand.
const WINDOW_MS = 700;
const SEVERE_MS = 50;
const JANK_MS = 33.4;
const JANK_FRAMES = 3;
const BAD_WINDOWS = 2;
// The first two switches after a load can include cold raster work that is not
// representative: on a quiet box the first 4x window showed a 50ms frame and
// three frames over 33.4ms while the next eight were clean, and on a loaded box
// even 1x showed 50ms frames in the first two. They are discarded before the
// consecutive-window rule starts. Detection therefore needs four taps, not two;
// a genuinely broken device is still caught on the first two steady-state
// windows.
const WARMUP_WINDOWS = 2;

export type PerfTier = 2 | 3;

function readStoredTier(): PerfTier | null {
	if (!browser) return null;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw === '2' || raw === '3' ? (Number(raw) as PerfTier) : null;
	} catch {
		return null;
	}
}

function storeTier(tier: PerfTier) {
	try {
		localStorage.setItem(STORAGE_KEY, String(tier));
	} catch {
		// Private mode / storage disabled: the tier still applies for this load.
	}
}

// Apply the tier on top of the default stack. The superseded middle grounds
// are removed, not shadowed: app.css declares gentlebtn after nobtnblur and
// +layout.svelte declares rotgrad after staticgrad, so leaving both set would
// keep the expensive rule winning. Every tier arm is CSS-only, so this is safe
// to do live without re-reading flags in Svelte components.
export function applyTier(tier: PerfTier) {
	const root = document.documentElement;
	root.removeAttribute('data-perf-rotgrad');
	root.removeAttribute('data-perf-gentlebtn');
	root.setAttribute('data-perf-staticgrad', '');
	root.setAttribute('data-perf-nobtnblur', '');
	if (tier >= 3) root.setAttribute('data-perf-nofocusblur', '');
	root.setAttribute('data-perf-tier', String(tier));
}

/**
 * Watches every carousel pan window and demotes the default stack when a
 * device is clearly struggling. Returns a cleanup function (or undefined when
 * there is nothing to watch). Browser-only.
 */
export function startTierMonitor(): (() => void) | undefined {
	if (!browser) return;
	// Manual override wins: no auto demotion under an explicit ?perf=.
	if (new URLSearchParams(location.search).has('perf')) return;
	// Only the default stack is adaptive. This attribute is set pre-paint by
	// app.html; the guard keeps the monitor harmless if that ever changes.
	if (!document.documentElement.hasAttribute('data-perf-a2')) return;

	let current: PerfTier | 0 = readStoredTier() ?? 0;
	// Already at the deepest tier: nothing left to measure.
	if (current === 3) return;

	let win: { start: number; end: number; over: number; worst: number; frames: number } | null =
		null;
	let streak = 0;
	let measured = 0;
	let prev = 0;
	let raf = 0;
	let disposed = false;

	const cleanup = () => {
		if (disposed) return;
		disposed = true;
		cancelAnimationFrame(raf);
		unsubPan();
	};

	const demote = () => {
		const next = (current === 2 ? 3 : 2) as PerfTier;
		current = next;
		applyTier(next);
		storeTier(next);
		streak = 0;
		if (next === 3) cleanup();
	};

	// Every real pan opens a window: WorkCarousel calls signalPan() from go(),
	// so arrows, dots, keyboard moves and swipes all count. (The badge overlay
	// in app.html is arrow-only; this monitor is the broader instrument.)
	// The store replays its current value on subscribe; seed the tick so that
	// initial 0 is not read as a pan (the same pattern as Starfield.svelte).
	let lastPanTick = 0;
	const unsubPan = panPulse.subscribe((n) => {
		if (n === lastPanTick) return;
		lastPanTick = n;
		const now = performance.now();
		win = { start: now, end: now + WINDOW_MS, over: 0, worst: 0, frames: 0 };
	});

	// Same bucketing as the badge overlay: a delta is attributed to the frame
	// it started on, so the frame straddling the tap is excluded. A tap opens a
	// fresh 700ms window; the previous one is discarded.
	const loop = (now: number) => {
		if (disposed) return;
		if (prev && win && prev >= win.start && prev < win.end) {
			const dt = now - prev;
			win.frames += 1;
			if (dt > JANK_MS) win.over += 1;
			if (dt > win.worst) win.worst = dt;
		}
		if (win && now >= win.end) {
			const finished = win;
			win = null;
			// A window with no frames (background tab, immediate second tap) is
			// not evidence either way.
			if (finished.frames > 0) {
				if (measured < WARMUP_WINDOWS) {
					measured += 1;
					streak = 0;
				} else {
					// AND, not OR: the proposed OR rule demoted a capable device
					// in the 4× harness (one 50ms frame or three dropped frames
					// per window while still holding ~60fps). Requiring both
					// leaves the 1×/4×/8× runs clean and still catches the 12–16×
					// collapse, where the bad windows have both.
					const bad = finished.worst > SEVERE_MS && finished.over >= JANK_FRAMES;
					streak = bad ? streak + 1 : 0;
					if (bad && streak >= BAD_WINDOWS) demote();
				}
			}
		}
		prev = now;
		if (!disposed) raf = requestAnimationFrame(loop);
	};

	raf = requestAnimationFrame(loop);
	return cleanup;
}
