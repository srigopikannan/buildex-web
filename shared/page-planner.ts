import type {
  BuildexCustomization,
  LayoutSectionConfig,
  LayoutSectionType,
  PagePlanSection,
  PagePlanSectionType,
  PlannedPage,
  ProjectSpecification,
  WebsiteAnalysisReport,
  WebsiteCategory,
  WebsitePageItem,
  WebsitePagePlan
} from '../src/types/buildex.js';

export const CATEGORY_COMPONENT_LIBRARY: Record<WebsiteCategory, string[]> = {
  Ecommerce: [
    'ProductCard',
    'ProductGallery',
    'ShoppingCart',
    'ProductSearch',
    'ProductFilters',
    'OrderCard',
    'CheckoutForm',
    'WishlistButton',
    'PriceSummary',
    'RatingBadge',
    'PromoBanner',
    'CategoryNav'
  ],
  Education: [
    'CourseCard',
    'AssignmentCard',
    'LearningProgress',
    'StudentDashboard',
    'LessonViewer',
    'QuizPanel',
    'GradeTable',
    'AttendanceList',
    'InstructorCard',
    'ResourceList'
  ],
  SaaS: [
    'PricingCard',
    'FeatureGrid',
    'AnalyticsDashboard',
    'SubscriptionPanel',
    'AccountSettings',
    'MetricCard',
    'IntegrationsGrid',
    'ApiKeyPanel',
    'ComparisonTable',
    'TeamInviteForm'
  ],
  Portfolio: [
    'ProjectCard',
    'SkillsSection',
    'ExperienceTimeline',
    'TestimonialSection',
    'ContactSection',
    'CaseStudyHero',
    'MediaGallery',
    'ResumeDownload'
  ],
  Restaurant: [
    'MenuCard',
    'FoodCategory',
    'CartSummary',
    'ReservationForm',
    'OrderTracking',
    'ChefHighlight',
    'HoursAndMap',
    'DietaryBadge'
  ],
  Social: [
    'FeedCard',
    'ChannelCard',
    'VideoPlayer',
    'SearchHeader',
    'CommentThread',
    'SubscribeButton',
    'ProfileSummary',
    'NotificationList'
  ],
  Business: [
    'ServiceCard',
    'TrustMetrics',
    'TeamCard',
    'TestimonialSection',
    'ConsultationForm',
    'CaseStudyCard',
    'FaqAccordion'
  ],
  Blog: [
    'ArticleCard',
    'ArticleReader',
    'TopicTabs',
    'AuthorByline',
    'NewsletterForm',
    'ReadingTimeBadge',
    'SearchBar'
  ],
  Custom: [
    'HeroBanner',
    'FeatureCard',
    'DataTable',
    'ContactForm',
    'SearchBar',
    'ActionButton',
    'NavigationBar',
    'FooterLinks'
  ]
};

const EDUCATION_ONLY_TOKENS = /\b(enrolled courses?|pending assignments?|overall progress|course progress|gradebook|attendance list|data structures\s*&\s*algorithms|database management systems|coursecard|assignmentcard|learningprogress|studentdashboard|lessonviewer|cs301|cs304|ai302|ec205)\b/i;

