import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, Plus, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Input, Textarea } from '../ui/Input';
import type { ProjectSpecification, WebsiteCategory } from '../../types/buildex';

interface StepUnderstandProps {
  spec: ProjectSpecification;
  providerUsed?: string;
  onChange: (next: ProjectSpecification) => void;
  onBack: () => void;
  onNext: () => void;
}

export const StepUnderstand: React.FC<StepUnderstandProps> = ({
  spec,
  providerUsed,
  onChange,
  onBack,
  onNext
}) => {
  const [newFeature, setNewFeature] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newPage, setNewPage] = useState('');

  const update = (patch: Partial<ProjectSpecification>) => onChange({ ...spec, ...patch });

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge tone="lavender">
              <Sparkles className="w-3 h-3" />
              Requirement Understanding
            </Badge>
            {providerUsed && <Badge tone="neutral">{providerUsed}</Badge>}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
            Review AI Understanding
          </h2>
          <p className="text-xs sm:text-sm text-[#657087] mt-0.5">
            Verify or edit how BUILDEX interpreted your request before customizing design and generating code.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Edit Idea
          </Button>
          <Button variant="primary" onClick={onNext} rightIcon={<ArrowRight className="w-4 h-4" />}>
            Review Page Plan
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Core Identity & Audience */}
        <Card className="space-y-4">
          <h3 className="text-sm font-bold text-[#182238]">Purpose &amp; Audience</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Website Name"
              value={spec.websiteName}
              onChange={(e) => update({ websiteName: e.target.value })}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#182238]">Category</label>
              <select
                value={spec.category}
                onChange={(e) => update({ category: e.target.value as WebsiteCategory })}
                className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#182238]"
              >
                {(['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Restaurant', 'Business', 'Blog', 'Social', 'Custom'] as WebsiteCategory[]).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <Textarea
            label="Website Purpose"
            rows={2}
            value={spec.purpose}
            onChange={(e) => update({ purpose: e.target.value })}
          />

          <Input
            label="Target Audience"
            value={spec.targetAudience}
            onChange={(e) => update({ targetAudience: e.target.value })}
          />

          {/* User Roles */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#182238]">User Roles</label>
            <div className="flex flex-wrap gap-1.5">
              {spec.userRoles.map(role => (
                <span key={role} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1EFFA] text-[#5B4BC4] text-xs font-semibold">
                  {role}
                  <button
                    type="button"
                    onClick={() => update({ userRoles: spec.userRoles.filter(r => r !== role) })}
                    className="hover:text-[#D85C67]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add user role..."
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newRole.trim()) {
                    e.preventDefault();
                    update({ userRoles: [...spec.userRoles, newRole.trim()] });
                    setNewRole('');
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!newRole.trim()) return;
                  update({ userRoles: [...spec.userRoles, newRole.trim()] });
                  setNewRole('');
                }}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>

        {/* Features & Architecture Requirements */}
        <Card className="space-y-4">
          <h3 className="text-sm font-bold text-[#182238]">Features &amp; Architecture Needs</h3>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#182238]">Main Features</label>
            <div className="flex flex-wrap gap-1.5">
              {spec.mainFeatures.map(feat => (
                <span key={feat} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] text-xs font-medium text-[#182238]">
                  {feat}
                  <button
                    type="button"
                    onClick={() => update({ mainFeatures: spec.mainFeatures.filter(f => f !== feat) })}
                    className="text-[#657087] hover:text-[#D85C67]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add requested feature..."
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newFeature.trim()) {
                    e.preventDefault();
                    update({ mainFeatures: [...spec.mainFeatures, newFeature.trim()] });
                    setNewFeature('');
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!newFeature.trim()) return;
                  update({ mainFeatures: [...spec.mainFeatures, newFeature.trim()] });
                  setNewFeature('');
                }}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#182238]">Expected Pages ({spec.expectedPages.length})</label>
            <div className="flex flex-wrap gap-1.5">
              {spec.expectedPages.map(pg => (
                <span key={pg} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#EEF3FC] border border-[#DCE7FA] text-xs font-medium text-[#182238]">
                  {pg}
                  <button
                    type="button"
                    onClick={() => update({ expectedPages: spec.expectedPages.filter(p => p !== pg) })}
                    className="text-[#657087] hover:text-[#D85C67]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add expected page..."
                value={newPage}
                onChange={(e) => setNewPage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newPage.trim()) {
                    e.preventDefault();
                    update({ expectedPages: [...spec.expectedPages, newPage.trim()] });
                    setNewPage('');
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!newPage.trim()) return;
                  update({ expectedPages: [...spec.expectedPages, newPage.trim()] });
                  setNewPage('');
                }}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Input
            label="Design Direction"
            value={spec.designDirection}
            onChange={(e) => update({ designDirection: e.target.value })}
          />

          <Input
            label="Navigation Structure"
            value={spec.navigationStructure}
            onChange={(e) => update({ navigationStructure: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Backend Requirements"
              value={spec.backendRequirements}
              onChange={(e) => update({ backendRequirements: e.target.value })}
            />
            <Input
              label="Database Requirements"
              value={spec.databaseRequirements}
              onChange={(e) => update({ databaseRequirements: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Authentication Requirements"
              value={spec.authenticationRequirements}
              onChange={(e) => update({ authenticationRequirements: e.target.value })}
            />
            <Input
              label="Technical Preferences"
              value={spec.technicalPreferences}
              onChange={(e) => update({ technicalPreferences: e.target.value })}
            />
          </div>
        </Card>
      </div>
    </div>
  );
};
