import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';
import { AIProviderService } from './ai-provider.service.js';
import { MainOrchestrator } from './orchestrator.service.js';
import { DATA_DIR } from '../db/client.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import type {
  AnalysisMatchItem,
  InputSourceType,
  ProjectSpecification,
  UploadedInputFile,
  WebsiteAnalysisReport,
  WebsiteCategory
} from '../../src/types/buildex.js';

const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export interface UnderstandInput {
  userId: string;
  projectId?: string;
  sourceType: InputSourceType;
  description: string;
  websiteName?: string;
  category?: WebsiteCategory;
  targetAudience?: string;
  purpose?: string;
  mainFeatures?: string[];
  designStyle?: string;
  technicalRequirements?: string;
  referenceUrl?: string;
  githubUrl?: string;
  githubToken?: string;
  files?: UploadedInputFile[];
}

export class RequirementService {
  private static instance: RequirementService;
  private aiProvider = AIProviderService.getInstance();
  private orchestrator = MainOrchestrator.getInstance();

  private constructor() {}

  public static getInstance(): RequirementService {
    if (!RequirementService.instance) {
      RequirementService.instance = new RequirementService();
    }
    return RequirementService.instance;
  }

  private parseStructuredPrompt(description: string): {
    projectName?: string;
    categoryText?: string;
    purposeText?: string;
    roles: string[];
    pages: string[];
    features: string[];
    designDirection?: string;
  } {
    const clean = description || '';
    const projectNameMatch = clean.match(/(?:PROJECT\s+NAME|WEBSITE\s+NAME|APP\s+NAME|PLATFORM\s+NAME)\s*:\s*([^\n\r]+)/i);
    const categoryMatch = clean.match(/(?:PROJECT\s+CATEGORY|WEBSITE\s+CATEGORY|CATEGORY)\s*:\s*([^\n\r]+)/i);
    const purposeMatch = clean.match(/(?:PURPOSE)\s*:\s*\n?([^\n\r]+(?:\n(?![A-Z\s]+:)[^\n\r]+)*)/i);
    const designMatch = clean.match(/(?:DESIGN\s+DIRECTION)\s*:\s*\n?([\s\S]*?)(?=\n(?:PAGES|FUNCTIONAL\s+REQUIREMENTS|TECH|USER\s+ROLES|PURPOSE)\s*:|$)/i);
    const pagesBlock = clean.match(/\bPAGES\s*:\s*\n([\s\S]*?)(?=\n[A-Z\s]{3,}:|$)/i);
    const rolesBlock = clean.match(/\bUSER\s+ROLES\s*:\s*\n([\s\S]*?)(?=\n[A-Z\s]{3,}:|$)/i);

    const pages: string[] = [];
    if (pagesBlock) {
      for (const line of pagesBlock[1].split('\n')) {
        const cleaned = line.replace(/^[\s\-*•0-9.)]+/, '').replace(/\.$/, '').trim();
        if (cleaned && cleaned.length <= 48) pages.push(cleaned);
      }
    }

    const roles: string[] = [];
    const features: string[] = [];
    if (rolesBlock) {
      for (const line of rolesBlock[1].split('\n')) {
        const roleHeading = line.match(/^\s*\d+\.\s*(.+)$/);
        if (roleHeading) {
          roles.push(roleHeading[1].trim());
          continue;
        }
        const bullet = line.match(/^\s*[-*•]\s*(.+)$/);
        if (bullet) {
          const item = bullet[1].replace(/\.$/, '').trim();
          if (item && item.length <= 64) features.push(item);
        }
      }
    }

    const designText = designMatch
      ? designMatch[1]
          .split('\n')
          .map(l => l.replace(/^[\s\-*•]+/, '').replace(/\.$/, '').trim())
          .filter(Boolean)
          .slice(0, 6)
          .join(', ')
      : undefined;

