import React, { useEffect, useState } from 'react';
import type { SiteMetaConfig } from './types';

interface SiteMotionLayerProps {
  siteMeta: SiteMetaConfig;
  observeKey: string;
}

export function SiteMotionLayer({ siteMeta, observeKey }: SiteMotionLayerProps) {
  const anim = siteMeta.animations || {};
  const intensity = anim.intensity || 'Subtle';
  const motionDisabled = intensity === 'None';
  const styleKey = siteMeta.styleKey;

  const [scrollProgress, setScrollProgress] = useState(0);

  // Scroll Progress Indicator & Sticky Header Scrolled Class (passive GPU listener, cleaned on unmount)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(ratio);

      const header = document.querySelector('#bx-site-root .bx-header');
      if (header) {
        if (window.scrollY > 14) header.classList.add('is-scrolled');
        else header.classList.remove('is-scrolled');
      }
    };

    const onScroll = () => {
      if (reduced || motionDisabled) {
        const header = document.querySelector('#bx-site-root .bx-header');
        if (header) header.classList.toggle('is-scrolled', window.scrollY > 14);
        return;
      }
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [motionDisabled, observeKey]);

  // Subtle GPU Mouse Parallax CSS variables (--bx-mx, --bx-my)
  useEffect(() => {
    if (typeof window === 'undefined' || motionDisabled) return;
    if (!anim.parallax && !anim.floatingElements && !anim.backgroundMotion && !anim.threeDEffects) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let latestX = 0;
    let latestY = 0;

    const applyParallax = () => {
      rafId = 0;
      const root = document.getElementById('bx-site-root');
      if (root) {
        root.style.setProperty('--bx-mx', `${latestX.toFixed(2)}px`);
        root.style.setProperty('--bx-my', `${latestY.toFixed(2)}px`);
      }
    };

    const onMove = (e: MouseEvent) => {
      latestX = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 18;
      latestY = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * 14;
      if (!rafId) rafId = window.requestAnimationFrame(applyParallax);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [motionDisabled, anim.parallax, anim.floatingElements, anim.backgroundMotion, anim.threeDEffects]);

  // Scroll-Triggered IntersectionObserver Reveal for .bx-scroll-item cards & sections
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const items = Array.from(document.querySelectorAll('#bx-site-root .bx-scroll-item')) as HTMLElement[];
    if (items.length === 0) return;

    if (
      motionDisabled ||
      anim.scrollReveals === false ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    items.forEach((el, idx) => {
      el.style.setProperty('--bx-stagger-delay', anim.staggered ? `${Math.min(idx, 6) * 60}ms` : '0ms');
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [observeKey, motionDisabled, anim.scrollReveals, anim.staggered]);

  if (motionDisabled) return null;

  const showFloatingGraphics =
    Boolean(anim.backgroundMotion) ||
    Boolean(anim.floatingElements) ||
    Boolean(anim.gradientAnimation) ||
    Boolean(anim.motionGraphics) ||
    Boolean(anim.particleEffects) ||
    styleKey === 'glassmorphism' ||
    styleKey === 'gradient-design' ||
    styleKey === 'creative' ||
    styleKey === 'dark-design';

  const isBrutalist = styleKey === 'brutalist';
  const isEditorialOrLuxury = styleKey === 'editorial' || styleKey === 'luxury';

  return (
    <>
      {/* Scroll Progress Indicator Bar */}
      {anim.scrollReveals !== false && (
        <div
          aria-hidden="true"
          className="bx-scroll-progress fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none origin-left"
          style={{
            transform: `scaleX(${scrollProgress})`,
            background: 'linear-gradient(90deg, var(--primary-color), var(--accent-color))'
          }}
        />
      )}

      {/* Floating Motion Graphics & Parallax Decorative Layer */}
      {showFloatingGraphics && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
          {!isBrutalist && !isEditorialOrLuxury && (
            <>
              <div
                className="absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-20 blur-3xl"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  transform: 'translate3d(var(--bx-mx, 0px), var(--bx-my, 0px), 0)',
                  animation: 'bxAmbientDrift 10s ease-in-out infinite'
                }}
              />
              <div
                className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full opacity-15 blur-3xl"
                style={{
                  backgroundColor: 'var(--primary-color)',
                  transform: 'translate3d(calc(var(--bx-mx, 0px) * -0.7), calc(var(--bx-my, 0px) * -0.7), 0)',
                  animation: 'bxAmbientDrift 13s ease-in-out infinite reverse'
                }}
              />
            </>
          )}

          {(anim.floatingElements || anim.motionGraphics || styleKey === 'creative' || styleKey === 'glassmorphism') && (
            <>
              <svg
                className="hidden md:block absolute top-28 right-[8%] w-20 h-20 opacity-25"
                viewBox="0 0 80 80"
                fill="none"
                style={{
                  color: 'var(--accent-color)',
                  animation: isBrutalist ? 'none' : 'bxFloatSlow 8s ease-in-out infinite'
                }}
              >
                {isBrutalist ? (
                  <rect x="6" y="6" width="68" height="68" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 4" />
                ) : (
                  <>
                    <circle cx="40" cy="40" r="34" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5" />
                    <circle cx="40" cy="40" r="18" stroke="var(--primary-color)" strokeWidth="1.5" />
                  </>
                )}
              </svg>

              <div
                className="hidden lg:block absolute bottom-24 right-[14%] w-14 h-14 opacity-20"
                style={{
                  border: `1.5px solid var(--primary-color)`,
                  borderRadius: isBrutalist ? '0px' : '14px',
                  transform: 'rotate(18deg) translate3d(var(--bx-mx, 0px), var(--bx-my, 0px), 0)',
                  animation: 'bxFloatReverse 9s ease-in-out infinite'
                }}
              />
            </>
          )}

          {isEditorialOrLuxury && (
            <div
              className="hidden lg:block absolute top-32 right-[6%] w-48 h-48 rounded-full opacity-[0.07]"
              style={{
                border: '1px solid var(--accent-color)',
                animation: 'bxOrbitSpin 28s linear infinite'
              }}
            />
          )}

          {anim.particleEffects && !isBrutalist && (
            <div className="hidden sm:block absolute inset-0 opacity-35">
              {[
                { top: '18%', left: '12%', size: 6, dur: '7s' },
                { top: '42%', left: '88%', size: 5, dur: '9s' },
                { top: '76%', left: '22%', size: 7, dur: '11s' },
                { top: '65%', left: '78%', size: 4, dur: '8s' }
              ].map((p, idx) => (
                <span
                  key={idx}
                  className="absolute rounded-full"
                  style={{
                    top: p.top,
                    left: p.left,
                    width: p.size,
                    height: p.size,
                    backgroundColor: 'var(--accent-color)',
                    animation: `bxFloatSlow ${p.dur} ease-in-out infinite`
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
