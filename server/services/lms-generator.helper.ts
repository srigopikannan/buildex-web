export function buildLmsWorkspaceSource(params: {
  ext: string;
  tsExt: string;
  isTS: boolean;
  brand: string;
}): string {
  const { ext, isTS, brand } = params;
  void ext;
  const tAny = isTS ? ': any' : '';
  const tNum = isTS ? ': number' : '';
  const tStr = isTS ? ': string' : '';
  const stateAnyArr = isTS ? '<any[]>' : '';
  const stateStrOrNull = isTS ? '<string | null>' : '';
  const stateNumOrNull = isTS ? '<number | null>' : '';

  return `import React, { useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  CheckCircle2,
  CalendarCheck,
  Award,
  TrendingUp,
  MessageSquare,
  Bell,
  Users,
  Plus,
  Send,
  Play,
  FileText
} from 'lucide-react';
import { SITE_META, CATALOG_ITEMS } from '../data/siteConfig.js';

const INITIAL_ASSIGNMENTS = [
  { id: 'asg-1', course: 'CS301', title: 'Algorithm Complexity & Graph Lab', due: '2026-12-14', status: 'Pending', score: null${isTS ? ' as number | null' : ''} },
  { id: 'asg-2', course: 'CS304', title: 'Relational Schema & B-Tree Indexing', due: '2026-12-16', status: 'Submitted', score: 92 },
  { id: 'asg-3', course: 'AI302', title: 'Supervised Learning Evaluation Report', due: '2026-12-18', status: 'Pending', score: null${isTS ? ' as number | null' : ''} }
];

const INITIAL_QUESTIONS = [
  { id: 'q1', prompt: 'Which traversal guarantees shortest path in unweighted graphs?', options: ['DFS', 'BFS', 'Preorder', 'Postorder'], correct: 1 },
  { id: 'q2', prompt: 'Which normal form removes transitive functional dependencies?', options: ['1NF', '2NF', '3NF', 'UNF'], correct: 2 }
];

const INITIAL_ATTENDANCE = [
  { id: 'st-1', student: 'Ananya Krishnan', course: 'CS301', rate: 95, present: true },
  { id: 'st-2', student: 'Rohan Karthik', course: 'CS304', rate: 87, present: true },
  { id: 'st-3', student: 'Divya Shree', course: 'AI302', rate: 98, present: false }
];

const INITIAL_ROSTER = [
  { id: 'r1', name: 'Ananya Krishnan', role: 'Student', department: 'Computer Science', detail: 'Semester 5 · CGPA 9.1' },
  { id: 'r2', name: 'Dr. Kavitha Nair', role: 'Teacher', department: 'Computer Science', detail: 'Faculty · 4 Courses' },
  { id: 'r3', name: 'Rohan Karthik', role: 'Student', department: 'AI & Data Science', detail: 'Semester 5 · CGPA 8.7' },
  { id: 'r4', name: 'Department of CSE', role: 'Department', department: 'Engineering', detail: '420 Students · 24 Faculty' }
];

export function LmsWorkspace({
  activeRoute,
  activeRole,
  onNavigate
}${isTS ? ': { activeRoute: string; activeRole: string; onNavigate: (s: string) => void }' : ''}) {
  const [courses, setCourses] = useState${stateAnyArr}(CATALOG_ITEMS);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [assignments, setAssignments] = useState${stateAnyArr}(INITIAL_ASSIGNMENTS);
  const [submittingId, setSubmittingId] = useState${stateStrOrNull}(null);
  const [submissionNote, setSubmissionNote] = useState('');
  const [questions, setQuestions] = useState${stateAnyArr}(INITIAL_QUESTIONS);
  const [newQuestionPrompt, setNewQuestionPrompt] = useState('');
  const [quizAnswers, setQuizAnswers] = useState${isTS ? '<Record<string, number>>' : ''}({});
  const [quizScore, setQuizScore] = useState${stateNumOrNull}(null);
  const [attendance, setAttendance] = useState${stateAnyArr}(INITIAL_ATTENDANCE);
  const [messages, setMessages] = useState([
    { id: 'm1', sender: 'Dr. Kavitha Nair (Teacher)', text: 'Welcome to ${brand}. Lab manuals are uploaded under Learning Materials.' },
    { id: 'm2', sender: 'Ananya (Student)', text: 'Thanks! Looking forward to this week assessment.' }
  ]);
  const [draftMsg, setDraftMsg] = useState('');
  const [roster, setRoster] = useState${stateAnyArr}(INITIAL_ROSTER);
  const [newMember, setNewMember] = useState('');
  const [toast, setToast] = useState${stateStrOrNull}(null);

  const isTeacher = /teacher|faculty|instructor/i.test(activeRole);
  const isAdmin = /admin|management/i.test(activeRole);

  const notify = (text${tStr}) => {
    setToast(text);
    setTimeout(() => setToast(null), 2600);
  };

  const banner = toast && (
    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 shrink-0" />
      <span>{toast}</span>
    </div>
  );

  // Dashboards (Student, Teacher, Management)
  if (
    activeRoute === '/' ||
    activeRoute === '/student-dashboard' ||
    activeRoute === '/teacher-dashboard' ||
    activeRoute === '/management-dashboard'
  ) {
    const kpis =
      activeRoute === '/teacher-dashboard' || isTeacher
        ? [
            { label: 'Courses Managed', val: String(courses.length) },
            { label: 'Pending Evaluations', val: String(assignments.filter(a => a.status !== 'Evaluated').length) },
            { label: 'Cohort Attendance', val: '93%' }
          ]
        : activeRoute === '/management-dashboard' || isAdmin
        ? [
            { label: 'Active Departments', val: '6 Departments [Demo]' },
            { label: 'Enrolled Students', val: '1,420 [Demo]' },
            { label: 'Average Pass Rate', val: '94.2%' }
          ]
        : [
            { label: 'Enrolled Courses', val: String(courses.length) },
            { label: 'Pending Assignments', val: String(assignments.filter(a => a.status === 'Pending').length) },
            { label: 'Learning Progress', val: '82%' }
          ];

    return (
      <div className="space-y-6 bx-reveal">
        {banner}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-accent)' }}>
              [Sample Demo Data] · {activeRole} Workspace
            </span>
            <h2 className="text-2xl font-bold mt-0.5">{SITE_META.brand} Dashboard</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate('/my-courses')} className="bx-btn-primary px-4 py-2 text-xs font-semibold">
              Open Courses
            </button>
            <button type="button" onClick={() => onNavigate('/assignments')} className="px-4 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: 'var(--color-border)' }}>
              View Assignments
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {kpis.map(k => (
            <div key={k.label} className="bx-card p-5">
              <div className="text-xs opacity-75">{k.label}</div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: 'var(--color-heading)' }}>{k.val}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c${tAny}) => (
            <div key={c.id} className="bx-card p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: 'var(--color-accent)' }}>{c.category}</span>
                <span>{c.metric}</span>
              </div>
              <h3 className="text-base font-bold">{c.title}</h3>
              <p className="text-xs opacity-80">{c.subtitle}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={() => onNavigate('/learning-materials')} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: 'var(--color-border)' }}>
                  Materials
                </button>
                <button type="button" onClick={() => onNavigate('/assessments')} className="bx-btn-primary px-3 py-1.5 text-xs font-semibold">
                  Assessments
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Courses, Course Management, Learning Materials & Video Lessons
  if (
    activeRoute === '/my-courses' ||
    activeRoute === '/course-catalogue' ||
    activeRoute === '/course-details' ||
    activeRoute === '/course-management' ||
    activeRoute === '/learning-materials' ||
    activeRoute === '/video-lessons'
  ) {
    return (
      <div className="space-y-6 bx-reveal">
        {banner}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
              <span>Course &amp; Curriculum Workspace</span>
            </h2>
            <p className="text-xs opacity-80">Manage enrolled courses, downloadable lecture PDFs, and recorded video units [Sample Demo Data].</p>
          </div>
          {(isTeacher || isAdmin || activeRoute === '/course-management') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCourseTitle.trim()) return;
                setCourses(prev => [
                  { id: String(Date.now()), title: newCourseTitle.trim(), subtitle: 'Created by ' + activeRole, category: 'Computer Science', price: 0, metric: 'New Course' },
                  ...prev
                ]);
                setNewCourseTitle('');
                notify('Created new course successfully.');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="New course name..."
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                className="px-3 py-1.5 rounded-xl border text-xs"
                style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
              />
              <button type="submit" className="bx-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Course
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c${tAny}) => (
            <article key={c.id} className="bx-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--color-secondary)', color: 'var(--color-primary)' }}>
                  {c.category}
                </span>
                <span>{c.metric}</span>
              </div>
              <h3 className="text-lg font-bold">{c.title}</h3>
              <p className="text-xs opacity-80">{c.subtitle}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button type="button" onClick={() => notify('Opened slides packet for ' + c.title)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1" style={{ borderColor: 'var(--color-border)' }}>
                  <FileText className="w-3.5 h-3.5" /> Notes &amp; PDF
                </button>
                <button type="button" onClick={() => notify('Playing unit video lesson for ' + c.title)} className="bx-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                  <Play className="w-3.5 h-3.5" /> Video Lesson
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  // Assignments & Submission Evaluation
  if (activeRoute === '/assignments' || activeRoute === '/submission-evaluation') {
    return (
      <div className="space-y-5 bx-reveal">
        {banner}
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardList className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
          <span>Assignments &amp; Evaluation ({activeRole})</span>
        </h2>
        <div className="space-y-3">
          {assignments.map((a${tAny}) => (
            <div key={a.id} className="bx-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--color-accent)' }}>{a.course} · Due {a.due}</div>
                <div className="text-sm font-bold mt-0.5">{a.title}</div>
                <div className="text-xs mt-1">Status: <strong>{a.status}</strong> {a.score !== null ? '· Grade: ' + a.score + '/100' : ''}</div>
              </div>
              {isTeacher || isAdmin ? (
                <button
                  type="button"
                  onClick={() => {
                    setAssignments(prev => prev.map(x => (x.id === a.id ? { ...x, status: 'Evaluated', score: 94 } : x)));
                    notify('Evaluated ' + a.title);
                  }}
                  className="bx-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  Grade Submission
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubmittingId(submittingId === a.id ? null : a.id)}
                  className="bx-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  {a.status === 'Pending' ? 'Submit Work' : 'Resubmit'}
                </button>
              )}
            </div>
          ))}
        </div>

        {submittingId && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAssignments(prev => prev.map(x => (x.id === submittingId ? { ...x, status: 'Submitted' } : x)));
              setSubmittingId(null);
              setSubmissionNote('');
              notify('Assignment submitted successfully.');
            }}
            className="bx-card p-4 space-y-3"
          >
            <div className="text-xs font-bold">Submit Coursework Link or Summary</div>
            <input
              type="text"
              required
              placeholder="Repository / PDF URL or notes..."
              value={submissionNote}
              onChange={(e) => setSubmissionNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border text-xs"
              style={{ borderColor: 'var(--color-border)' }}
            />
            <button type="submit" className="bx-btn-primary px-4 py-2 text-xs font-semibold">Confirm Submit</button>
          </form>
        )}
      </div>
    );
  }

  // Assessments & Question Bank
  if (activeRoute === '/assessments' || activeRoute === '/question-bank') {
    return (
      <div className="space-y-5 bx-reveal">
        {banner}
        <h2 className="text-2xl font-bold">Online Assessments &amp; Question Bank [Sample Demo]</h2>
        {(isTeacher || isAdmin) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newQuestionPrompt.trim()) return;
              setQuestions(prev => [...prev, { id: 'q' + Date.now(), prompt: newQuestionPrompt.trim(), options: ['Option A', 'Option B', 'Option C', 'Option D'], correct: 0 }]);
              setNewQuestionPrompt('');
              notify('Added question to Question Bank.');
            }}
            className="bx-card p-4 flex gap-2"
          >
            <input
              type="text"
              placeholder="Add new question to Question Bank..."
              value={newQuestionPrompt}
              onChange={(e) => setNewQuestionPrompt(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border text-xs"
              style={{ borderColor: 'var(--color-border)' }}
            />
            <button type="submit" className="bx-btn-primary px-4 py-2 text-xs font-semibold">Add Question</button>
          </form>
        )}

        <div className="space-y-3">
          {questions.map((q${tAny}, qIdx${tNum}) => (
            <div key={q.id} className="bx-card p-4 space-y-2.5">
              <div className="text-xs font-bold">Q{qIdx + 1}. {q.prompt}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt${tStr}, oIdx${tNum}) => (
                  <label key={opt} className="flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer" style={{ borderColor: 'var(--color-border)' }}>
                    <input type="radio" name={q.id} checked={quizAnswers[q.id] === oIdx} onChange={() => setQuizAnswers(prev => ({ ...prev, [q.id]: oIdx }))} />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const correct = questions.filter((q${tAny}) => quizAnswers[q.id] === q.correct).length;
              const pct = Math.round((correct / Math.max(1, questions.length)) * 100);
              setQuizScore(pct);
              notify('Assessment completed: ' + pct + '%');
            }}
            className="bx-btn-primary px-5 py-2 text-xs font-semibold"
          >
            Submit Assessment
          </button>
          {quizScore !== null && <span className="text-xs font-bold">Result: {quizScore}%</span>}
        </div>
      </div>
    );
  }

  // Attendance & Attendance Management
  if (activeRoute === '/attendance') {
    return (
      <div className="space-y-4 bx-reveal">
        {banner}
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <CalendarCheck className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
          <span>Attendance Registry [Sample Demo]</span>
        </h2>
        <div className="bx-card p-4 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                <th className="py-2">Student</th>
                <th className="py-2">Course</th>
                <th className="py-2">Attendance %</th>
                <th className="py-2">Today</th>
                {(isTeacher || isAdmin) && <th className="py-2">Action</th>}
              </tr>
            </thead>
            <tbody>
              {attendance.map((row${tAny}) => (
                <tr key={row.id} className="border-b last:border-none" style={{ borderColor: 'var(--color-border)' }}>
                  <td className="py-2.5 font-semibold">{row.student}</td>
                  <td className="py-2.5">{row.course}</td>
                  <td className="py-2.5 font-bold">{row.rate}%</td>
                  <td className="py-2.5">{row.present ? 'Present' : 'Absent'}</td>
                  {(isTeacher || isAdmin) && (
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAttendance(prev => prev.map(r => (r.id === row.id ? { ...r, present: !r.present } : r)));
                          notify('Updated attendance for ' + row.student);
                        }}
                        className="px-2.5 py-1 rounded-lg border text-xs font-semibold"
                        style={{ borderColor: 'var(--color-border)' }}
                      >
                        Toggle
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Gradebook, Learning Progress, Reports & Performance
  if (
    activeRoute === '/gradebook' ||
    activeRoute === '/learning-progress' ||
    activeRoute === '/certificates' ||
    activeRoute === '/reports' ||
    activeRoute === '/student-performance'
  ) {
    return (
      <div className="space-y-4 bx-reveal">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Award className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
            <span>Gradebook &amp; Learning Progress [Sample Demo]</span>
          </h2>
          <span className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
            <TrendingUp className="w-4 h-4" /> GPA: 3.84
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {courses.map((c${tAny}, idx${tNum}) => {
            const pct = Math.min(98, 72 + idx * 7);
            return (
              <div key={c.id} className="bx-card p-4 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span style={{ color: 'var(--color-accent)' }}>{c.category}</span>
                  <span>Grade A ({pct}%)</span>
                </div>
                <div className="text-sm font-bold">{c.title}</div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-secondary)' }}>
                  <div className="h-full rounded-full" style={{ width: pct + '%', backgroundColor: 'var(--color-primary)' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Chatroom & Notifications
  if (activeRoute === '/chatroom' || activeRoute === '/notifications') {
    return (
      <div className="space-y-4 bx-reveal">
        {banner}
        <h2 className="text-2xl font-bold flex items-center gap-2">
          {activeRoute === '/notifications' ? <Bell className="w-5 h-5" style={{ color: 'var(--color-accent)' }} /> : <MessageSquare className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />}
          <span>{activeRoute === '/notifications' ? 'Academic Notifications' : 'Course Chatroom'}</span>
        </h2>
        <div className="bx-card p-5 space-y-3">
          {messages.map(m => (
            <div key={m.id} className="p-3 rounded-xl border text-xs" style={{ borderColor: 'var(--color-border)' }}>
              <strong style={{ color: 'var(--color-primary)' }}>{m.sender}:</strong> {m.text}
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftMsg.trim()) return;
              setMessages(prev => [...prev, { id: String(Date.now()), sender: activeRole + ' (You)', text: draftMsg.trim() }]);
              setDraftMsg('');
              notify('Message sent.');
            }}
            className="flex gap-2 pt-2"
          >
            <input
              type="text"
              placeholder="Write a message..."
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border text-xs"
              style={{ borderColor: 'var(--color-border)' }}
            />
            <button type="submit" className="bx-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1">
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Student / Teacher / Department / Curriculum / Settings / Profile Management
  return (
    <div className="space-y-5 bx-reveal">
      {banner}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
          <span>{activeRoute.replace(/^\\//, '').replace(/-/g, ' ').toUpperCase()} · Directory &amp; Records</span>
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newMember.trim()) return;
            setRoster(prev => [...prev, { id: String(Date.now()), name: newMember.trim(), role: activeRole, department: 'Computer Science', detail: 'Active record' }]);
            setNewMember('');
            notify('Record added to directory.');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            placeholder="Add student, teacher, or department..."
            value={newMember}
            onChange={(e) => setNewMember(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs"
            style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
          />
          <button type="submit" className="bx-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {roster.map((r${tAny}) => (
          <div key={r.id} className="bx-card p-4 space-y-1">
            <div className="text-xs font-bold" style={{ color: 'var(--color-accent)' }}>{r.role} · {r.department}</div>
            <div className="text-base font-bold">{r.name}</div>
            <div className="text-xs opacity-80">{r.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
}
