import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let activeHero: HTMLElement | null = null;
let cleanupActiveHero: (() => void) | null = null;
let listenersRegistered = false;

const motionIsReduced = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
	document.documentElement.classList.contains("reduce-motion-active");

function cleanup() {
	cleanupActiveHero?.();
	cleanupActiveHero = null;
	activeHero = null;
}

function initialize() {
	const hero = document.querySelector<HTMLElement>("[data-work-hero]");
	if (motionIsReduced()) {
		cleanup();
		return;
	}
	if (hero === activeHero) return;
	cleanup();
	if (!hero) return;

	const artwork = hero.querySelector<HTMLElement>(".hero-artwork");
	const content = hero.querySelector<HTMLElement>("[data-hero-content]");
	if (!artwork || !content) return;

	activeHero = hero;
	hero.dataset.workHeroActive = "true";
	const tweens: gsap.core.Animation[] = [];
	// Start from a known visible state before attaching the scrubbed scroll tween.
	gsap.set(content, { opacity: 1, y: 0, yPercent: 0, scale: 1 });
	const mouseX = gsap.quickTo(artwork, "x", { duration: 1, ease: "power3.out" });
	const mouseY = gsap.quickTo(artwork, "y", { duration: 1, ease: "power3.out" });
	const handlePointerMove = (event: PointerEvent) => {
		if (event.pointerType === "touch") return;
		const bounds = hero.getBoundingClientRect();
		const x = (event.clientX - bounds.left) / bounds.width - 0.5;
		const y = (event.clientY - bounds.top) / bounds.height - 0.5;
		mouseX(gsap.utils.clamp(-20, 20, x * 40));
		mouseY(gsap.utils.clamp(-12, 12, y * 24));
	};
	const handlePointerLeave = () => {
		mouseX(0);
		mouseY(0);
	};

	hero.addEventListener("pointermove", handlePointerMove);
	hero.addEventListener("pointerleave", handlePointerLeave);

	const context = gsap.context(() => {
		// ScrollTrigger controls only the copy. Pointer input above only moves the artwork.
		tweens.push(gsap.to(content, {
			yPercent: -100,
			opacity: 0,
			ease: "none",
			scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
		}));

		const ambientKind = hero.dataset.ambient;
		if (ambientKind === "birds") {
			hero.querySelectorAll<HTMLElement>(".hero-bird").forEach((bird, index) => {
				tweens.push(gsap.fromTo(bird, { x: -30, opacity: 0 }, {
					x: () => hero.clientWidth + 40,
					opacity: 0.68,
					duration: 30 + index * 5,
					delay: index * 3.5,
					repeat: -1,
					repeatRefresh: true,
					ease: "none",
				}));
			});
		} else if (ambientKind === "embers") {
			hero.querySelectorAll<HTMLElement>(".hero-ember").forEach((ember, index) => {
				tweens.push(gsap.fromTo(ember, { y: 0, x: 0, opacity: 0, scale: 0.65 }, {
					y: () => -hero.clientHeight * 0.62,
					x: () => gsap.utils.random(-60, 60),
					opacity: () => gsap.utils.random(0.18, 0.55),
					scale: () => gsap.utils.random(0.7, 1.35),
					duration: () => gsap.utils.random(9, 17),
					delay: index * 1.15,
					repeat: -1,
					repeatRefresh: true,
					ease: "sine.inOut",
				}));
			});
		} else if (ambientKind === "petals") {
			hero.querySelectorAll<HTMLElement>(".hero-petal-drift").forEach((drift, index) => {
				const petal = drift.querySelector<HTMLElement>(".hero-petal");
				tweens.push(gsap.fromTo(drift, { y: -50, opacity: 0 }, {
					y: () => hero.clientHeight + 70,
					opacity: 0.82,
					duration: () => gsap.utils.random(13, 21),
					delay: index * 1.4,
					repeat: -1,
					repeatRefresh: true,
					ease: "none",
				}));
				if (petal) tweens.push(gsap.to(petal, {
					x: 12,
					rotation: 26,
					duration: 2.8,
					yoyo: true,
					repeat: -1,
					ease: "sine.inOut",
				}));
			});
		}
	}, hero);
	requestAnimationFrame(() => {
		if (activeHero === hero) ScrollTrigger.refresh();
	});

	const refreshHero = () => {
		if (activeHero !== hero) return;
		ScrollTrigger.refresh();
		ScrollTrigger.update();
	};
	const visibilityHandler = () => {
		if (!document.hidden) refreshHero();
	};
	const pageShowHandler = () => refreshHero();
	const loadHandler = () => refreshHero();
	document.addEventListener("visibilitychange", visibilityHandler);
	window.addEventListener("pageshow", pageShowHandler);
	window.addEventListener("load", loadHandler, { once: true });

	cleanupActiveHero = () => {
		document.removeEventListener("visibilitychange", visibilityHandler);
		window.removeEventListener("pageshow", pageShowHandler);
		window.removeEventListener("load", loadHandler);
		hero.removeEventListener("pointermove", handlePointerMove);
		hero.removeEventListener("pointerleave", handlePointerLeave);
		mouseX.tween.kill();
		mouseY.tween.kill();
		context.revert();
		gsap.set(artwork, { clearProps: "transform" });
		delete hero.dataset.workHeroActive;
	};
}

export function initWorkHeroAnimations() {
	if (!listenersRegistered) {
		listenersRegistered = true;
		document.addEventListener("astro:page-load", initialize);
		document.addEventListener("astro:before-swap", cleanup);
		window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", initialize);
		new MutationObserver(initialize).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
	else initialize();
}
