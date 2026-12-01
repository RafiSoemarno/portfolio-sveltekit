import { writable } from 'svelte/store';

/** Increments each time a warp is requested; Starfield subscribes to this. */
export const warpTick = writable(0);

export function triggerWarp() {
	warpTick.update((n) => n + 1);
}

// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
/** Increments on every carousel pan; Starfield timestamps the change. */
export const panPulse = writable(0);

export function signalPan() {
	panPulse.update((n) => n + 1);
}

// Settle window shared by the two pan consumers: Starfield's panpause gate and
// WorkCarousel's .is-panning timer. Covers the 420ms pan plus settle slack;
// they must agree or the frost and the frozen starfield would disagree about
// when the pan ended.
export const PAN_SETTLE_MS = 480;
