import type { FeatureCatalogCategory, PageCatalogCategory } from '../types/buildex';

export interface CatalogPageTemplate {
  id: string;
  slug: string;
  name: string;
  category: PageCatalogCategory;
  purpose: string;
  iconKey: string;
  roleScope?: string[];
}

export interface CatalogFeatureTemplate {
  id: string;
  name: string;
  category: FeatureCatalogCategory;
  description: string;
}

const p = (
  name: string,
  slug: string,
  category: PageCatalogCategory,
  purpose: string,
  iconKey = 'file',
  roleScope?: string[]
): CatalogPageTemplate => ({
  id: `tpl_${slug.replace(/[^a-z0-9]/gi, '_') || 'home'}`,
  slug,
  name,
  category,
  purpose,
  iconKey,
  roleScope
});

export const EXTENDED_PAGE_CATALOG: CatalogPageTemplate[] = [
  // A. Common Website Pages
  p('Home', '/', 'Common Website Pages', 'Primary entry view tailored to the platform identity and workflow', 'home'),
  p('About Us', '/about', 'Common Website Pages', 'Organization mission, story, leadership, and vision', 'info'),
  p('Contact Us', '/contact', 'Common Website Pages', 'Validated inquiry form, address, and direct support details', 'mail'),
  p('Services', '/services', 'Common Website Pages', 'Service offerings, capabilities, and engagement packages', 'briefcase'),
  p('Products', '/products', 'Common Website Pages', 'Filterable product showcase directory', 'package'),
  p('Product Details', '/product-details', 'Common Website Pages', 'Detailed item specifications and quick actions', 'box'),
  p('Features', '/features', 'Common Website Pages', 'Platform capabilities and functional breakdown', 'sparkles'),
  p('Pricing', '/pricing', 'Common Website Pages', 'Plan comparison table and billing interval switcher', 'tag'),
  p('FAQ', '/faq', 'Common Website Pages', 'Expandable frequently asked questions', 'help'),
  p('Testimonials', '/testimonials', 'Common Website Pages', 'Verified customer stories and outcomes', 'quote'),
  p('Team', '/team', 'Common Website Pages', 'Team roster, bios, and departments', 'users'),
  p('Careers', '/careers', 'Common Website Pages', 'Open roles and application instructions', 'award'),
  p('Gallery', '/gallery', 'Common Website Pages', 'Curated visual media showcase grid', 'image'),
  p('Portfolio', '/portfolio', 'Common Website Pages', 'Case studies and project showcase', 'layers'),
  p('Blog', '/blog', 'Common Website Pages', 'Searchable editorial articles archive', 'book'),
  p('Blog Details', '/blog-details', 'Common Website Pages', 'Full article reader with related posts', 'file-text'),
  p('News', '/news', 'Common Website Pages', 'Announcements and press updates', 'newspaper'),
  p('Events', '/events', 'Common Website Pages', 'Upcoming schedule and registration view', 'calendar'),
  p('Partners', '/partners', 'Common Website Pages', 'Ecosystem collaborators and integrations', 'handshake'),
  p('Reviews', '/reviews', 'Common Website Pages', 'Customer feedback ratings and testimonials', 'star'),
  p('Help Center', '/help-center', 'Common Website Pages', 'Self-serve guides and support topics', 'life-buoy'),
  p('Documentation', '/documentation', 'Common Website Pages', 'Structured technical guides and references', 'book-open'),
  p('Privacy Policy', '/privacy-policy', 'Common Website Pages', 'Data privacy practices and compliance notice', 'shield'),
  p('Terms and Conditions', '/terms', 'Common Website Pages', 'Platform terms of service and user rules', 'file-check'),
  p('Cookie Policy', '/cookie-policy', 'Common Website Pages', 'Cookie preferences and browser telemetry policy', 'cookie'),
  p('404 Error Page', '/404', 'Common Website Pages', 'Friendly fallback page for unmatched routes', 'alert'),
  p('Sitemap', '/sitemap', 'Common Website Pages', 'Accessible directory of all site pages', 'map'),

  // B. Authentication Pages
  p('Login', '/login', 'Authentication Pages', 'Sign-in workflow with role/credential validation', 'lock'),
  p('Signup', '/signup', 'Authentication Pages', 'New account onboarding and registration', 'user-plus'),
  p('Forgot Password', '/forgot-password', 'Authentication Pages', 'Account recovery request workflow', 'key'),
  p('Reset Password', '/reset-password', 'Authentication Pages', 'Token-validated password update view', 'refresh'),
  p('Email Verification', '/email-verification', 'Authentication Pages', 'Verify email ownership and activation status', 'mail-check'),
  p('User Profile', '/profile', 'Authentication Pages', 'Personal identity card, bio, and preferences', 'user'),
  p('Account Settings', '/account-settings', 'Authentication Pages', 'Notification, locale, and workspace preferences', 'settings'),
  p('Security Settings', '/security-settings', 'Authentication Pages', 'Password rotation, active sessions, and access controls', 'shield-check'),

  // C. E-commerce Pages
  p('Shop', '/shop', 'E-commerce Pages', 'Full retail storefront with category filtering', 'store'),
  p('Product Categories', '/categories', 'E-commerce Pages', 'Collection directory grouped by category', 'grid'),
  p('Shopping Cart', '/cart', 'E-commerce Pages', 'Live item bag with quantities and totals', 'shopping-bag'),
  p('Wishlist', '/wishlist', 'E-commerce Pages', 'Saved favorite items for later checkout', 'heart'),
  p('Checkout', '/checkout', 'E-commerce Pages', 'Shipping details, summary, and order placement', 'credit-card'),
  p('Payment Success', '/payment-success', 'E-commerce Pages', 'Order receipt and confirmation summary', 'check-circle'),
  p('Order History', '/orders', 'E-commerce Pages', 'Past orders table and invoice view', 'receipt'),
  p('Order Tracking', '/order-tracking', 'E-commerce Pages', 'Real-time fulfillment status timeline', 'truck'),
  p('Customer Dashboard', '/customer-dashboard', 'E-commerce Pages', 'Saved addresses, loyalty points, and orders', 'layout'),
  p('Returns and Refunds', '/returns', 'E-commerce Pages', 'Self-serve return request and policy workflow', 'rotate-ccw'),

  // D. Education and LMS Pages
  p('Student Dashboard', '/student-dashboard', 'Education and LMS Pages', 'Enrolled courses, upcoming deadlines, GPA & progress hub', 'graduation-cap', ['Student']),
  p('Teacher Dashboard', '/teacher-dashboard', 'Education and LMS Pages', 'Active classes, grading queue, and attendance overview', 'presentation', ['Teacher']),
  p('Management Dashboard', '/management-dashboard', 'Education and LMS Pages', 'Institution-wide enrollment, attendance, and academic KPIs', 'building', ['Administrator']),
  p('My Courses', '/my-courses', 'Education and LMS Pages', 'Enrolled/taught course workspace with syllabus shortcuts', 'book-open', ['Student', 'Teacher']),
  p('Course Details', '/course-details', 'Education and LMS Pages', 'Syllabus outline, instructor bio, and unit resources', 'book', ['Student', 'Teacher', 'Administrator']),
  p('Course Catalogue', '/course-catalogue', 'Education and LMS Pages', 'Browse and enroll in department courses', 'library', ['Student', 'Teacher', 'Administrator']),
  p('Learning Materials', '/learning-materials', 'Education and LMS Pages', 'Subject-wise notes, PDF handouts, and lecture slides', 'folder', ['Student', 'Teacher']),
  p('Video Lessons', '/video-lessons', 'Education and LMS Pages', 'Structured recorded lecture playlist and chapters', 'play', ['Student', 'Teacher']),
  p('Assignments', '/assignments', 'Education and LMS Pages', 'Task deadlines, submission uploads, and rubric feedback', 'clipboard', ['Student', 'Teacher']),
  p('Assessments', '/assessments', 'Education and LMS Pages', 'Interactive online tests, timed quizzes, and instant scores', 'check-square', ['Student', 'Teacher']),
  p('Question Bank', '/question-bank', 'Education and LMS Pages', 'Categorized MCQ/descriptive question repository for exams', 'database', ['Teacher']),
  p('Attendance', '/attendance', 'Education and LMS Pages', 'Session-wise attendance percentage and marking roster', 'calendar-check', ['Student', 'Teacher']),
  p('Gradebook', '/gradebook', 'Education and LMS Pages', 'Subject marks breakdown, credits, and letter grades', 'award', ['Student', 'Teacher', 'Administrator']),
  p('Learning Progress', '/learning-progress', 'Education and LMS Pages', 'Personalized topic mastery path and milestone tracker', 'trending-up', ['Student', 'Teacher']),
  p('Certificates', '/certificates', 'Education and LMS Pages', 'Verified completion credentials and downloadable records', 'badge', ['Student']),
  p('Chatroom', '/chatroom', 'Education and LMS Pages', 'Real-time course discussion threads and peer Q&A', 'message', ['Student', 'Teacher']),
  p('Course Management', '/course-management', 'Education and LMS Pages', 'Create courses, map faculty, and manage curriculum', 'sliders', ['Teacher', 'Administrator']),
  p('Student Management', '/student-management', 'Education and LMS Pages', 'Enroll, search, and manage student cohorts', 'users', ['Administrator']),
  p('Teacher Management', '/teacher-management', 'Education and LMS Pages', 'Assign faculty, course loads, and departments', 'user-check', ['Administrator']),
  p('Department Management', '/department-management', 'Education and LMS Pages', 'Manage academic departments, HODs, and batches', 'layers', ['Administrator']),
  p('Curriculum Management', '/curriculum-management', 'Education and LMS Pages', 'Organize semester syllabi and credit structures', 'list', ['Administrator', 'Teacher']),
  p('Academic Reports', '/reports', 'Education and LMS Pages', 'Attendance, pass rate, and cohort analytics reports', 'bar-chart', ['Administrator', 'Teacher']),
  p('Submission Evaluation', '/submission-evaluation', 'Education and LMS Pages', 'Review student assignment files and assign scores', 'check', ['Teacher']),
  p('Student Performance', '/student-performance', 'Education and LMS Pages', 'Track individual student risk alerts and quiz averages', 'activity', ['Teacher', 'Administrator']),

  // E. SaaS and Business Pages
  p('SaaS Dashboard', '/dashboard', 'SaaS and Business Pages', 'Operational workspace KPIs and live metrics', 'layout'),
  p('Analytics', '/analytics', 'SaaS and Business Pages', 'Conversion, throughput, and usage visualizations', 'bar-chart'),
  p('User Management', '/user-management', 'SaaS and Business Pages', 'Manage workspace accounts and role permissions', 'users'),
  p('Team Management', '/team-management', 'SaaS and Business Pages', 'Invite members and organize departments', 'user-plus'),
  p('Subscription Management', '/subscription', 'SaaS and Business Pages', 'Manage active seats, usage quota, and billing tier', 'credit-card'),
  p('Billing', '/billing', 'SaaS and Business Pages', 'Invoices, payment method, and tax history', 'receipt'),
  p('API Documentation', '/api-docs', 'SaaS and Business Pages', 'Interactive endpoint reference and payload specs', 'code'),
  p('Integrations', '/integrations', 'SaaS and Business Pages', 'Connect third-party webhooks and apps', 'plug'),
  p('Activity Logs', '/activity-logs', 'SaaS and Business Pages', 'Auditable timeline of workspace actions', 'history'),
  p('Notifications', '/notifications', 'SaaS and Business Pages', 'Inbox of alerts, deadlines, and announcements', 'bell'),
  p('Admin Panel', '/admin', 'SaaS and Business Pages', 'System governance, roles, and access control', 'shield'),
  p('Settings', '/settings', 'SaaS and Business Pages', 'Application defaults and environment settings', 'settings'),

  // F. Social and Community Pages
  p('Community Home', '/community', 'Social and Community Pages', 'Trending discussions and member activity highlights', 'globe'),
  p('User Profiles', '/members', 'Social and Community Pages', 'Public member profile directory and badges', 'user'),
  p('Member Directory', '/directory', 'Social and Community Pages', 'Searchable filterable roster of members', 'users'),
  p('Groups', '/groups', 'Social and Community Pages', 'Topic communities, clubs, and cohort channels', 'users'),
  p('Discussions', '/discussions', 'Social and Community Pages', 'Threaded Q&A topics and replies', 'message'),
  p('Messaging', '/messaging', 'Social and Community Pages', 'Direct 1-to-1 and group conversations', 'send'),
  p('Activity Feed', '/feed', 'Social and Community Pages', 'Chronological timeline of community updates', 'activity'),
  p('Moderation Dashboard', '/moderation', 'Social and Community Pages', 'Flagged content queue and policy enforcement', 'shield')
];

