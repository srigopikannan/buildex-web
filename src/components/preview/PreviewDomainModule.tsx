import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Lock,
  MessageSquare,
  Play,
  Plus,
  Send,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Users
} from 'lucide-react';
import type {
  BuildexCustomization,
  ProjectSpecification,
  WebsitePageItem
} from '../../types/buildex';

interface PreviewDomainModuleProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  activePage: WebsitePageItem | undefined;
  activeRole: string;
  cardStyle: React.CSSProperties;
  buttonStyle: React.CSSProperties;
  imageFrameClass: string;
  onAddToCart: (item: any) => void;
  onNotify: (msg: string) => void;
  onNavigateSlug: (slug: string) => void;
}

const DEMO_LMS_COURSES = [
  { id: 'c1', code: 'CS301', title: 'Data Structures & Algorithms', dept: 'Computer Science', instructor: 'Dr. Kavitha Nair', progress: 84, enrolled: 128 },
  { id: 'c2', code: 'CS304', title: 'Database Management Systems', dept: 'Computer Science', instructor: 'Prof. Arvind Kumar', progress: 72, enrolled: 114 },
  { id: 'c3', code: 'AI302', title: 'Applied Machine Learning', dept: 'AI & Data Science', instructor: 'Dr. Meera Raman', progress: 91, enrolled: 96 },
  { id: 'c4', code: 'EC205', title: 'Digital Systems Design', dept: 'Electronics', instructor: 'Prof. Sundar Raj', progress: 65, enrolled: 88 }
];

const DEMO_ASSIGNMENTS = [
  { id: 'a1', course: 'CS301', title: 'Balanced BST & Graph Traversal Lab', due: '2026-12-14', status: 'Pending', score: null as number | null },
  { id: 'a2', course: 'CS304', title: 'Normalization & SQL Indexing Schema', due: '2026-12-16', status: 'Submitted', score: 92 },
  { id: 'a3', course: 'AI302', title: 'Logistic Regression Classification Report', due: '2026-12-18', status: 'Pending', score: null as number | null }
];

const DEMO_QUIZ_QUESTIONS = [
  {
    id: 'q1',
    prompt: 'Which data structure supports FIFO ordering in breadth-first search?',
    options: ['Stack', 'Queue', 'Binary Heap', 'Hash Map'],
    answerIdx: 1
  },
  {
    id: 'q2',
    prompt: 'Which SQL clause filters aggregated groups cleanly?',
    options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
    answerIdx: 2
  }
];

