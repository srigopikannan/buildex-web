import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageTransition } from '../components/ui/MotionPrimitives';
import type { AppRoute } from '../components/layout/AppShell';

interface LegalPagesProps {
  page: 'privacy-policy' | 'terms' | 'cookie-policy';
  onNavigate: (route: AppRoute) => void;
}

const LEGAL_COPY: Record<LegalPagesProps['page'], { title: string; updated: string; sections: Array<{ h: string; p: string }> }> = {
  'privacy-policy': {
    title: 'BUILDEX Privacy Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        h: '1. Data Collection & Ownership',
        p: 'BUILDEX stores your account email, hashed password (scrypt with per-user salt), project descriptions, specifications, customization settings, and generated source code files strictly isolated to your user account.'
      },
      {
        h: '2. Reference Inspection & Secret Hygiene',
        p: 'Uploaded screenshots, archives, and reference URLs are processed solely to understand requirements for your workspace. API keys saved in Settings remain server-side and are never embedded into generated client source code or ZIP exports.'
      },
      {
        h: '3. Account Deletion & Portability',
        p: 'You can export any generated project as a ZIP archive or permanently delete your account and associated workspaces at any time from Settings.'
      }
    ]
  },
  terms: {
    title: 'BUILDEX Terms of Service',
    updated: 'Effective December 2026',
    sections: [
      {
        h: '1. Authorized Use',
        p: 'You may use BUILDEX to design, generate, customize, and export websites and applications. You must only analyze reference URLs or connect GitHub repositories that you are authorized to inspect.'
      },
      {
        h: '2. Generated Source Code',
        p: 'Source code generated inside your BUILDEX workspace belongs to you. Before deploying to production environments, verify environment variables, database credentials, and compliance requirements.'
      },
      {
        h: '3. Safety Boundaries',
        p: 'BUILDEX does not bypass authentication walls, paywalls, or anti-bot checks, and executes sandbox terminal commands under restricted permissions.'
      }
    ]
  },
  'cookie-policy': {
    title: 'BUILDEX Cookie Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        h: '1. Strictly Necessary Session Cookies',
        p: 'BUILDEX uses an HTTP-only, SameSite=Lax cookie (buildex_session) strictly for authenticating your signed-in workspace session and preventing unauthorized cross-site access.'
      },
      {
        h: '2. Local Preferences',
        p: 'UI preferences such as sidebar collapse state, active workspace selection, and reduced-motion preference are stored locally in browser storage and database settings.'
      }
    ]
  }
};

export const LegalPages: React.FC<LegalPagesProps> = ({ page, onNavigate }) => {
  const doc = LEGAL_COPY[page];
  return (
    <PageTransition className="p-6 sm:p-10 max-w-3xl mx-auto w-full space-y-6">
      <Button variant="ghost" size="sm" onClick={() => onNavigate('home')} leftIcon={<ArrowLeft className="w-4 h-4" />}>
        Back to BUILDEX
      </Button>

      <Card padding="lg" className="space-y-6">
        <div className="space-y-1.5 border-b border-[#E8E7ED] pb-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B7CF6]">
            <Shield className="w-3.5 h-3.5" />
            <span>Legal &amp; Compliance</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#182238]">{doc.title}</h1>
          <p className="text-xs text-[#657087]">{doc.updated}</p>
        </div>

        <div className="space-y-5">
          {doc.sections.map(sec => (
            <section key={sec.h} className="space-y-1.5">
              <h2 className="text-base font-bold text-[#182238]">{sec.h}</h2>
              <p className="text-xs sm:text-sm text-[#657087] leading-relaxed">{sec.p}</p>
            </section>
          ))}
        </div>
      </Card>
    </PageTransition>
  );
};