function makeId(prefix: string, idx: number): string {
  return `${prefix}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
}

function toSlug(name: string, isHome?: boolean): string {
  if (isHome) return '/';
  const slug = (name || 'page')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `/${slug}` : '/page';
}

function sec(
  id: string,
  name: string,
  type: PagePlanSectionType,
  components: string[],
  description?: string
): PagePlanSection {
  return { id, name, type, description, components };
}

function buildEcommercePages(spec: ProjectSpecification): PlannedPage[] {
  const brand = spec.websiteName || 'Marketplace';
  const pages: PlannedPage[] = [
    {
      id: 'pp_ecom_home',
      slug: '/',
      name: 'Home',
      purpose: `Introduce ${brand} and help shoppers discover products quickly.`,
      description: 'Primary storefront landing page with search, categories, promotions, deals, best sellers, and curated recommendations.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Live product search', 'Category filter shortcuts', 'Quick Add to Cart', 'Wishlist toggle'],
      sections: [
        sec('sec_ecom_nav', 'Main Navigation', 'navigation', ['Logo', 'ProductSearch', 'CategoryNav', 'Account Button', 'ShoppingCart'], 'Sticky storefront header with category navigation and cart counter.'),
        sec('sec_ecom_hero', 'Promotional Hero Banner', 'hero', ['PromoBanner', 'Headline', 'Shop Now CTA', 'Deals CTA'], 'Featured seasonal campaign and marketplace value proposition.'),
        sec('sec_ecom_cats', 'Product Categories', 'categories', ['CategoryNav', 'Category Tiles', 'Department Icons'], 'Quick visual jump into major shopping departments.'),
        sec('sec_ecom_deals', "Today's Deals", 'deals', ['ProductCard', 'Discount Badge', 'PriceSummary', 'WishlistButton'], 'Time-limited offers with clear discount pricing.'),
        sec('sec_ecom_featured', 'Featured Products', 'catalog', ['ProductCard', 'RatingBadge', 'Price Label', 'Add to Cart Button'], 'Highlighted multi-category product showcase.'),
        sec('sec_ecom_bestsellers', 'Best Sellers', 'catalog', ['ProductCard', 'RatingBadge', 'Quick View Button', 'WishlistButton'], 'Top-rated customer favourites.'),
        sec('sec_ecom_footer', 'Footer', 'footer', ['Footer Links', 'Newsletter Input', 'Support Links', 'Payment Badges'], 'Storefront sitemap, policies, and customer support links.')
      ]
    },
    {
      id: 'pp_ecom_products',
      slug: '/all-products',
      name: 'All Products',
      purpose: 'Browse, search, filter, and sort the complete product catalog.',
      description: 'Filterable catalog page supporting department filters, price range, customer rating filters, and sorting.',
      navigationGroup: 'primary',
      interactions: ['Faceted filtering', 'Price & rating filters', 'Sort dropdown', 'Pagination', 'Add to Cart'],
      sections: [
        sec('sec_prod_hdr', 'Page Header & Search', 'search', ['ProductSearch', 'Result Count', 'Sort Dropdown'], 'Search bar and active query summary.'),
        sec('sec_prod_filters', 'Product Filters', 'filters', ['Category Selector', 'Price Filter', 'Rating Filter', 'Clear Filters Button'], 'Sidebar or drawer controls for narrowing products.'),
        sec('sec_prod_grid', 'Product Grid', 'catalog', ['ProductCard', 'RatingBadge', 'WishlistButton', 'Add to Cart Button', 'Pagination'], 'Responsive multi-column product listing grid.')
      ]
    },
    {
      id: 'pp_ecom_detail',
      slug: '/product-details',
      name: 'Product Details',
      purpose: 'Display complete product imagery, pricing, specifications, and customer reviews.',
      description: 'Dedicated product detail page with gallery, variant/quantity selection, purchase controls, specifications, and reviews.',
      navigationGroup: 'secondary',
      interactions: ['Gallery thumbnail switch', 'Quantity selector', 'Add to Cart', 'Buy Now', 'Write review'],
      sections: [
        sec('sec_pd_gallery', 'Product Image Gallery', 'gallery', ['ProductGallery', 'Zoom Preview', 'Thumbnail Strip'], 'High-clarity multi-angle product visuals.'),
        sec('sec_pd_info', 'Product Information & Pricing', 'features', ['Product Title', 'PriceSummary', 'Discount Badge', 'RatingBadge', 'Quantity Selector', 'Add to Cart Button', 'Buy Now Button'], 'Primary purchasing panel with availability and delivery estimate.'),
        sec('sec_pd_specs', 'Description & Specifications', 'custom', ['Product Description', 'Specifications Table', 'Warranty Details'], 'Structured technical and material details.'),
        sec('sec_pd_reviews', 'Customer Reviews', 'reviews', ['Rating Summary', 'Review Cards', 'Verified Purchase Badge'], 'Shopper feedback and rating distribution.'),
        sec('sec_pd_related', 'Related Products', 'catalog', ['ProductCard', 'WishlistButton'], 'Recommended items in similar categories.')
      ]
    },
    {
      id: 'pp_ecom_cart',
      slug: '/cart',
      name: 'Shopping Cart',
      purpose: 'Review selected items, adjust quantities, and proceed to checkout.',
      description: 'Dedicated cart page showing selected products, quantity controls, item removal, subtotal breakdown, and checkout CTA.',
      navigationGroup: 'primary',
      interactions: ['Increment/decrement quantity', 'Remove item', 'Save for later', 'Proceed to Checkout'],
      sections: [
        sec('sec_cart_items', 'Cart Items', 'cart-items', ['Cart Item Cards', 'Quantity Selector', 'Remove Button', 'WishlistButton'], 'List of products currently in the customer bag.'),
        sec('sec_cart_sum', 'Price Summary & Checkout', 'checkout-form', ['PriceSummary', 'Delivery Estimate', 'Promo Code Input', 'Checkout Button'], 'Subtotal, shipping, tax estimate, and checkout action.')
      ]
    },
    {
      id: 'pp_ecom_checkout',
      slug: '/checkout',
      name: 'Checkout',
      purpose: 'Allow customers to enter delivery details, choose payment, and confirm an order.',
      description: 'Structured checkout flow with shipping address, contact form, payment method selection, order summary, and confirmation.',
      navigationGroup: 'secondary',
      interactions: ['Address validation', 'Payment method toggle', 'Place Order confirmation'],
      sections: [
        sec('sec_chk_addr', 'Delivery Address & Contact', 'checkout-form', ['CheckoutForm', 'Address Form', 'Contact Form'], 'Shipping destination and delivery contact fields.'),
        sec('sec_chk_pay', 'Payment Method', 'checkout-form', ['Payment Selection', 'Card/UPI/COD Options', 'Place Order Button'], 'Secure payment mode chooser and final confirmation button.'),
        sec('sec_chk_sum', 'Order Summary', 'cart-items', ['Order Summary Card', 'PriceSummary', 'Item Thumbnails'], 'Final review of items and payable total.')
      ]
    },
    {
      id: 'pp_ecom_orders',
      slug: '/orders',
      name: 'My Orders',
      purpose: 'Track active shipments and review past purchases and returns.',
      description: 'Customer order history page displaying order cards, fulfilment status badges, delivery timelines, and return actions.',
      navigationGroup: 'account',
      interactions: ['Filter by order status', 'View tracking timeline', 'Request return/refund'],
      sections: [
        sec('sec_ord_list', 'Order History', 'orders', ['OrderCard', 'Order Status Badge', 'Product Summary', 'Order Details Button'], 'Chronological list of completed and active orders.'),
        sec('sec_ord_track', 'Delivery Tracking & Returns', 'timeline', ['Tracking Progress Bar', 'Return & Refund Action'], 'Live fulfilment stage indicator and support link.')
      ]
    },
    {
      id: 'pp_ecom_account',
      slug: '/account',
      name: 'Customer Account',
      purpose: 'Manage profile information, saved addresses, and security preferences.',
      description: 'Self-service customer portal for profile updates, saved delivery addresses, notification preferences, and sign-in security.',
      navigationGroup: 'account',
      interactions: ['Update profile details', 'Manage saved addresses', 'Save security settings'],
      sections: [
        sec('sec_acc_profile', 'Profile Information', 'profile', ['Profile Card', 'Personal Details Form', 'Save Changes Button'], 'Editable customer contact details and avatar.'),
        sec('sec_acc_addr', 'Saved Addresses', 'custom', ['Address Cards', 'Add Address Button', 'Set Default Toggle'], 'Reusable shipping locations for fast checkout.'),
        sec('sec_acc_sec', 'Account & Security Settings', 'custom', ['Password Update Form', 'Notification Toggles', 'Settings Controls'], 'Privacy and account protection preferences.')
      ]
    },
    {
      id: 'pp_ecom_wishlist',
      slug: '/wishlist',
      name: 'Wishlist',
      purpose: 'Save favourite products for later comparison or quick ordering.',
      description: 'Curated shopper wishlist allowing quick transfer from saved list to shopping cart.',
      navigationGroup: 'secondary',
      interactions: ['Remove saved item', 'Move to Cart'],
      sections: [
        sec('sec_wish_grid', 'Saved Items', 'catalog', ['ProductCard', 'WishlistButton', 'Move to Cart Button', 'PriceSummary'], 'Persisted list of bookmarked items.')
      ]
    },
    {
      id: 'pp_ecom_contact',
      slug: '/contact',
      name: 'Contact Us',
      purpose: 'Provide customer support, order help, and contact inquiry submission.',
      description: 'Customer help center with inquiry form, order-support links, and policy shortcuts.',
      navigationGroup: 'footer',
      interactions: ['Validated inquiry form', 'FAQ quick links'],
      sections: [
        sec('sec_ec_contact', 'Customer Support Form', 'custom', ['Contact Form', 'Order Reference Input', 'Submit Button'], 'Direct support request form with live validation.')
      ]
    }
  ];
  return pages;
}

function buildEducationPages(spec: ProjectSpecification): PlannedPage[] {
  const brand = spec.websiteName || 'Learning Platform';
  return [
    {
      id: 'pp_edu_dash',
      slug: '/student-dashboard',
      name: 'Student Dashboard',
      purpose: `Central academic overview for ${brand} learners.`,
      description: 'Shows enrolled courses, upcoming assignments, attendance summary, and overall learning progress.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Switch active role', 'Resume course lesson', 'Open assignment details'],
      sections: [
        sec('sec_edu_kpi', 'Learning Overview', 'progress', ['StudentDashboard', 'LearningProgress', 'Stat Cards'], 'Enrolled course count, pending tasks, and overall progress.'),
        sec('sec_edu_active', 'Active Courses', 'courses', ['CourseCard', 'Progress Bar', 'Open Course Button'], 'Quick-resume cards for current semester courses.'),
        sec('sec_edu_due', 'Upcoming Assignments', 'assignments', ['AssignmentCard', 'Due Date Badge', 'Submit Button'], 'Chronological list of upcoming deadlines.')
      ]
    },
    {
      id: 'pp_edu_catalog',
      slug: '/course-catalogue',
      name: 'Course Catalogue',
      purpose: 'Browse, filter, and enroll in structured courses.',
      description: 'Discoverable course directory with department filters, instructor details, and enrollment actions.',
      navigationGroup: 'primary',
      interactions: ['Filter by subject', 'Search courses', 'Enroll in course'],
      sections: [
        sec('sec_edu_cat_hdr', 'Search & Subject Filters', 'search', ['Search Input', 'Subject Filter Tabs'], 'Filter courses by department or difficulty.'),
        sec('sec_edu_cat_grid', 'Courses Grid', 'courses', ['CourseCard', 'InstructorCard', 'Enroll Button'], 'Grid of available courses and progress indicators.')
      ]
    },
    {
      id: 'pp_edu_courses',
      slug: '/my-courses',
      name: 'My Courses',
      purpose: 'Access enrolled classes, syllabi, and lesson materials.',
      description: 'Workspace containing active student/faculty courses and quick links to videos and assignments.',
      navigationGroup: 'primary',
      interactions: ['Open lesson viewer', 'Filter active vs completed'],
      sections: [
        sec('sec_edu_my_list', 'Enrolled Courses', 'courses', ['CourseCard', 'LessonViewer', 'ResourceList'], 'Cards for each active class with completion progress.')
      ]
    },
    {
      id: 'pp_edu_assign',
      slug: '/assignments',
      name: 'Assignments',
      purpose: 'View coursework instructions, submit files, and review scores.',
      description: 'Submission workflow supporting student uploads and instructor rubric evaluation.',
      navigationGroup: 'primary',
      interactions: ['Submit coursework', 'Evaluate pending submissions'],
      sections: [
        sec('sec_edu_asgn_list', 'Coursework & Submissions', 'assignments', ['AssignmentCard', 'Submission Form', 'Status Badge'], 'Pending, submitted, and evaluated tasks.')
      ]
    },
    {
      id: 'pp_edu_assess',
      slug: '/assessments',
      name: 'Assessments',
      purpose: 'Deliver interactive quizzes, tests, and instant scoring.',
      description: 'Quiz runner and score feedback view.',
      navigationGroup: 'primary',
      interactions: ['Select answers', 'Submit quiz', 'Review instant score'],
      sections: [
        sec('sec_edu_quiz', 'Interactive Quiz Panel', 'custom', ['QuizPanel', 'Timer Badge', 'Score Summary'], 'Multiple-choice questions and instant grading feedback.')
      ]
    },
    {
      id: 'pp_edu_progress',
      slug: '/learning-progress',
      name: 'Learning Progress',
      purpose: 'Visualize topic mastery, grades, and attendance trends.',
      description: 'Personal progress tracker with grade breakdown and completion milestones.',
      navigationGroup: 'primary',
      interactions: ['Filter by term', 'Inspect course grade breakdown'],
      sections: [
        sec('sec_edu_prog', 'Mastery & Milestones', 'progress', ['LearningProgress', 'GradeTable', 'AttendanceList'], 'Course-wise progress bars and milestone summary.')
      ]
    },
    {
      id: 'pp_edu_login',
      slug: '/login',
      name: 'Login',
      purpose: 'Authenticate students, instructors, and administrators.',
      description: 'Role-aware portal login screen.',
      navigationGroup: 'account',
      interactions: ['Email/password login', 'Role selector'],
      sections: [
        sec('sec_edu_login', 'Portal Sign-In', 'custom', ['Login Form', 'Password Toggle'], 'Secure authentication form.')
      ]
    }
  ];
}

function buildSaasPages(spec: ProjectSpecification): PlannedPage[] {
  const brand = spec.websiteName || 'SaaS Platform';
  return [
    {
      id: 'pp_saas_home',
      slug: '/',
      name: 'Home',
      purpose: `Communicate ${brand}'s value proposition and drive trial signups.`,
      description: 'Marketing landing page highlighting product features, metrics, customer proof, and pricing preview.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Start free trial CTA', 'Explore interactive features'],
      sections: [
        sec('sec_saas_hero', 'Product Hero', 'hero', ['Headline', 'Primary CTA', 'Product Preview Frame'], 'Clear value proposition with call to action.'),
        sec('sec_saas_feats', 'Product Features', 'features', ['FeatureGrid', 'MetricCard', 'IntegrationsGrid'], 'Core capabilities and workflow advantages.'),
        sec('sec_saas_proof', 'Customer Testimonials', 'testimonials', ['Testimonial Cards', 'Trust Logos'], 'Social proof from product teams.'),
        sec('sec_saas_cta', 'Trial Call to Action', 'cta', ['Get Started Button', 'Contact Sales Button'], 'Final conversion section.')
      ]
    },
    {
      id: 'pp_saas_pricing',
      slug: '/pricing',
      name: 'Pricing',
      purpose: 'Compare subscription tiers with monthly/annual billing toggle.',
      description: 'Transparent plan comparison cards and FAQ.',
      navigationGroup: 'primary',
      interactions: ['Toggle monthly/annual billing', 'Choose plan'],
      sections: [
        sec('sec_saas_plans', 'Subscription Plans', 'pricing', ['PricingCard', 'Billing Toggle', 'ComparisonTable'], 'Tiered plans with included quotas and perks.')
      ]
    },
    {
      id: 'pp_saas_dash',
      slug: '/dashboard',
      name: 'Dashboard',
      purpose: 'Provide live workspace metrics, usage telemetry, and recent activity.',
      description: 'Authenticated SaaS workspace hub.',
      navigationGroup: 'primary',
      interactions: ['Filter timeframe', 'Switch workspace view'],
      sections: [
        sec('sec_saas_metrics', 'Workspace Analytics', 'analytics', ['AnalyticsDashboard', 'MetricCard', 'Activity Table'], 'Key operational KPIs and live event history.')
      ]
    },
    {
      id: 'pp_saas_billing',
      slug: '/subscription',
      name: 'Subscription & Billing',
      purpose: 'Manage active plan, invoices, and payment methods.',
      description: 'Self-service subscription management console.',
      navigationGroup: 'account',
      interactions: ['Upgrade plan', 'Download invoice'],
      sections: [
        sec('sec_saas_sub', 'Subscription Management', 'pricing', ['SubscriptionPanel', 'Invoice Table', 'Payment Card'], 'Current plan status, usage limits, and billing history.')
      ]
    },
    {
      id: 'pp_saas_settings',
      slug: '/account-settings',
      name: 'Account Settings',
      purpose: 'Configure profile, team members, API keys, and security.',
      description: 'Workspace and user preferences panel.',
      navigationGroup: 'account',
      interactions: ['Update profile', 'Invite team member', 'Rotate API key'],
      sections: [
        sec('sec_saas_set', 'Workspace Settings', 'profile', ['AccountSettings', 'TeamInviteForm', 'ApiKeyPanel'], 'Profile, notifications, and access settings.')
      ]
    },
    {
      id: 'pp_saas_login',
      slug: '/login',
      name: 'Login',
      purpose: 'Sign in to workspace account.',
      description: 'Clean authentication screen.',
      navigationGroup: 'account',
      interactions: ['Sign in', 'Toggle password visibility'],
      sections: [sec('sec_saas_login', 'Sign In Form', 'custom', ['Login Form', 'SSO Buttons'], 'Account access form.')]
    }
  ];
}