const f = (id: string, name: string, category: FeatureCatalogCategory, description: string): CatalogFeatureTemplate => ({
  id: `feat_${id}`,
  name,
  category,
  description
});

export const EXTENDED_FEATURE_CATALOG: CatalogFeatureTemplate[] = [
  // User Management
  f('registration', 'User Registration', 'User Management', 'Account creation flow with input validation and verification'),
  f('login_logout', 'Login and Logout', 'User Management', 'Authenticated sign-in, session management, and safe sign-out'),
  f('rbac', 'Role-Based Access', 'User Management', 'Role switcher and scoped permissions for each user persona'),
  f('profiles', 'User Profiles', 'User Management', 'Editable user details, bio, department, and avatar card'),
  f('account_mgmt', 'Account Management', 'User Management', 'Workspace preferences and notification settings'),
  f('permissions', 'Permissions', 'User Management', 'Granular role-to-module capability matrix'),

  // Content Management
  f('blog_mgmt', 'Blog Management', 'Content Management', 'Create, tag, and publish editorial articles'),
  f('rich_text', 'Rich Text Editor', 'Content Management', 'Formatted content authoring for lessons and posts'),
  f('media_upload', 'Media Upload', 'Content Management', 'Upload lecture slides, assets, and documents'),
  f('image_gallery', 'Image Gallery', 'Content Management', 'Responsive showcase gallery with lightbox details'),
  f('doc_mgmt', 'Document Management', 'Content Management', 'Organize downloadable handouts and course materials'),
  f('content_cats', 'Content Categories', 'Content Management', 'Structured taxonomy filtering across modules'),

  // Business Features
  f('contact_forms', 'Contact Forms', 'Business Features', 'Validated contact and support inquiry submission workflow'),
  f('booking', 'Booking System', 'Business Features', 'Reserve consultations, slots, or resource bookings'),
  f('appointments', 'Appointment Scheduling', 'Business Features', 'Interactive date/time scheduling workflow'),
  f('payments', 'Payment Integration', 'Business Features', 'Cart checkout and payment confirmation UX'),
  f('subscriptions', 'Subscription Management', 'Business Features', 'Billing tier comparison and plan upgrades'),
  f('invoices', 'Invoice Generation', 'Business Features', 'Structured payment and billing receipts'),
  f('crm', 'Customer Management', 'Business Features', 'Client directory, tags, and status tracking'),

  // Interactive Features
  f('search', 'Search', 'Interactive Features', 'Real-time keyword search and suggestion filtering'),
  f('filters', 'Filters', 'Interactive Features', 'Category, tag, and status filter chips'),
  f('sorting', 'Sorting', 'Interactive Features', 'Sort lists by name, deadline, grade, or recency'),
  f('tabs', 'Tabs', 'Interactive Features', 'Switch cleanly between sub-views within a section'),
  f('dropdowns', 'Dropdowns', 'Interactive Features', 'Quick action menus and filter selectors'),
  f('modals', 'Modals', 'Interactive Features', 'Inspect details or create entries without page jumps'),
  f('notifications', 'Notifications', 'Interactive Features', 'In-app alerts and toast confirmation messages'),
  f('live_chat', 'Live Chat', 'Interactive Features', 'Interactive chatroom threads and live replies'),
  f('messaging', 'Messaging', 'Interactive Features', 'Peer-to-peer and instructor messaging channels'),
  f('comments', 'Comments', 'Interactive Features', 'Discussion replies on posts, lessons, or tasks'),
  f('reviews', 'Ratings and Reviews', 'Interactive Features', 'Star ratings and verified user review submission'),

  // Education Features
  f('course_mgmt', 'Course Management', 'Education Features', 'Create, organize, and assign instructors to courses'),
  f('assignments', 'Assignments', 'Education Features', 'Distribute tasks, collect submissions, and evaluate grades'),
  f('assessments', 'Assessments', 'Education Features', 'Timed online quizzes, auto-scoring, and review'),
  f('attendance', 'Attendance', 'Education Features', 'Track and mark session-by-session attendance rates'),
  f('gradebook', 'Gradebook', 'Education Features', 'Subject-wise scores, GPA calculations, and transcripts'),
  f('learning_progress', 'Learning Progress', 'Education Features', 'Module completion progress bars and milestone paths'),
  f('certificates', 'Certificates', 'Education Features', 'Generate and verify completion certificates'),
  f('question_banks', 'Question Banks', 'Education Features', 'Build and filter subject-wise exam questions'),

  // Admin Features
  f('admin_dash', 'Admin Dashboard', 'Admin Features', 'Executive operational overview and alerts'),
  f('analytics', 'Analytics', 'Admin Features', 'Department performance charts and trend cards'),
  f('reports', 'Reports', 'Admin Features', 'Attendance, academic, and exportable summary tables'),
  f('user_mgmt', 'User Management', 'Admin Features', 'Manage students, faculty, and team rosters'),
  f('activity_logs', 'Activity Logs', 'Admin Features', 'Audit log of recent submissions and updates'),
  f('system_settings', 'System Settings', 'Admin Features', 'Institution configuration and role permissions')
];
