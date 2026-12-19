import assert from 'node:assert';
import JSZip from 'jszip';
import { UserRepo, verifyPassword } from '../server/db/repositories/user.repo';

const PORT = process.env.PORT || 4100;
const API_BASE = `http://localhost:${PORT}/api`;

async function runBuildexTests() {
  console.log('===============================================================');
  console.log('BUILDEX End-to-End Verification Suite');
  console.log('===============================================================\n');

  let passed = 0;
  let total = 0;

  async function test(name: string, fn: () => Promise<void>) {
    total++;
    process.stdout.write(`[Test ${total}] ${name}... `);
    try {
      await fn();
      console.log('PASSED');
      passed++;
    } catch (err: any) {
      console.log(`FAILED: ${err.message}`);
    }
  }

  let userAToken = '';
  let userBToken = '';
  const createdIdsA: string[] = [];

  await test('Health Check & Centralized AI Capabilities', async () => {
    const hRes = await fetch(`${API_BASE}/health`);
    assert.strictEqual(hRes.status, 200);
    const h = (await hRes.json()) as any;
    assert.strictEqual(h.status, 'online');
    assert.ok(h.platform.includes('BUILDEX'));

    const cRes = await fetch(`${API_BASE}/creator/capabilities`);
    assert.strictEqual(cRes.status, 200);
    const c = (await cRes.json()) as any;
    assert.strictEqual(c.capabilities.length, 7);
    assert.strictEqual(c.capabilities[0].name, 'Main AI Orchestrator');
  });

  await test('Access Control: Private Endpoints Return 401 Without Auth & OAuth Reports Honest Config', async () => {
    for (const [method, pathUrl] of [
      ['GET', '/projects'],
      ['POST', '/creator/understand'],
      ['GET', '/studio/export/zip/nonexistent'],
      ['GET', '/auth/settings'],
      ['GET', '/auth/connected-accounts']
    ]) {
      const r = await fetch(`${API_BASE}${pathUrl}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        ...(method === 'POST' ? { body: '{}' } : {})
      });
      assert.strictEqual(r.status, 401, `${method} ${pathUrl} must reject unauthenticated requests with 401 (got ${r.status})`);
    }

    const gOAuth = await fetch(`${API_BASE}/auth/oauth/google`, { redirect: 'manual' });
    assert.ok([302, 503].includes(gOAuth.status), `Expected 302 (configured) or 503 (unconfigured) on Google OAuth, got ${gOAuth.status}`);
    const ghOAuth = await fetch(`${API_BASE}/auth/oauth/github`, { redirect: 'manual' });
    assert.ok([302, 503].includes(ghOAuth.status), `Expected 302 (configured) or 503 (unconfigured) on GitHub OAuth, got ${ghOAuth.status}`);

    const mismatch = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Mismatch Test',
        email: `mismatch_${Date.now()}@example.com`,
        password: 'Password!123',
        confirmPassword: 'DifferentPassword!123'
      })
    });
    assert.strictEqual(mismatch.status, 400, 'Signup must reject mismatched confirmPassword');
  });

  await test('6-Digit OTP Security: Anti-Enumeration, Cooldown, Attempt Limit & Single-Use Reset', async () => {
    const otpEmail = `otp_${Date.now()}@example.com`;
    const user = UserRepo.createUser({ name: 'OTP Verifier', email: otpEmail, password: 'OldPassword!2026' });

    // Anti-enumeration on HTTP endpoint + never leaks OTP
    const fKnown = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: otpEmail })
    });
    const fUnknown = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `nobody_${Date.now()}@example.com` })
    });
    assert.strictEqual(fKnown.status, 200);
    assert.strictEqual(fUnknown.status, 200);
    const knownJson = (await fKnown.json()) as any;
    const unknownJson = (await fUnknown.json()) as any;
    assert.strictEqual(knownJson.message, unknownJson.message, 'Forgot password must respond identically to prevent account enumeration');
    assert.ok(!JSON.stringify(knownJson).match(/"otp"\s*:/i), 'HTTP response must NEVER leak raw OTP');

    // Immediate second request inside 60s cooldown must NOT generate a new OTP
    const cool = UserRepo.createPasswordResetOtp(user.id, 5, 60);
    assert.strictEqual(cool.otp, undefined, 'Resend cooldown must block rapid OTP regeneration');
    assert.ok(cool.cooldownRemainingSec && cool.cooldownRemainingSec > 0);

    // Generate a fresh OTP with 0 cooldown for deterministic verification checks
    const gen = UserRepo.createPasswordResetOtp(user.id, 5, 0);
    assert.ok(gen.otp && /^\d{6}$/.test(gen.otp));

    // Wrong OTP attempt fails
    const bad = UserRepo.verifyPasswordResetOtp(otpEmail, gen.otp === '000000' ? '111111' : '000000');
    assert.strictEqual(bad.ok, false);

    // Correct OTP succeeds once and returns resetToken
    const ok = UserRepo.verifyPasswordResetOtp(otpEmail, gen.otp);
    assert.strictEqual(ok.ok, true);
    assert.ok(ok.resetToken);

    // Reuse of same OTP must fail
    const reuse = UserRepo.verifyPasswordResetOtp(otpEmail, gen.otp);
    assert.strictEqual(reuse.ok, false, 'OTP must be strictly single-use');

    // Consume resetToken to update password
    const resetRes = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resetToken: ok.resetToken,
        password: 'NewPassword!2026',
        confirmPassword: 'NewPassword!2026'
      })
    });
    assert.strictEqual(resetRes.status, 200);
    const updatedUser = UserRepo.findFullById(user.id);
    assert.ok(updatedUser && verifyPassword('NewPassword!2026', updatedUser.password_hash));

    // Test lockout after 5 wrong attempts
    const lockGen = UserRepo.createPasswordResetOtp(user.id, 5, 0);
    assert.ok(lockGen.otp);
    const wrongCode = lockGen.otp === '999999' ? '888888' : '999999';
    for (let i = 0; i < 5; i += 1) {
      const att = UserRepo.verifyPasswordResetOtp(otpEmail, wrongCode);
      assert.strictEqual(att.ok, false);
    }
    const lockedOut = UserRepo.verifyPasswordResetOtp(otpEmail, lockGen.otp);
    assert.strictEqual(lockedOut.ok, false, 'Correct OTP must be rejected after 5 failed attempts');

    // Clean up test OTP user
    UserRepo.deleteAccount(user.id);
  });

  await test('Auth Registration (Zero Auto-Created Demo Projects) & User Isolation', async () => {
    const emailA = `buildex_a_${Date.now()}@example.com`;
    const emailB = `buildex_b_${Date.now()}@example.com`;

    const resA = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice Builder', email: emailA, password: 'SecurePassword!2026' })
    });
    assert.strictEqual(resA.status, 201);
    const dataA = (await resA.json()) as any;
    userAToken = dataA.token;
    assert.ok(userAToken);

    const listA = await fetch(`${API_BASE}/projects`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const listDataA = (await listA.json()) as any;
    assert.strictEqual(listDataA.projects.length, 0, 'New user must start with 0 demo projects');

    const resB = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob Builder', email: emailB, password: 'SecurePassword!2026' })
    });
    assert.strictEqual(resB.status, 201);
    const dataB = (await resB.json()) as any;
    userBToken = dataB.token;
  });

  let ecomProjectId = '';
  let saasProjectId = '';

  await test('Website Creator: Understand -> Customize -> Generate (Ecommerce)', async () => {
    const uRes = await fetch(`${API_BASE}/creator/understand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        sourceType: 'description',
        websiteName: 'Solstice Ceramics',
        category: 'Ecommerce',
        description: 'An artisan ceramic online store with search, category filters, product details, and shopping cart checkout.'
      })
    });
    assert.strictEqual(uRes.status, 200);
    const uData = (await uRes.json()) as any;
    ecomProjectId = uData.project.id;
    createdIdsA.push(ecomProjectId);
    assert.strictEqual(uData.config.specification.category, 'Ecommerce');

    // Customize typography, colours, and stack before generating
    uData.config.customization.typography.headingFont = 'Playfair Display';
    uData.config.customization.colours.accent = '#B78A68';

    const sRes = await fetch(`${API_BASE}/creator/save-config/${ecomProjectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify(uData.config)
    });
    assert.strictEqual(sRes.status, 200);

    const gRes = await fetch(`${API_BASE}/creator/generate/${ecomProjectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ config: uData.config })
    });
    assert.strictEqual(gRes.status, 200);
    const gData = (await gRes.json()) as any;
    assert.ok(gData.fileCount >= 8);
    assert.strictEqual(gData.quality.passed, true);

    // Cross-user isolation check: User B must NOT access User A's project
    const isoRes = await fetch(`${API_BASE}/projects/${ecomProjectId}`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    assert.strictEqual(isoRes.status, 404);
  });

  await test('Category & Stack Differentiation (SaaS + Python + Vue)', async () => {
    const uRes = await fetch(`${API_BASE}/creator/understand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        sourceType: 'description',
        websiteName: 'PulseOps Analytics',
        category: 'SaaS',
        description: 'A SaaS dashboard platform with team pricing tiers, analytics metrics, and user login.'
      })
    });
    const uData = (await uRes.json()) as any;
    saasProjectId = uData.project.id;
    createdIdsA.push(saasProjectId);

    uData.config.customization.techStack.frontend = 'Vue';
    uData.config.customization.techStack.backend = 'Python';
    uData.config.customization.techStack.database = 'PostgreSQL';

    const gRes = await fetch(`${API_BASE}/creator/generate/${saasProjectId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ config: uData.config })
    });
    assert.strictEqual(gRes.status, 200);

    const fRes = await fetch(`${API_BASE}/projects/${saasProjectId}/files`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const fData = (await fRes.json()) as any;
    const paths = fData.files.map((f: any) => f.path);
    assert.ok(paths.includes('src/App.vue'), 'Vue selection must generate src/App.vue');
    assert.ok(paths.includes('backend/main.py'), 'Python backend selection must generate backend/main.py');

    const prevRes = await fetch(`${API_BASE}/projects/${saasProjectId}/preview`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(prevRes.status, 200);
    const prevHtml = await prevRes.text();
    assert.ok(prevHtml.includes('Vue.createApp'), 'Vue preview must render Vue 3 runtime');
  });

  await test('Live Preview Engine, Project Files, AI Assist & Sandbox Execution', async () => {
    const prevRes = await fetch(`${API_BASE}/projects/${ecomProjectId}/preview`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(prevRes.status, 200);
    const html = await prevRes.text();
    assert.ok(html.includes('Playfair+Display'), 'Live preview must load configured Google Font');
    assert.ok(html.includes('Babel.transform'), 'React preview must compile modules');

    const aiRes = await fetch(`${API_BASE}/projects/${ecomProjectId}/ai-assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        prompt: 'Explain src/App.tsx',
        activeFilePath: 'src/App.tsx'
      })
    });
    assert.strictEqual(aiRes.status, 200);
    const aiData = (await aiRes.json()) as any;
    assert.strictEqual(aiData.mode, 'answer');

    const sbRes = await fetch(`${API_BASE}/studio/sandbox/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ projectId: ecomProjectId, command: 'node --test tests/app.test.ts' })
    });
    assert.strictEqual(sbRes.status, 200);
    const sbData = (await sbRes.json()) as any;
    assert.strictEqual(sbData.exitCode, 0);
  });

  await test('Reference Inspection (Unreachable URL Guard) & Real ZIP Import', async () => {
    const failRes = await fetch(`${API_BASE}/creator/analyze-reference`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ sourceType: 'url', url: 'https://unreachable-invalid-host-999111.invalid' })
    });
    const failData = (await failRes.json()) as any;
    createdIdsA.push(failData.project.id);
    assert.strictEqual(failData.report.status, 'failed');

    const zip = new JSZip();
    zip.file('package.json', JSON.stringify({ name: 'imported-site', dependencies: { react: '^19.0.0' } }));
    zip.file('src/App.tsx', 'export default function App() { return <h1>Imported</h1>; }');
    const b64 = await zip.generateAsync({ type: 'base64' });

    const zRes = await fetch(`${API_BASE}/creator/analyze-reference`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        sourceType: 'zip',
        files: [{ name: 'imported-site.zip', mimeType: 'application/zip', size: b64.length, dataBase64: b64 }]
      })
    });
    const zData = (await zRes.json()) as any;
    createdIdsA.push(zData.project.id);
    assert.strictEqual(zData.report.status, 'completed');
  });

  await test('Export Validation, Standalone ZIP Contents, Forced Warning Override & Account Cleanup', async () => {
    const manRes = await fetch(`${API_BASE}/studio/export/manifest/${ecomProjectId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(manRes.status, 200);
    const manData = (await manRes.json()) as any;
    assert.strictEqual(manData.validation.ready, true, JSON.stringify(manData.validation.checks));
    assert.strictEqual(manData.validation.score, 100, JSON.stringify(manData.validation.checks));
    assert.ok(manData.documentation['README.md']?.includes('npm run dev'));
    assert.ok(manData.documentation['docs/INSTALLATION.md']?.includes('Visual Studio Code'));
    assert.ok(manData.documentation['docs/DEPLOYMENT.md']?.includes('Vercel'));

    const zipRes = await fetch(`${API_BASE}/studio/export/zip/${ecomProjectId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(zipRes.status, 200);
    const buf = await zipRes.arrayBuffer();
    assert.ok(buf.byteLength > 2000);

    const parsedZip = await JSZip.loadAsync(buf);
    const zipEntries = Object.keys(parsedZip.files);
    assert.ok(zipEntries.some(e => e.endsWith('/package.json')), 'ZIP must include package.json');
    assert.ok(zipEntries.some(e => e.endsWith('/vite.config.ts')), 'ZIP must include vite.config.ts');
    assert.ok(zipEntries.some(e => e.endsWith('/.env.example')), 'ZIP must include .env.example');
    assert.ok(zipEntries.some(e => e.endsWith('/.gitignore')), 'ZIP must include .gitignore');
    assert.ok(zipEntries.some(e => e.endsWith('/README.md')), 'ZIP must include README.md');
    assert.ok(zipEntries.some(e => e.endsWith('/docs/INSTALLATION.md')), 'ZIP must include docs/INSTALLATION.md');
    assert.ok(zipEntries.some(e => e.endsWith('/docs/DEPLOYMENT.md')), 'ZIP must include docs/DEPLOYMENT.md');
    assert.ok(zipEntries.some(e => e.endsWith('/database/migrations/001_initial_tables.sql')), 'ZIP must include DB migrations');
    assert.ok(zipEntries.some(e => e.endsWith('/public/sitemap.xml')), 'ZIP must include SEO sitemap.xml');
    assert.ok(zipEntries.some(e => e.endsWith('/public/robots.txt')), 'ZIP must include SEO robots.txt');
    assert.ok(!zipEntries.some(e => /(^|\/)\.env$/.test(e)), 'ZIP must NEVER include .env');

    const indexEntry = zipEntries.find(e => e.endsWith('/index.html'));
    assert.ok(indexEntry);
    const indexHtml = await parsedZip.files[indexEntry!].async('string');
    assert.ok(indexHtml.includes('meta name="description"'), 'Exported index.html must include meta description');
    assert.ok(indexHtml.includes('application/ld+json'), 'Exported index.html must include JSON-LD structured data');

    const tokensEntry = zipEntries.find(e => e.endsWith('/src/styles/tokens.css'));
    assert.ok(tokensEntry);
    const tokensText = await parsedZip.files[tokensEntry!].async('string');
    assert.ok(tokensText.includes('Playfair Display'), 'Exported tokens must reflect custom typography');
    assert.ok(tokensText.includes('#B78A68'), 'Exported tokens must reflect custom colour');

    // Verify broken file blocks export unless ?force=true is supplied
    await fetch(`${API_BASE}/projects/${ecomProjectId}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ path: 'src/Broken.tsx', content: 'export const broken = ( ;;;', language: 'typescript' })
    });
    const blockedRes = await fetch(`${API_BASE}/studio/export/zip/${ecomProjectId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(blockedRes.status, 409);
    const forcedRes = await fetch(`${API_BASE}/studio/export/zip/${ecomProjectId}?force=true`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(forcedRes.status, 200);

    const dupRes = await fetch(`${API_BASE}/projects/${ecomProjectId}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    assert.strictEqual(dupRes.status, 201);
    const dupData = (await dupRes.json()) as any;
    createdIdsA.push(dupData.project.id);
  });

  await test('Sprout LMS Requirement Fidelity (Roles, LMS Pages, Zero SaaS Leakage)', async () => {
    const sproutPrompt = `Create a complete, modern, responsive Learning Management System (LMS) inspired by the Sprout LMS used by Dr. Mahalingam College of Engineering and Technology.

PROJECT NAME: Sprout Learning Management System
PROJECT CATEGORY: Education / Learning Management System
PURPOSE: Build a centralized digital learning platform connecting students, teachers, and college management.

USER ROLES:
1. Student
- Student dashboard
- Enrolled courses
- Assignments
- Assessments
- Attendance
- Gradebook
- Learning progress
2. Teacher
- Teacher dashboard
- Course management
- Assignment management
- Assessment management
- Attendance management
3. Management / Administrator
- Management dashboard
- Student management
- Teacher management
- Department management
- Academic reports

DESIGN DIRECTION:
- Clean white backgrounds
- Soft green and teal accents
- Deep navy typography
- Modern sidebar navigation

PAGES:
- Login
- Student Dashboard
- Teacher Dashboard
- Management Dashboard
- My Courses
- Course Details
- Learning Materials
- Video Lessons
- Assignments
- Assessments
- Question Bank
- Attendance
- Gradebook
- Learning Progress
- Chatroom
- Notifications
- Academic Reports
- User Profile
- Settings`;

    const uRes = await fetch(`${API_BASE}/creator/understand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ sourceType: 'description', description: sproutPrompt })
    });
    assert.strictEqual(uRes.status, 200);
    const uData = (await uRes.json()) as any;
    const sproutId = uData.project.id;
    createdIdsA.push(sproutId);

    assert.strictEqual(uData.config.specification.websiteName, 'Sprout Learning Management System');
    assert.strictEqual(uData.config.specification.category, 'Education');
    assert.ok(uData.config.specification.userRoles.some((r: string) => r.includes('Student')));
    assert.ok(uData.config.specification.userRoles.some((r: string) => r.includes('Teacher')));
    assert.ok(uData.config.specification.userRoles.some((r: string) => /Admin|Management/i.test(r)));

    const pageSlugs = uData.config.customization.pages.filter((p: any) => p.enabled).map((p: any) => p.slug);
    assert.ok(pageSlugs.includes('/student-dashboard'));
    assert.ok(pageSlugs.includes('/teacher-dashboard'));
    assert.ok(pageSlugs.includes('/management-dashboard'));
    assert.ok(pageSlugs.includes('/assignments'));
    assert.ok(pageSlugs.includes('/gradebook'));
    assert.ok(!pageSlugs.includes('/pricing'), 'Education LMS must NOT include unsolicited /pricing');

    const gRes = await fetch(`${API_BASE}/creator/generate/${sproutId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ config: uData.config })
    });
    assert.strictEqual(gRes.status, 200);
    const gData = (await gRes.json()) as any;
    assert.strictEqual(gData.quality.passed, true);
    assert.strictEqual(gData.quality.requirementCoverage?.passed, true);

    const fRes = await fetch(`${API_BASE}/projects/${sproutId}/files`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const fData = (await fRes.json()) as any;
    const allFrontendText = fData.files
      .filter((f: any) => f.path.startsWith('src/'))
      .map((f: any) => f.content)
      .join('\n');

    assert.ok(fData.files.some((f: any) => f.path === 'src/components/LmsWorkspace.tsx'), 'Must generate real LmsWorkspace module');
    assert.ok(!/Workflow Automation Pipeline|Live Team Telemetry|Role-Based Access Vault|Composable API Gateway/i.test(allFrontendText), 'Must NEVER emit unrelated SaaS boilerplate');
    assert.ok(Array.isArray(gData.quality.validationStages) && gData.quality.validationStages.length === 7, 'Must run full 7-Stage Validation Pipeline');
    assert.ok(gData.quality.validationStages.every((s: any) => s.status !== 'failed'), 'All 7 validation stages must pass or recover cleanly');
  });

  await test('Universal Routing & 404 Prevention Across Frameworks (Next.js, Nuxt, Angular, Blog)', async () => {
    // Verify Next.js Ecommerce generates catch-all app/[...slug]/page & app/not-found
    const nextUndRes = await fetch(`${API_BASE}/creator/understand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        sourceType: 'description',
        websiteName: 'Kora Botanical Shop',
        description: 'Sustainable indoor plant store with Shop, Product Details, About, Blog, and Contact pages built with Next.js.'
      })
    });
    assert.strictEqual(nextUndRes.status, 200);
    const nextData = (await nextUndRes.json()) as any;
    const nextId = nextData.project.id;
    createdIdsA.push(nextId);
    nextData.config.customization.techStack.frontend = 'Next.js';
    nextData.config.customization.techStack.backend = 'Node.js';
    nextData.config.customization.techStack.database = 'SQLite';

    const nextGenRes = await fetch(`${API_BASE}/creator/generate/${nextId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ config: nextData.config })
    });
    if (nextGenRes.status !== 200) console.error('Next.js generate error:', await nextGenRes.text());
    assert.strictEqual(nextGenRes.status, 200);
    const nextGenJson = (await nextGenRes.json()) as any;
    assert.strictEqual(nextGenJson.quality.passed, true);
    assert.strictEqual(nextGenJson.quality.validationStages?.length, 7);

    const nextFilesRes = await fetch(`${API_BASE}/projects/${nextId}/files`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const nextFiles = ((await nextFilesRes.json()) as any).files as Array<{ path: string; content: string }>;
    assert.ok(nextFiles.some(f => f.path === 'app/page.tsx'), 'Next.js must include app/page.tsx');
    assert.ok(nextFiles.some(f => f.path === 'app/[...slug]/page.tsx'), 'Next.js must include universal catch-all route to prevent 404');
    assert.ok(nextFiles.some(f => f.path === 'app/not-found.tsx'), 'Next.js must include app/not-found.tsx');

    // Verify Angular Blog generates app.routes.ts & 404 wildcard without React bloat
    const ngUndRes = await fetch(`${API_BASE}/creator/understand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        sourceType: 'description',
        websiteName: 'Lumen Architecture Journal',
        description: 'Architectural editorial blog featuring articles, essays, about, and contact sections using Angular.'
      })
    });
    const ngData = (await ngUndRes.json()) as any;
    createdIdsA.push(ngData.project.id);
    ngData.config.customization.techStack.frontend = 'Angular';
    ngData.config.customization.techStack.backend = 'None';
    ngData.config.customization.techStack.database = 'None';
    ngData.config.customization.techStack.auth = 'None';

    const ngGenRes = await fetch(`${API_BASE}/creator/generate/${ngData.project.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ config: ngData.config })
    });
    if (ngGenRes.status !== 200) console.error('Angular generate error:', await ngGenRes.text());
    assert.strictEqual(ngGenRes.status, 200);
    const ngGenJson = (await ngGenRes.json()) as any;
    if (!ngGenJson.quality.passed) console.error('Angular quality:', ngGenJson.quality);
    assert.strictEqual(ngGenJson.quality.passed, true);

    const ngFilesRes = await fetch(`${API_BASE}/projects/${ngData.project.id}/files`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const ngFiles = ((await ngFilesRes.json()) as any).files as Array<{ path: string }>;
    assert.ok(ngFiles.some(f => f.path === 'src/app/app.routes.ts'), 'Angular must generate router configuration');

    // Clean up test accounts & all created projects
    await fetch(`${API_BASE}/auth/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({ password: 'SecurePassword!2026' })
    });
    await fetch(`${API_BASE}/auth/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userBToken}` },
      body: JSON.stringify({ password: 'SecurePassword!2026' })
    });
  });

  console.log('\n===============================================================');
  console.log(`BUILDEX TEST SUMMARY: ${passed} / ${total} PASSED`);
  console.log('===============================================================');
  process.exit(passed === total ? 0 : 1);
}

runBuildexTests().catch((err) => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
