import React, { useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  CheckCircle2,
  TrendingUp,
  Users,
  MessageSquare,
  Send,
  Play
} from 'lucide-react';
import type { SiteMetaConfig, SiteRouteItem } from './types';

const DEMO_COURSES = [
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

const DEMO_QUIZ = [
  { id: 'q1', prompt: 'Which data structure supports FIFO ordering in breadth-first search?', options: ['Stack', 'Queue', 'Binary Heap', 'Hash Map'], answerIdx: 1 },
  { id: 'q2', prompt: 'Which SQL clause filters aggregated groups cleanly?', options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'], answerIdx: 2 }
];

export interface SiteLmsWorkspaceProps {
  siteMeta: SiteMetaConfig;
  activeRoute: string;
  activePage?: SiteRouteItem;
  activeRole: string;
  onNavigate: (slug: string) => void;
  onNotify: (msg: string) => void;
}

export function SiteLmsWorkspace({
  siteMeta,
  activeRoute,
  activePage,
  activeRole,
  onNavigate,
  onNotify
}: SiteLmsWorkspaceProps) {
  const isTeacher = /teacher|faculty|instructor/i.test(activeRole);
  const isAdmin = /admin|management/i.test(activeRole);

  const [courses, setCourses] = useState(DEMO_COURSES);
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
    { id: 'm1', author: 'Dr. Kavitha Nair (Teacher)', text: 'Welcome to CS301! Lab sheets are ready under Learning Materials.' },
    { id: 'm2', author: 'Ananya (Student)', text: 'Thank you! Should we submit unit tests by Friday?' }
  ]);
  const [chatDraft, setChatDraft] = useState('');
  const [rosterPeople, setRosterPeople] = useState([
    { id: 'u1', name: 'Ananya Krishnan', role: 'Student', dept: 'CSE' },
    { id: 'u2', name: 'Dr. Kavitha Nair', role: 'Teacher', dept: 'CSE' },
    { id: 'u3', name: 'Rohan Karthik', role: 'Student', dept: 'AI & DS' }
  ]);
  const [newPersonName, setNewPersonName] = useState('');

  if (activeRoute === '/assignments' || activeRoute === '/submission-evaluation' || activeRoute === '/assignment-management') {
    return (
      <section className="space-y-4 bx-reveal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">{activePage?.name || 'Assignments'} ({activeRole})</h2>
            <p className="text-xs opacity-80">Submit coursework or evaluate pending student submissions [Sample Demo Data].</p>
          </div>
          <span className="bx-badge px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
            {assignments.length} Tasks
          </span>
        </div>

        <div className="space-y-3">
          {assignments.map((a) => (
            <div key={a.id} className="bx-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                      setAssignments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: 'Evaluated', score: 95 } : x)));
                      onNotify(`Evaluated "${a.title}" -> 95/100`);
                    }}
                    className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Evaluate (95/100)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubmittingId(submittingId === a.id ? null : a.id)}
                    className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold"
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
              setAssignments((prev) => prev.map((x) => (x.id === submittingId ? { ...x, status: 'Submitted' } : x)));
              setSubmittingId(null);
              setSubmissionText('');
              onNotify('Assignment submitted cleanly!');
            }}
            className="bx-card p-4 space-y-2.5"
          >
            <div className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>Upload Submission Notes / Link</div>
            <input
              type="text"
              required
              placeholder="Paste submission link or notes..."
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              className="bx-input w-full px-3 py-2 text-xs"
            />
            <button type="submit" className="bx-btn-primary px-4 py-1.5 text-xs font-semibold">
              Confirm Submission
            </button>
          </form>
        )}
      </section>
    );
  }

  if (activeRoute === '/assessments' || activeRoute === '/question-bank' || activeRoute === '/assessment-management') {
    return (
      <section className="space-y-4 bx-reveal">
        <h2 className="text-xl font-bold">{activePage?.name || 'Online Assessments'} · Interactive Quiz [Demo]</h2>
        <div className="space-y-3">
          {DEMO_QUIZ.map((q, idx) => (
            <div key={q.id} className="bx-card p-4 space-y-2.5">
              <div className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>
                Q{idx + 1}. {q.prompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oIdx) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer"
                    style={{
                      borderColor: quizAnswers[q.id] === oIdx ? 'var(--primary-color)' : 'var(--border-color)',
                      backgroundColor: quizAnswers[q.id] === oIdx ? 'var(--secondary-color)' : 'transparent'
                    }}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={quizAnswers[q.id] === oIdx}
                      onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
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
              const correct = DEMO_QUIZ.filter((q) => quizAnswers[q.id] === q.answerIdx).length;
              const pct = Math.round((correct / DEMO_QUIZ.length) * 100);
              setQuizScore(pct);
              onNotify(`Assessment graded: ${pct}%`);
            }}
            className="bx-btn-primary px-5 py-2 text-xs font-semibold"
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

  if (activeRoute === '/attendance' || activeRoute === '/attendance-management') {
    return (
      <section className="space-y-4 bx-reveal">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Attendance Tracking &amp; Roster ({activeRole})</h2>
          <span className="text-xs font-semibold" style={{ color: 'var(--accent-color)' }}>Fall Semester 2026 [Demo]</span>
        </div>
        <div className="bx-card overflow-x-auto p-4">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--heading-color)' }}>
                <th className="py-2">Student</th>
                <th className="py-2">Course</th>
                <th className="py-2">Overall %</th>
                <th className="py-2">Status</th>
                {(isTeacher || isAdmin) && <th className="py-2">Action</th>}
              </tr>
            </thead>
            <tbody>
              {attendanceRows.map((row) => (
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
                          setAttendanceRows((prev) =>
                            prev.map((r) =>
                              r.id === row.id
                                ? { ...r, presentToday: !r.presentToday, rate: r.presentToday ? Math.max(60, r.rate - 2) : Math.min(100, r.rate + 1) }
                                : r
                            )
                          )
                        }
                        className="bx-btn-secondary px-2.5 py-1 text-[11px] font-semibold"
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

  if (activeRoute === '/gradebook' || activeRoute === '/learning-progress' || activeRoute === '/reports' || activeRoute === '/academic-reports' || activeRoute === '/grade-reports' || activeRoute === '/student-performance') {
    return (
      <section className="space-y-4 bx-reveal">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <TrendingUp className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
            <span>{activePage?.name || 'Gradebook & Progress'}</span>
          </h2>
          <span className="text-xs font-bold" style={{ color: 'var(--primary-color)' }}>Cumulative GPA: 3.84 [Demo]</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {courses.map((c) => (
            <div key={c.id} className="bx-card p-4 space-y-2">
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

  if (activeRoute === '/chatroom' || activeRoute === '/discussions' || activeRoute === '/messaging') {
    return (
      <section className="space-y-4 bx-reveal">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <MessageSquare className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
          <span>{activePage?.name || 'Course Chatroom'}</span>
        </h2>
        <div className="bx-card p-4 space-y-3">
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {chatMessages.map((m) => (
              <div key={m.id} className="p-2.5 rounded-xl border text-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--background-color)' }}>
                <strong style={{ color: 'var(--primary-color)' }}>{m.author}:</strong> {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatDraft.trim()) return;
              setChatMessages((prev) => [...prev, { id: String(Date.now()), author: activeRole, text: chatDraft.trim() }]);
              setChatDraft('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder={`Message course forum as ${activeRole}...`}
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              className="bx-input flex-1 px-3 py-2 text-xs"
            />
            <button type="submit" className="bx-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1">
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (
    activeRoute === '/student-management' ||
    activeRoute === '/teacher-management' ||
    activeRoute === '/department-management' ||
    activeRoute === '/curriculum-management' ||
    activeRoute === '/user-roles-and-permissions'
  ) {
    return (
      <section className="space-y-4 bx-reveal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
            <span>{activePage?.name || 'Institution Management'} [Demo]</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPersonName.trim()) return;
              setRosterPeople((prev) => [
                ...prev,
                { id: String(Date.now()), name: newPersonName.trim(), role: activeRoute.includes('teacher') ? 'Teacher' : 'Student', dept: 'CSE' }
              ]);
              setNewPersonName('');
              onNotify('Roster entry added cleanly.');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Add member name..."
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              className="bx-input px-3 py-1.5 text-xs"
            />
            <button type="submit" className="bx-btn-primary px-3 py-1.5 text-xs font-semibold">Add Member</button>
          </form>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rosterPeople.map((person) => (
            <div key={person.id} className="bx-card p-4 space-y-1">
              <div className="text-xs font-bold" style={{ color: 'var(--primary-color)' }}>{person.role} · {person.dept}</div>
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>{person.name}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (
    activeRoute === '/my-courses' ||
    activeRoute === '/course-details' ||
    activeRoute === '/course-catalogue' ||
    activeRoute === '/course-management' ||
    activeRoute === '/create-course' ||
    activeRoute === '/learning-materials' ||
    activeRoute === '/video-lessons'
  ) {
    return (
      <section className="space-y-4 bx-reveal">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5" style={{ color: 'var(--accent-color)' }} />
            <span>{activePage?.name || 'Courses & Learning Materials'} ({activeRole})</span>
          </h2>
          <span className="text-xs font-semibold" style={{ color: 'var(--primary-color)' }}>{courses.length} Courses</span>
        </div>

        {(isTeacher || isAdmin || activeRoute === '/create-course' || activeRoute === '/course-management') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCourseTitle.trim()) return;
              setCourses((prev) => [
                { id: String(Date.now()), code: `NEW${prev.length + 10}`, title: newCourseTitle.trim(), dept: newCourseDept, instructor: activeRole, progress: 0, enrolled: 1 },
                ...prev
              ]);
              setNewCourseTitle('');
              onNotify('New course published!');
            }}
            className="bx-card p-4 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              placeholder="New course title..."
              value={newCourseTitle}
              onChange={(e) => setNewCourseTitle(e.target.value)}
              className="bx-input flex-1 min-w-[180px] px-3 py-1.5 text-xs"
            />
            <select
              aria-label="Course Department"
              value={newCourseDept}
              onChange={(e) => setNewCourseDept(e.target.value)}
              className="bx-input px-3 py-1.5 text-xs"
            >
              <option>Computer Science</option>
              <option>AI &amp; Data Science</option>
              <option>Electronics</option>
            </select>
            <button type="submit" className="bx-btn-primary px-4 py-1.5 text-xs font-semibold">Publish Course</button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => (
            <div key={c.id} className="bx-card p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--accent-color)' }}>{c.code} · {c.dept}</span>
                <span>{c.enrolled} Students</span>
              </div>
              <div className="text-base font-bold" style={{ color: 'var(--heading-color)' }}>{c.title}</div>
              <div className="text-xs opacity-80">Instructor: {c.instructor}</div>
              <div className="flex items-center gap-2 pt-1">
                <button type="button" onClick={() => onNavigate('/assignments')} className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                  {activeRoute === '/video-lessons' && <Play className="w-3 h-3" />}
                  <span>Open Assignments</span>
                </button>
                <button type="button" onClick={() => onNavigate('/gradebook')} className="bx-btn-secondary px-3 py-1.5 text-xs font-semibold">
                  Gradebook
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Role Dashboard Summary (Student / Teacher / Management Dashboard)
  const roleMetrics = isAdmin
    ? [
        { label: 'Active Students', val: '1,284' },
        { label: 'Faculty Members', val: '86' },
        { label: 'Academic Departments', val: '7' }
      ]
    : isTeacher
    ? [
        { label: 'Active Courses Taught', val: String(courses.length) },
        { label: 'Pending Evaluations', val: String(assignments.filter((a) => a.status !== 'Evaluated').length) },
        { label: 'Avg Class Attendance', val: '91%' }
      ]
    : [
        { label: 'Enrolled Courses', val: String(courses.length) },
        { label: 'Pending Assignments', val: String(assignments.filter((a) => a.status === 'Pending').length) },
        { label: 'Overall Progress', val: '78%' }
      ];

  return (
    <section className="space-y-6 bx-reveal">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {roleMetrics.map((m) => (
          <div key={m.label} className="bx-card p-4">
            <div className="text-[11px] font-bold uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
              {m.label}
            </div>
            <div className="text-2xl font-bold mt-1" style={{ color: 'var(--heading-color)' }}>
              {m.val}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.slice(0, 2).map((c) => (
          <div key={c.id} className="bx-card p-5 space-y-2.5">
            <div className="flex justify-between text-xs font-bold">
              <span style={{ color: 'var(--accent-color)' }}>{c.code}</span>
              <span>{c.progress}% Complete</span>
            </div>
            <div className="text-base font-bold" style={{ color: 'var(--heading-color)' }}>{c.title}</div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={() => onNavigate('/my-courses')} className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold">
                Open Course
              </button>
              <button type="button" onClick={() => onNavigate('/assignments')} className="bx-btn-secondary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Assignments</span>
              </button>
              <button type="button" onClick={() => onNavigate('/attendance')} className="bx-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Attendance</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center text-[11px] opacity-65">
        {siteMeta.brand} · Multi-Role Workspace ({activeRole}) [Sample Demo Data]
      </div>
    </section>
  );
}