function buildDomainCatalog(spec: ProjectSpecification) {
  if (spec.category === 'Education') {
    return DEMO_LMS_COURSES.map(c => ({
      id: c.id,
      title: `${c.code}: ${c.title}`,
      tag: c.dept,
      price: `${c.progress}% Progress`,
      desc: `[Sample Demo] Instructor: ${c.instructor} · ${c.enrolled} enrolled students`
    }));
  }
  if (spec.category === 'Ecommerce') {
    return [
      { id: '1', title: `${spec.websiteName} Signature Series`, tag: 'Featured', price: '$128', desc: '[Sample Demo] Curated flagship release with studio warranty.' },
      { id: '2', title: 'Minimal Everyday Kit', tag: 'Bundles', price: '$84', desc: '[Sample Demo] Precision utility kit with sustainable packaging.' },
      { id: '3', title: 'Artisan Studio Edition', tag: 'New Arrivals', price: '$196', desc: '[Sample Demo] Hand-finished collection for modern homes.' },
      { id: '4', title: 'Compact Travel Companion', tag: 'Accessories', price: '$52', desc: '[Sample Demo] Lightweight modular everyday carry.' }
    ];
  }
  if (spec.category === 'Restaurant') {
    return [
      { id: '1', title: 'Charred Herb Flatbread', tag: 'Starters', price: '$14', desc: '[Sample Demo] Wood-fired dough, whipped ricotta & roasted garlic.' },
      { id: '2', title: 'Crispy Citrus Salmon Bowl', tag: 'Mains', price: '$24', desc: '[Sample Demo] Jasmine rice, charred greens & sesame glaze.' },
      { id: '3', title: 'Wild Mushroom Truffle Pasta', tag: 'Mains', price: '$22', desc: '[Sample Demo] Fresh tagliatelle, thyme butter & aged parmesan.' },
      { id: '4', title: 'Smoked Espresso Tiramisu', tag: 'Desserts', price: '$11', desc: '[Sample Demo] Layered mascarpone cream & cocoa dusting.' }
    ];
  }
  if (spec.category === 'Portfolio') {
    return [
      { id: '1', title: `${spec.websiteName} Case Study 01`, tag: 'Identity', price: '2026', desc: `[Sample Demo] ${spec.purpose.slice(0, 72)}` },
      { id: '2', title: 'Spatial Editorial Concept', tag: 'Product UX', price: '2026', desc: '[Sample Demo] Responsive typography system and motion choreography.' },
      { id: '3', title: 'Interactive Archive Experience', tag: 'Web Design', price: '2025', desc: '[Sample Demo] Filterable visual showcase across viewports.' }
    ];
  }
  if (spec.category === 'Blog') {
    return [
      { id: '1', title: 'Editorial Essay: Clear Hierarchies', tag: 'Editorial', price: '6 min read', desc: '[Sample Demo] Structuring readable publications for desktop & mobile.' },
      { id: '2', title: 'Design Systems for Teams', tag: 'Design', price: '5 min read', desc: '[Sample Demo] Reusable visual tokens and typography pairing.' }
    ];
  }
  const features = spec.mainFeatures.length > 0 ? spec.mainFeatures : ['Core Module', 'Interactive Portal', 'Member Tools', 'Reports'];
  return features.slice(0, 6).map((feat, i) => ({
    id: String(i + 1),
    title: feat,
    tag: spec.category,
    price: i === 0 ? 'Primary' : 'Active',
    desc: `[Sample Demo] Configured module for ${spec.websiteName} (${spec.targetAudience}).`
  }));
}