function buildPortfolioPages(spec: ProjectSpecification): PlannedPage[] {
  const brand = spec.websiteName || 'Portfolio';
  return [
    {
      id: 'pp_port_home',
      slug: '/',
      name: 'Home',
      purpose: `Introduce ${brand}, highlight selected works, and invite client inquiries.`,
      description: 'Minimal editorial landing page showcasing signature projects and capabilities.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Filter projects', 'Open case study', 'Jump to contact'],
      sections: [
        sec('sec_port_hero', 'Hero Introduction', 'hero', ['Headline', 'Role Subtitle', 'View Work CTA'], 'Focused personal statement and positioning.'),
        sec('sec_port_proj', 'Selected Projects', 'gallery', ['ProjectCard', 'MediaGallery', 'Category Filter'], 'Curated showcase of recent work.'),
        sec('sec_port_skills', 'Skills & Capabilities', 'skills', ['SkillsSection', 'Tool Badges'], 'Core technical and design disciplines.'),
        sec('sec_port_test', 'Testimonials', 'testimonials', ['TestimonialSection'], 'Client and collaborator endorsements.')
      ]
    },
    {
      id: 'pp_port_projects',
      slug: '/portfolio',
      name: 'Projects',
      purpose: 'Explore complete project archive with discipline filtering.',
      description: 'Filterable gallery linking into detailed case studies.',
      navigationGroup: 'primary',
      interactions: ['Filter by discipline', 'Open project preview'],
      sections: [
        sec('sec_port_grid', 'Projects Gallery', 'gallery', ['ProjectCard', 'Filter Tabs', 'CaseStudyHero'], 'Visual index of published work.')
      ]
    },
    {
      id: 'pp_port_exp',
      slug: '/skills',
      name: 'Skills & Experience',
      purpose: 'Present career timeline, education, and technical proficiencies.',
      description: 'Structured CV/experience overview.',
      navigationGroup: 'primary',
      interactions: ['Inspect role milestones', 'Download resume'],
      sections: [
        sec('sec_port_tl', 'Experience Timeline', 'timeline', ['ExperienceTimeline', 'ResumeDownload'], 'Chronological work history and achievements.'),
        sec('sec_port_sk', 'Skills Matrix', 'skills', ['SkillsSection'], 'Grouped proficiencies and tools.')
      ]
    },
    {
      id: 'pp_port_about',
      slug: '/about',
      name: 'About',
      purpose: 'Share biography, design philosophy, and approach.',
      description: 'Personal narrative page.',
      navigationGroup: 'primary',
      interactions: ['Read bio', 'Navigate to contact'],
      sections: [
        sec('sec_port_bio', 'Biography & Philosophy', 'features', ['Profile Portrait', 'Approach Cards'], 'Personal story and working principles.')
      ]
    },
    {
      id: 'pp_port_contact',
      slug: '/contact',
      name: 'Contact',
      purpose: 'Collect freelance, consulting, or hiring inquiries.',
      description: 'Focused inquiry form and social links.',
      navigationGroup: 'primary',
      interactions: ['Validated inquiry form'],
      sections: [
        sec('sec_port_form', 'Direct Inquiry', 'custom', ['ContactSection', 'Inquiry Form', 'Social Links'], 'Message composer with instant confirmation.')
      ]
    }
  ];
}

