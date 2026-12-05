import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, Flip);
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: reduce)', () => {
    gsap.globalTimeline.timeScale(Infinity);
    gsap.defaults({ duration: 0 });
  });
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.defaults({ duration: 0.8, ease: 'power3.out' });
  });
}

export { gsap, ScrollTrigger, Flip };
