import { describe, expect, it } from 'vitest';
import {
  generateCategoryPagePlan,
  regeneratePagePlanSafely,
  syncPagePlanToCustomization,
  validatePagePlanConsistency
} from '../shared/page-planner';
import { buildSiteRuntimeData } from '../shared/site-runtime';
import { buildUniversalRouteRegistry } from '../shared/route-registry';
import { generateBuildexAiPrompt } from '../shared/prompt-generator';
import { inferCategoryFromSignals } from '../shared/reference-classifier';
import { RequirementValidatorService } from '../server/services/requirement-validator.service';
import { getRecommendedCustomization, normalizeCustomization } from '../src/styles/tokens';
import type { ProjectSpecification, WebsiteCategory } from '../src/types/buildex';

function makeSpec(category: WebsiteCategory, websiteName: string, purpose: string, expectedPages: string[] = []): ProjectSpecification {
  return {
    websiteName,
    category,
    purpose,
    targetAudience: 'General users',
    userRoles: ['Visitor', 'Member'],
    mainFeatures: [],
    expectedPages,
    designDirection: 'Clean modern design',
    uiComponents: [],
    navigationStructure: 'Top navigation bar',
    interactions: [],
    backendRequirements: 'REST API',
    databaseRequirements: 'PostgreSQL',
    authenticationRequirements: 'Optional',
    technicalPreferences: 'React + TypeScript',
    clarifications: []
  };
}

const FORBIDDEN_EDU_REGEX = /Enrolled Courses|Pending Assignments|Overall Progress|Data Structures & Algorithms|Database Management Systems|Course Progress|\bCS301\b/i;

