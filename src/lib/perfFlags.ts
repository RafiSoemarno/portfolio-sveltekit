// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
//
// Reads the <html data-perf-*> attributes set by the inline script in
// src/app.html from the ?perf= query. CSS arms use the attribute selectors
// directly; this helper exists only for the JS/TS arms (Starfield, card image
// source). Server-side there are no flags, so every arm reads false during SSR.

import { browser } from '$app/environment';

export type PerfFlag =
	| '30fps'
	| 'focusedblur'
	| 'smallimg'
	| 'nocover'
	| 'nobtnblur'
	| 'nofocusblur'
	| 'staticgrad'
	| 'snapring'
	| 'tightpark'
	| 'panpause'
	| 'softstars'
	| 'gentlebtn'
	| 'restblur'
	| 'rotgrad'
	| 'fadering'
	| 'a2';

export function perfFlagEnabled(flag: PerfFlag): boolean {
	if (!browser) return false;
	// hasAttribute, not dataset: a hyphen before a digit is not camel-cased,
	// so data-perf-30fps surfaces as dataset['perf-30fps'].
	return document.documentElement.hasAttribute(`data-perf-${flag}`);
}