    return {
      projectName: projectNameMatch ? projectNameMatch[1].trim() : undefined,
      categoryText: categoryMatch ? categoryMatch[1].trim() : undefined,
      purposeText: purposeMatch ? purposeMatch[1].trim().replace(/\s+/g, ' ') : undefined,
      roles,
      pages,
      features,
      designDirection: designText || undefined
    };
  }

  public inferCategory(text: string, preferred?: WebsiteCategory): WebsiteCategory {
    if (preferred && ['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Business', 'Blog', 'Social', 'Custom'].includes(preferred)) {
      return preferred;
    }
    const structured = this.parseStructuredPrompt(text);
    const catSource = (structured.categoryText || '').toLowerCase();
    if (catSource) {
      if (/(education|lms|learning|school|college|academy|university)/.test(catSource)) return 'Education';
      if (/(e-?commerce|shop|store|retail)/.test(catSource)) return 'Ecommerce';
      if (/(portfolio|creative|showcase)/.test(catSource)) return 'Portfolio';
      if (/(blog|journal|magazine|news)/.test(catSource)) return 'Blog';
      if (/(social|community|forum)/.test(catSource)) return 'Social';
      if (/(business|agency|corporate|clinic|service)/.test(catSource)) return 'Business';
      if (/(saas|software)/.test(catSource)) return 'SaaS';
    }

    const lower = text.toLowerCase();
    const countMatches = (rx: RegExp) => (lower.match(new RegExp(rx.source, 'g')) || []).length;

    const scores: Array<{ cat: WebsiteCategory; score: number }> = [
      {
        cat: 'Education',
        score:
          countMatches(/\b(lms|learning management|student|teacher|course|courses|assignment|assignments|assessment|assessments|attendance|gradebook|curriculum|question bank|learning progress|academy|university|college|school|tutor)\b/) *
          3
      },
      {
        cat: 'Ecommerce',
        score: countMatches(/\b(ecommerce|e-commerce|shop|store|cart|checkout|wishlist|product|products|catalog|retail|order tracking)\b/) * 3
      },
      {
        cat: 'Portfolio',
        score: countMatches(/\b(portfolio|photographer|designer|architect|freelance|resume|case study|case studies|showcase)\b/) * 3
      },
      {
        cat: 'Blog',
        score: countMatches(/\b(blog|magazine|editorial|journal|article|articles|newsletter|writer|publishing)\b/) * 3
      },
      {
        cat: 'Social',
        score: countMatches(/\b(community|social network|discussions|forum|member directory|chatroom|groups|activity feed)\b/) * 2
      },
      {
        cat: 'Business',
        score: countMatches(/\b(agency|clinic|dental|consulting|law firm|restaurant|real estate|corporate|company|firm|appointment|services)\b/) * 2
      },
      {
        cat: 'SaaS',
        score: countMatches(/\b(saas|subscription|pricing tier|billing|crm|api documentation|integrations|telemetry|devops)\b/) * 2 +
          countMatches(/\b(dashboard|analytics|software|platform)\b/)
      }
    ];

    scores.sort((a, b) => b.score - a.score);
    if (scores[0] && scores[0].score > 0) return scores[0].cat;
    return 'Custom';
  }

  private deriveTitle(input: UnderstandInput, category: WebsiteCategory): string {
    const structured = this.parseStructuredPrompt(input.description || '');
    if (structured.projectName) return structured.projectName.slice(0, 64);
    if (input.websiteName?.trim()) return input.websiteName.trim().slice(0, 64);
    if (input.referenceUrl) {
      try {
        const host = new URL(input.referenceUrl.startsWith('http') ? input.referenceUrl : `https://${input.referenceUrl}`).hostname;
        return host.replace(/^www\./, '');
      } catch {
        // ignore
      }
    }
    if (input.githubUrl) {
      const parts = input.githubUrl.replace(/\/+$/, '').split('/');
      if (parts.length >= 2) return parts[parts.length - 1];
    }
    const clean = (input.description || '').replace(/\s+/g, ' ').trim();
    if (!clean) return `${category} Studio Project`;
    const words = clean
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .split(/\s+/)
      .filter(w => !['a', 'an', 'the', 'build', 'create', 'make', 'website', 'app', 'for', 'with', 'that', 'complete', 'modern', 'responsive'].includes(w.toLowerCase()))
      .slice(0, 4);
    if (words.length === 0) return `${category} Web App`;
    return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  private extractRequestedFeatures(text: string, explicit: string[] | undefined, category: WebsiteCategory): string[] {
    const structured = this.parseStructuredPrompt(text);
    const out = new Set<string>();
    for (const f of explicit || []) {
      if (f.trim()) out.add(f.trim());
    }
    for (const f of structured.features) {
      out.add(f);
    }

    const lower = text.toLowerCase();
    const signalMap: Array<[RegExp, string]> = [
      [/\b(search|find|lookup)\b/, 'Search & Filtering'],
      [/\b(cart|bag|checkout|buy|order)\b/, 'Shopping Cart & Checkout'],
      [/\b(login|signup|register|auth|account|profile|role)\b/, 'Role-Based Authentication & Profiles'],
      [/\b(dashboard|chart|metric|analytics|report)\b/, 'Interactive Dashboards & Analytics'],
      [/\b(course|curriculum|syllabus|enrolled courses)\b/, 'Course Management & Enrollment'],
      [/\b(assignment|submission|homework|evaluate)\b/, 'Assignments & Submission Evaluation'],
      [/\b(assessment|quiz|exam|question bank|test)\b/, 'Online Assessments & Question Bank'],
      [/\b(attendance)\b/, 'Attendance Tracking & Management'],
      [/\b(gradebook|grades|gpa)\b/, 'Gradebook & Academic Grading'],
      [/\b(learning progress|progress|personalized learning|leaderboard)\b/, 'Learning Progress & Analytics'],
      [/\b(learning material|video lesson|upload)\b/, 'Learning Materials & Video Lessons'],
      [/\b(chatroom|chat|message|discussion)\b/, 'Interactive Chatroom & Discussions'],
      [/\b(notification|alert)\b/, 'Notifications Center'],
      [/\b(student management|teacher management|department management)\b/, 'Student, Teacher & Department Management'],
      [/\b(book|appointment|schedule|calendar|reserve)\b/, 'Appointment / Booking Workflow'],
      [/\b(contact|inquiry|support)\b/, 'Validated Contact & Inquiry Forms'],
      [/\b(blog|article|post|comment|newsletter)\b/, 'Editorial Blog & Comments'],
      [/\b(pricing|plan|tier|subscription)\b/, 'Pricing Plans & Subscriptions'],
      [/\b(gallery|case study|portfolio|showcase)\b/, 'Project Showcase & Gallery'],
      [/\b(faq|question|help)\b/, 'FAQ Accordion']
    ];

    for (const [rx, label] of signalMap) {
      if (rx.test(lower)) out.add(label);
    }

    if (out.size === 0) {
      const defaults: Record<WebsiteCategory, string[]> = {
        Ecommerce: ['Product Catalog with Search & Filters', 'Product Details View', 'Shopping Cart & Order Summary'],
        Portfolio: ['Selected Work Showcase', 'Case Study Details', 'Direct Inquiry Form'],
        SaaS: ['Workspace Overview Dashboard', 'User Accounts & Settings', 'Analytics & Reporting'],
        Education: ['Course Management & Catalog', 'Assignments & Assessments', 'Attendance & Gradebook', 'Learning Progress'],
        Business: ['Services Overview', 'Team & Credentials', 'Consultation & Contact Form'],
        Blog: ['Article Archive with Category Filters', 'Focused Article Reader View', 'Newsletter Subscription'],
        Social: ['Member Directory', 'Discussions & Messaging', 'Activity Feed'],
        Custom: ['Responsive Multi-Page Navigation', 'Interactive Content Sections', 'Contact & Data Submission']
      };
      for (const d of defaults[category]) out.add(d);
    }

    return Array.from(out).slice(0, 24);
  }

  private extractRequestedPages(text: string, category: WebsiteCategory): string[] {
    const structured = this.parseStructuredPrompt(text);
    const out = new Set<string>(structured.pages);

    const lower = text.toLowerCase();
    const pageKeywords: Array<[RegExp, string]> = [
      [/\bstudent dashboard\b/, 'Student Dashboard'],
      [/\bteacher dashboard\b/, 'Teacher Dashboard'],
      [/\b(management dashboard|admin dashboard|administrator dashboard)\b/, 'Management Dashboard'],
      [/\b(my courses|enrolled courses)\b/, 'My Courses'],
      [/\bcourse details?\b/, 'Course Details'],
      [/\bcourse management\b|\bcreate and manage courses\b/, 'Course Management'],
      [/\blearning materials?\b/, 'Learning Materials'],
      [/\bvideo lessons?\b/, 'Video Lessons'],
      [/\bassignments?\b/, 'Assignments'],
      [/\b(assessments?|online assessments?)\b/, 'Assessments'],
      [/\bquestion banks?\b/, 'Question Bank'],
      [/\battendance\b/, 'Attendance'],
      [/\bgradebook\b|\bmanage grades\b/, 'Gradebook'],
      [/\blearning progress\b/, 'Learning Progress'],
      [/\bchatroom\b/, 'Chatroom'],
      [/\bnotifications?\b/, 'Notifications'],
      [/\bstudent management\b|\bstudent and teacher management\b/, 'Student Management'],
      [/\bteacher management\b|\bstudent and teacher management\b/, 'Teacher Management'],
      [/\bdepartment management\b/, 'Department Management'],
      [/\bcurriculum management\b/, 'Curriculum Management'],
      [/\bsubmission evaluation\b|\bevaluate submissions\b/, 'Submission Evaluation'],
      [/\bstudent performance\b/, 'Student Performance'],
      [/\b(academic reports?|grade reports?|reports?)\b/, 'Academic Reports'],
      [/\buser profile\b|\bprofile\b/, 'User Profile'],
      [/\bsettings\b/, 'Settings'],
      [/\blogin\b/, 'Login'],
      [/\bsign ?up\b/, 'Signup']
    ];

    for (const [rx, label] of pageKeywords) {
      if (rx.test(lower)) out.add(label);
    }

    if (out.size > 0) return Array.from(out);

    const expectedPagesMap: Record<WebsiteCategory, string[]> = {
      Ecommerce: ['Home', 'Shop', 'Product Details', 'Shopping Cart', 'Contact Us'],
      Portfolio: ['Home', 'Portfolio', 'About Us', 'Contact Us'],
      SaaS: ['Home', 'SaaS Dashboard', 'Pricing', 'Login', 'Signup'],
      Education: [
        'Student Dashboard',
        'My Courses',
        'Course Details',
        'Assignments',
        'Assessments',
        'Attendance',
        'Gradebook',
        'Learning Progress',
        'Teacher Dashboard',
        'Management Dashboard',
        'Login'
      ],
      Business: ['Home', 'About Us', 'Services', 'Contact Us'],
      Blog: ['Home', 'Blog', 'Blog Details', 'About Us', 'Contact Us'],
      Social: ['Community Home', 'Groups', 'Discussions', 'Messaging', 'Member Directory'],
      Custom: ['Home', 'About Us', 'Contact Us']
    };

    return expectedPagesMap[category];
  }

  public async saveUploadedFiles(projectId: string, files: UploadedInputFile[] = []) {
    const dir = path.join(UPLOADS_DIR, projectId);
    if (files.length > 0 && !fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const savedAssets: Array<{ filename: string; originalName: string; mimeType: string; size: number; kind: string; url: string }> = [];
    const extractedCodeFiles: Array<{ path: string; content: string }> = [];

    for (const file of files) {
      const safeName = `${uuidv4().slice(0, 6)}_${path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const isZip = file.name.toLowerCase().endsWith('.zip') || file.mimeType.includes('zip');
      const isImage = file.mimeType.startsWith('image/');
      const isVideo = file.mimeType.startsWith('video/');
      const kind = isZip ? 'zip' : isImage ? 'screenshot' : isVideo ? 'recording' : 'code';

      if (file.dataBase64) {
        const b64 = file.dataBase64.includes(',') ? file.dataBase64.split(',')[1] : file.dataBase64;
        const buffer = Buffer.from(b64, 'base64');
        fs.writeFileSync(path.join(dir, safeName), buffer);

        if (isZip) {
          try {
            const zip = await JSZip.loadAsync(buffer);
            const entries = Object.values(zip.files);
            for (const entry of entries) {
              if (entry.dir) continue;
              const rel = entry.name.replace(/\\/g, '/').replace(/^[^/]+\//, '');
              const targetPath = entry.name.includes('/') && !entry.name.startsWith('src/') && !entry.name.startsWith('server/')
                ? entry.name
                : entry.name;
              if (
                /\.(tsx|ts|jsx|js|vue|html|css|json|md|sql|py|yml|yaml)$/i.test(targetPath) &&
                !targetPath.includes('node_modules/') &&
                !targetPath.includes('dist/')
              ) {
                const text = await entry.async('string');
                if (text.length < 400_000) {
                  extractedCodeFiles.push({ path: targetPath, content: text });
                  ProjectRepo.saveFile(projectId, targetPath, text);
                }
              }
              void rel;
            }
          } catch (err: any) {
            throw new Error(`Invalid ZIP archive "${file.name}": ${err.message}`);
          }
        }
      } else if (file.textContent !== undefined) {
        fs.writeFileSync(path.join(dir, safeName), file.textContent, 'utf8');
        extractedCodeFiles.push({ path: file.name, content: file.textContent });
        ProjectRepo.saveFile(projectId, file.name, file.textContent);
      }

      AnalysisRepo.saveUploadedAsset({
        projectId,
        filename: safeName,
        originalName: file.name,
        mimeType: file.mimeType,
        sizeBytes: file.size,
        kind
      });

      savedAssets.push({
        filename: safeName,
        originalName: file.name,
        mimeType: file.mimeType,
        size: file.size,
        kind,
        url: `/api/projects/${projectId}/assets/${safeName}`
      });
    }

    return { savedAssets, extractedCodeFiles };
  }

  public async understandIdea(input: UnderstandInput): Promise<{
    specification: ProjectSpecification;
    usedExternalAi: boolean;
    providerUsed: string;
  }> {
    this.orchestrator.emit({
      type: 'stage_update',
      projectId: input.projectId || 'draft',
      capability: 'Requirement Understanding',
      progress: 25,
      message: 'Interpreting user vision, constraints, and reference context...',
      timestamp: new Date().toISOString()
    });

    const combinedText = [
      input.description,
      input.purpose,
      input.designStyle,
      input.technicalRequirements,
      ...(input.mainFeatures || [])
    ]
      .filter(Boolean)
      .join(' ');

    const structured = this.parseStructuredPrompt(input.description || '');
    const category = this.inferCategory(combinedText, input.category);
    const websiteName = this.deriveTitle(input, category);
    const features = this.extractRequestedFeatures(combinedText, input.mainFeatures, category);
    const extractedPages = this.extractRequestedPages(combinedText, category);

    // Optional real LLM enhancement if user configured an API key
    let llmSpec: Partial<ProjectSpecification> | null = null;
    let usedExternalAi = false;
    let providerUsed = 'buildex-requirement-analyzer';

    const llmRes = await this.aiProvider.complete(
      `Extract a clean JSON ProjectSpecification for this website/application request. Do NOT invent features the user did not ask for or imply.\n\nRequest:\nName: ${websiteName}\nCategory hint: ${category}\nDescription: ${input.description}\nTarget Audience: ${input.targetAudience || 'Not specified'}\nPurpose: ${input.purpose || 'Not specified'}\nRequested Features: ${(input.mainFeatures || []).join(', ') || 'See description'}\nDesign Style: ${input.designStyle || 'Not specified'}\nTech Requirements: ${input.technicalRequirements || 'Not specified'}\nReference URL: ${input.referenceUrl || 'None'}\n\nReturn ONLY valid JSON with keys: websiteName, category (one of Ecommerce, Portfolio, SaaS, Education, Business, Blog, Custom), purpose, targetAudience, userRoles (string[]), mainFeatures (string[]), expectedPages (string[]), designDirection, uiComponents (string[]), navigationStructure, interactions (string[]), backendRequirements, databaseRequirements, authenticationRequirements, technicalPreferences, clarifications (string[]).`,
      {
        userId: input.userId,
        systemPrompt: 'You are Requirement Understanding in BUILDEX. Output strict JSON only. Never invent unrequested features.',
        temperature: 0.2,
        maxTokens: 1500
      }
    );

    if (llmRes) {
      try {
        const jsonMatch = llmRes.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          llmSpec = JSON.parse(jsonMatch[0]);
          usedExternalAi = true;
          providerUsed = `${llmRes.providerUsed} (${llmRes.modelUsed})`;
        }
      } catch {
        // Fall back gracefully to deterministic understanding
      }
    }

    const needsAuth =
      /\b(login|sign in|signup|account|dashboard|portal|member|admin|profile|user role|student|teacher)\b/i.test(combinedText) ||
      category === 'SaaS' ||
      category === 'Education';
    const needsDb =
      needsAuth ||
      /\b(database|save|store|persist|order|cart|booking|course|article|blog|crm|inventory|attendance|gradebook|assignment)\b/i.test(combinedText) ||
      ['Ecommerce', 'SaaS', 'Education', 'Blog', 'Social'].includes(category);

    const detectedRoles =
      structured.roles.length > 0
        ? structured.roles
        : category === 'Education' && /\b(student|teacher|management|admin)\b/i.test(combinedText)
        ? ['Student', 'Teacher', 'Management / Administrator']
        : category === 'Education'
        ? ['Student', 'Teacher']
        : needsAuth
        ? ['Visitor', 'Member', 'Administrator']
        : ['Visitor', 'Site Owner'];

    const spec: ProjectSpecification = {
      websiteName: llmSpec?.websiteName || websiteName,
      category: (llmSpec?.category as WebsiteCategory) || category,
      purpose: llmSpec?.purpose || input.purpose?.trim() || structured.purposeText || input.description.trim().slice(0, 260),
      targetAudience:
        llmSpec?.targetAudience ||
        input.targetAudience?.trim() ||
        (category === 'Business'
          ? 'Prospective clients and partners'
          : category === 'Ecommerce'
          ? 'Online shoppers'
          : category === 'Education'
          ? 'Students, faculty, and college management'
          : 'Web visitors and product users'),
      userRoles:
        Array.isArray(llmSpec?.userRoles) && llmSpec.userRoles.length > 0
          ? llmSpec.userRoles
          : detectedRoles,
      mainFeatures:
        Array.isArray(llmSpec?.mainFeatures) && llmSpec.mainFeatures.length > 0 ? llmSpec.mainFeatures : features,
      expectedPages:
        Array.isArray(llmSpec?.expectedPages) && llmSpec.expectedPages.length > 0
          ? llmSpec.expectedPages
          : extractedPages,
      designDirection:
        llmSpec?.designDirection ||
        input.designStyle?.trim() ||
        structured.designDirection ||
        'Clean modern hierarchy with balanced whitespace and accessible contrast',
      uiComponents:
        Array.isArray(llmSpec?.uiComponents) && llmSpec.uiComponents.length > 0
          ? llmSpec.uiComponents
          : ['Navigation Sidebar/Header', 'Role Dashboard', 'Interactive Modules', 'Data Tables & Cards', 'Footer'],
      navigationStructure:
        llmSpec?.navigationStructure ||
        (/sidebar/i.test(combinedText) || category === 'Education'
          ? 'Role-based sidebar navigation switching across user roles with responsive mobile drawer'
          : 'Top horizontal navigation bar with responsive mobile menu and clear active state'),
      interactions:
        Array.isArray(llmSpec?.interactions) && llmSpec.interactions.length > 0
          ? llmSpec.interactions
          : features.slice(0, 4),
      backendRequirements:
        llmSpec?.backendRequirements ||
        (needsDb
          ? 'REST API endpoints for records, submission handling, and dynamic queries'
          : 'Lightweight form handling and health endpoint'),
      databaseRequirements:
        llmSpec?.databaseRequirements ||
        (needsDb
          ? 'Relational tables with indexed primary keys and foreign-key relationships'
          : 'Optional persistence for contact submissions'),
      authenticationRequirements:
        llmSpec?.authenticationRequirements ||
        (needsAuth ? 'Email/password authentication with secure session cookies' : 'Public browsing without mandatory login'),
      technicalPreferences:
        llmSpec?.technicalPreferences || input.technicalRequirements?.trim() || 'React + TypeScript + Node.js + SQLite',
      clarifications:
        Array.isArray(llmSpec?.clarifications) && llmSpec.clarifications.length > 0
          ? llmSpec.clarifications
          : [
              'Confirm whether user accounts should be required or optional',
              'Review and adjust the recommended pages in Step 3 before generating'
            ]
    };

    this.orchestrator.emit({
      type: 'stage_update',
      projectId: input.projectId || 'draft',
      capability: 'Requirement Understanding',
      progress: 100,
      message: `Specification structured for "${spec.websiteName}" (${spec.category}).`,
      timestamp: new Date().toISOString()
    });

    return { specification: spec, usedExternalAi, providerUsed };
  }

  public async analyzeReference(params: {
    projectId: string;
    sourceType: InputSourceType;
    url?: string;
    githubToken?: string;
    description?: string;
    files?: UploadedInputFile[];
  }): Promise<WebsiteAnalysisReport> {
    const { projectId, sourceType, url, githubToken, description, files = [] } = params;

    this.orchestrator.emit({
      type: 'stage_update',
      projectId,
      capability: 'Requirement Understanding',
      progress: 20,
      message: `Inspecting ${sourceType} reference input...`,
      timestamp: new Date().toISOString()
    });

    try {
      const { savedAssets, extractedCodeFiles } = await this.saveUploadedFiles(projectId, files);

      let target = url || description?.slice(0, 80) || files[0]?.name || 'Reference Input';
      let html = '';
      let headersObj: Record<string, string> = {};
      let title = '';
      let metaDescription = '';
      const colors = new Set<string>();
      const fonts = new Set<string>();
      const pages: Array<{ path: string; label: string; isAuthGated: boolean }> = [];
      const components = new Set<string>();
      const observableApis: Array<{ method: string; path: string }> = [];
      const detectedTech: Array<{ name: string; evidence: string; classification: 'Detected' | 'Inferred' }> = [];
      const matches: AnalysisMatchItem[] = [];
      const limitations: string[] = [];

      if (sourceType === 'url') {
        if (!url?.trim()) throw new Error('A valid public URL is required.');
        const normalized = url.startsWith('http') ? url.trim() : `https://${url.trim()}`;
        const parsed = new URL(normalized);
        target = parsed.href;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        let resp: globalThis.Response;
        try {
          resp = await fetch(normalized, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'BUILDEX-Inspector/1.0 (Respectful Public Metadata Analysis)'
            }
          });
        } finally {
          clearTimeout(timer);
        }

        if (!resp.ok) {
          throw new Error(`Target URL returned HTTP ${resp.status} (${resp.statusText}).`);
        }

        resp.headers.forEach((v, k) => {
          headersObj[k.toLowerCase()] = v;
        });

        html = await resp.text();
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : parsed.hostname;
        const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);
        metaDescription = descMatch ? descMatch[1].trim() : '';

        // Extract hex colors & fonts observed in HTML/inline CSS
        for (const m of html.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
          if (colors.size < 8) colors.add(`#${m[1].toUpperCase()}`);
        }
        for (const m of html.matchAll(/font-family:\s*['"]?([a-zA-Z\s-]+)['"]?/gi)) {
          const f = m[1].trim();
          if (f && f.length < 30 && !/inherit|sans-serif|serif|monospace/i.test(f)) {
            fonts.add(f);
          }
        }

        // Discover internal links
        const seenRoutes = new Set<string>(['/']);
        pages.push({ path: '/', label: 'Home', isAuthGated: false });
        for (const m of html.matchAll(/<a[^>]+href=["'](\/[^"'#?]*|https?:\/\/[^"'#?]*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
          const href = m[1];
          const label = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
          let relPath = href;
          if (href.startsWith('http')) {
            try {
              const u = new URL(href);
              if (u.hostname !== parsed.hostname) continue;
              relPath = u.pathname || '/';
            } catch {
              continue;
            }
          }
          if (!seenRoutes.has(relPath) && pages.length < 12) {
            seenRoutes.add(relPath);
            pages.push({
              path: relPath,
              label: label || relPath.replace(/^\//, '') || 'Page',
              isAuthGated: /login|signin|account|admin|dashboard/i.test(relPath)
            });
          }
        }

        // Observable components & landmarks
        if (/<header|<nav/i.test(html)) components.add('Header Navigation');
        if (/<h1/i.test(html)) components.add('Hero Heading');
        if (/<form/i.test(html)) components.add('Interactive Form');
        if (/<footer/i.test(html)) components.add('Site Footer');
        if (/<button/i.test(html)) components.add('Action Buttons');

        // Observable technology markers (evidence-backed only!)
        if (/react|__NEXT_DATA__|_next\/static/i.test(html)) {
          detectedTech.push({
            name: /__NEXT_DATA__|_next\/static/i.test(html) ? 'Next.js / React' : 'React',
            evidence: 'Observed framework DOM or bundle path markers in public HTML',
            classification: 'Detected'
          });
        }
        if (/tailwind|--tw-/i.test(html)) {
          detectedTech.push({
            name: 'Tailwind CSS',
            evidence: 'Observed utility/CSS variable markers in HTML',
            classification: 'Detected'
          });
        }
        if (headersObj['server'] || headersObj['x-powered-by']) {
          detectedTech.push({
            name: headersObj['server'] || headersObj['x-powered-by'],
            evidence: 'Observed HTTP response header',
            classification: 'Detected'
          });
        }

        for (const m of html.matchAll(/["'](\/api\/[a-zA-Z0-9/_-]+)["']/g)) {
          if (observableApis.length < 8) {
            observableApis.push({ method: 'GET', path: m[1] });
          }
        }

        limitations.push(
          'Public URL inspection observes client HTML, public links, and response headers only; private backend code, private APIs, and database schemas are not accessible.'
        );

        matches.push(
          {
            category: 'Design',
            detectedElement: title || parsed.hostname,
            matchedWith: /<header|<nav/i.test(html) ? 'Structured header + content layout' : 'Single-document page layout',
            result: /<header|<nav/i.test(html) ? 'Match Found' : 'Partial Match',
            sourceClassification: 'Detected'
          },
          {
            category: 'Typography & Colour',
            detectedElement: colors.size > 0 ? `${Array.from(colors).slice(0, 3).join(', ')}` : 'Default stylesheet palette',
            matchedWith: fonts.size > 0 ? `${Array.from(fonts).slice(0, 2).join(', ')}` : 'System / External font stack',
            result: colors.size > 0 || fonts.size > 0 ? 'Match Found' : 'Partial Match',
            sourceClassification: 'Detected'
          },
          {
            category: 'Components',
            detectedElement: Array.from(components).join(', ') || 'Basic markup blocks',
            matchedWith: components.size >= 3 ? 'Complete structural landmarks' : 'Minimal component landmarks',
            result: components.size >= 3 ? 'Match Found' : 'Partial Match',
            sourceClassification: 'Detected'
          },
          {
            category: 'Layout',
            detectedElement: /viewport/i.test(html) ? 'Responsive viewport meta tag present' : 'Missing viewport meta tag',
            matchedWith: /viewport/i.test(html) ? 'Mobile & tablet scaling supported' : 'Desktop-oriented markup',
            result: /viewport/i.test(html) ? 'Match Found' : 'No Match',
            sourceClassification: 'Detected'
          },
          {
            category: 'Navigation & UX',
            detectedElement: `${pages.length} accessible route(s)`,
            matchedWith: /<form/i.test(html) ? 'Interactive form present' : 'Read-only browsing flow',
            result: pages.length > 1 ? 'Match Found' : 'Partial Match',
            sourceClassification: 'Detected'
          },
          {
            category: 'Technology',
            detectedElement: detectedTech.length > 0 ? detectedTech.map(t => t.name).join(', ') : 'Public HTML/CSS',
            matchedWith: observableApis.length > 0 ? `${observableApis.length} client API reference(s)` : 'Private backend endpoints not exposed',
            result: detectedTech.length > 0 ? 'Match Found' : 'Not Detected',
            sourceClassification: detectedTech.length > 0 ? 'Detected' : 'Not Accessible'
          },
          {
            category: 'Security & Quality',
            detectedElement: parsed.protocol === 'https:' ? 'HTTPS + Public Headers' : 'Unencrypted HTTP',
            matchedWith: headersObj['content-security-policy'] || headersObj['strict-transport-security'] ? 'Security headers observed' : 'Missing CSP/HSTS headers',
            result: parsed.protocol === 'https:' ? 'Partial Match' : 'No Match',
            sourceClassification: 'Detected'
          }
        );
      } else if (sourceType === 'git') {
        if (!url?.includes('github.com/')) {
          throw new Error('Please enter a valid GitHub repository URL (https://github.com/owner/repo).');
        }
        const match = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
        if (!match) throw new Error('Invalid GitHub repository path.');
        const owner = match[1];
        const repo = match[2].replace(/\.git$/, '');
        target = `https://github.com/${owner}/${repo}`;

        const headers: Record<string, string> = {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'BUILDEX-GitHub-Inspector'
        };
        if (githubToken?.trim()) {
          headers.Authorization = `Bearer ${githubToken.trim()}`;
        }

        const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
        if (!repoRes.ok) {
          throw new Error(`GitHub API returned HTTP ${repoRes.status}. Verify repository visibility or provide an authorized token.`);
        }
        const repoJson = (await repoRes.json()) as any;
        title = repoJson.name || repo;
        metaDescription = repoJson.description || '';

        const treeRes = await fetch(
          `https://api.github.com/repos/${owner}/${repo}/git/trees/${repoJson.default_branch || 'main'}?recursive=1`,
          { headers }
        );
        if (treeRes.ok) {
          const treeJson = (await treeRes.json()) as any;
          const fileItems = (treeJson.tree || [])
            .filter((t: any) => t.type === 'blob' && /\.(tsx|ts|jsx|js|json|css|html|sql|py|md)$/i.test(t.path))
            .slice(0, 20);

          for (const item of fileItems) {
            const rawRes = await fetch(
              `https://raw.githubusercontent.com/${owner}/${repo}/${repoJson.default_branch || 'main'}/${item.path}`,
              { headers: githubToken ? { Authorization: `Bearer ${githubToken}` } : {} }
            );
            if (rawRes.ok) {
              const txt = await rawRes.text();
              if (txt.length < 250_000) {
                extractedCodeFiles.push({ path: item.path, content: txt });
                ProjectRepo.saveFile(projectId, item.path, txt);
              }
            }
          }
        }

        detectedTech.push({
          name: repoJson.language || 'Source Repository',
          evidence: `GitHub repository metadata (${extractedCodeFiles.length} source files imported)`,
          classification: 'Detected'
        });
        pages.push({ path: '/', label: 'Home', isAuthGated: false });
        matches.push({
          category: 'Technology',
          detectedElement: `${extractedCodeFiles.length} repository files`,
          matchedWith: repoJson.language || 'Full-stack codebase',
          result: extractedCodeFiles.length > 0 ? 'Match Found' : 'Partial Match',
          sourceClassification: 'Detected'
        });
      } else {
        // ZIP / Source Code / Screenshots / Recording / Description
        title = extractedCodeFiles.length > 0 ? path.basename(files[0]?.name || 'Uploaded Project') : description?.slice(0, 48) || 'Reference Design';
        metaDescription = description || `Analyzed ${savedAssets.length} uploaded asset(s) and ${extractedCodeFiles.length} code file(s).`;
        pages.push({ path: '/', label: 'Home', isAuthGated: false });

        const allCode = extractedCodeFiles.map(f => f.content).join('\n');
        if (allCode) {
          if (/react/i.test(allCode)) detectedTech.push({ name: 'React', evidence: 'Imported in uploaded source', classification: 'Detected' });
          if (/express/i.test(allCode)) detectedTech.push({ name: 'Express', evidence: 'Imported in uploaded server code', classification: 'Detected' });
          if (/tailwind/i.test(allCode)) detectedTech.push({ name: 'Tailwind CSS', evidence: 'Utility classes / config observed', classification: 'Detected' });
          for (const m of allCode.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
            if (colors.size < 6) colors.add(`#${m[1].toUpperCase()}`);
          }
        }

        if (savedAssets.some(a => a.kind === 'screenshot' || a.kind === 'recording')) {
          limitations.push('Visual uploads (screenshots/recordings) provide layout and asset context; private backend internals cannot be extracted from images.');
        }

        matches.push(
          {
            category: 'Design',
            detectedElement: savedAssets.length > 0 ? `${savedAssets.length} visual/project asset(s)` : 'Text specification',
            matchedWith: extractedCodeFiles.length > 0 ? `${extractedCodeFiles.length} inspectable source file(s)` : 'Ready for Design Customization',
            result: 'Match Found',
            sourceClassification: 'Detected'
          },
          {
            category: 'Technology',
            detectedElement: detectedTech.length > 0 ? detectedTech.map(t => t.name).join(', ') : 'User-configurable stack',
            matchedWith: extractedCodeFiles.length > 0 ? 'Direct source files imported into Studio' : 'No private backend files supplied',
            result: extractedCodeFiles.length > 0 ? 'Match Found' : 'Not Detected',
            sourceClassification: extractedCodeFiles.length > 0 ? 'Detected' : 'Not Accessible'
          }
        );
      }

      const detectedCategory = this.inferCategory(`${title} ${metaDescription} ${description || ''}`);
      const report: WebsiteAnalysisReport = {
        id: `rep_${Date.now()}`,
        projectId,
        sourceType,
        target,
        status: 'completed',
        websiteName: title || 'Analyzed Website',
        summary: metaDescription || `Inspected ${target} across accessible routes, visual styles, components, and technology signals.`,
        detectedCategory,
        qualityScore: matches.filter(m => m.result === 'Match Found').length >= 3 ? 88 : 76,
        colors: colors.size > 0 ? Array.from(colors) : ['#182238', '#8B7CF6', '#F8F7F4'],
        fonts: fonts.size > 0 ? Array.from(fonts) : ['Inter', 'Plus Jakarta Sans'],
        pages: pages.length > 0 ? pages : [{ path: '/', label: 'Home', isAuthGated: false }],
        components: components.size > 0 ? Array.from(components) : ['Header', 'Hero', 'Content Cards', 'Footer'],
        observableApis,
        detectedTech,
        matches,
        limitations,
        recommendations: [
          {
            title: 'Apply Brand Design Tokens',
            description: 'Transfer detected colours and typography into the Customization Studio and verify contrast ratios.'
          },
          {
            title: 'Configure Interactive Workflows',
            description: 'Customize pages, forms, and backend persistence to convert this reference into a working full-stack app.'
          }
        ],
        createdAt: new Date().toISOString()
      };

      AnalysisRepo.saveReport({
        projectId,
        sourceType,
        target,
        status: 'completed',
        report
      });

      this.orchestrator.emit({
        type: 'stage_update',
        projectId,
        capability: 'Requirement Understanding',
        progress: 100,
        message: `Reference inspection completed for ${report.websiteName}.`,
        timestamp: new Date().toISOString()
      });

      return report;
    } catch (err: any) {
      const errorMsg = err?.message || 'Unable to inspect the target reference.';
      const failedReport: WebsiteAnalysisReport = {
        id: `rep_${Date.now()}`,
        projectId,
        sourceType,
        target: url || 'Reference Input',
        status: 'failed',
        errorMessage: errorMsg,
        websiteName: url || 'Unreachable Target',
        summary: `Inspection failed: ${errorMsg}`,
        detectedCategory: 'Custom',
        qualityScore: 0,
        colors: [],
        fonts: [],
        pages: [],
        components: [],
        observableApis: [],
        detectedTech: [],
        matches: [],
        limitations: ['Target could not be fetched or parsed; no findings were fabricated.'],
        recommendations: [],
        createdAt: new Date().toISOString()
      };

      AnalysisRepo.saveReport({
        projectId,
        sourceType,
        target: url || '',
        status: 'failed',
        errorMessage: errorMsg,
        report: failedReport
      });

      this.orchestrator.emit({
        type: 'pipeline_error',
        projectId,
        capability: 'Requirement Understanding',
        progress: 0,
        message: errorMsg,
        timestamp: new Date().toISOString()
      });

      return failedReport;
    }
  }
}