function buildRestaurantPages(spec: ProjectSpecification): PlannedPage[] {
  const brand = spec.websiteName || 'Restaurant';
  return [
    {
      id: 'pp_res_home',
      slug: '/',
      name: 'Home',
      purpose: `Showcase ${brand}'s cuisine, atmosphere, and quick paths to Menu and Reservations.`,
      description: 'Appetizing restaurant homepage featuring signature dishes, chef note, dining hours, and booking CTA.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Explore menu', 'Reserve a table', 'Quick add dish'],
      sections: [
        sec('sec_res_hero', 'Dining Hero Banner', 'hero', ['Headline', 'Reserve Table CTA', 'View Menu CTA'], 'Hero showcase highlighting signature cuisine.'),
        sec('sec_res_cats', 'Food Categories', 'categories', ['FoodCategory', 'Category Pills'], 'Starters, Mains, Desserts, Drinks shortcuts.'),
        sec('sec_res_sig', 'Signature Dishes', 'menu', ['MenuCard', 'DietaryBadge', 'Price Label', 'Add to Cart Button'], 'Chef-recommended menu items.'),
        sec('sec_res_hours', 'Location & Hours', 'custom', ['HoursAndMap', 'ChefHighlight'], 'Address, opening times, and contact details.')
      ]
    },
    {
      id: 'pp_res_menu',
      slug: '/menu',
      name: 'Menu',
      purpose: 'Browse all dishes by food category, dietary preference, and price.',
      description: 'Interactive digital food menu with category filtering and cart ordering.',
      navigationGroup: 'primary',
      interactions: ['Filter by food category', 'Dietary filter', 'Add dish to order'],
      sections: [
        sec('sec_res_menu_cats', 'Food Categories', 'categories', ['FoodCategory', 'DietaryBadge'], 'Starters, Mains, Specials, Desserts, Beverages.'),
        sec('sec_res_menu_list', 'Dish Listings', 'menu', ['MenuCard', 'Add to Order Button', 'CartSummary'], 'Detailed menu cards with descriptions and pricing.')
      ]
    },
    {
      id: 'pp_res_reserve',
      slug: '/reservations',
      name: 'Reservations',
      purpose: 'Allow diners to book a table by date, time, party size, and seating.',
      description: 'Table reservation workflow with instant confirmation feedback.',
      navigationGroup: 'primary',
      interactions: ['Select date/time', 'Choose guest count', 'Confirm reservation'],
      sections: [
        sec('sec_res_form', 'Book a Table', 'reservations', ['ReservationForm', 'Date Picker', 'Party Size Selector', 'Confirm Button'], 'Validated dining reservation form.')
      ]
    },
    {
      id: 'pp_res_cart',
      slug: '/cart',
      name: 'Cart & Food Order',
      purpose: 'Review selected dishes, choose pickup or delivery, and place order.',
      description: 'Order summary and checkout flow for online dining orders.',
      navigationGroup: 'primary',
      interactions: ['Adjust quantities', 'Switch pickup/delivery', 'Place food order'],
      sections: [
        sec('sec_res_cart', 'Order Summary', 'cart-items', ['CartSummary', 'Quantity Controls', 'Place Order Button'], 'Dish list, subtotal, and fulfilment selector.')
      ]
    },
    {
      id: 'pp_res_track',
      slug: '/order-tracking',
      name: 'Order Tracking',
      purpose: 'Display live preparation and delivery progress for an active food order.',
      description: 'Step-by-step kitchen & delivery tracker.',
      navigationGroup: 'secondary',
      interactions: ['View live kitchen stages'],
      sections: [
        sec('sec_res_track', 'Fulfilment Status', 'timeline', ['OrderTracking', 'ETA Badge', 'Order Details'], 'Confirmed → Preparing → Out for Delivery → Delivered.')
      ]
    },
    {
      id: 'pp_res_contact',
      slug: '/contact',
      name: 'Contact & Location',
      purpose: 'Share hours, directions, private dining inquiries, and phone details.',
      description: 'Location and guest support page.',
      navigationGroup: 'footer',
      interactions: ['Submit catering/event inquiry'],
      sections: [
        sec('sec_res_cnt', 'Contact & Private Events', 'custom', ['HoursAndMap', 'Contact Form'], 'Directions and guest inquiry form.')
      ]
    }
  ];
}

