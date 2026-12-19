import {
  getContrastRatio,
  getRecommendedCustomization,
  validateTechCompatibility
} from '../../src/styles/tokens.js';
import type {
  BuildexCustomization,
  ProjectSpecification,
  TechStackConfig,
  WebsiteCategory
} from '../../src/types/buildex.js';
import { MainOrchestrator } from './orchestrator.service.js';

export interface ArchitecturePlan {
  projectName: string;
  category: WebsiteCategory;
  frontendFramework: TechStackConfig['frontend'];
  language: TechStackConfig['language'];
  backendRuntime: TechStackConfig['backend'];
  databaseEngine: TechStackConfig['database'];
  authStrategy: TechStackConfig['auth'];
  routes: Array<{ slug: string; name: string; componentName: string }>;
  apiEndpoints: Array<{ method: string; path: string; purpose: string }>;
  databaseTables: Array<{ name: string; columns: Array<{ name: string; type: string; notes: string }> }>;
  compatibilityIssues: ReturnType<typeof validateTechCompatibility>;
  contrastReport: Array<{ pair: string; ratio: number | null; passesAA: boolean }>;
}

export class DesignIntelligenceService {
  private static instance: DesignIntelligenceService;
  private orchestrator = MainOrchestrator.getInstance();

  private constructor() {}

  public static getInstance(): DesignIntelligenceService {
    if (!DesignIntelligenceService.instance) {
      DesignIntelligenceService.instance = new DesignIntelligenceService();
    }
    return DesignIntelligenceService.instance;
  }

  public recommendCustomization(spec: ProjectSpecification, existingColors?: string[]): BuildexCustomization {
    const rec = getRecommendedCustomization(spec.category, spec);

    // Honor explicit reference colors if discovered during reference analysis
    if (existingColors && existingColors.length >= 2) {
      const darkCandidates = existingColors.filter(c => {
        const ratioOnWhite = getContrastRatio(c, '#FFFFFF') || 1;
        return ratioOnWhite >= 4.5;
      });
      if (darkCandidates[0]) {
        rec.colours.primary = darkCandidates[0];
        rec.colours.buttonBg = darkCandidates[0];
      }
      if (darkCandidates[1]) {
        rec.colours.accent = darkCandidates[1];
      }
    }

    // Honor authentication requirement if explicitly identified
    if (/auth|login|sign-in|session|account/i.test(spec.authenticationRequirements)) {
      rec.techStack.auth = 'Email/password';
      rec.ux.authFlows = true;
    }

    return rec;
  }

