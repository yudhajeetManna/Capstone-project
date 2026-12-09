import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * useGsapReveal — scroll-triggered fade + slide-up animation.
 * Professional, subtle — appropriate for a government service portal.
 */
export function useGsapReveal(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: options.duration || 0.5,
          ease: options.ease || 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: options.start || 'top 96%',
            once: true,
          },
        }
      );
    }, el);

    const timer = setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return ref;
}

/**
 * useGsapRevealLeft — reveal from left (for content blocks).
 */
export function useGsapRevealLeft(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: -24 },
        {
          opacity: 1,
          x: 0,
          duration: 0.55,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
          ...options,
        }
      );
    }, el);

    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return ref;
}

/**
 * useGsapRevealRight — reveal from right (for illustration / sidebar content).
 */
export function useGsapRevealRight(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: 24 },
        {
          opacity: 1,
          x: 0,
          duration: 0.55,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
          ...options,
        }
      );
    }, el);

    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return ref;
}

/**
 * useGsapStagger — stagger-reveals children of the returned ref element.
 * Usage: const ref = useGsapStagger('.child-selector');
 */
export function useGsapStagger(childSelector = '*', staggerSeconds = 0.08, options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const normalizedSelector = childSelector.trim().startsWith('>')
        ? `:scope ${childSelector.trim()}`
        : childSelector;
      const targets = el.querySelectorAll(normalizedSelector);
      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          ease: 'power2.out',
          stagger: staggerSeconds,
          scrollTrigger: {
            trigger: el,
            start: 'top 96%',
            once: true,
          },
          ...options,
        }
      );
    }, el);

    const timer = setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return ref;
}

/**
 * useGsapCounter — animates a numeric value from 0 to target.
 * Suitable for dashboard stat cards.
 */
export function useGsapCounter(target, duration = 1.4) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const numericTarget = parseFloat(String(target).replace(/[^0-9.]/g, ''));
    if (isNaN(numericTarget)) return;

    const suffix = String(target).replace(/[0-9.,\s]/g, '');
    const obj = { val: 0 };

    const ctx = gsap.context(() => {
      gsap.to(obj, {
        val: numericTarget,
        duration,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 95%',
          once: true,
        },
        onUpdate: () => {
          if (el) {
            el.textContent = Math.round(obj.val).toLocaleString('en-IN') + suffix;
          }
        },
      });
    }, el);

    const timer = setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, [target, duration]);

  return ref;
}

/**
 * useGsapHeroEntry — special intro animation for the hero section.
 * Cascades headline -> description -> CTAs -> trust indicators.
 */
export function useGsapHeroEntry(childSelectors = ['.hero-title', '.hero-desc', '.hero-ctas']) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.08 });

      childSelectors.forEach((sel, i) => {
        const target = el.querySelector(sel);
        if (!target) return;
        tl.fromTo(
          target,
          { opacity: 0, y: i === 0 ? 22 : 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power2.out',
          },
          i === 0 ? 0 : '-=0.3'
        );
      });
    }, el);

    return () => ctx.revert();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return ref;
}