function buildSocialPages(spec: ProjectSpecification, ref?: WebsiteAnalysisReport): PlannedPage[] {
  const isVideo = /video|streaming|youtube|vimeo|twitch/i.test(`${ref?.categoryLabel || ''} ${spec.purpose} ${spec.websiteName}`);
  if (isVideo) {
    return [
      {
        id: 'pp_vid_home',
        slug: '/',
        name: 'Home',
        purpose: 'Discover trending and recommended video content.',
        description: 'Thumbnail-driven media feed with category chips and search bar.',
        isHomepage: true,
        navigationGroup: 'primary',
        interactions: ['Search videos', 'Filter category pills', 'Open video player'],
        sections: [
          sec('sec_vid_nav', 'Search & Category Pills', 'search', ['SearchHeader', 'Category Pills'], 'Top search bar and horizontal topic filter.'),
          sec('sec_vid_grid', 'Video Feed', 'gallery', ['FeedCard', 'ChannelCard', 'Duration Badge'], 'Responsive thumbnail grid of featured videos.')
        ]
      },
      {
        id: 'pp_vid_watch',
        slug: '/watch',
        name: 'Video Watch',
        purpose: 'Play a selected video with channel info, likes, and comments.',
        description: 'Dedicated watch view with player, subscribe button, and discussion thread.',
        navigationGroup: 'secondary',
        interactions: ['Play/pause media', 'Subscribe to channel', 'Post comment'],
        sections: [
          sec('sec_vid_player', 'Video Player & Channel', 'gallery', ['VideoPlayer', 'SubscribeButton', 'Like Counter'], 'Main video stage and creator metadata.'),
          sec('sec_vid_comments', 'Comments & Up Next', 'custom', ['CommentThread', 'FeedCard'], 'Community discussion and recommended videos.')
        ]
      },
      {
        id: 'pp_vid_subs',
        slug: '/subscriptions',
        name: 'Subscriptions',
        purpose: 'Track latest uploads from subscribed channels.',
        description: 'Chronological creator feed.',
        navigationGroup: 'primary',
        interactions: ['Manage channel subscriptions'],
        sections: [sec('sec_vid_subs', 'Subscribed Channels', 'gallery', ['ChannelCard', 'FeedCard'], 'Recent uploads from followed creators.')]
      },
      {
        id: 'pp_vid_login',
        slug: '/login',
        name: 'Login',
        purpose: 'Sign in to save playlists and subscriptions.',
        description: 'Account sign-in screen.',
        navigationGroup: 'account',
        interactions: ['Sign in'],
        sections: [sec('sec_vid_login', 'Account Sign-In', 'custom', ['Login Form'], 'Member authentication.')]
      }
    ];
  }
  return [
    {
      id: 'pp_soc_home',
      slug: '/community',
      name: 'Community Home',
      purpose: 'Browse active discussions, posts, and member updates.',
      description: 'Central community feed.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Post update', 'Like/comment on thread'],
      sections: [sec('sec_soc_feed', 'Activity Feed', 'custom', ['FeedCard', 'CommentThread', 'SearchHeader'], 'Curated member activity stream.')]
    },
    {
      id: 'pp_soc_groups',
      slug: '/groups',
      name: 'Groups',
      purpose: 'Join topic-focused spaces and communities.',
      description: 'Discoverable groups directory.',
      navigationGroup: 'primary',
      interactions: ['Join/leave group'],
      sections: [sec('sec_soc_grp', 'Community Groups', 'features', ['ChannelCard', 'SubscribeButton'], 'Topic groups with member counts.')]
    },
    {
      id: 'pp_soc_msg',
      slug: '/messaging',
      name: 'Messaging',
      purpose: 'Direct conversations and notifications.',
      description: 'Member chat workspace.',
      navigationGroup: 'primary',
      interactions: ['Send message'],
      sections: [sec('sec_soc_msg', 'Direct Messages', 'custom', ['CommentThread', 'NotificationList'], 'Conversation threads and alerts.')]
    }
  ];
}