describe('Phase 13 — Category Isolation & AI Page Plan Approval', () => {
  it('Test 1: E-commerce marketplace (QUICKCART) has zero Education content and strict isLms=false', () => {
    const spec = makeSpec(
      'Ecommerce',
      'QUICKCART',
      'An Amazon-inspired multi-category e-commerce marketplace with deals, cart, checkout, orders, and customer account.'
    );
    const plan = generateCategoryPagePlan(spec);
    expect(plan.approved).toBe(false);
    expect(plan.category).toBe('Ecommerce');

    const pageNames = plan.pages.map((p) => p.name);
    expect(pageNames).toContain('Home');
    expect(pageNames).toContain('All Products');
    expect(pageNames).toContain('Product Details');
    expect(pageNames).toContain('Shopping Cart');
    expect(pageNames).toContain('Checkout');
    expect(pageNames).toContain('My Orders');
    expect(pageNames).toContain('Customer Account');

    const planJson = JSON.stringify(plan);
    expect(FORBIDDEN_EDU_REGEX.test(planJson)).toBe(false);
    expect(planJson).toContain('ProductCard');
    expect(planJson).toContain('ShoppingCart');
    expect(planJson).toContain('CheckoutForm');
    expect(planJson).toContain('OrderCard');

    const approved = { ...plan, approved: true, approvedAt: new Date().toISOString() };
    const cust = syncPagePlanToCustomization(approved, normalizeCustomization(getRecommendedCustomization('Ecommerce', spec), spec));
    const runtime = buildSiteRuntimeData(spec, cust, approved);
    expect(runtime.siteMeta.isLms).toBe(false);
    expect(FORBIDDEN_EDU_REGEX.test(JSON.stringify(runtime.catalogItems))).toBe(false);
    expect(runtime.routes.find((r) => r.slug === '/product-details')?.plannedSections?.length).toBeGreaterThan(0);

    // Even if a stray LMS route is injected into customization.pages, isLms MUST remain false for Ecommerce!
    const poisonedCust = {
      ...cust,
      pages: [
        ...cust.pages,
        { id: 'bad', slug: '/student-dashboard', name: 'Student Dashboard', purpose: 'Leak', enabled: true, category: 'Education and LMS Pages' as const }
      ]
    };
    const poisonedRuntime = buildSiteRuntimeData(spec, poisonedCust, approved);
    expect(poisonedRuntime.siteMeta.isLms).toBe(false);
    const poisonedRegistry = buildUniversalRouteRegistry(spec, poisonedCust);
    expect(poisonedRegistry.routes.every((r) => r.component !== 'LmsWorkspace')).toBe(true);
  });

  it('Test 2: Education platform generates LMS pages and enables isLms=true', () => {
    const spec = makeSpec('Education', 'Campus LMS', 'Online courses, lessons, assignments, quizzes, and student learning progress.');
    const plan = generateCategoryPagePlan(spec);
    const names = plan.pages.map((p) => p.name);
    expect(names).toContain('Student Dashboard');
    expect(names).toContain('My Courses');
    expect(names).toContain('Assignments');
    expect(names).toContain('Assessments');
    expect(names).toContain('Learning Progress');
    const cust = syncPagePlanToCustomization({ ...plan, approved: true }, normalizeCustomization(getRecommendedCustomization('Education', spec), spec));
    expect(buildSiteRuntimeData(spec, cust, plan).siteMeta.isLms).toBe(true);
  });

  it('Test 3: SaaS platform generates pricing, dashboard, billing, and account settings', () => {
    const spec = makeSpec('SaaS', 'MetricsFlow', 'B2B analytics SaaS with subscription pricing and team dashboards.');
    const plan = generateCategoryPagePlan(spec);
    const names = plan.pages.map((p) => p.name);
    expect(names).toContain('Pricing');
    expect(names).toContain('Dashboard');
    expect(names).toContain('Subscription & Billing');
    expect(names).toContain('Account Settings');
    const cust = syncPagePlanToCustomization({ ...plan, approved: true }, normalizeCustomization(getRecommendedCustomization('SaaS', spec), spec));
    expect(buildSiteRuntimeData(spec, cust, plan).siteMeta.isLms).toBe(false);
  });

  it('Test 4: Portfolio generates projects, skills & experience, about, and contact', () => {
    const spec = makeSpec('Portfolio', 'Maya Studio', 'Personal product design portfolio with case studies and contact inquiry.');
    const plan = generateCategoryPagePlan(spec);
    const names = plan.pages.map((p) => p.name);
    expect(names).toContain('Projects');
    expect(names).toContain('Skills & Experience');
    expect(names).toContain('About');
    expect(names).toContain('Contact');
  });

  it('Test 5: Restaurant generates menu, reservations, cart, and order tracking', () => {
    const detected = inferCategoryFromSignals({
      userDescription: 'Modern Italian restaurant with digital menu, table reservations, food categories, cart ordering, and order tracking.'
    });
    expect(detected.category).toBe('Restaurant');
    const spec = makeSpec('Restaurant', 'Casa Verde', 'Artisan restaurant with menu, reservations, and food delivery.');
    const plan = generateCategoryPagePlan(spec);
    const names = plan.pages.map((p) => p.name);
    expect(names).toContain('Menu');
    expect(names).toContain('Reservations');
    expect(names).toContain('Cart & Food Order');
    expect(names).toContain('Order Tracking');
    const cust = syncPagePlanToCustomization({ ...plan, approved: true }, normalizeCustomization(getRecommendedCustomization('Restaurant', spec), spec));
    const runtime = buildSiteRuntimeData(spec, cust, plan);
    expect(runtime.siteMeta.isLms).toBe(false);
    expect(runtime.catalogItems.some((it) => it.category === 'Mains' || it.category === 'Starters')).toBe(true);
  });

  it('Test 6: Reference URLs match category & page plan consistently', () => {
    const targets: Array<{ url: string; expectCat: WebsiteCategory }> = [
      { url: 'https://www.amazon.com', expectCat: 'Ecommerce' },
      { url: 'https://www.youtube.com', expectCat: 'Social' },
      { url: 'https://www.coursera.org', expectCat: 'Education' },
      { url: 'https://www.airbnb.com', expectCat: 'Ecommerce' },
      { url: 'https://www.behance.net/sample', expectCat: 'Portfolio' },
      { url: 'https://www.zomato.com', expectCat: 'Restaurant' }
    ];
    for (const t of targets) {
      const res = inferCategoryFromSignals({ url: t.url });
      expect(res.category).toBe(t.expectCat);
      const plan = generateCategoryPagePlan(makeSpec(res.category, res.categoryLabel, res.businessType));
      expect(plan.category).toBe(t.expectCat);
      expect(validatePagePlanConsistency(plan, makeSpec(res.category, res.categoryLabel, res.businessType)).valid).toBe(true);
    }
  });

  it('Test 7: Page Plan Approval lifecycle preserves manual edits, design tokens, blocks unapproved generation & leaks into prompt', () => {
    const spec = makeSpec('Ecommerce', 'NovaMart', 'Multi-category online marketplace.');
    const draft = generateCategoryPagePlan(spec);
    expect(draft.approved).toBe(false);

    const validator = RequirementValidatorService.getInstance();
    const baseCust = normalizeCustomization(getRecommendedCustomization('Ecommerce', spec), spec);
    const unapprovedCheck = validator.validateBeforeGeneration(spec, baseCust, undefined, draft);
    expect(unapprovedCheck.passed).toBe(false);
    expect(unapprovedCheck.unrelatedLeakage.some((m) => m.includes('explicitly approved'))).toBe(true);

    // Edit name, add section, add custom page, reorder pages
    const customPage = {
      id: 'pp_faq_custom',
      slug: '/faq',
      name: 'Customer FAQ',
      purpose: 'Answer delivery & return questions.',
      description: 'Searchable FAQ accordion.',
      isCustom: true,
      manuallyEdited: true,
      interactions: ['Toggle accordion'],
      sections: [{ id: 's_faq', name: 'Top Questions', type: 'faq' as const, components: ['FaqAccordion'] }]
    };
    const edited = {
      ...draft,
      pages: [
        draft.pages[0],
        { ...draft.pages[1], name: 'Browse Catalog', manuallyEdited: true },
        ...draft.pages.slice(2),
        customPage
      ]
    };

    // Regenerate preserving manual edits
    const regenerated = regeneratePagePlanSafely(edited, spec, undefined, true);
    expect(regenerated.pages.some((p) => p.name === 'Customer FAQ')).toBe(true);
    expect(regenerated.pages.some((p) => p.name === 'Browse Catalog')).toBe(true);
    expect(regenerated.version).toBe(2);

    // Approving preserves existing typography & colour customizations
    const customized = {
      ...baseCust,
      typography: { ...baseCust.typography, headingFont: 'Playfair Display' },
      colours: { ...baseCust.colours, primary: '#1E40AF' }
    };
    const approved = { ...regenerated, approved: true, approvedAt: new Date().toISOString() };
    const synced = syncPagePlanToCustomization(approved, customized);
    expect(synced.typography.headingFont).toBe('Playfair Display');
    expect(synced.colours.primary).toBe('#1E40AF');
    expect(synced.pages.some((p) => p.name === 'Customer FAQ')).toBe(true);

    // Prompt contains Approved Page Plan
    const prompt = generateBuildexAiPrompt({
      sourceType: 'description',
      rawDescription: spec.purpose,
      specification: spec,
      customization: synced,
      pagePlan: approved
    });
    expect(prompt).toContain('## Approved Page Plan & Architecture');
    expect(prompt).toContain('Customer FAQ');

    // Cross-category leakage inside page plan is blocked
    const leakedPlan = {
      ...approved,
      pages: [
        ...approved.pages,
        {
          id: 'bad_leak',
          slug: '/courses',
          name: 'Enrolled Courses',
          purpose: 'CS301 Data Structures & Algorithms',
          description: 'Pending Assignments & Overall Progress',
          interactions: [],
          sections: [{ id: 'bs1', name: 'Gradebook', type: 'courses' as const, components: ['CourseCard', 'AssignmentCard'] }]
        }
      ]
    };
    expect(validatePagePlanConsistency(leakedPlan, spec).valid).toBe(false);
    const leakedCheck = validator.validateBeforeGeneration(spec, synced, undefined, leakedPlan);
    expect(leakedCheck.passed).toBe(false);
  });
});
