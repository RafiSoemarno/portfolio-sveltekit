import * as THREE from 'three';

const vertexShader = /* glsl */ `
	attribute float size;
	attribute float seed;
	uniform float uTime;
	uniform float uScale;
	varying vec3 vColor;
	varying float vTwinkle;
	varying float vFade;
	void main() {
		// Slow warm↔cool hue drift: ±25% max tint, 30–60s period per star
		float hue = sin(uTime * (0.1 + seed * 0.2) + seed * 6.2831853);
		vec3 tint = hue > 0.0 ? vec3(1.0, 0.85, 0.8) : vec3(0.85, 0.9, 1.0);
		vColor = clamp(color * mix(vec3(1.0), tint, abs(hue) * 0.25), 0.0, 1.0);
		// Subtle brightness pulse: 0.925–1.0, per-star speed & phase from seed
		vTwinkle = 0.925 + 0.075 * sin(uTime * (0.5 + seed * 1.5) + seed * 6.2831853);
		vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
		// Fade out near far wrap boundary (z = −1000) to hide pop-in
		float dist = -mvPosition.z;
		vFade = 1.0 - smoothstep(800.0, 1000.0, dist);
		gl_PointSize = size * (uScale / dist);
		gl_Position = projectionMatrix * mvPosition;
	}
`;

const fragmentShader = /* glsl */ `
	varying vec3 vColor;
	varying float vTwinkle;
	varying float vFade;
	void main() {
		float d = length(gl_PointCoord - vec2(0.5));
		// Solid core + soft halo (inverted ramps kept spec-valid)
		float core = 1.0 - smoothstep(0.15, 0.35, d);
		float halo = (1.0 - smoothstep(0.1, 0.5, d)) * 0.6;
		float alpha = max(core, halo);
		gl_FragColor = vec4(vColor * vTwinkle, alpha * vFade);
	}
`;

export function createStarMaterial(uScale: number): THREE.ShaderMaterial {
	return new THREE.ShaderMaterial({
		uniforms: {
			uTime: { value: 0 },
			uScale: { value: uScale }
		},
		vertexShader,
		fragmentShader,
		vertexColors: true,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending
	});
}