function buildGenericPages(spec: ProjectSpecification): PlannedPage[] {
  const cat = spec.category;
  if (cat === 'Blog') {
    return [
      {
        id: 'pp_blog_home',
        slug: '/',
        name: 'Home',
        purpose: 'Feature top stories and editorial navigation.',
        description: 'Editorial publication homepage.',
        isHomepage: true,
        navigationGroup: 'primary',
        interactions: ['Filter topics', 'Read featured story'],
        sections: [
          sec('sec_bl_hero', 'Featured Story', 'hero', ['ArticleCard', 'AuthorByline', 'ReadingTimeBadge'], 'Lead editorial story highlight.'),
          sec('sec_bl_list', 'Recent Articles', 'catalog', ['ArticleCard', 'TopicTabs'], 'Latest articles grid.'),
          sec('sec_bl_news', 'Newsletter', 'newsletter', ['NewsletterForm'], 'Email subscription strip.')
        ]
      },
      {
        id: 'pp_blog_all',
        slug: '/blog',
        name: 'Blog',
        purpose: 'Browse full archive by topic and search.',
        description: 'Searchable article archive.',
        navigationGroup: 'primary',
        interactions: ['Search articles', 'Filter topics'],
        sections: [sec('sec_bl_arch', 'Article Archive', 'catalog', ['SearchBar', 'TopicTabs', 'ArticleCard'], 'Filtered list of essays and guides.')]
      },
      {
        id: 'pp_blog_detail',
        slug: '/blog-details',
        name: 'Article Details',
        purpose: 'Comfortable long-form reading experience.',
        description: 'Focused reading column with author byline.',
        navigationGroup: 'secondary',
        interactions: ['Read article', 'Subscribe'],
        sections: [sec('sec_bl_read', 'Article Reader', 'custom', ['ArticleReader', 'AuthorByline', 'ReadingTimeBadge'], 'Clean typography reading view.')]
      },
      {
        id: 'pp_blog_contact',
        slug: '/contact',
        name: 'Contact Us',
        purpose: 'Reader submissions and inquiries.',
        description: 'Editorial contact form.',
        navigationGroup: 'footer',
        interactions: ['Send inquiry'],
        sections: [sec('sec_bl_cnt', 'Editorial Contact', 'custom', ['NewsletterForm', 'Contact Form'], 'Direct message form.')]
      }
    ];
  }
  if (cat === 'Business') {
    return [
      {
        id: 'pp_biz_home',
        slug: '/',
        name: 'Home',
        purpose: `Present ${spec.websiteName}'s core services and trust proof.`,
        description: 'Business overview page with services, proof metrics, and consultation CTA.',
        isHomepage: true,
        navigationGroup: 'primary',
        interactions: ['Request consultation', 'Explore services'],
        sections: [
          sec('sec_biz_hero', 'Company Hero', 'hero', ['Headline', 'Consultation CTA', 'TrustMetrics'], 'Primary positioning banner.'),
          sec('sec_biz_srv', 'Core Services', 'features', ['ServiceCard', 'CaseStudyCard'], 'Summary of key offerings.'),
          sec('sec_biz_test', 'Client Testimonials', 'testimonials', ['TestimonialSection'], 'Verified client feedback.')
        ]
      },
      {
        id: 'pp_biz_services',
        slug: '/services',
        name: 'Services',
        purpose: 'Detail service lines and outcomes.',
        description: 'Structured capabilities page.',
        navigationGroup: 'primary',
        interactions: ['Compare offerings', 'Book call'],
        sections: [sec('sec_biz_sv_list', 'Service Offerings', 'features', ['ServiceCard', 'FaqAccordion'], 'Detailed service breakdowns.')]
      },
      {
        id: 'pp_biz_about',
        slug: '/about',
        name: 'About Us',
        purpose: 'Share company story, mission, and team.',
        description: 'Leadership and credibility page.',
        navigationGroup: 'primary',
        interactions: ['Inspect team bios'],
        sections: [sec('sec_biz_team', 'Team & Mission', 'custom', ['TeamCard', 'TrustMetrics'], 'Leadership profiles and milestones.')]
      },
      {
        id: 'pp_biz_contact',
        slug: '/contact',
        name: 'Contact Us',
        purpose: 'Book consultations and send inquiries.',
        description: 'Contact form and office details.',
        navigationGroup: 'primary',
        interactions: ['Submit inquiry'],
        sections: [sec('sec_biz_form', 'Consultation Form', 'custom', ['ConsultationForm'], 'Validated lead inquiry form.')]
      }
    ];
  }
  return [
    {
      id: 'pp_cust_home',
      slug: '/',
      name: 'Home',
      purpose: spec.purpose || `Primary overview for ${spec.websiteName}.`,
      description: 'Main landing view with hero, key modules, and navigation.',
      isHomepage: true,
      navigationGroup: 'primary',
      interactions: ['Explore sections', 'Primary CTA'],
      sections: [
        sec('sec_c_hero', 'Hero Banner', 'hero', ['HeroBanner', 'ActionButton'], 'Introductory banner and primary actions.'),
        sec('sec_c_feat', 'Key Capabilities', 'features', ['FeatureCard', 'SearchBar'], 'Overview of core requested features.')
      ]
    },
    {
      id: 'pp_cust_about',
      slug: '/about',
      name: 'About Us',
      purpose: 'Explain purpose, audience, and mission.',
      description: 'Informational overview page.',
      navigationGroup: 'primary',
      interactions: ['Navigate to contact'],
      sections: [sec('sec_c_ab', 'Overview & Highlights', 'features', ['FeatureCard'], 'Background and objectives.')]
    },
    {
      id: 'pp_cust_contact',
      slug: '/contact',
      name: 'Contact Us',
      purpose: 'Allow visitors to send inquiries or feedback.',
      description: 'Validated contact form.',
      navigationGroup: 'primary',
      interactions: ['Submit contact form'],
      sections: [sec('sec_c_cnt', 'Contact Form', 'custom', ['ContactForm', 'ActionButton'], 'Direct contact submission form.')]
    }
  ];
}