export const PreviewDomainModule: React.FC<PreviewDomainModuleProps> = ({
  spec,
  customization,
  activePage,
  activeRole,
  cardStyle,
  buttonStyle,
  imageFrameClass,
  onAddToCart,
  onNotify,
  onNavigateSlug
}) => {
  const slug = activePage?.slug || '/';
  const isTeacher = /teacher|faculty|instructor/i.test(activeRole);
  const isAdmin = /admin|management/i.test(activeRole);
  const { ux, uiDesign: ui } = customization;
  const groups = ux.groups;

  // Interactive LMS / Workflow state
  const [courses, setCourses] = useState(DEMO_LMS_COURSES);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseDept, setNewCourseDept] = useState('Computer Science');
  const [assignments, setAssignments] = useState(DEMO_ASSIGNMENTS);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [attendanceRows, setAttendanceRows] = useState([
    { id: 's1', student: 'Ananya Krishnan', course: 'CS301', rate: 94, presentToday: true },
    { id: 's2', student: 'Rohan Karthik', course: 'CS304', rate: 86, presentToday: true },
    { id: 's3', student: 'Divya Shree', course: 'AI302', rate: 98, presentToday: false }
  ]);
  const [chatMessages, setChatMessages] = useState([
    { id: 'm1', author: 'Dr. Kavitha Nair (Teacher)', text: 'Welcome to CS301! Lab sheets are posted under Learning Materials.' },
    { id: 'm2', author: 'Ananya (Student)', text: 'Thank you! Should we push BST unit tests by Friday?' }
  ]);
  const [chatDraft, setChatDraft] = useState('');
  const [rosterPeople, setRosterPeople] = useState([
    { id: 'u1', name: 'Ananya Krishnan', role: 'Student', dept: 'CSE' },
    { id: 'u2', name: 'Dr. Kavitha Nair', role: 'Teacher', dept: 'CSE' },
    { id: 'u3', name: 'Rohan Karthik', role: 'Student', dept: 'AI & DS' }
  ]);
  const [newPersonName, setNewPersonName] = useState('');

  // Generic catalog / auth / interactive states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState<'default' | 'az'>('default');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [authDone, setAuthDone] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [formSent, setFormSent] = useState(false);
  const [formValues, setFormValues] = useState({ name: '', email: '', msg: '' });
  const [pageIdx, setPageIdx] = useState(1);

  const items = useMemo(() => buildDomainCatalog(spec), [spec]);
  const filterTags = useMemo(() => ['All', ...Array.from(new Set(items.map(i => i.tag)))], [items]);
  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter(it => {
      const mQ = !q || it.title.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q);
      const mF = selectedFilter === 'All' || it.tag === selectedFilter;
      return mQ && mF;
    });
    return sortOrder === 'az' ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [items, searchQuery, selectedFilter, sortOrder]);

  // 1. AUTH / LOGIN / SIGNUP WITH PASSWORD VISIBILITY TOGGLE
  if (slug === '/login' || slug === '/signup' || slug === '/forgot-password' || slug === '/reset-password') {
    const isSignup = slug === '/signup';
    return (
      <section className="max-w-md mx-auto py-4 bx-preview-reveal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAuthDone(true);
            onNotify(`Signed in as ${activeRole}`);
          }}
          className="p-6 space-y-3.5"
          style={cardStyle}
        >
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--accent-color)', fontFamily: 'var(--font-label)' }}>
            <Lock className="w-4 h-4" />
            <span>{activePage?.name || (isSignup ? 'Create Account' : 'Sign In')} · {activeRole}</span>
          </div>
          <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
            {spec.websiteName} Portal Access
          </h2>
          {authDone && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Authenticated preview session as {activeRole}.</span>
            </div>
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border focus:outline-none"
            style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
          />
          {slug !== '/forgot-password' && (
            <div className="relative">
              <input
                type={showPassword && groups?.forms.passwordToggle !== false ? 'text' : 'password'}
                required
                placeholder="Password"
                value={authPass}
                onChange={(e) => setAuthPass(e.target.value)}
                className="w-full pl-3 pr-9 py-2 text-xs rounded-xl border focus:outline-none"
                style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
              />
              {groups?.forms.passwordToggle !== false && (
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          )}
          <button type="submit" className="bx-hover-btn w-full py-2.5 text-xs font-semibold" style={buttonStyle}>
            {isSignup ? 'Create Account' : `Sign In as ${activeRole}`}
          </button>
        </form>
      </section>
    );
  }

  // 2. LMS / EDUCATION SPECIFIC INTERACTIVE PAGES (STRICTLY guarded by spec.category === 'Education')
  if (
    spec.category === 'Education' &&
    (slug === '/assignments' || slug === '/submission-evaluation')
  ) {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
              {activePage?.name || 'Assignments'} ({activeRole} View)
            </h2>
            <p className="text-xs opacity-80">Submit coursework or evaluate pending student submissions [Sample Demo Data].</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
            {assignments.length} Tasks
          </span>
        </div>

        <div className="space-y-3">
          {assignments.map(a => (
            <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={cardStyle}>
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold" style={{ color: 'var(--accent-color)' }}>
                  <span>{a.course}</span>
                  <span>·</span>
                  <span>Due {a.due}</span>
                </div>
                <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--heading-color)' }}>{a.title}</div>
                <div className="text-xs mt-1">
                  Status: <strong>{a.status}</strong> {a.score !== null ? `· Score: ${a.score}/100` : ''}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isTeacher || isAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAssignments(prev => prev.map(x => (x.id === a.id ? { ...x, status: 'Evaluated', score: 95 } : x)));
                      onNotify(`Evaluated "${a.title}" -> 95/100`);
                    }}
                    className="bx-hover-btn px-3.5 py-1.5 text-xs font-semibold"
                    style={buttonStyle}
                  >
                    Evaluate (95/100)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubmittingId(submittingId === a.id ? null : a.id)}
                    className="bx-hover-btn px-3.5 py-1.5 text-xs font-semibold"
                    style={buttonStyle}
                  >
                    {a.status === 'Submitted' || a.status === 'Evaluated' ? 'Update Submission' : 'Submit Work'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {submittingId && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAssignments(prev => prev.map(x => (x.id === submittingId ? { ...x, status: 'Submitted' } : x)));
              setSubmittingId(null);
              setSubmissionText('');
              onNotify('Assignment submitted cleanly!');
            }}
            className="p-4 space-y-2.5"
            style={cardStyle}
          >
            <div className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>Upload Submission Notes / Link</div>
            <input
              type="text"
              required
              placeholder="Paste submission link or summary notes..."
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--background-color)' }}
            />
            <button type="submit" className="bx-hover-btn px-4 py-1.5 text-xs font-semibold" style={buttonStyle}>
              Confirm Submission
            </button>
          </form>
        )}
      </section>
    );
  }

  if (slug === '/assessments' || slug === '/question-bank') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
          {activePage?.name || 'Online Assessments'} · Sample Interactive Quiz
        </h2>
        <div className="space-y-3">
          {DEMO_QUIZ_QUESTIONS.map((q, qIdx) => (
            <div key={q.id} className="p-4 space-y-2.5" style={cardStyle}>
              <div className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>
                Q{qIdx + 1}. {q.prompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oIdx) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer"
                    style={{
                      borderColor: quizAnswers[q.id] === oIdx ? 'var(--primary-color)' : 'var(--border-color)',
                      backgroundColor: quizAnswers[q.id] === oIdx ? 'var(--secondary-color)' : 'transparent'
                    }}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={quizAnswers[q.id] === oIdx}
                      onChange={() => setQuizAnswers(prev => ({ ...prev, [q.id]: oIdx }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const correct = DEMO_QUIZ_QUESTIONS.filter(q => quizAnswers[q.id] === q.answerIdx).length;
              const pct = Math.round((correct / DEMO_QUIZ_QUESTIONS.length) * 100);
              setQuizScore(pct);
              onNotify(`Assessment graded: ${pct}% (${correct}/${DEMO_QUIZ_QUESTIONS.length})`);
            }}
            className="bx-hover-btn px-5 py-2 text-xs font-semibold"
            style={buttonStyle}
          >
            Submit Assessment
          </button>
          {quizScore !== null && (
            <span className="text-xs font-bold" style={{ color: 'var(--primary-color)' }}>
              Auto-Graded Result: {quizScore}%
            </span>
          )}
        </div>
      </section>
    );
  }

  if (slug === '/attendance') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
            Attendance Tracking &amp; Roster ({activeRole})
          </h2>
          <span className="text-xs font-semibold" style={{ color: 'var(--accent-color)' }}>Fall Semester 2026 [Demo]</span>
        </div>
        <div className="overflow-x-auto p-4" style={cardStyle}>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}>
                <th className="py-2">Student</th>
                <th className="py-2">Course</th>
                <th className="py-2">Overall %</th>
                <th className="py-2">Today Status</th>
                {(isTeacher || isAdmin) && <th className="py-2">Action</th>}
              </tr>
            </thead>
            <tbody>
              {attendanceRows.map(row => (
                <tr key={row.id} className="border-b last:border-none" style={{ borderColor: 'var(--border-color)' }}>
                  <td className="py-2.5 font-semibold" style={{ color: 'var(--heading-color)' }}>{row.student}</td>
                  <td className="py-2.5">{row.course}</td>
                  <td className="py-2.5 font-bold" style={{ color: 'var(--primary-color)' }}>{row.rate}%</td>
                  <td className="py-2.5">{row.presentToday ? 'Present' : 'Absent'}</td>
                  {(isTeacher || isAdmin) && (
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAttendanceRows(prev =>
                            prev.map(r => (r.id === row.id ? { ...r, presentToday: !r.presentToday, rate: r.presentToday ? Math.max(60, r.rate - 2) : Math.min(100, r.rate + 1) } : r))
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold"
                        style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                      >
                        Toggle Status
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (slug === '/gradebook' || slug === '/learning-progress' || slug === '/reports' || slug === '/student-performance') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
            <TrendingUp className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
            <span>{activePage?.name || 'Gradebook & Progress'}</span>
          </h2>
          <span className="text-xs font-bold" style={{ color: 'var(--primary-color)' }}>Cumulative GPA: 3.84 [Demo]</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {courses.map(c => (
            <div key={c.id} className="p-4 space-y-2" style={cardStyle}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--accent-color)' }}>{c.code} · {c.dept}</span>
                <span style={{ color: 'var(--heading-color)' }}>{c.progress >= 85 ? 'Grade A' : 'Grade A-'} ({c.progress}%)</span>
              </div>
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>{c.title}</div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--secondary-color)' }}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${c.progress}%`, backgroundColor: 'var(--primary-color)' }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (slug === '/chatroom' || slug === '/discussions' || slug === '/messaging') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <h2 className="text-xl font-bold flex items-center gap-2" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
          <MessageSquare className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
          <span>{activePage?.name || 'Course Chatroom'}</span>
        </h2>
        <div className="p-4 space-y-3" style={cardStyle}>
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {chatMessages.map(m => (
              <div key={m.id} className="p-2.5 rounded-xl border text-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--background-color)' }}>
                <strong style={{ color: 'var(--primary-color)' }}>{m.author}:</strong> {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatDraft.trim()) return;
              setChatMessages(prev => [...prev, { id: String(Date.now()), author: `${activeRole} (You)`, text: chatDraft.trim() }]);
              setChatDraft('');
              onNotify('Message posted to chatroom');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Write a message..."
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--background-color)' }}
            />
            <button type="submit" className="bx-hover-btn px-4 py-2 text-xs font-semibold inline-flex items-center gap-1" style={buttonStyle}>
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (slug === '/student-management' || slug === '/teacher-management' || slug === '/department-management' || slug === '/curriculum-management') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
            <Users className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
            <span>{activePage?.name || 'Academic Directory Management'}</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPersonName.trim()) return;
              setRosterPeople(prev => [...prev, { id: String(Date.now()), name: newPersonName.trim(), role: slug.includes('teacher') ? 'Teacher' : 'Student', dept: 'CSE' }]);
              setNewPersonName('');
              onNotify('Added directory entry');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Add name..."
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--surface-color)' }}
            />
            <button type="submit" className="bx-hover-btn px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1" style={buttonStyle}>
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rosterPeople.map(p => (
            <div key={p.id} className="p-4 space-y-1" style={cardStyle}>
              <div className="text-[11px] font-bold" style={{ color: 'var(--accent-color)' }}>{p.role} · {p.dept}</div>
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>{p.name}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (slug === '/course-management' || slug === '/my-courses' || slug === '/course-catalogue' || slug === '/learning-materials' || slug === '/video-lessons' || slug === '/course-details') {
    return (
      <section className="space-y-4 bx-preview-reveal">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
              <GraduationCap className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
              <span>{activePage?.name || 'Course Workspace'}</span>
            </h2>
            <p className="text-xs opacity-80">Interactive course curriculum, video units &amp; faculty controls [Sample Demo Data].</p>
          </div>

          {(isTeacher || isAdmin || slug === '/course-management') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCourseTitle.trim()) return;
                setCourses(prev => [
                  {
                    id: `c_${Date.now()}`,
                    code: `NEW${prev.length + 101}`,
                    title: newCourseTitle.trim(),
                    dept: newCourseDept,
                    instructor: activeRole,
                    progress: 0,
                    enrolled: 1
                  },
                  ...prev
                ]);
                setNewCourseTitle('');
                onNotify('New course created in catalog');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="New course title..."
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--surface-color)' }}
              />
              <button type="submit" className="bx-hover-btn px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1" style={buttonStyle}>
                <Plus className="w-3.5 h-3.5" /> Create Course
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map(c => (
            <article key={c.id} className="bx-hover-card p-5 space-y-3" style={cardStyle}>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
                  {c.code} · {c.dept}
                </span>
                <span className="text-xs font-semibold opacity-75">{c.enrolled} students</span>
              </div>
              <h3 className="text-base font-bold" style={{ color: 'var(--heading-color)', fontFamily: 'var(--font-subheading)' }}>
                {c.title}
              </h3>
              <p className="text-xs opacity-80">Instructor: {c.instructor}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => onNavigateSlug('/learning-materials')}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                >
                  <FileText className="w-3 h-3" /> Materials
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSlug('/video-lessons')}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                >
                  <Play className="w-3 h-3" /> Video Lessons
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSlug('/assignments')}
                  className="bx-hover-btn px-3 py-1 text-[11px] font-semibold ml-auto inline-flex items-center gap-1"
                  style={buttonStyle}
                >
                  <ClipboardList className="w-3 h-3" /> Assignments
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  // 3. ROLE-SPECIFIC DASHBOARDS FOR LMS (STRICTLY guarded by spec.category === 'Education')
  if (
    spec.category === 'Education' &&
    (slug === '/student-dashboard' || slug === '/teacher-dashboard' || slug === '/management-dashboard')
  ) {
    const roleCards =
      slug === '/teacher-dashboard'
        ? [
            { label: 'Active Courses', val: String(courses.length) },
            { label: 'Pending Evaluations', val: String(assignments.filter(a => a.status !== 'Evaluated').length) },
            { label: 'Avg Attendance', val: '92%' }
          ]
        : slug === '/management-dashboard'
        ? [
            { label: 'Departments', val: '6 Active' },
            { label: 'Total Students', val: '1,420 [Demo]' },
            { label: 'Course Completion', val: '88.4%' }
          ]
        : [
            { label: 'Enrolled Courses', val: String(courses.length) },
            { label: 'Pending Assignments', val: String(assignments.filter(a => a.status === 'Pending').length) },
            { label: 'Overall Progress', val: '78%' }
          ];

    return (
      <section className="space-y-6 bx-preview-reveal">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {roleCards.map(rc => (
            <div key={rc.label} className="p-4" style={cardStyle}>
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--accent-color)', fontFamily: 'var(--font-label)' }}>
                {rc.label}
              </div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--heading-color)', fontFamily: 'var(--font-heading)' }}>
                {rc.val}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.slice(0, 2).map(c => (
            <div key={c.id} className="p-4 space-y-2" style={cardStyle}>
              <div className="flex justify-between text-xs font-bold">
                <span style={{ color: 'var(--accent-color)' }}>{c.code}</span>
                <span>{c.progress}% Complete</span>
              </div>
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>{c.title}</div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => onNavigateSlug('/my-courses')} className="bx-hover-btn px-3 py-1.5 text-xs font-semibold" style={buttonStyle}>
                  Open Course
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSlug('/assignments')}
                  className="px-3 py-1.5 rounded-xl border text-xs font-semibold"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                >
                  Assignments
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // 4. CONTACT FORM
  if (slug === '/contact') {
    return (
      <section className="max-w-xl mx-auto pb-8 bx-preview-reveal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFormSent(true);
            setFormValues({ name: '', email: '', msg: '' });
            onNotify('Inquiry submitted!');
          }}
          className="p-6 space-y-3"
          style={cardStyle}
        >
          <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-subheading)', color: 'var(--heading-color)' }}>
            Contact {spec.websiteName}
          </h2>
          {formSent && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Submission received!</span>
            </div>
          )}
          <input
            type="text"
            required
            placeholder="Your name"
            value={formValues.name}
            onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded-xl border focus:outline-none"
            style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
          />
          <input
            type="email"
            required
            placeholder="Email address"
            value={formValues.email}
            onChange={(e) => setFormValues({ ...formValues, email: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded-xl border focus:outline-none"
            style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
          />
          <textarea
            rows={3}
            placeholder="How can we help?"
            value={formValues.msg}
            onChange={(e) => setFormValues({ ...formValues, msg: e.target.value })}
            className="w-full px-3 py-2 text-xs rounded-xl border focus:outline-none"
            style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
          />
          <button type="submit" className="bx-hover-btn px-5 py-2 text-xs font-semibold" style={buttonStyle}>
            Send Inquiry
          </button>
        </form>
      </section>
    );
  }

  // 5. CUSTOM PAGE OR GENERIC PAGE CATALOG VIEW WITH ALL UX INTERACTIONS
  const gridCols =
    ui.gridStructure === '1-column'
      ? 'grid-cols-1'
      : ui.gridStructure === '2-column'
      ? 'grid-cols-1 md:grid-cols-2'
      : ui.gridStructure === '4-column'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : ui.style === 'Bento Grid' || ui.gridStructure === 'bento'
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="space-y-5 pb-10">
      {activePage?.isCustom && (
        <div className="p-4 space-y-2" style={cardStyle}>
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--accent-color)' }}>
            Custom Page · {activePage.name}
          </div>
          <p className="text-xs opacity-90">{activePage.description || activePage.purpose}</p>
          {activePage.sections && activePage.sections.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activePage.sections.map(sec => (
                <span key={sec} className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
                  {sec}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {(ux.search || ux.filters || ux.dropdowns) && (
        <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={cardStyle}>
          {ux.search && (
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${spec.websiteName}...`}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none"
                style={{ backgroundColor: 'var(--background-color)', borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {ux.filters &&
              filterTags.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedFilter(cat)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold border transition"
                  style={
                    selectedFilter === cat
                      ? { backgroundColor: 'var(--primary-color)', color: '#FFFFFF', borderColor: 'var(--primary-color)' }
                      : { backgroundColor: 'var(--surface-color)', color: 'var(--body-color)', borderColor: 'var(--border-color)' }
                  }
                >
                  {cat}
                </button>
              ))}

            {ux.dropdowns && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px]" style={{ borderColor: 'var(--border-color)' }}>
                <SlidersHorizontal className="w-3 h-3" />
                <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as any)} className="bg-transparent focus:outline-none text-[11px]">
                  <option value="default">Featured</option>
                  <option value="az">Name A-Z</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`grid ${gridCols} gap-4`}>
        {visibleItems.map((item, idx) => {
          const isExpanded = expandedId === item.id;
          const isFlipped = flippedId === item.id;
          return (
            <article
              key={item.id}
              className={`bx-hover-card flex flex-col justify-between gap-3 ${
                (ui.style === 'Bento Grid' || ui.gridStructure === 'bento') && idx === 0 ? 'md:col-span-2' : ''
              }`}
              style={{ ...cardStyle, padding: 'var(--card-spacing)' }}
            >
              <div className="space-y-2">
                <div
                  className={`h-20 w-full flex items-center justify-between px-4 transition-transform ${imageFrameClass} ${
                    groups?.cards.imageZoom ? 'hover:scale-[1.02]' : ''
                  }`}
                  style={{
                    background: `linear-gradient(135deg, var(--secondary-color), color-mix(in srgb, var(--accent-color) 18%, transparent))`,
                    borderColor: 'var(--border-color)'
                  }}
                >
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold" style={{ fontFamily: 'var(--font-label)', backgroundColor: 'var(--surface-color)', color: 'var(--accent-color)' }}>
                    {item.tag}
                  </span>
                  <span className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>{item.price}</span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-subheading)',
                    color: 'var(--heading-color)',
                    fontWeight: 700,
                    fontSize: '1.02rem',
                    textTransform: 'var(--text-transform)' as any
                  }}
                >
                  {isFlipped ? `${item.title} (Back Details)` : item.title}
                </h3>
                <p className="text-xs opacity-90">{item.desc}</p>
                {isExpanded && (
                  <p className="text-[11px] pt-1 border-t opacity-80" style={{ borderColor: 'var(--border-color)' }}>
                    Expanded view active for {item.title}.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t" style={{ borderColor: 'var(--border-color)' }}>
                {groups?.cards.expandableCards && (
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                  >
                    {isExpanded ? 'Collapse' : 'Expand'}
                  </button>
                )}
                {groups?.cards.flipCards && (
                  <button
                    type="button"
                    onClick={() => setFlippedId(isFlipped ? null : item.id)}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}
                  >
                    Flip Card
                  </button>
                )}
                {ux.shoppingExperience && (
                  <button
                    type="button"
                    onClick={() => onAddToCart(item)}
                    className="bx-hover-btn px-3 py-1.5 text-xs font-semibold ml-auto"
                    style={buttonStyle}
                  >
                    Add to Bag
                  </button>
                )}
                {!ux.shoppingExperience && (
                  <button
                    type="button"
                    onClick={() => onNotify(`Opened "${item.title}"`)}
                    className="bx-hover-btn px-3 py-1.5 text-xs font-semibold ml-auto"
                    style={buttonStyle}
                  >
                    Open
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {groups?.page.pagination && (
        <div className="flex items-center justify-center gap-2 pt-2 text-xs">
          <button
            type="button"
            onClick={() => setPageIdx(p => Math.max(1, p - 1))}
            className="px-3 py-1 rounded-lg border"
            style={{ borderColor: 'var(--border-color)' }}
          >
            Prev
          </button>
          <span className="font-semibold">Page {pageIdx}</span>
          <button
            type="button"
            onClick={() => setPageIdx(p => p + 1)}
            className="px-3 py-1 rounded-lg border"
            style={{ borderColor: 'var(--border-color)' }}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
};
