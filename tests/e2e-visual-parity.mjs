import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const JSZip = require('jszip');

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const EXECUTABLE_PATH = CHROME_PATHS.find((p) => fs.existsSync(p));
assert.ok(EXECUTABLE_PATH, 'Chrome or Edge browser binary must exist to run Chromium verification.');

const FRONTEND = 'http://localhost:5175';
const BACKEND = 'http://localhost:4100/api';
const STANDALONE_PORT = 4599;
const SCRATCH_ROOT =
  'C:\\Users\\user\\.gemini\\antigravity\\brain\\cd2a280f-06c7-4cd5-b21c-85b2d5a09063\\scratch\\parity-e2e';
const SCREENSHOT_DIR =
  'C:\\Users\\user\\.gemini\\antigravity\\brain\\cd2a280f-06c7-4cd5-b21c-85b2d5a09063\\parity_screenshots';

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
if (fs.existsSync(SCRATCH_ROOT)) fs.rmSync(SCRATCH_ROOT, { recursive: true, force: true });
fs.mkdirSync(SCRATCH_ROOT, { recursive: true });

let browser = null;
let srvProc = null;
let userToken = '';
const email = `parity_${Date.now()}@example.com`;
const password = 'ParityPassword!2026';
let projectId = '';

try {
  // 0. Health check
  const hRes = await fetch(`${BACKEND}/health`);
  assert.strictEqual(hRes.status, 200, 'BUILDEX backend must be active on http://localhost:4100');

  browser = await chromium.launch({
    executablePath: EXECUTABLE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. Verify public Landing Page, Demo Video placeholder, Live Demo modal, Auth guard & OTP flow
  await page.goto(`${FRONTEND}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1:has-text("Imagine It.")', { timeout: 15000 });
  const landingBody = await page.locator('body').innerText();
  assert.ok(landingBody.includes('Transform your ideas into fully functional websites using AI.'), 'Hero description must match');
  assert.ok(landingBody.includes('Placeholder · Interactive Walkthrough'), 'Demo video must honestly label placeholder when no MP4 configured');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00_landing_page.png') });

  // Test Explore Websites category filter & live /preview-frame modal
  await page.click('button:has-text("Education")');
  await page.waitForSelector('h3:has-text("Sprout LMS")', { timeout: 5000 });
  await page.locator('div:has(> div > h3:has-text("Sprout LMS")) button:has-text("Live Preview"), button:has-text("Live Preview")').first().click();
  await page.waitForSelector('[role="dialog"]', { timeout: 8000 });
  const demoFrame = page.frameLocator('[role="dialog"] iframe[title="BUILDEX Real-Time Website Preview"]');
  await demoFrame.locator('#bx-site-root h1').first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00b_demo_preview_modal.png') });
  await page.click('button[aria-label="Close live preview"]');

  // Verify unauthenticated access to /creator redirects to /login
  await page.goto(`${FRONTEND}/creator`, { waitUntil: 'domcontentloaded' });
  await page.waitForURL(`${FRONTEND}/login`, { timeout: 10000 });
  await page.waitForSelector('button:has-text("Continue with Google")', { timeout: 10000 });
  await page.waitForSelector('button:has-text("Continue with GitHub")', { timeout: 10000 });

  // Verify Forgot Password 6-digit OTP UI flow
  await page.click('button:has-text("Forgot password?")');
  await page.waitForSelector('button:has-text("Send 6-Digit OTP")', { timeout: 5000 });
  await page.fill('input[type="email"]', email);
  await page.click('button:has-text("Send 6-Digit OTP")');
  await page.waitForSelector('[aria-label="6-digit OTP input"]', { timeout: 8000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00c_forgot_otp.png') });
  console.log('[0] Public landing page, demo video placeholder, live demo modal, auth guard & 6-digit OTP UI verified.');

  // Register isolated user in live UI (/signup) with Confirm Password
  await page.goto(`${FRONTEND}/signup`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('input[placeholder="Alex Morgan"]', { timeout: 15000 });
  await page.fill('input[placeholder="Alex Morgan"]', 'Visual Parity Verifier');
  await page.fill('input[placeholder="you@company.com"]', email);
  const pwInputs = page.locator('input[type="password"]');
  await pwInputs.nth(0).fill(password);
  await pwInputs.nth(1).fill(password);
  await page.click('button[type="submit"]');
  await page.waitForSelector('text=Turn Your Ideas Into Real Websites', { timeout: 10000 });
  assert.ok(page.url().includes('/dashboard'), `Expected redirect to /dashboard after signup, got ${page.url()}`);
  userToken = await page.evaluate(() => localStorage.getItem('buildex_token') || '');
  assert.ok(userToken.length > 10, 'Logged-in token must be stored after signup.');
  const sidebarText = await page.locator('aside').first().textContent().catch(() => '');
  assert.ok(!sidebarText?.includes('Development Studio'), 'Development Studio must be completely removed from sidebar navigation');
  assert.ok(sidebarText?.includes('Account Profile') && sidebarText?.includes('Sign Out'), 'Sidebar must include Account Profile and Sign Out');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00d_dashboard.png') });
  console.log('[1] Signed up isolated test user -> /dashboard (confirmed Account Profile, Sign Out, zero Development Studio).');

  // 2. Creator Workflow -> Sprout LMS Multi-Page & Customization Studio
  await page.goto(`${FRONTEND}/creator`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('textarea', { timeout: 15000 });
  const fullSpecPrompt = [
    'PROJECT NAME: Sprout Learning Management System',
    'PROJECT CATEGORY: Education / LMS',
    'PURPOSE: Comprehensive multi-role learning platform for academic courses, assignments, assessments, attendance, grades, and student support.',
    'USER ROLES: Student, Teacher, Management / Administrator',
    'PAGES: Student Dashboard, Teacher Dashboard, Management Dashboard, My Courses, Assignments, Assessments, Attendance, Gradebook, About Us, Contact Us, FAQ, Login',
    'DESIGN DIRECTION: Clean academic emerald surfaces with Poppins typography and frosted cards.'
  ].join('\n');

  await page.fill('textarea', fullSpecPrompt);
  await page.click('button:has-text("AI Understand My Idea")');
  await page.waitForSelector('button:has-text("Customize Design")', { timeout: 15000 });
  await page.click('button:has-text("Customize Design")');
  await page.waitForSelector('text=1. Typography', { timeout: 10000 });
  console.log('[2] StepUnderstand -> StepCustomize reached cleanly.');

  // Test Real-Time Font Change (Poppins)
  await page.selectOption('select[aria-label="Heading Font"]', 'Poppins');

  // Test 15 Visual Design Systems Differentiation inside Live Preview (/preview-frame)
  await page.click('button:has-text("3. UI Design")');
  await page.waitForSelector('text=15 Visual Design Systems', { timeout: 8000 });
  const previewFrame = () => page.frameLocator('iframe[title="BUILDEX Real-Time Website Preview"]');

  // Test Brutalist -> verify 0px border-radius & brutalist style attribute immediately
  await page.click('button[data-design-style="brutalist"]');
  await page.waitForTimeout(250);
  const brutalistAttr = await previewFrame().locator('#bx-site-root').getAttribute('data-ui-style');
  const brutalistBtnRadius = await previewFrame()
    .locator('.bx-btn-primary')
    .first()
    .evaluate((el) => getComputedStyle(el).borderRadius);
  assert.strictEqual(brutalistAttr, 'brutalist');
  assert.strictEqual(brutalistBtnRadius, '0px', 'Brutalist buttons must render sharp 0px corners immediately');

  // Test Bento Grid -> verify multi-span mosaic layout immediately
  await page.click('button[data-design-style="bento-grid"]');
  await page.waitForTimeout(250);
  const bentoAttr = await previewFrame().locator('#bx-site-root').getAttribute('data-ui-style');
  assert.strictEqual(bentoAttr, 'bento-grid');

  // Test Editorial -> verify magazine rule spread immediately
  await page.click('button[data-design-style="editorial"]');
  await page.waitForTimeout(250);
  assert.strictEqual(await previewFrame().locator('#bx-site-root').getAttribute('data-ui-style'), 'editorial');
  assert.ok((await previewFrame().locator('.bx-editorial-rule').count()) > 0, 'Editorial must render editorial rule spread');

  // Test Dark Design -> verify dark obsidian surface applied immediately
  await page.click('button[data-design-style="dark-design"]');
  await page.waitForTimeout(250);
  const darkBg = await previewFrame().locator('#bx-site-root').evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.ok(darkBg.includes('11, 15, 25') || darkBg.includes('11,15,25'), `Dark Design must switch background to dark obsidian, got ${darkBg}`);

  // Set target style Glassmorphism + Education emerald colour + SEO meta customization for Generation & Parity Test
  await page.click('button[data-design-style="glassmorphism"]');
  await page.click('button:has-text("2. Colours")');
  await page.click('button:has-text("Education")');
  await page.click('button:has-text("9. SEO & Meta")');
  await page.fill('#bx-seo-title', 'Sprout LMS — Academic Excellence Platform');
  await page.fill('#bx-seo-keywords', 'Sprout LMS, Courses, Assignments, Gradebook, Attendance');
  await page.waitForTimeout(250);
  await page.click('button:has-text("3. UI Design")');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_creator_styles.png') });
  console.log('[3] Real-Time differentiation across Brutalist, Bento Grid, Editorial, Dark Design, Glassmorphism & SEO verified.');

  // Proceed to Review -> Generate (directly into integrated Creator Preview & Testing!)
  await page.click('button:has-text("Review Configuration")');
  await page.waitForSelector('button:has-text("Generate My Website")', { timeout: 10000 });
  await page.click('button:has-text("Generate My Website")');
  await page.waitForSelector('button:has-text("Test Website")', { timeout: 40000 });

  // Capture projectId from backend project list
  const projsRes = await fetch(`${BACKEND}/projects`, { headers: { Authorization: `Bearer ${userToken}` } });
  const projsJson = await projsRes.json();
  projectId = projsJson.projects[0]?.id;
  assert.ok(projectId, 'Generated project must exist under test user');

  // Wait for Integrated Website Creator Live Preview iframe ready
  await page.waitForSelector('iframe[title="Live Application Preview"]', { timeout: 10000 });
  const studioFrame = page.frameLocator('iframe[title="Live Application Preview"]');
  try {
    await studioFrame.locator('h1').first().waitFor({ timeout: 25000 });
  } catch (err) {
    const errText = await studioFrame.locator('#buildex-preview-error').textContent().catch(() => '');
    const bodySnippet = await studioFrame.locator('body').innerHTML().catch(() => '');
    console.error('[Creator Live Preview Error Debug]', { errText, bodySnippet: bodySnippet.slice(0, 500) });
    throw err;
  }

  const studioParityMetrics = await studioFrame.locator('#bx-site-root').evaluate((root) => {
    const h1 = root.querySelector('h1');
    const btn = root.querySelector('.bx-btn-primary');
    const h1Cs = h1 ? getComputedStyle(h1) : null;
    const btnCs = btn ? getComputedStyle(btn) : null;
    const rootCs = getComputedStyle(root);
    return {
      uiStyle: root.getAttribute('data-ui-style'),
      h1Font: h1Cs?.fontFamily || '',
      rootBg: rootCs.backgroundColor,
      btnBg: btnCs?.backgroundColor || '',
      btnRadius: btnCs?.borderRadius || ''
    };
  });
  console.log('[4] Creator Live Preview metrics:', studioParityMetrics);

  // Test Page Explorer + Interactive Workflow Testing Studio inside Website Creator!
  await page.waitForSelector('text=Page Explorer:', { timeout: 5000 });
  await page.click('button:has-text("Test Website")');
  await page.waitForSelector('button:has-text("Run Complete Website Test")', { timeout: 5000 });
  await page.click('button:has-text("Run Complete Website Test")');
  // Wait until test summary populates cleanly and running badge clears
  await page.waitForFunction(() => {
    const txt = document.body.textContent || '';
    return txt.includes('Total Tests') && !txt.includes('Running:') && txt.includes('Automated Route & Build Verification');
  }, { timeout: 35000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_studio_workflow_test.png') });

  const testCounts = await page.evaluate(() => {
    const txt = document.body.innerText;
    const strip = txt.match(/Total Tests\s+\d+\s+Passed\s+(\d+)\s+Failed\s+(\d+)/i);
    return {
      passed: Number(strip?.[1] || 0),
      failed: Number(strip?.[2] || -1),
      sampleText: txt.slice(Math.max(0, txt.indexOf('Total Tests') - 40), txt.indexOf('Total Tests') + 400)
    };
  });
  console.log('[5] Studio Workflow Testing Suite executed live:', { passed: testCounts.passed, failed: testCounts.failed });
  assert.ok(testCounts.passed >= 8, `Expected >= 8 workflow tests passed, got ${JSON.stringify(testCounts)}`);
  assert.strictEqual(testCounts.failed, 0, `Expected 0 failed workflow tests in studio runner: ${testCounts.sampleText}`);
  await page.keyboard.press('Escape');

  // 6. Export ZIP & Run Independent VS Code Build
  const zipRes = await fetch(`${BACKEND}/studio/export/zip/${projectId}`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert.strictEqual(zipRes.status, 200, 'ZIP download must succeed without warnings/errors');
  const buf = await zipRes.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  for (const [relPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const dest = path.join(SCRATCH_ROOT, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, await entry.async('nodebuffer'));
  }

  const dirs = fs.readdirSync(SCRATCH_ROOT);
  const projectDir = path.join(SCRATCH_ROOT, dirs.find((d) => fs.statSync(path.join(SCRATCH_ROOT, d)).isDirectory()));
  const envEx = fs.readFileSync(path.join(projectDir, '.env.example'), 'utf8');
  fs.writeFileSync(path.join(projectDir, '.env'), envEx.replace('PORT=4000', `PORT=${STANDALONE_PORT}`), 'utf8');

  execSync('cmd /c npm install --no-audit --no-fund', { cwd: projectDir, stdio: 'pipe' });
  execSync('cmd /c npm run db:setup', { cwd: projectDir, stdio: 'pipe' });
  execSync('cmd /c npm test', { cwd: projectDir, stdio: 'pipe' });
  execSync('cmd /c .\\node_modules\\.bin\\tsc.cmd --noEmit', { cwd: projectDir, stdio: 'pipe' });
  execSync('cmd /c npm run build', { cwd: projectDir, stdio: 'pipe' });
  console.log('[6] Exported VS Code ZIP installed, tested, typechecked & built cleanly.');

  // Launch standalone production server on 4599
  srvProc = spawn('cmd', ['/c', 'npm', 'start'], {
    cwd: projectDir,
    env: { ...process.env, PORT: String(STANDALONE_PORT) }
  });

  let srvUp = false;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const hr = await fetch(`http://localhost:${STANDALONE_PORT}/api/health`);
      if (hr.ok) {
        srvUp = true;
        break;
      }
    } catch {}
  }
  assert.ok(srvUp, 'Standalone VS Code exported server must start cleanly');

  // 7. Side-by-Side Chromium Visual Parity + Responsive 6-Viewport Audit (Studio vs Standalone VS Code!)
  const studioDirectPage = await context.newPage();
  await studioDirectPage.goto(`${FRONTEND}/api/projects/${projectId}/preview`, { waitUntil: 'domcontentloaded' });
  await studioDirectPage.locator('#bx-site-root h1').waitFor({ timeout: 25000 });
  await studioDirectPage.waitForTimeout(500);
  const studioPreviewText = await studioDirectPage.locator('#bx-site-root').textContent();
  assert.ok(
    !studioPreviewText?.includes('404') && studioPreviewText?.includes('Sprout Learning Management System'),
    'Direct /api/projects/:id/preview URL must load homepage cleanly, not 404'
  );
  await studioDirectPage.screenshot({ path: path.join(SCREENSHOT_DIR, '03_buildex_preview_desktop.png') });

  const standalonePage = await context.newPage();
  const standaloneErrors = [];
  standalonePage.on('pageerror', (e) => standaloneErrors.push(e.message));
  standalonePage.on('console', (msg) => {
    if (msg.type() === 'error') standaloneErrors.push(msg.text());
  });

  await standalonePage.goto(`http://localhost:${STANDALONE_PORT}/`, { waitUntil: 'domcontentloaded' });
  await standalonePage.locator('#bx-site-root h1').waitFor({ timeout: 20000 });
  const seoMetaCheck = await standalonePage.evaluate(() => ({
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
    jsonLd: document.querySelector('script[type="application/ld+json"]')?.textContent || '',
    scrollBar: Boolean(document.querySelector('.bx-scroll-progress')),
    pageTransition: Boolean(document.querySelector('.bx-page-transition')),
    semanticLandmarks:
      Boolean(document.querySelector('header')) &&
      Boolean(document.querySelector('main')) &&
      Boolean(document.querySelector('footer'))
  }));
  assert.ok(seoMetaCheck.title.includes('Sprout LMS'), `Expected custom SEO title, got ${seoMetaCheck.title}`);
  assert.ok(seoMetaCheck.desc.length > 10, 'Meta description must be populated dynamically');
  assert.ok(seoMetaCheck.jsonLd.includes('schema.org'), 'JSON-LD structured data must exist');
  assert.strictEqual(seoMetaCheck.scrollBar, true, 'Scroll progress indicator must be active');
  assert.strictEqual(seoMetaCheck.pageTransition, true, 'Page transition wrapper must be active');
  assert.strictEqual(seoMetaCheck.semanticLandmarks, true, 'Semantic HTML5 header/main/footer landmarks must exist');
  assert.ok(fs.existsSync(path.join(projectDir, 'public', 'sitemap.xml')), 'public/sitemap.xml must exist in exported VS Code directory');
  assert.ok(fs.existsSync(path.join(projectDir, 'public', 'robots.txt')), 'public/robots.txt must exist in exported VS Code directory');
  await standalonePage.waitForTimeout(500);
  await standalonePage.screenshot({ path: path.join(SCREENSHOT_DIR, '04_vscode_export_desktop.png') });

  const readMetrics = async (p) =>
    p.locator('#bx-site-root').evaluate((root) => {
      const h1 = root.querySelector('h1');
      const btn = root.querySelector('.bx-btn-primary');
      return {
        uiStyle: root.getAttribute('data-ui-style'),
        h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
        bgColor: getComputedStyle(root).backgroundColor,
        btnBg: btn ? getComputedStyle(btn).backgroundColor : '',
        btnRadius: btn ? getComputedStyle(btn).borderRadius : '',
        deadLinks: Array.from(root.querySelectorAll('a')).filter((a) => a.getAttribute('href') === '#').length
      };
    });

  const mBuildex = await readMetrics(studioDirectPage);
  const mVsCode = await readMetrics(standalonePage);
  console.log('[7] Parity Comparison -> BUILDEX Preview:', mBuildex);
  console.log('[7] Parity Comparison -> VS Code Export :', mVsCode);

  assert.strictEqual(mBuildex.uiStyle, mVsCode.uiStyle, 'Design System style attribute must match identically');
  assert.ok(mBuildex.h1Font.includes('Poppins') && mVsCode.h1Font.includes('Poppins'), 'Custom Poppins font must load identically in both Preview and VS Code build');
  assert.strictEqual(mBuildex.bgColor, mVsCode.bgColor, 'Background colour must match pixel-for-pixel');
  assert.strictEqual(mBuildex.btnBg, mVsCode.btnBg, 'Primary button fill must match pixel-for-pixel');
  assert.strictEqual(mBuildex.btnRadius, mVsCode.btnRadius, 'Primary button corner radius must match identically');
  assert.strictEqual(mVsCode.deadLinks, 0, 'Standalone exported project must have zero "#" dead links');

  // Verify Browser History Back/Forward, Direct URL Routes, Refresh, Trailing Slash, Dynamic Routes & 404 on Standalone Exported Site
  await standalonePage.locator('#bx-site-root button:has-text("Assignments")').first().click();
  await standalonePage.waitForURL(`http://localhost:${STANDALONE_PORT}/assignments`, { timeout: 5000 });
  await standalonePage.goBack();
  await standalonePage.waitForTimeout(150);
  assert.ok(!standalonePage.url().endsWith('/assignments'), 'Browser Back button must return to previous route');
  await standalonePage.goForward();
  await standalonePage.waitForURL(`http://localhost:${STANDALONE_PORT}/assignments`, { timeout: 5000 });

  // Direct reload & trailing-slash test
  await standalonePage.reload({ waitUntil: 'domcontentloaded' });
  await standalonePage.waitForSelector('h2:has-text("Assignments")', { timeout: 10000 });
  await standalonePage.goto(`http://localhost:${STANDALONE_PORT}/attendance/`, { waitUntil: 'domcontentloaded' });
  await standalonePage.waitForSelector('h2:has-text("Attendance")', { timeout: 10000 });
  const attendanceBody = await standalonePage.locator('#bx-site-root').textContent();
  assert.ok(!attendanceBody?.includes('404') && attendanceBody?.includes('Attendance'), 'Trailing slash /attendance/ must resolve cleanly without 404');

  // Dynamic route check
  await standalonePage.goto(`http://localhost:${STANDALONE_PORT}/courses/cs301`, { waitUntil: 'domcontentloaded' });
  await standalonePage.locator('#bx-site-root').waitFor({ timeout: 10000 });
  await standalonePage.waitForTimeout(300);
  const courseBody = await standalonePage.locator('#bx-site-root').textContent();
  assert.ok(!courseBody?.includes('404'), 'Dynamic course URL /courses/cs301 must resolve cleanly without 404');

  // Unknown route check -> explicit 404 fallback + Return to Home recovery
  await standalonePage.goto(`http://localhost:${STANDALONE_PORT}/unknown-page-verify`, { waitUntil: 'domcontentloaded' });
  await standalonePage.waitForSelector('text=404', { timeout: 10000 });
  await standalonePage.click('button:has-text("Return to Home")');
  await standalonePage.waitForSelector('h1:has-text("Sprout Learning Management System")', { timeout: 10000 });

  // Verify All 6 Responsive Viewports (1920, 1440, 1024, 768, 390, 360) with zero horizontal overflow
  await standalonePage.goto(`http://localhost:${STANDALONE_PORT}/`, { waitUntil: 'domcontentloaded' });
  await standalonePage.locator('#bx-site-root h1').waitFor({ timeout: 10000 });
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [360, 800]
  ]) {
    await standalonePage.setViewportSize({ width: w, height: h });
    await standalonePage.waitForTimeout(120);
    const ov = await standalonePage.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth
    }));
    assert.ok(ov.sw <= ov.iw + 1, `Horizontal overflow at ${w}x${h}: scrollWidth ${ov.sw} > innerWidth ${ov.iw}`);
    if (w === 390) {
      await standalonePage.screenshot({ path: path.join(SCREENSHOT_DIR, '05_vscode_export_mobile.png') });
    }
  }

  // Verify Account Profile page & Sign Out redirect back to public Landing Page
  await page.goto(`${FRONTEND}/profile`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Connected Accounts', { timeout: 10000 });
  await page.click('aside button:has-text("Sign Out")');
  await page.waitForSelector('h1:has-text("Imagine It.")', { timeout: 10000 });

  assert.strictEqual(pageErrors.length, 0, `Unexpected BUILDEX UI errors: ${pageErrors.join('; ')}`);
  assert.strictEqual(standaloneErrors.length, 0, `Unexpected Standalone Export errors: ${standaloneErrors.join('; ')}`);

  console.log('\nPLAYWRIGHT COMPLETE WORKFLOW & VISUAL PARITY VERIFICATION PASSED 100%!');
} finally {
  if (srvProc?.pid) {
    try {
      execSync(`taskkill /pid ${srvProc.pid} /T /F`, { stdio: 'ignore' });
    } catch {}
  }
  await browser?.close().catch(() => {});
  if (userToken) {
    await fetch(`${BACKEND}/auth/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ password })
    }).catch(() => {});
  }
  if (fs.existsSync(SCRATCH_ROOT)) {
    fs.rmSync(SCRATCH_ROOT, { recursive: true, force: true });
  }
}