export function generateCategoryPagePlan(
  spec: ProjectSpecification,
  referenceAnalysis?: WebsiteAnalysisReport,
  version = 1
): WebsitePagePlan {
  let pages: PlannedPage[];
  switch (spec.category) {
    case 'Ecommerce':
      pages = buildEcommercePages(spec);
      break;
    case 'Education':
      pages = buildEducationPages(spec);
      break;
    case 'SaaS':
      pages = buildSaasPages(spec);
      break;
    case 'Portfolio':
      pages = buildPortfolioPages(spec);
      break;
    case 'Restaurant':
      pages = buildRestaurantPages(spec);
      break;
    case 'Social':
      pages = buildSocialPages(spec, referenceAnalysis);
      break;
    default:
      pages = buildGenericPages(spec);
      break;
  }

  // Merge any explicit user-requested extra expectedPages cleanly (avoiding cross-category junk!)
  const existingKeys = new Set(pages.map((p) => `${p.name.toLowerCase()}|${p.slug.toLowerCase()}`));
  for (const exp of spec.expectedPages || []) {
    const cleanName = String(exp || '').trim();
    if (!cleanName || cleanName.length < 2) continue;
    if (spec.category !== 'Education' && EDUCATION_ONLY_TOKENS.test(cleanName)) continue;
    const slug = toSlug(cleanName);
    const alreadyMatches =
      existingKeys.has(`${cleanName.toLowerCase()}|${slug}`) ||
      pages.some((p) => p.name.toLowerCase() === cleanName.toLowerCase() || p.slug === slug);
    if (alreadyMatches || pages.length >= 14) continue;
    pages.push({
      id: makeId('pp_req', pages.length + 1),
      slug,
      name: cleanName,
      purpose: `Dedicated ${cleanName} view tailored to ${spec.websiteName}.`,
      description: `Category-aligned page supporting ${cleanName} workflows.`,
      navigationGroup: 'secondary',
      interactions: ['Browse content', 'Interactive controls'],
      sections: [
        sec(
          makeId('sec_req', pages.length + 1),
          `${cleanName} Overview`,
          'custom',
          CATEGORY_COMPONENT_LIBRARY[spec.category].slice(0, 3),
          `Core ${spec.category} content and controls for ${cleanName}.`
        )
      ]
    });
    existingKeys.add(`${cleanName.toLowerCase()}|${slug}`);
  }

  return {
    category: spec.category,
    generatedAt: new Date().toISOString(),
    approved: false,
    version,
    pages
  };
}