  public planArchitecture(
    projectId: string,
    spec: ProjectSpecification,
    customization: BuildexCustomization
  ): ArchitecturePlan {
    this.orchestrator.emit({
      type: 'stage_update',
      projectId,
      capability: 'Architecture Planner',
      progress: 40,
      message: `Planning ${customization.techStack.frontend} + ${customization.techStack.backend} + ${customization.techStack.database} architecture...`,
      timestamp: new Date().toISOString()
    });

    const enabledPages = customization.pages.filter(p => p.enabled);
    const routes = (enabledPages.length > 0 ? enabledPages : [{ id: 'home', slug: '/', name: 'Home', purpose: 'Landing', enabled: true }]).map(
      p => ({
        slug: p.slug,
        name: p.name,
        componentName: `${p.name.replace(/[^a-zA-Z0-9]/g, '') || 'Custom'}Page`
      })
    );

    const apiEndpoints: ArchitecturePlan['apiEndpoints'] = [
      { method: 'GET', path: '/api/health', purpose: 'Service availability and configuration check' }
    ];

    if (customization.techStack.backend !== 'None') {
      if (spec.category === 'Ecommerce') {
        apiEndpoints.push(
          { method: 'GET', path: '/api/products', purpose: 'List catalog items with search/filter support' },
          { method: 'POST', path: '/api/orders', purpose: 'Persist customer cart order submission' }
        );
      } else if (spec.category === 'Blog') {
        apiEndpoints.push(
          { method: 'GET', path: '/api/posts', purpose: 'Fetch published articles by category' },
          { method: 'POST', path: '/api/newsletter', purpose: 'Subscribe reader email address' }
        );
      } else if (spec.category === 'Education') {
        apiEndpoints.push(
          { method: 'GET', path: '/api/courses', purpose: 'List enrolled and department courses' },
          { method: 'POST', path: '/api/courses', purpose: 'Create a new course and syllabus module' },
          { method: 'GET', path: '/api/assignments', purpose: 'List course assignments and submission status' },
          { method: 'POST', path: '/api/assessments/submit', purpose: 'Grade online assessment responses and record score' },
          { method: 'POST', path: '/api/attendance', purpose: 'Mark or retrieve student session attendance' },
          { method: 'GET', path: '/api/gradebook', purpose: 'Retrieve student grades and academic reports' }
        );
      } else {
        apiEndpoints.push(
          { method: 'GET', path: '/api/records', purpose: 'Retrieve domain workspace records' },
          { method: 'POST', path: '/api/records', purpose: 'Create new record entry' }
        );
      }

      apiEndpoints.push({ method: 'POST', path: '/api/inquiries', purpose: 'Store contact & inquiry form submissions' });

      if (customization.techStack.auth !== 'None') {
        apiEndpoints.push(
          { method: 'POST', path: '/api/auth/register', purpose: 'Register user account with hashed credentials' },
          { method: 'POST', path: '/api/auth/login', purpose: 'Authenticate session token' }
        );
      }
    }

    const databaseTables: ArchitecturePlan['databaseTables'] = [];
    if (customization.techStack.database !== 'None') {
      if (customization.techStack.auth !== 'None') {
        databaseTables.push({
          name: 'users',
          columns: [
            { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
            { name: 'email', type: 'TEXT', notes: 'UNIQUE NOT NULL' },
            { name: 'password_hash', type: 'TEXT', notes: 'NOT NULL' },
            { name: 'name', type: 'TEXT', notes: 'NOT NULL' },
            { name: 'created_at', type: 'DATETIME', notes: 'DEFAULT CURRENT_TIMESTAMP' }
          ]
        });
      }

      const mainTable =
        spec.category === 'Ecommerce'
          ? 'products'
          : spec.category === 'Blog'
          ? 'articles'
          : spec.category === 'Education'
          ? 'courses'
          : 'workspace_items';

      databaseTables.push({
        name: mainTable,
        columns: [
          { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
          { name: 'title', type: 'TEXT', notes: 'NOT NULL' },
          { name: 'category', type: 'TEXT', notes: 'DEFAULT "General"' },
          { name: 'status', type: 'TEXT', notes: 'DEFAULT "active"' },
          { name: 'created_at', type: 'DATETIME', notes: 'DEFAULT CURRENT_TIMESTAMP' }
        ]
      });

      databaseTables.push({
        name: 'inquiries',
        columns: [
          { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
          { name: 'name', type: 'TEXT', notes: 'NOT NULL' },
          { name: 'email', type: 'TEXT', notes: 'NOT NULL' },
          { name: 'message', type: 'TEXT', notes: 'NOT NULL' },
          { name: 'created_at', type: 'DATETIME', notes: 'DEFAULT CURRENT_TIMESTAMP' }
        ]
      });

      if (spec.category === 'Education') {
        databaseTables.push(
          {
            name: 'assignments',
            columns: [
              { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
              { name: 'course_id', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'title', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'due_date', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'status', type: 'TEXT', notes: 'DEFAULT "pending"' }
            ]
          },
          {
            name: 'attendance_records',
            columns: [
              { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
              { name: 'course_id', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'student_name', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'present', type: 'INTEGER', notes: 'DEFAULT 1' },
              { name: 'recorded_at', type: 'DATETIME', notes: 'DEFAULT CURRENT_TIMESTAMP' }
            ]
          },
          {
            name: 'grades',
            columns: [
              { name: 'id', type: 'TEXT', notes: 'PRIMARY KEY' },
              { name: 'student_name', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'course_title', type: 'TEXT', notes: 'NOT NULL' },
              { name: 'score', type: 'INTEGER', notes: 'NOT NULL' },
              { name: 'letter_grade', type: 'TEXT', notes: 'NOT NULL' }
            ]
          }
        );
      }
    }

    const contrastReport = [
      {
        pair: 'Heading text on Surface',
        ratio: getContrastRatio(customization.colours.headingText, customization.colours.surface),
        passesAA: (getContrastRatio(customization.colours.headingText, customization.colours.surface) || 0) >= 4.5
      },
      {
        pair: 'Body text on Background',
        ratio: getContrastRatio(customization.colours.bodyText, customization.colours.background),
        passesAA: (getContrastRatio(customization.colours.bodyText, customization.colours.background) || 0) >= 4.5
      },
      {
        pair: 'Button text on Button BG',
        ratio: getContrastRatio(customization.colours.buttonText, customization.colours.buttonBg),
        passesAA: (getContrastRatio(customization.colours.buttonText, customization.colours.buttonBg) || 0) >= 4.5
      }
    ];

    return {
      projectName: spec.websiteName,
      category: spec.category,
      frontendFramework: customization.techStack.frontend,
      language: customization.techStack.language,
      backendRuntime: customization.techStack.backend,
      databaseEngine: customization.techStack.database,
      authStrategy: customization.techStack.auth,
      routes,
      apiEndpoints,
      databaseTables,
      compatibilityIssues: validateTechCompatibility(customization.techStack),
      contrastReport
    };
  }
}
