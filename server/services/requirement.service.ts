import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import net from 'node:net';
import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';
import { AIProviderService } from './ai-provider.service.js';
import { MainOrchestrator } from './orchestrator.service.js';
import { DATA_DIR } from '../db/client.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import {
  extractDomainBrandName,
  inferCategoryFromSignals,
  matchKnownDomainProfile
} from '../../shared/reference-classifier.js';
import type {
  AnalysisMatchItem,
  InputSourceType,
  ProjectSpecification,
  ReferenceMode,
  UploadedInputFile,
  WebsiteAnalysisReport,
  WebsiteCategory
} from '../../src/types/buildex.js';

function isPrivateIpAddress(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '');
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts[0] === 0 || parts[0] === 10 || parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.') || lower.startsWith('::ffff:192.168.') || lower.startsWith('::ffff:169.254.')) {
      return true;
    }
    return false;
  }
  return false;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Blocked unsafe protocol "${parsed.protocol}". Only http: and https: URLs are allowed.`);
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error(`Blocked internal/private hostname "${host}".`);
  }
  if (net.isIP(host) && isPrivateIpAddress(host)) {
    throw new Error(`Blocked private/loopback IP address "${host}".`);
  }
  try {
    const records = await dns.lookup(host, { all: true });
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) {
        throw new Error(`Blocked URL "${host}" because it resolves to a private network address.`);
      }
    }
  } catch (err: any) {
    if (err?.message?.startsWith('Blocked ')) throw err;
    // Allow network error to surface naturally during fetch if DNS fails
  }
  return parsed;
}

async function safeFetchPublicUrl(rawUrl: string, maxRedirects = 5): Promise<{ response: globalThis.Response; finalUrl: URL }> {
  let current = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const parsed = await assertSafePublicUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let resp: globalThis.Response;
    try {
      resp = await fetch(parsed.href, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; BUILDEX-Inspector/2.0; +https://buildex-web.vercel.app)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9'
        }
      });
    } finally {
      clearTimeout(timer);
    }
    if (resp.status >= 300 && resp.status < 400) {
      const loc = resp.headers.get('location');
      if (!loc) return { response: resp, finalUrl: parsed };
      current = new URL(loc, parsed.href).href;
      continue;
    }
    return { response: resp, finalUrl: parsed };
  }
  throw new Error('Too many redirects while fetching reference URL.');
}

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
  referenceMode?: ReferenceMode;
  referenceAnalysis?: WebsiteAnalysisReport;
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
      if (/(restaurant|cafe|dining|bakery|bistro|food ordering)/.test(catSource)) return 'Restaurant';
      if (/(e-?commerce|shop|store|retail|marketplace)/.test(catSource)) return 'Ecommerce';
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
        score: countMatches(/\b(agency|clinic|dental|consulting|law firm|corporate|company|firm|appointment|services)\b/) * 2
      },
      {
        cat: 'Restaurant',
        score: countMatches(/\b(restaurant|menu|dishes?|reservation|book a table|cafe|bistro|bakery|dine in|takeout|food order|cuisine)\b/) * 3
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
    const commonSignalMap: Array<[RegExp, string]> = [
      [/\b(search|find|lookup)\b/, 'Search & Filtering'],
      [/\b(cart|bag|checkout|buy|order)\b/, 'Shopping Cart & Checkout'],
      [/\b(login|signup|register|auth|account|profile|role)\b/, 'Role-Based Authentication & Profiles'],
      [/\b(dashboard|chart|metric|analytics|report)\b/, 'Interactive Dashboards & Analytics'],
      [/\b(book|appointment|schedule|calendar|reserve|reservation)\b/, 'Appointment / Booking Workflow'],
      [/\b(contact|inquiry|support)\b/, 'Validated Contact & Inquiry Forms'],
      [/\b(blog|article|post|comment|newsletter)\b/, 'Editorial Blog & Comments'],
      [/\b(pricing|plan|tier|subscription)\b/, 'Pricing Plans & Subscriptions'],
      [/\b(gallery|case study|portfolio|showcase)\b/, 'Project Showcase & Gallery'],
      [/\b(faq|question|help)\b/, 'FAQ Accordion']
    ];
    const eduOnlySignalMap: Array<[RegExp, string]> = [
      [/\b(course|curriculum|syllabus|enrolled courses)\b/, 'Course Management & Enrollment'],
      [/\b(assignment|submission|homework|evaluate)\b/, 'Assignments & Submission Evaluation'],
      [/\b(assessment|quiz|exam|question bank|test)\b/, 'Online Assessments & Question Bank'],
      [/\b(attendance)\b/, 'Attendance Tracking & Management'],
      [/\b(gradebook|grades|gpa)\b/, 'Gradebook & Academic Grading'],
      [/\b(learning progress|personalized learning|leaderboard)\b/, 'Learning Progress & Analytics'],
      [/\b(learning material|video lesson)\b/, 'Learning Materials & Video Lessons'],
      [/\b(student management|teacher management|department management)\b/, 'Student, Teacher & Department Management']
    ];
    const signalMap = category === 'Education' ? [...commonSignalMap, ...eduOnlySignalMap] : commonSignalMap;

    for (const [rx, label] of signalMap) {
      if (rx.test(lower)) out.add(label);
    }

    if (out.size === 0) {
      const defaults: Record<WebsiteCategory, string[]> = {
        Ecommerce: ['Product Catalog with Search & Filters', 'Product Details View', 'Shopping Cart & Checkout', 'Order Tracking & Account'],
        Portfolio: ['Selected Work Showcase', 'Case Study Details', 'Skills & Experience', 'Direct Inquiry Form'],
        SaaS: ['Product Features & Pricing', 'Workspace Overview Dashboard', 'Subscription & Billing', 'Account Settings'],
        Education: ['Course Management & Catalog', 'Assignments & Assessments', 'Attendance & Gradebook', 'Learning Progress'],
        Restaurant: ['Categorized Food Menu', 'Table Reservations', 'Cart & Online Ordering', 'Order Tracking'],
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
    const commonPageKeywords: Array<[RegExp, string]> = [
      [/\buser profile\b|\bprofile\b/, 'User Profile'],
      [/\bsettings\b/, 'Settings'],
      [/\blogin\b/, 'Login'],
      [/\bsign ?up\b/, 'Signup']
    ];
    const ecomPageKeywords: Array<[RegExp, string]> = [
      [/\b(all products|product catalog|catalog)\b/, 'All Products'],
      [/\bproduct details?\b/, 'Product Details'],
      [/\b(shopping cart|cart)\b/, 'Shopping Cart'],
      [/\bcheckout\b/, 'Checkout'],
      [/\b(my orders|order history|orders)\b/, 'My Orders'],
      [/\bwishlist\b/, 'Wishlist'],
      [/\b(customer account|account)\b/, 'Customer Account']
    ];
    const restaurantPageKeywords: Array<[RegExp, string]> = [
      [/\bmenu\b/, 'Menu'],
      [/\b(reservation|reservations|book a table)\b/, 'Reservations'],
      [/\border tracking\b/, 'Order Tracking']
    ];
    const eduPageKeywords: Array<[RegExp, string]> = [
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
      [/\b(academic reports?|grade reports?|reports?)\b/, 'Academic Reports']
    ];
    const pageKeywords =
      category === 'Education'
        ? [...eduPageKeywords, ...commonPageKeywords]
        : category === 'Ecommerce'
        ? [...ecomPageKeywords, ...commonPageKeywords]
        : category === 'Restaurant'
        ? [...restaurantPageKeywords, ...commonPageKeywords]
        : commonPageKeywords;

    for (const [rx, label] of pageKeywords) {
      if (rx.test(lower)) out.add(label);
    }

    if (out.size > 0) return Array.from(out);

    const expectedPagesMap: Record<WebsiteCategory, string[]> = {
      Ecommerce: ['Home', 'All Products', 'Product Details', 'Shopping Cart', 'Checkout', 'My Orders', 'Customer Account', 'Wishlist', 'Contact Us'],
      Portfolio: ['Home', 'Projects', 'Skills & Experience', 'About', 'Contact'],
      SaaS: ['Home', 'Pricing', 'Dashboard', 'Subscription & Billing', 'Account Settings', 'Login'],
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
      Restaurant: ['Home', 'Menu', 'Reservations', 'Cart & Food Order', 'Order Tracking', 'Contact & Location'],
      Business: ['Home', 'About Us', 'Services', 'Contact Us'],
      Blog: ['Home', 'Blog', 'Blog Details', 'About Us', 'Contact Us'],
      Social: ['Community Home', 'Groups', 'Discussions', 'Messaging', 'Member Directory'],
      Custom: ['Home', 'About Us', 'Contact Us']
    };

    return expectedPagesMap[category];
  }

  public async saveUploadedFiles(projectId: string, files: UploadedInputFile[] = []) {
    if (files.length === 0) {
      return { savedAssets: [], extractedCodeFiles: [] };
    }
    if (!projectId || !ProjectRepo.getByIdUnsafe(projectId)) {
      throw new Error(`Cannot save uploaded assets because parent project "${projectId}" does not exist.`);
    }
    const dir = path.join(UPLOADS_DIR, projectId);
    if (!fs.existsSync(dir)) {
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
    const refAnalysis = input.referenceAnalysis;
    const refMode: ReferenceMode = input.referenceMode || refAnalysis?.referenceMode || 'recreate';

    // Prioritize verified Reference URL analysis / domain signals over accidental default drift
    const signalResult = inferCategoryFromSignals({
      url: input.referenceUrl || refAnalysis?.target,
      title: refAnalysis?.websiteName,
      metaDescription: refAnalysis?.summary,
      userDescription: combinedText,
      explicitCategory: input.category || (refAnalysis && refAnalysis.detectedCategory !== 'Custom' ? refAnalysis.detectedCategory : undefined)
    });
    const category = signalResult.category;
    const websiteName =
      refAnalysis && refMode === 'recreate' && refAnalysis.websiteName && !input.websiteName?.trim()
        ? refAnalysis.websiteName
        : this.deriveTitle(input, category);
    const features = Array.from(
      new Set([
        ...(refAnalysis?.suggestedFeatures || signalResult.profile?.features || []),
        ...this.extractRequestedFeatures(combinedText, input.mainFeatures, category)
      ])
    ).slice(0, 24);
    const extractedPages =
      refAnalysis && refAnalysis.pages.length >= 3
        ? Array.from(new Set([...refAnalysis.pages.map((p) => p.label), ...this.extractRequestedPages(combinedText, category)]))
        : signalResult.profile?.pages?.length
        ? Array.from(new Set([...signalResult.profile.pages, ...this.extractRequestedPages(combinedText, category)]))
        : this.extractRequestedPages(combinedText, category);

    // Optional real LLM enhancement if user configured an API key
    let llmSpec: Partial<ProjectSpecification> | null = null;
    let usedExternalAi = false;
    let providerUsed = 'buildex-requirement-analyzer';

    const refPromptContext = refAnalysis
      ? `\nREFERENCE WEBSITE ANALYSIS (STRICTLY LOCK CATEGORY — DO NOT SWITCH TO AN UNRELATED DOMAIN):\n- URL: ${refAnalysis.target}\n- Mode: ${refMode === 'inspiration' ? 'Use as Design Inspiration' : 'Recreate Reference Design'}\n- Category: ${refAnalysis.categoryLabel || refAnalysis.detectedCategory} (${refAnalysis.detectedCategory})\n- Business Type: ${refAnalysis.businessType || 'N/A'}\n- Detected Components: ${(refAnalysis.components || []).join(', ')}\n- Design Summary: ${(refAnalysis.designSummary || []).join(', ')}\n- UX Patterns: ${(refAnalysis.uxPatterns || []).join(', ')}\n`
      : '';

    const llmRes = await this.aiProvider.complete(
      `Extract a clean JSON ProjectSpecification for this website/application request. Do NOT invent features unrelated to the request or switch away from the detected category.\n\nRequest:\nName: ${websiteName}\nCategory (LOCKED): ${category}\nDescription: ${input.description}\nTarget Audience: ${input.targetAudience || refAnalysis?.targetAudience || 'Not specified'}\nPurpose: ${input.purpose || refAnalysis?.purpose || 'Not specified'}\nRequested Features: ${(input.mainFeatures || features).join(', ') || 'See description'}\nDesign Style: ${input.designStyle || (refAnalysis?.designSummary || []).join(', ') || 'Not specified'}\nTech Requirements: ${input.technicalRequirements || 'Not specified'}\nReference URL: ${input.referenceUrl || 'None'}${refPromptContext}\n\nReturn ONLY valid JSON with keys: websiteName, category (MUST be "${category}" unless explicitly contradicted by user), purpose, targetAudience, userRoles (string[]), mainFeatures (string[]), expectedPages (string[]), designDirection, uiComponents (string[]), navigationStructure, interactions (string[]), backendRequirements, databaseRequirements, authenticationRequirements, technicalPreferences, clarifications (string[]).`,
      {
        userId: input.userId,
        systemPrompt: 'You are Requirement Understanding in BUILDEX. Output strict JSON only. Never switch a reference e-commerce/video/travel/developer site into an unrelated category such as Education.',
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

    // HARD GUARD: Never allow the LLM to silently override a locked reference category (e.g. Amazon -> Education)
    if (llmSpec && refAnalysis && refAnalysis.detectedCategory !== 'Custom' && llmSpec.category && llmSpec.category !== refAnalysis.detectedCategory) {
      llmSpec.category = refAnalysis.detectedCategory;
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
        : refAnalysis?.userRoles?.length
        ? refAnalysis.userRoles
        : signalResult.profile?.userRoles?.length
        ? signalResult.profile.userRoles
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
      purpose:
        llmSpec?.purpose ||
        input.purpose?.trim() ||
        structured.purposeText ||
        refAnalysis?.purpose ||
        signalResult.profile?.purpose ||
        input.description.trim().slice(0, 260),
      targetAudience:
        llmSpec?.targetAudience ||
        input.targetAudience?.trim() ||
        refAnalysis?.targetAudience ||
        signalResult.profile?.targetAudience ||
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
        (refAnalysis?.designSummary || []).join(', ') ||
        (signalResult.profile?.designSummary || []).join(', ') ||
        'Clean modern hierarchy with balanced whitespace and accessible contrast',
      uiComponents:
        Array.isArray(llmSpec?.uiComponents) && llmSpec.uiComponents.length > 0
          ? llmSpec.uiComponents
          : refAnalysis?.components?.length
          ? refAnalysis.components
          : signalResult.profile?.components?.length
          ? signalResult.profile.components
          : ['Navigation Sidebar/Header', 'Role Dashboard', 'Interactive Modules', 'Data Tables & Cards', 'Footer'],
      navigationStructure:
        llmSpec?.navigationStructure ||
        (/sidebar/i.test(combinedText) || category === 'Education' || /sidebar/i.test((refAnalysis?.uxPatterns || signalResult.profile?.uxPatterns || []).join(' '))
          ? 'Role-based sidebar navigation switching across user roles with responsive mobile drawer'
          : 'Top horizontal navigation bar with responsive mobile menu and clear active state'),
      interactions:
        Array.isArray(llmSpec?.interactions) && llmSpec.interactions.length > 0
          ? llmSpec.interactions
          : refAnalysis?.uxPatterns?.length
          ? refAnalysis.uxPatterns
          : signalResult.profile?.uxPatterns?.length
          ? signalResult.profile.uxPatterns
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
    projectId?: string;
    sourceType: InputSourceType;
    url?: string;
    githubToken?: string;
    description?: string;
    files?: UploadedInputFile[];
    persist?: boolean;
  }): Promise<WebsiteAnalysisReport> {
    const { projectId, sourceType, url, githubToken, description, files = [], persist = true } = params;
    const effectiveProjectId = projectId || '';

    if (persist && (!effectiveProjectId || !ProjectRepo.getByIdUnsafe(effectiveProjectId))) {
      throw new Error(`Cannot persist reference analysis because parent project "${effectiveProjectId}" does not exist.`);
    }

    this.orchestrator.emit({
      type: 'stage_update',
      projectId: effectiveProjectId || 'preview',
      capability: 'Requirement Understanding',
      progress: 20,
      message: `Inspecting ${sourceType} reference input...`,
      timestamp: new Date().toISOString()
    });

    try {
      const { savedAssets, extractedCodeFiles } = persist
        ? await this.saveUploadedFiles(effectiveProjectId, files)
        : { savedAssets: [] as Array<{ filename: string; originalName: string; mimeType: string; size: number; kind: string; url: string }>, extractedCodeFiles: [] as Array<{ path: string; content: string }> };

      let target = url || description?.slice(0, 80) || files[0]?.name || 'Reference Input';
      let html = '';
      let visibleText = '';
      let jsonLdTypes: string[] = [];
      let accessStatus: 'fetched' | 'blocked' | 'unreachable' = 'fetched';
      let headersObj: Record<string, string> = {};
      let title = '';
      let metaDescription = '';
      const colors = new Set<string>();
      const fonts = new Set<string>();
      const pages: Array<{ path: string; label: string; isAuthGated: boolean }> = [];
      const components = new Set<string>();
      const designSummary = new Set<string>();
      const uxPatterns = new Set<string>();
      const responsiveSummary = new Set<string>();
      const observableApis: Array<{ method: string; path: string }> = [];
      const detectedTech: Array<{ name: string; evidence: string; classification: 'Detected' | 'Inferred' }> = [];
      const matches: AnalysisMatchItem[] = [];
      const limitations: string[] = [];

      if (sourceType === 'url') {
        if (!url?.trim()) throw new Error('A valid public URL is required.');
        const rawTrimmed = url.trim();
        const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(rawTrimmed) || /^(javascript|data|vbscript|file):/i.test(rawTrimmed);
        const normalized = hasScheme ? rawTrimmed : `https://${rawTrimmed}`;
        await assertSafePublicUrl(normalized);
        const domainProfile = matchKnownDomainProfile(normalized);
        const brandName = extractDomainBrandName(normalized);
        let parsed = new URL(normalized);
        target = parsed.href;

        try {
          const { response: resp, finalUrl } = await safeFetchPublicUrl(normalized);
          parsed = finalUrl;
          target = parsed.href;
          resp.headers.forEach((v, k) => {
            headersObj[k.toLowerCase()] = v;
          });
          if (!resp.ok) {
            if (domainProfile) {
              accessStatus = 'blocked';
              title = `${brandName} (${domainProfile.categoryLabel})`;
              metaDescription = domainProfile.purpose;
              domainProfile.components.forEach((c) => components.add(c));
              domainProfile.designSummary.forEach((d) => designSummary.add(d));
              domainProfile.uxPatterns.forEach((u) => uxPatterns.add(u));
              domainProfile.pages.forEach((label) =>
                pages.push({
                  path: label === 'Home' ? '/' : `/${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                  label,
                  isAuthGated: /login|signup|account|orders|dashboard/i.test(label)
                })
              );
              limitations.push(
                `Target returned HTTP ${resp.status} (automated access blocked / bot protection). No HTML colours or private details were fabricated; verified domain category and structural profile applied. Upload a screenshot for exact visual colour/font extraction.`
              );
            } else {
              throw new Error(`Target URL returned HTTP ${resp.status} (${resp.statusText}). Upload a screenshot or provide another accessible URL.`);
            }
          } else {
            const rawHtml = await resp.text();
            html = rawHtml.slice(0, 2_000_000);
          }
        } catch (fetchErr: any) {
          if (fetchErr?.message?.startsWith('Blocked ')) throw fetchErr;
          if (domainProfile) {
            accessStatus = 'blocked';
            title = `${brandName} (${domainProfile.categoryLabel})`;
            metaDescription = domainProfile.purpose;
            domainProfile.components.forEach((c) => components.add(c));
            domainProfile.designSummary.forEach((d) => designSummary.add(d));
            domainProfile.uxPatterns.forEach((u) => uxPatterns.add(u));
            domainProfile.pages.forEach((label) =>
              pages.push({
                path: label === 'Home' ? '/' : `/${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                label,
                isAuthGated: /login|signup|account|orders|dashboard/i.test(label)
              })
            );
            limitations.push(
              `Live URL fetch failed (${fetchErr?.message || 'network timeout'}). No HTML colours or private details were fabricated; verified domain category and structural profile applied. Upload a screenshot for exact visual extraction.`
            );
          } else {
            throw fetchErr;
          }
        }

        if (html) {
          const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i)?.[1];
          const ogSiteName = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']*)["']/i)?.[1];
          const rawTitle = (ogSiteName || titleMatch?.[1] || ogTitle || parsed.hostname).replace(/\s+/g, ' ').trim();
          const cleanedTitle = rawTitle.split(/\s*(?:\||—|–| - )\s*/)[0].trim();
          title = domainProfile ? brandName : (cleanedTitle.length >= 3 ? cleanedTitle : rawTitle).slice(0, 60);

          const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);
          const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i)?.[1];
          metaDescription = (descMatch?.[1] || ogDesc || '').trim();

          // Extract JSON-LD Schema.org @type markers
          for (const ldMatch of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
            for (const tm of ldMatch[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)) {
              if (jsonLdTypes.length < 12) jsonLdTypes.push(tm[1]);
            }
          }

          visibleText = html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 12000);

          // Extract hex colors & fonts observed in HTML/inline CSS
          for (const m of html.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
            if (colors.size < 10) colors.add(`#${m[1].toUpperCase()}`);
          }
          for (const m of html.matchAll(/font-family:\s*['"]?([a-zA-Z\s-]+)['"]?/gi)) {
            const f = m[1].trim();
            if (f && f.length < 30 && !/inherit|sans-serif|serif|monospace/i.test(f)) {
              fonts.add(f);
            }
          }

          // Discover clean internal links (or use verified clean page set for known domains)
          if (domainProfile) {
            domainProfile.pages.forEach((label) =>
              pages.push({
                path: label === 'Home' ? '/' : `/${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                label,
                isAuthGated: /login|signup|account|orders|dashboard/i.test(label)
              })
            );
          } else {
            const seenRoutes = new Set<string>(['/']);
            pages.push({ path: '/', label: 'Home', isAuthGated: false });
            for (const m of html.matchAll(/<a[^>]+href=["'](\/[^"'#?]*|https?:\/\/[^"'#?]*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
              const href = m[1];
              const rawLabel = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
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
              if (/^\/?(?:gp|ap|s|b|hz|dp|ref|cdn-cgi|redirect|sso|oauth|favicon|static|assets)\b/i.test(relPath)) continue;
              if (/^\.[a-z0-9]/i.test(rawLabel) || relPath.startsWith('/.')) continue;
              const cleanLabel = (rawLabel || relPath.replace(/^\//, '').replace(/[-_]+/g, ' ')).trim();
              if (
                cleanLabel.length < 3 ||
                cleanLabel.length > 36 ||
                /[\\{}<>]/.test(cleanLabel) ||
                /\//.test(cleanLabel) ||
                /^\d+$/.test(cleanLabel)
              ) {
                continue;
              }
              if (!seenRoutes.has(relPath) && pages.length < 12) {
                seenRoutes.add(relPath);
                pages.push({
                  path: relPath,
                  label: cleanLabel,
                  isAuthGated: /login|signin|account|admin|dashboard/i.test(relPath)
                });
              }
            }
          }

          // Observable components & landmarks
          if (/<header|<nav/i.test(html)) components.add('Header Navigation');
          if (/type=["']search["']|role=["']search["']/i.test(html)) {
            components.add('Search navigation');
            uxPatterns.add('Search bar in navigation');
          }
          if (/<h1/i.test(html)) components.add('Hero Heading');
          if (/<form/i.test(html)) components.add('Interactive Form');
          if (/<aside|sidebar/i.test(html)) components.add('Sidebar');
          if (/<video/i.test(html)) components.add('Video Player');
          if (/<footer/i.test(html)) components.add('Site Footer');
          if (/<button/i.test(html)) components.add('Action Buttons');
          if (/add to cart|shopping cart|basket/i.test(visibleText)) components.add('Shopping cart');
          if (/rating|stars|reviews/i.test(visibleText)) components.add('Ratings & Reviews');
          if (/viewport/i.test(html)) responsiveSummary.add('Responsive viewport meta tag detected');
          if (/@media|grid-template|flex-wrap/i.test(html)) responsiveSummary.add('Adaptive CSS Grid/Flexbox rules observed');
          if (domainProfile) {
            domainProfile.components.forEach((c) => components.add(c));
            domainProfile.designSummary.forEach((d) => designSummary.add(d));
            domainProfile.uxPatterns.forEach((u) => uxPatterns.add(u));
          }
        }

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

        if (accessStatus === 'blocked') {
          matches.push(
            {
              category: 'Design',
              detectedElement: title || parsed.hostname,
              matchedWith: Array.from(designSummary).join(', ') || 'Verified domain category structure',
              result: 'Match Found',
              sourceClassification: 'Inferred'
            },
            {
              category: 'Components',
              detectedElement: Array.from(components).slice(0, 6).join(', '),
              matchedWith: `${components.size} domain-standard components`,
              result: 'Match Found',
              sourceClassification: 'Inferred'
            },
            {
              category: 'Typography & Colour',
              detectedElement: 'Live stylesheet blocked by target site',
              matchedWith: 'Upload a screenshot to extract exact colours and fonts',
              result: 'Not Detected',
              sourceClassification: 'Not Accessible'
            }
          );
        } else {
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
        }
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
                if (persist && effectiveProjectId) {
                  ProjectRepo.saveFile(effectiveProjectId, item.path, txt);
                }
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

      const signalInfo = inferCategoryFromSignals({
        url: sourceType === 'url' ? target : undefined,
        title,
        metaDescription,
        visibleText,
        jsonLdTypes,
        userDescription: description || ''
      });
      const detectedCategory = signalInfo.category;
      const report: WebsiteAnalysisReport = {
        id: `rep_${Date.now()}`,
        projectId: effectiveProjectId,
        sourceType,
        target,
        status: 'completed',
        accessStatus,
        websiteName: title || 'Analyzed Website',
        summary: metaDescription || `Inspected ${target} across accessible routes, visual styles, components, and technology signals.`,
        detectedCategory,
        categoryLabel: signalInfo.categoryLabel,
        businessType: signalInfo.businessType,
        purpose: signalInfo.profile?.purpose || metaDescription || undefined,
        targetAudience: signalInfo.profile?.targetAudience,
        userRoles: signalInfo.profile?.userRoles,
        qualityScore: accessStatus === 'blocked' ? 76 : matches.filter(m => m.result === 'Match Found').length >= 3 ? 88 : 78,
        colors: Array.from(colors),
        fonts: Array.from(fonts),
        pages: pages.length > 0 ? pages : [{ path: '/', label: 'Home', isAuthGated: false }],
        components: components.size > 0 ? Array.from(components) : ['Header', 'Hero', 'Content Cards', 'Footer'],
        designSummary: Array.from(designSummary),
        uxPatterns: Array.from(uxPatterns),
        suggestedFeatures: signalInfo.profile?.features || [],
        responsiveSummary: Array.from(responsiveSummary),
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

      if (persist && effectiveProjectId) {
        AnalysisRepo.saveReport({
          projectId: effectiveProjectId,
          sourceType,
          target,
          status: 'completed',
          report
        });
      }

      this.orchestrator.emit({
        type: 'stage_update',
        projectId: effectiveProjectId || 'preview',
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
        projectId: effectiveProjectId,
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

      if (persist && effectiveProjectId && ProjectRepo.getByIdUnsafe(effectiveProjectId)) {
        AnalysisRepo.saveReport({
          projectId: effectiveProjectId,
          sourceType,
          target: url || '',
          status: 'failed',
          errorMessage: errorMsg,
          report: failedReport
        });
      }

      this.orchestrator.emit({
        type: 'pipeline_error',
        projectId: effectiveProjectId || 'preview',
        capability: 'Requirement Understanding',
        progress: 0,
        message: errorMsg,
        timestamp: new Date().toISOString()
      });

      return failedReport;
    }
  }
}