export function regeneratePagePlanSafely(
  currentPlan: WebsitePagePlan | undefined,
  spec: ProjectSpecification,
  referenceAnalysis?: WebsiteAnalysisReport,
  preserveManualEdits = true
): WebsitePagePlan {
  const fresh = generateCategoryPagePlan(spec, referenceAnalysis, (currentPlan?.version || 0) + 1);
  if (!preserveManualEdits || !currentPlan) return fresh;

  const kept = currentPlan.pages.filter((p) => p.manuallyEdited || p.isCustom);
  const keptSlugs = new Set(kept.map((p) => p.slug));
  const merged = [...fresh.pages.filter((p) => !keptSlugs.has(p.slug)), ...kept];
  return {
    ...fresh,
    pages: merged
  };
}

export function buildPagePlanFromExistingPages(
  spec: ProjectSpecification,
  pages: WebsitePageItem[],
  approved = true
): WebsitePagePlan {
  const planned: PlannedPage[] = (pages || [])
    .filter((p) => p.enabled)
    .map((p, idx) => ({
      id: p.id || makeId('pp_leg', idx + 1),
      slug: p.slug,
      name: p.name,
      purpose: p.purpose || spec.purpose || `${p.name} page`,
      description: p.description || p.purpose || `${p.name} page`,
      isHomepage: Boolean(p.isHomepage),
      isCustom: Boolean(p.isCustom),
      navigationGroup: p.isHomepage ? 'primary' : 'secondary',
      interactions: [],
      sections:
        Array.isArray(p.sections) && p.sections.length > 0
          ? p.sections.map((s, sIdx) => ({
              id: makeId(`sec_${idx}`, sIdx + 1),
              name: s,
              type: 'custom' as PagePlanSectionType,
              components: CATEGORY_COMPONENT_LIBRARY[spec.category].slice(0, 3)
            }))
          : [
              {
                id: makeId('sec_leg', idx + 1),
                name: `${p.name} Content`,
                type: 'custom' as PagePlanSectionType,
                components: CATEGORY_COMPONENT_LIBRARY[spec.category].slice(0, 3)
              }
            ]
    }));
  return {
    category: spec.category,
    generatedAt: new Date().toISOString(),
    approved,
    approvedAt: approved ? new Date().toISOString() : undefined,
    version: 1,
    pages: planned.length > 0 ? planned : generateCategoryPagePlan(spec).pages
  };
}

export function validatePagePlanConsistency(
  plan: WebsitePagePlan | undefined,
  spec: ProjectSpecification
): { valid: boolean; issues: string[] } {
  if (!plan) return { valid: false, issues: ['No page plan has been generated yet.'] };
  const issues: string[] = [];
  if (plan.pages.length === 0) {
    issues.push('Page plan must contain at least one page.');
  }
  if (spec.category !== 'Education') {
    for (const pg of plan.pages) {
      const hay = [
        pg.name,
        pg.purpose,
        pg.description,
        ...pg.sections.flatMap((s) => [s.name, s.description || '', ...s.components])
      ].join(' ');
      if (EDUCATION_ONLY_TOKENS.test(hay)) {
        issues.push(
          `Page "${pg.name}" contains unrelated Education/LMS content inside a "${spec.category}" project.`
        );
      }
    }
  }
  return { valid: issues.length === 0, issues };
}

function mapPlanSectionTypeToLayoutType(t: PagePlanSectionType): LayoutSectionType {
  if (
    t === 'hero' ||
    t === 'catalog' ||
    t === 'features' ||
    t === 'stats' ||
    t === 'testimonials' ||
    t === 'faq' ||
    t === 'newsletter' ||
    t === 'cta'
  ) {
    return t;
  }
  if (t === 'deals' || t === 'categories' || t === 'menu' || t === 'gallery') return 'catalog';
  if (t === 'progress' || t === 'analytics') return 'stats';
  if (t === 'courses' || t === 'skills') return 'features';
  return 'custom';
}

export function syncPagePlanToCustomization(
  plan: WebsitePagePlan,
  customization: BuildexCustomization
): BuildexCustomization {
  const mappedPages: WebsitePageItem[] = plan.pages.map((pp, idx) => ({
    id: pp.id || `pg_${idx + 1}`,
    slug: pp.slug || toSlug(pp.name, pp.isHomepage),
    name: pp.name,
    purpose: pp.purpose,
    description: pp.description,
    enabled: true,
    isHomepage: Boolean(pp.isHomepage || idx === 0 && !plan.pages.some((x) => x.isHomepage)),
    isCustom: Boolean(pp.isCustom),
    sections: pp.sections.map((s) => s.name),
    category:
      plan.category === 'Ecommerce'
        ? 'E-commerce Pages'
        : plan.category === 'Education'
        ? 'Education and LMS Pages'
        : plan.category === 'SaaS'
        ? 'SaaS and Business Pages'
        : plan.category === 'Social'
        ? 'Social and Community Pages'
        : 'Common Website Pages'
  }));

  const homePage = plan.pages.find((p) => p.isHomepage) || plan.pages[0];
  const layoutSections: LayoutSectionConfig[] = homePage
    ? homePage.sections
        .filter((s) => s.type !== 'navigation' && s.type !== 'footer')
        .map((s, idx) => ({
          id: s.id || `lsec_${idx + 1}`,
          type: mapPlanSectionTypeToLayoutType(s.type),
          title: s.name,
          subtitle: s.description || s.components.slice(0, 4).join(' · '),
          visible: true,
          layoutMode: s.type === 'hero' ? 'split-screen' : idx % 2 === 1 ? '3-column' : 'grid',
          padding: s.type === 'hero' ? 'spacious' : 'balanced',
          alignment: 'left',
          columns: s.type === 'hero' ? 2 : 3,
          backgroundTone: idx % 2 === 1 ? 'surface' : 'default'
        }))
    : customization.layoutSections || [];

  return {
    ...customization,
    pages: mappedPages,
    layoutSections: layoutSections.length > 0 ? layoutSections : customization.layoutSections
  };
}
