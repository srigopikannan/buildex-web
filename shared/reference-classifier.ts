import type {
  BuildexCustomization,
  ProjectSpecification,
  ReferenceMode,
  WebsiteAnalysisReport,
  WebsiteCategory
} from '../src/types/buildex.js';

export interface DomainCategoryProfile {
  pattern: RegExp;
  brand: string;
  category: WebsiteCategory;
  categoryLabel: string;
  businessType: string;
  purpose: string;
  targetAudience: string;
  userRoles: string[];
  components: string[];
  pages: string[];
  features: string[];
  designSummary: string[];
  uxPatterns: string[];
}

export const KNOWN_REFERENCE_PROFILES: DomainCategoryProfile[] = [
  {
    pattern: /(^|\.)(amazon|flipkart|ebay|walmart|target|bestbuy|myntra|ajio|meesho|aliexpress|alibaba|etsy)\.(com|in|org|net|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'E-commerce Marketplace',
    category: 'Ecommerce',
    categoryLabel: 'E-commerce Marketplace',
    businessType: 'Multi-Category Online Marketplace',
    purpose: 'Online retail marketplace with product discovery, search, categories, ratings, reviews, shopping cart, and checkout.',
    targetAudience: 'Everyday online shoppers and sellers',
    userRoles: ['Shopper', 'Member', 'Administrator'],
    components: ['Search navigation', 'Main navigation bar', 'Product categories', 'Product cards', 'Product images', 'Product prices', 'Product ratings', 'Promotional banners', 'Shopping cart', 'Account section', 'Footer'],
    pages: ['Home', 'Shop', 'Categories', 'Product Details', 'Search Results', 'Shopping Cart', 'Wishlist', 'Checkout', 'Orders', 'Login'],
    features: ['Product Search & Suggestions', 'Category & Price Filtering', 'Product Ratings & Reviews', 'Shopping Cart & Checkout', 'Wishlist Management', 'Order Tracking'],
    designSummary: ['E-commerce-focused layout', 'Dense product grid', 'Search-focused navigation', 'Product-oriented content structure'],
    uxPatterns: ['Header search bar with category filter', 'Quick add-to-cart feedback', 'Multi-facet catalog filtering', 'Responsive mobile product grid']
  },
  {
    pattern: /(^|\.)shopify\.(com|in|org|net|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Shopify',
    category: 'Ecommerce',
    categoryLabel: 'E-commerce Platform',
    businessType: 'Commerce & Storefront SaaS',
    purpose: 'E-commerce platform enabling merchants to launch storefronts, manage products, accept payments, and track orders.',
    targetAudience: 'Merchants, DTC brands, and online store owners',
    userRoles: ['Visitor', 'Merchant', 'Administrator'],
    components: ['Main navigation bar', 'Hero showcase', 'Storefront templates', 'Product cards', 'Pricing tiers', 'Merchant dashboard preview', 'Footer'],
    pages: ['Home', 'Shop', 'Product Details', 'Pricing', 'Dashboard', 'Login', 'Signup', 'Contact Us'],
    features: ['Storefront Builder Showcase', 'Catalog & Inventory Controls', 'Checkout & Payment Integration', 'Merchant Analytics'],
    designSummary: ['High-conversion commerce layout', 'Product & merchant showcase blocks', 'Clear primary CTA hierarchy'],
    uxPatterns: ['Sticky navigation bar', 'Feature comparison cards', 'Interactive pricing toggle']
  },
  {
    pattern: /(^|\.)(youtube|vimeo|twitch)\.(com|tv|in|org|net|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Video Streaming Platform',
    category: 'Social',
    categoryLabel: 'Video Streaming Platform',
    businessType: 'Video Hosting & Streaming Media',
    purpose: 'Video streaming platform for discovering, watching, liking, commenting on, and subscribing to video channels.',
    targetAudience: 'Viewers, subscribers, and content creators',
    userRoles: ['Viewer', 'Creator', 'Administrator'],
    components: ['Search navigation', 'Collapsible sidebar navigation', 'Category filter pills', 'Video thumbnail cards', 'Channel avatars', 'Video player view', 'Comments section', 'Subscribe button'],
    pages: ['Home', 'Explore', 'Video Watch', 'Subscriptions', 'Library', 'Channel Profile', 'Login'],
    features: ['Video Search & Filtering', 'Channel Subscriptions', 'Watch History & Playlists', 'Comments & Likes', 'Responsive Video Grid'],
    designSummary: ['Media-first video grid', 'Left sidebar + top search bar layout', 'Thumbnail-driven visual hierarchy'],
    uxPatterns: ['Horizontal category chip bar', 'Collapsible sidebar navigation', 'Infinite-ready media card grid']
  },
  {
    pattern: /(^|\.)(netflix|primevideo|disneyplus|hulu|hotstar|max)\.(com|in|org|net|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Entertainment Streaming',
    category: 'Social',
    categoryLabel: 'Entertainment Streaming Platform',
    businessType: 'Subscription Entertainment Media',
    purpose: 'Entertainment streaming platform featuring movie/series catalogs, categorized carousels, watchlists, and subscription plans.',
    targetAudience: 'Subscribers and entertainment viewers',
    userRoles: ['Viewer', 'Subscriber', 'Administrator'],
    components: ['Hero media spotlight', 'Navigation bar', 'Horizontal content rows', 'Show & movie cards', 'Watchlist button', 'Plan comparison', 'Footer'],
    pages: ['Home', 'Browse', 'Movies & Series', 'Details', 'My List', 'Pricing', 'Login'],
    features: ['Featured Spotlight Hero', 'Categorized Media Carousels', 'Personal Watchlist', 'Search & Genre Filtering'],
    designSummary: ['Dark cinematic media canvas', 'Large hero spotlight banner', 'Poster-oriented content carousels'],
    uxPatterns: ['Genre filter navigation', 'Hover card previews', 'Responsive poster grid']
  },
  {
    pattern: /(^|\.)(coursera|udemy|edx|khanacademy|udacity|skillshare|brilliant)\.(org|com|in|edu|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Online Education Platform',
    category: 'Education',
    categoryLabel: 'Online Education Platform',
    businessType: 'Online Learning & MOOC Marketplace',
    purpose: 'Online education platform providing structured courses, video lessons, quizzes, certificates, and student progress tracking.',
    targetAudience: 'Students, lifelong learners, and instructors',
    userRoles: ['Student', 'Teacher', 'Administrator'],
    components: ['Search navigation', 'Course category tabs', 'Course cards', 'Instructor ratings', 'Progress bars', 'Learning dashboard', 'Certificate badges', 'Footer'],
    pages: ['Home', 'Course Catalogue', 'Course Details', 'My Courses', 'Learning Progress', 'Assignments', 'Assessments', 'Student Dashboard', 'Login'],
    features: ['Course Discovery & Filters', 'Enrollment & Syllabus', 'Video Lessons & Quizzes', 'Progress Tracking & Certificates'],
    designSummary: ['Structured academic layout', 'Course catalog cards with ratings & duration', 'Clear learner dashboard hierarchy'],
    uxPatterns: ['Topic filter tabs', 'Role-aware learner navigation', 'Module progress tracking']
  },
  {
    pattern: /(^|\.)linkedin\.(com|in|org|net|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Professional Networking',
    category: 'Social',
    categoryLabel: 'Professional Networking Platform',
    businessType: 'Professional Social Network',
    purpose: 'Professional networking platform connecting members through profiles, activity feeds, messaging, groups, and industry content.',
    targetAudience: 'Professionals, founders, mentors, and recruiters',
    userRoles: ['Member', 'Recruiter', 'Administrator'],
    components: ['Search header', 'Navigation bar with icons', 'Profile summary card', 'Activity feed', 'Connection cards', 'Messaging drawer', 'Notifications'],
    pages: ['Community Home', 'My Network', 'Messaging', 'Notifications', 'User Profile', 'Groups', 'Login'],
    features: ['Member Profiles & Headlines', 'Activity Feed & Posting', 'Network Connections', 'Direct Messaging', 'Notifications Center'],
    designSummary: ['Three-column social feed layout', 'Compact top utility header', 'Card-based professional profiles'],
    uxPatterns: ['Sticky icon navigation', 'Multi-column desktop feed', 'Mobile bottom/drawer navigation']
  },
  {
    pattern: /(^|\.)(airbnb|booking|expedia|tripadvisor|hotels|vrbo)\.(com|in|org|net|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Travel Marketplace',
    category: 'Ecommerce',
    categoryLabel: 'Travel Accommodation Marketplace',
    businessType: 'Travel & Stay Booking Marketplace',
    purpose: 'Travel accommodation marketplace for searching stays, browsing photo cards, filtering dates/prices, viewing details, and booking reservations.',
    targetAudience: 'Travelers and property hosts',
    userRoles: ['Traveler', 'Host', 'Administrator'],
    components: ['Search bar with dates & guests', 'Category icon ribbon', 'Listing photo cards', 'Prices per night', 'Star ratings', 'Map / filter controls', 'Booking widget', 'Wishlist hearts', 'Footer'],
    pages: ['Home', 'Listings', 'Stay Details', 'Search Results', 'Wishlist', 'Bookings', 'Contact Us', 'Login'],
    features: ['Destination & Date Search', 'Category & Price Filtering', 'Listing Photo Galleries & Ratings', 'Wishlist Saving', 'Reservation Checkout Flow'],
    designSummary: ['Visual image-first marketplace grid', 'Prominent pill search bar', 'Clean light surface with high-contrast pricing'],
    uxPatterns: ['Horizontal icon category scroller', 'Card wishlist toggle', 'Sticky booking summary panel']
  },
  {
    pattern: /(^|\.)(github|gitlab|bitbucket|stackoverflow)\.(com|org|io|net|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Developer Platform',
    category: 'SaaS',
    categoryLabel: 'Developer Platform',
    businessType: 'Code Hosting & Developer Collaboration',
    purpose: 'Developer platform for hosting repositories, reviewing code changes, tracking issues, exploring documentation, and collaborating in teams.',
    targetAudience: 'Software developers, open-source maintainers, and engineering teams',
    userRoles: ['Developer', 'Maintainer', 'Administrator'],
    components: ['Top search & command bar', 'Repository tabs', 'Code/file list cards', 'Issue & PR tables', 'Activity metrics', 'Sidebar directory', 'Footer'],
    pages: ['Home', 'Dashboard', 'Repositories', 'Issues', 'Documentation', 'Pricing', 'User Profile', 'Login'],
    features: ['Repository Search & Discovery', 'Issue & Task Tracking', 'Documentation Hub', 'Developer Profiles & Teams'],
    designSummary: ['Structured technical interface', 'Monospace accents & hairline borders', 'Dense scannable directory views'],
    uxPatterns: ['Tab-based resource navigation', 'Keyboard-friendly search bar', 'Compact status badges']
  },
  {
    pattern: /(^|\.)(medium|substack|nytimes|bbc|theverge|techcrunch|wired)\.(com|org|co\.uk|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Editorial Publication',
    category: 'Blog',
    categoryLabel: 'Editorial & Publishing Platform',
    businessType: 'Digital Media & Articles',
    purpose: 'Editorial publishing platform featuring curated stories, topic categories, long-form article views, author profiles, and newsletter subscriptions.',
    targetAudience: 'Readers, writers, and subscribers',
    userRoles: ['Reader', 'Author', 'Editor'],
    components: ['Editorial masthead', 'Topic navigation', 'Featured article hero', 'Article card grid', 'Author bylines', 'Reading time badges', 'Newsletter signup', 'Footer'],
    pages: ['Home', 'Blog', 'Blog Details', 'About Us', 'Contact Us'],
    features: ['Topic Filtering & Search', 'Long-Form Article Reader', 'Newsletter Subscription', 'Author Profiles'],
    designSummary: ['Editorial typography-led layout', 'Generous reading whitespace', 'Ruled article sections'],
    uxPatterns: ['Topic tab bar', 'Clean reading column width', 'Inline newsletter CTA']
  },
  {
    pattern: /(^|\.)(behance|dribbble|cargo|read\.cv)(\.(net|com|site|org))?$/i,
    brand: 'Portfolio Showcase',
    category: 'Portfolio',
    categoryLabel: 'Personal Portfolio',
    businessType: 'Creative Showcase & Case Studies',
    purpose: 'Personal creative portfolio presenting selected works, case studies, biography, capabilities, and client inquiry contact form.',
    targetAudience: 'Prospective clients, creative directors, and studios',
    userRoles: ['Visitor', 'Owner'],
    components: ['Minimal header navigation', 'Hero introduction', 'Gallery project cards', 'Case study layout', 'About section', 'Inquiry contact form', 'Footer'],
    pages: ['Home', 'Portfolio', 'About Us', 'Contact Us'],
    features: ['Project Gallery & Filters', 'Case Study Details', 'Direct Inquiry Form'],
    designSummary: ['Minimal gallery aesthetic', 'Expressive display typography', 'Whitespace-rich image cards'],
    uxPatterns: ['Smooth project reveal hover', 'Minimal top navigation', 'Focused inquiry flow']
  },
  {
    pattern: /(^|\.)(zomato|swiggy|doordash|ubereats|opentable|yelp|grubhub)\.(com|in|org|net|co\.[a-z]{2}|[a-z]{2})$/i,
    brand: 'Restaurant & Dining',
    category: 'Restaurant',
    categoryLabel: 'Restaurant & Food Ordering Platform',
    businessType: 'Dining, Menu & Online Ordering',
    purpose: 'Restaurant website featuring curated food menus, categories, table reservations, online cart ordering, and live order tracking.',
    targetAudience: 'Diners, food lovers, and local customers',
    userRoles: ['Guest', 'Customer', 'Staff'],
    components: ['Header navigation', 'Hero dining banner', 'Food category tabs', 'Menu cards', 'Reservation form', 'Cart summary', 'Order tracking bar', 'Footer'],
    pages: ['Home', 'Menu', 'Reservations', 'Shopping Cart', 'Order Tracking', 'Contact Us'],
    features: ['Categorized Food Menu', 'Table Reservations', 'Cart & Food Ordering', 'Order Status Tracking'],
    designSummary: ['Appetizing editorial food layout', 'Menu category tabs', 'Warm dining call-to-actions'],
    uxPatterns: ['Dietary filter pills', 'Quick add-to-order controls', 'Date/time reservation picker']
  }
];

export function matchKnownDomainProfile(urlOrText: string): DomainCategoryProfile | null {
  if (!urlOrText) return null;
  let host = urlOrText.trim().toLowerCase();
  try {
    const normalized = /^https?:\/\//i.test(host) ? host : `https://${host}`;
    host = new URL(normalized).hostname.toLowerCase();
  } catch {
    // keep raw string fallback
  }
  for (const prof of KNOWN_REFERENCE_PROFILES) {
    if (prof.pattern.test(host)) return prof;
  }
  // Check exact brand mentions only when input is free text (not a spoofed hostname like amazon.com.evil.com)
  if (!/\s/.test(urlOrText.trim())) return null;
  if (/\bamazon\.(com|in|co\.uk|de|fr|ca|jp)\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[0];
  if (/\bflipkart\.com\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[0];
  if (/\bshopify\.com\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[1];
  if (/\byoutube\.com\b|\byoutu\.be\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[2];
  if (/\bnetflix\.com\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[3];
  if (/\bcoursera\.org\b|\budemy\.com\b|\bedx\.org\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[4];
  if (/\blinkedin\.com\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[5];
  if (/\bairbnb\.(com|co\.in|co\.uk)\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[6];
  if (/\bgithub\.com\b(?!\.[a-z])/i.test(urlOrText)) return KNOWN_REFERENCE_PROFILES[7];
  return null;
}

export function extractDomainBrandName(url: string): string {
  try {
    const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const host = new URL(normalized).hostname.replace(/^www\./i, '');
    const core = host.split('.')[0] || host;
    return core.charAt(0).toUpperCase() + core.slice(1);
  } catch {
    return 'Reference Site';
  }
}

export function inferCategoryFromSignals(params: {
  url?: string;
  title?: string;
  metaDescription?: string;
  visibleText?: string;
  jsonLdTypes?: string[];
  userDescription?: string;
  explicitCategory?: WebsiteCategory;
}): {
  category: WebsiteCategory;
  categoryLabel: string;
  businessType: string;
  confidence: 'high' | 'medium' | 'low';
  evidence: string;
  profile: DomainCategoryProfile | null;
} {
  const { url = '', title = '', metaDescription = '', visibleText = '', jsonLdTypes = [], userDescription = '', explicitCategory } = params;

  // 1. Explicit user-selected category wins if valid
  if (explicitCategory && ['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Restaurant', 'Business', 'Blog', 'Social', 'Custom'].includes(explicitCategory)) {
    const prof = matchKnownDomainProfile(url);
    return {
      category: explicitCategory,
      categoryLabel: prof?.category === explicitCategory ? prof.categoryLabel : explicitCategory,
      businessType: prof?.businessType || `${explicitCategory} Website`,
      confidence: 'high',
      evidence: 'Explicitly selected by user',
      profile: prof
    };
  }

  // 2. Canonical known domain match (never confuse Amazon/YouTube/Coursera/Airbnb/GitHub!)
  const domainProfile = matchKnownDomainProfile(url);
  if (domainProfile) {
    return {
      category: domainProfile.category,
      categoryLabel: domainProfile.categoryLabel,
      businessType: domainProfile.businessType,
      confidence: 'high',
      evidence: `Matched verified domain signature (${extractDomainBrandName(url)})`,
      profile: domainProfile
    };
  }

  // 3. JSON-LD Schema.org @type evidence
  const ld = jsonLdTypes.map((t) => String(t).toLowerCase()).join(' ');
  if (/\b(store|product|offer|shoppingcenter|onlinestore)\b/.test(ld)) {
    return { category: 'Ecommerce', categoryLabel: 'E-commerce Store', businessType: 'Online Store', confidence: 'high', evidence: 'Detected Schema.org Store/Product markup', profile: null };
  }
  if (/\b(course|educationalorganization|school|collegeoruniversity)\b/.test(ld)) {
    return { category: 'Education', categoryLabel: 'Online Education Platform', businessType: 'Education / LMS', confidence: 'high', evidence: 'Detected Schema.org Course/Education markup', profile: null };
  }
  if (/\b(lodgingbusiness|hotel|vacationrental|touristattraction)\b/.test(ld)) {
    return { category: 'Ecommerce', categoryLabel: 'Travel Accommodation Marketplace', businessType: 'Travel & Booking', confidence: 'high', evidence: 'Detected Schema.org Lodging/Travel markup', profile: null };
  }
  if (/\b(blogposting|newsarticle|article)\b/.test(ld)) {
    return { category: 'Blog', categoryLabel: 'Editorial / Blog', businessType: 'Digital Publication', confidence: 'high', evidence: 'Detected Schema.org Article/BlogPosting markup', profile: null };
  }
  if (/\b(restaurant|foodestablishment|bakery|cafeorcoffeeshop|menu)\b/.test(ld)) {
    return { category: 'Restaurant', categoryLabel: 'Restaurant & Food Ordering', businessType: 'Dining & Food Service', confidence: 'high', evidence: 'Detected Schema.org Restaurant markup', profile: null };
  }

  // 4. Weighted multi-signal scoring from extracted title + meta + visible HTML text (STRICTLY isolated from old projects!)
  const corpus = `${title} ${metaDescription} ${visibleText.slice(0, 6000)} ${userDescription}`.toLowerCase();
  const count = (rx: RegExp) => (corpus.match(new RegExp(rx.source, 'gi')) || []).length;

  const scored: Array<{ category: WebsiteCategory; label: string; score: number }> = [
    {
      category: 'Ecommerce',
      label: 'E-commerce Marketplace',
      score:
        count(/\b(add to cart|shopping cart|cart|checkout|wishlist|buy now|shop now|free shipping|marketplace|products?|storefront|deals|best sellers|order tracking)\b/) * 4 +
        count(/(\$|₹|€|£)\s?\d+/) * 2
    },
    {
      category: 'Social',
      label: 'Video / Social Platform',
      score:
        count(/\b(watch|videos?|subscribe|channel|playlist|streaming|movies?|series|community|feed|network|discussions|forum)\b/) * 3
    },
    {
      category: 'Education',
      label: 'Online Education Platform',
      score:
        count(/\b(coursera|online course|courses|curriculum|syllabus|enroll|enrollment|lms|gradebook|attendance|assignment|certificate|tuition|university|academy|lessons?)\b/) * 3
    },
    {
      category: 'Portfolio',
      label: 'Personal Portfolio',
      score:
        count(/\b(portfolio|case stud(y|ies)|selected works?|freelance|photographer|ux designer|architect|resume|cv|my work|hire me)\b/) * 4
    },
    {
      category: 'Blog',
      label: 'Editorial & Publishing Platform',
      score:
        count(/\b(blog|magazine|journal|articles?|newsletter|editorial|essays?|stories|published|read more)\b/) * 3
    },
    {
      category: 'SaaS',
      label: 'SaaS / Developer Platform',
      score:
        count(/\b(saas|api|developer|repository|repositories|pull request|pricing|free trial|enterprise|workflow|cloud platform|integrations|billing|documentation)\b/) * 3
    },
    {
      category: 'Restaurant',
      label: 'Restaurant & Food Ordering',
      score:
        count(/\b(restaurant|menu|food|dishes?|appetizers?|entrees?|desserts?|reservation|book a table|dine in|takeout|delivery|chef|cuisine|cafe|bistro|bakery)\b/) * 4
    },
    {
      category: 'Business',
      label: 'Business Website',
      score:
        count(/\b(agency|consulting|clinic|dental|law firm|company|corporate|services|book a call|our team|clients)\b/) * 2
    }
  ];

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  if (top && top.score >= 3) {
    return {
      category: top.category,
      categoryLabel: top.label,
      businessType: top.label,
      confidence: top.score >= 12 ? 'high' : 'medium',
      evidence: `Weighted HTML/content keyword score (${top.score})`,
      profile: null
    };
  }

  return {
    category: 'Custom',
    categoryLabel: 'Custom Website',
    businessType: 'General Web Application',
    confidence: 'low',
    evidence: 'Insufficient domain or content signals detected',
    profile: null
  };
}

export function buildReferenceConsistencyError(
  referenceAnalysis: WebsiteAnalysisReport | undefined,
  spec: ProjectSpecification
): string | null {
  if (!referenceAnalysis || referenceAnalysis.detectedCategory === 'Custom') return null;
  if (referenceAnalysis.detectedCategory !== spec.category) {
    return `Category mismatch blocked: Reference URL "${referenceAnalysis.target}" is "${referenceAnalysis.categoryLabel || referenceAnalysis.detectedCategory}" (${referenceAnalysis.detectedCategory}), but the specification switched to "${spec.category}". Confirm or correct the category before generating.`;
  }
  return null;
}

export function validateReferenceVsConfig(
  spec: ProjectSpecification,
  customization: BuildexCustomization,
  referenceAnalysis?: WebsiteAnalysisReport
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  const mismatch = buildReferenceConsistencyError(referenceAnalysis, spec);
  if (mismatch) issues.push(mismatch);

  if (referenceAnalysis?.detectedCategory === 'Ecommerce' && !customization.ux.search) {
    issues.push('Reference is an E-commerce site — search functionality should remain enabled.');
  }
  return { valid: issues.length === 0, issues };
}

export function createClientFallbackReferenceAnalysis(params: {
  url: string;
  description?: string;
  referenceMode?: ReferenceMode;
  errorMessage?: string;
}): WebsiteAnalysisReport {
  const rawTrimmed = params.url.trim();
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(rawTrimmed) || /^(javascript|data|vbscript|file):/i.test(rawTrimmed);
  const normalized = hasScheme ? rawTrimmed : `https://${rawTrimmed}`;
  const brand = extractDomainBrandName(normalized);
  const inferred = inferCategoryFromSignals({
    url: normalized,
    userDescription: params.description || ''
  });
  const prof = inferred.profile;

  return {
    id: `rep_${Date.now()}`,
    projectId: 'draft',
    sourceType: 'url',
    target: normalized,
    status: prof ? 'completed' : 'failed',
    errorMessage: prof
      ? undefined
      : params.errorMessage ||
        'This URL could not be fetched directly. Upload a screenshot or paste a short description so BUILDEX can analyze it accurately without inventing details.',
    accessStatus: params.errorMessage ? 'blocked' : 'unreachable',
    referenceMode: params.referenceMode || 'recreate',
    websiteName: prof ? `${brand} Reference` : brand,
    summary: prof
      ? `${inferred.categoryLabel} (${brand}) — direct live HTML fetching was unavailable (${params.errorMessage || 'client-only environment'}). Verified domain profile applied for category, structure, and components without inventing scraped colours.`
      : `Could not inspect ${normalized}.`,
    detectedCategory: inferred.category,
    categoryLabel: inferred.categoryLabel,
    businessType: inferred.businessType,
    purpose: prof?.purpose,
    targetAudience: prof?.targetAudience,
    userRoles: prof?.userRoles,
    qualityScore: prof ? 78 : 0,
    colors: [],
    fonts: [],
    pages: (prof?.pages || ['Home']).map((label) => ({
      path: label === 'Home' ? '/' : `/${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      label,
      isAuthGated: /login|signup|account|orders|dashboard/i.test(label)
    })),
    components: prof?.components || [],
    designSummary: prof?.designSummary || [],
    uxPatterns: prof?.uxPatterns || [],
    suggestedFeatures: prof?.features || [],
    observableApis: [],
    detectedTech: [],
    matches: prof
      ? [
          {
            category: 'Design',
            detectedElement: `${brand} (${inferred.categoryLabel})`,
            matchedWith: prof.designSummary.join(', '),
            result: 'Match Found',
            sourceClassification: 'Inferred'
          },
          {
            category: 'Components',
            detectedElement: prof.components.slice(0, 5).join(', '),
            matchedWith: `${prof.components.length} verified domain components`,
            result: 'Match Found',
            sourceClassification: 'Inferred'
          },
          {
            category: 'Typography & Colour',
            detectedElement: 'Live HTML stylesheet not accessible',
            matchedWith: 'Upload a screenshot for exact pixel colour/font extraction',
            result: 'Not Detected',
            sourceClassification: 'Not Accessible'
          }
        ]
      : [],
    limitations: [
      params.errorMessage
        ? `Direct URL fetch unavailable: ${params.errorMessage}. No colours or private backend details were fabricated.`
        : 'Direct URL HTML was unavailable from the browser; upload a screenshot to inspect exact colours and typography.'
    ],
    recommendations: [
      {
        title: 'Upload a Screenshot for Exact Visuals',
        description: 'Sites with strict bot protection block automated fetchers. Attach a screenshot to refine exact colours, spacing, and typography.'
      },
      {
        title: 'Confirm Category Before Generating',
        description: `Verified category locked to "${inferred.categoryLabel}" so generation stays aligned with ${brand}.`
      }
    ],
    createdAt: new Date().toISOString()
  };
}
