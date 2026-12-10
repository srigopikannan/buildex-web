import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildDesignSystemCss } from '../../shared/design-systems';
import { buildSiteRuntimeData } from '../../shared/site-runtime';
import { SiteApp } from '../site-kit/SiteApp';
import {
  ensureGoogleFontsLoaded,
  getRecommendedCustomization,
  normalizeCustomization
} from '../styles/tokens';
import type { BuildexCustomization, ProjectSpecification } from '../types/buildex';

const DEFAULT_SPEC: ProjectSpecification = {
  websiteName: 'BUILDEX Preview Studio',
  category: 'Custom',
  purpose: 'Interactive real-time website preview reflecting every typography, colour, layout, UX, and motion setting.',
  targetAudience: 'Modern web visitors',
  userRoles: ['Visitor', 'Member'],
  mainFeatures: ['Responsive Design', 'Interactive Filtering', 'Contact Submission'],
  expectedPages: ['Home', 'About Us', 'Contact Us'],
  designDirection: 'Warm modern editorial',
  uiComponents: ['Header', 'Hero', 'Cards', 'Footer'],
  navigationStructure: 'Top navigation bar',
  interactions: ['Search', 'Filters', 'Forms'],
  backendRequirements: 'REST API',
  databaseRequirements: 'SQLite',
  authenticationRequirements: 'Optional',
  technicalPreferences: 'React + TypeScript',
  clarifications: []
};

export const PreviewFramePage: React.FC = () => {
  const [spec, setSpec] = useState<ProjectSpecification>(DEFAULT_SPEC);
  const [customization, setCustomization] = useState<BuildexCustomization>(() =>
    getRecommendedCustomization('Custom')
  );
  const [replayKey, setReplayKey] = useState(0);
  const [resetSeed, setResetSeed] = useState(0);

  const lastAnimSignatureRef = useRef<string>('');
  const lastReplayTickRef = useRef<number>(0);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'BUILDEX_PREVIEW_SYNC' && data.payload) {
        const { spec: nextSpec, customization: nextCust, replayTick } = data.payload;
        if (nextSpec) {
          setSpec(nextSpec);
        }
        if (nextCust) {
          const normalized = normalizeCustomization(nextCust, nextSpec || spec);
          setCustomization(normalized);

          const animSig = JSON.stringify(normalized.animations);
          if (typeof replayTick === 'number' && replayTick !== lastReplayTickRef.current) {
            lastReplayTickRef.current = replayTick;
            setReplayKey((k) => k + 1);
          } else if (lastAnimSignatureRef.current && lastAnimSignatureRef.current !== animSig) {
            setReplayKey((k) => k + 1);
          }
          lastAnimSignatureRef.current = animSig;
        }
      } else if (data.type === 'BUILDEX_PREVIEW_RESET') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setResetSeed((s) => s + 1);
        setReplayKey((k) => k + 1);
      }
    };

    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'BUILDEX_PREVIEW_READY' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Dynamically load Google Fonts into iframe head cleanly
  useEffect(() => {
    const tp = customization.typography;
    ensureGoogleFontsLoaded([
      tp.headingFont,
      tp.subheadingFont,
      tp.bodyFont,
      tp.navFont,
      tp.buttonFont,
      tp.labelFont,
      tp.captionFont
    ]);
  }, [customization.typography]);

  const designCss = useMemo(() => buildDesignSystemCss(customization), [customization]);
  const runtime = useMemo(
    () => buildSiteRuntimeData(spec, customization),
    [spec, customization]
  );

  return (
    <>
      <style id="bx-tokens-css" dangerouslySetInnerHTML={{ __html: designCss }} />
      <SiteApp key={resetSeed} runtime={runtime} mode="preview" replayKey={replayKey} />
    </>
  );
};
