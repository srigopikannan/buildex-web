import { ProjectRepo } from '../db/repositories/project.repo.js';

export class PreviewService {
  private static instance: PreviewService;

  private constructor() {}

  public static getInstance(): PreviewService {
    if (!PreviewService.instance) {
      PreviewService.instance = new PreviewService();
    }
    return PreviewService.instance;
  }

  public renderProjectPreviewHtml(projectId: string, projectName: string): string {
    const files = ProjectRepo.getFiles(projectId);
    const safeName = projectName.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const indexFile = files.find(f => f.path === 'index.html');
    const googleFontMatches = indexFile?.content.match(/<link[^>]+fonts\.googleapis\.com[^>]*>/gi) || [];
    const fontLinksHtml = googleFontMatches.join('\n  ');

    // Preserve exact CSS cascade: index.css (without raw PostCSS @tailwind directives) first, tokens.css last!
    const orderedCssFiles = [
      ...files.filter(f => f.path.endsWith('.css') && !f.path.includes('tokens.css')),
      ...files.filter(f => f.path.includes('tokens.css'))
    ];
    const cssContent = orderedCssFiles
      .map(f =>
        f.content
          .replace(/@tailwind\s+(base|components|utilities)\s*;/gi, '')
      )
      .join('\n\n')
      .replace(/<\/style/gi, '<\\/style');

    const vueApp = files.find(f => f.path === 'src/App.vue');
    if (vueApp) {
      return this.renderVuePreview(projectId, safeName, fontLinksHtml, cssContent, vueApp.content, files);
    }

    const svelteOrAngular = files.find(f => f.path === 'src/App.svelte' || f.path === 'src/app/app.component.ts');
    if (svelteOrAngular) {
      const siteCfg = files.find(f => f.path.startsWith('src/data/siteConfig.'))?.content || '';
      const brandMatch = siteCfg.match(/"brand":\s*"([^"]+)"/);
      const purposeMatch = siteCfg.match(/"purpose":\s*"([^"]+)"/);
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — BUILDEX Live Preview</title>
  ${fontLinksHtml}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>${cssContent}</style>
</head>
<body class="p-8">
  <div class="max-w-4xl mx-auto bx-card p-8 space-y-4">
    <span class="px-3 py-1 rounded-full text-xs font-bold" style="background:var(--color-secondary);color:var(--color-accent);">Standalone Component Workspace (${svelteOrAngular.path})</span>
    <h1 class="text-3xl font-bold">${brandMatch?.[1] || safeName}</h1>
    <p class="text-sm">${purposeMatch?.[1] || 'Review the interactive design preview, copy the AI prompt, or download the reusable Design System ZIP.'}</p>
  </div>
  <script>try{window.parent.postMessage({type:'buildex_preview_ready',projectId:${JSON.stringify(projectId)},fileCount:${files.length}},'*')}catch(e){}</script>
</body>
</html>`;
    }

    const hasReactEntry = files.some(f => /^(src\/App|app\/page)\.(tsx|jsx|ts|js)$/i.test(f.path));
    if (indexFile && !hasReactEntry) {
      return indexFile.content;
    }

    const modules = files
      .filter(f => /\.(tsx|ts|jsx|js)$/i.test(f.path) && !f.path.startsWith('server/') && !f.path.startsWith('tests/') && !f.path.startsWith('backend/'))
      .map(f => ({ path: f.path.replace(/\\/g, '/'), content: f.content }));

    const serializedModules = JSON.stringify(modules).replace(/<\/script/gi, '<\\/script');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — BUILDEX Live Preview</title>
  ${fontLinksHtml}
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
  <style>${cssContent}</style>
</head>
<body>
  <div id="root"></div>
  <div id="buildex-preview-error" style="display:none; padding:20px; max-width:680px; margin:28px auto; background:#FCEEEF; border:1px solid #F7C6CB; border-radius:16px; color:#8A2430; font-family:monospace; font-size:13px;"></div>
  <script>
    (function() {
      var PROJECT_ID = ${JSON.stringify(projectId)};
      var MODULES = ${serializedModules};

      function notify(type, payload) {
        try {
          window.parent.postMessage(Object.assign({ type: type, projectId: PROJECT_ID }, payload), '*');
        } catch (e) {}
      }

      function showError(file, message) {
        var el = document.getElementById('buildex-preview-error');
        if (el) {
          el.style.display = 'block';
          el.innerHTML = '<div style="font-weight:700;margin-bottom:6px;">Preview Error' + (file ? ' (' + file + ')' : '') + '</div><pre style="white-space:pre-wrap;margin:0;">' + String(message).replace(/</g, '&lt;') + '</pre>';
        }
        notify('buildex_preview_error', { file: file || 'App', message: String(message) });
      }

      window.onerror = function(msg, _src, line) {
        showError('runtime', msg + (line ? ' (line ' + line + ')' : ''));
      };

      if (!window.React || !window.ReactDOM || !window.Babel) {
        showError('runtime', 'External React or Babel scripts failed to load. Check internet connectivity or export project ZIP to run locally.');
        return;
      }

      function makeIcon(name) {
        return function LucideIconProxy(props) {
          var svgProps = Object.assign({
            width: 16,
            height: 16,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 2,
            strokeLinecap: 'round',
            strokeLinejoin: 'round'
          }, props || {});
          var icons = window.lucide && window.lucide.icons ? window.lucide.icons : {};
          var def = icons[name] || icons[name.charAt(0).toLowerCase() + name.slice(1)];
          if (Array.isArray(def)) {
            return window.React.createElement('svg', svgProps, def.map(function(node, idx) {
              if (Array.isArray(node) && typeof node[0] === 'string') {
                return window.React.createElement(node[0], Object.assign({ key: idx }, node[1] || {}));
              }
              return null;
            }));
          }
          return window.React.createElement('svg', svgProps, window.React.createElement('circle', { cx: 12, cy: 12, r: 9 }));
        };
      }

      var lucideProxy = new Proxy({}, {
        get: function(target, prop) {
          if (prop === '__esModule') return true;
          if (prop === 'default') return target;
          if (typeof prop === 'symbol') return undefined;
          return makeIcon(String(prop));
        }
      });

      var fileMap = {};
      MODULES.forEach(function(m) { fileMap[m.path] = m.content; });
      var cache = {};

      function resolvePath(fromPath, reqPath) {
        if (!reqPath.startsWith('.')) return reqPath;
        var base = fromPath.split('/');
        base.pop();
        reqPath.split('/').forEach(function(seg) {
          if (seg === '.' || !seg) return;
          if (seg === '..') base.pop();
          else base.push(seg);
        });
        var joined = base.join('/');
        var list = [joined, joined + '.tsx', joined + '.ts', joined + '.jsx', joined + '.js', joined + '/index.tsx'];
        for (var i = 0; i < list.length; i++) {
          if (fileMap[list[i]] !== undefined) return list[i];
        }
        return joined;
      }

      function execModule(modPath) {
        if (cache[modPath]) return cache[modPath].exports;
        var source = fileMap[modPath];
        if (source === undefined) throw new Error('Cannot resolve module "' + modPath + '"');

        var compiled = window.Babel.transform(source, {
          filename: modPath,
          presets: [['env', { modules: 'commonjs' }], ['react', { runtime: 'classic' }], 'typescript']
        }).code;

        var mod = { exports: {} };
        cache[modPath] = mod;

        function reqFn(req) {
          if (req === 'react') return window.React;
          if (req === 'react-dom' || req === 'react-dom/client') return window.ReactDOM;
          if (req === 'lucide-react') return lucideProxy;
          if (req.endsWith('.css')) return {};
          var resolved = resolvePath(modPath, req);
          if (fileMap[resolved] !== undefined) return execModule(resolved);
          return {};
        }

        var fn = new Function('require', 'module', 'exports', 'React', compiled);
        fn(reqFn, mod, mod.exports, window.React);
        return mod.exports;
      }

      try {
        var entry = Object.keys(fileMap).find(function(p) { return /^src\\/App\\.(tsx|jsx)$/.test(p); })
          || Object.keys(fileMap).find(function(p) { return /^app\\/page\\.(tsx|jsx)$/.test(p); })
          || Object.keys(fileMap)[0];
        if (!entry) {
          showError('preview', 'No React component entry file found.');
          return;
        }
        var exp = execModule(entry);
        var Root = exp.default || exp.App || exp.HomePage;
        if (!Root) {
          showError(entry, 'Entry file must export a React component.');
          return;
        }
        var rootEl = document.getElementById('root');
        if (window.ReactDOM.createRoot) {
          window.ReactDOM.createRoot(rootEl).render(window.React.createElement(Root));
        } else {
          window.ReactDOM.render(window.React.createElement(Root), rootEl);
        }
        notify('buildex_preview_ready', { fileCount: MODULES.length });
      } catch (err) {
        showError('compile', err && err.message ? err.message : String(err));
      }
    })();
  </script>
</body>
</html>`;
  }

  private renderVuePreview(
    projectId: string,
    safeName: string,
    fontLinksHtml: string,
    cssContent: string,
    sfcSource: string,
    files: any[]
  ): string {
    const templateMatch = sfcSource.match(/<template>([\s\S]*?)<\/template>/i);
    const tpl = templateMatch ? templateMatch[1] : '<div class="p-8">Vue App Preview</div>';
    const siteCfgFile = files.find(f => f.path.includes('siteConfig.'));
    const cfgCode = siteCfgFile ? siteCfgFile.content.replace(/export const /g, 'window.__BX_') : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — BUILDEX Vue Live Preview</title>
  ${fontLinksHtml}
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
  <style>${cssContent}</style>
</head>
<body>
  <div id="app">${tpl}</div>
  <script>
    (function() {
      try {
        ${cfgCode}
        var SITE_META = window.__BX_SITE_META || { brand: ${JSON.stringify(safeName)}, category: 'Custom', purpose: '', heroBadge: 'Preview', alignment: 'left', defaultLang: 'English' };
        var ROUTES = window.__BX_ROUTES || [{ slug: '/', name: 'Home' }];
        var CATALOG_ITEMS = window.__BX_CATALOG_ITEMS || [];
        var COPY = window.__BX_COPY || { English: { getStarted: 'Get Started', searchPlaceholder: 'Search...', sendInquiry: 'Send', addToCart: 'Add', footerTag: 'BUILDEX', nameLabel: 'Name', emailLabel: 'Email', messageLabel: 'Message', submittedOk: 'Sent!' } };
        var app = Vue.createApp({
          setup: function() {
            var homeSlug = SITE_META.homepageSlug || ROUTES[0]?.slug || '/';
            var activeSlug = Vue.ref(homeSlug);
            var is404 = Vue.computed(function() { return !ROUTES.some(function(r) { return r.slug === activeSlug.value; }) && activeSlug.value !== '/'; });
            var matchedRoute = Vue.computed(function() { return ROUTES.find(function(r) { return r.slug === activeSlug.value; }) || ROUTES[0]; });
            function navigateTo(slug) { activeSlug.value = slug; }
            var search = Vue.ref('');
            var selectedCategory = Vue.ref('All');
            var lang = Vue.ref(SITE_META.defaultLang || 'English');
            var cart = Vue.ref([]);
            var inquiryName = Vue.ref('');
            var inquiryEmail = Vue.ref('');
            var inquiryMsg = Vue.ref('');
            var submitted = Vue.ref(false);
            var t = Vue.computed(function() { return COPY[lang.value] || COPY.English; });
            var categories = Vue.computed(function() {
              var s = new Set(CATALOG_ITEMS.map(function(i) { return i.category; }));
              return ['All'].concat(Array.from(s));
            });
            var filteredItems = Vue.computed(function() {
              return CATALOG_ITEMS.filter(function(item) {
                var mq = item.title.toLowerCase().includes(search.value.toLowerCase()) || item.subtitle.toLowerCase().includes(search.value.toLowerCase());
                var mc = selectedCategory.value === 'All' || item.category === selectedCategory.value;
                return mq && mc;
              });
            });
            function addToCart(item) { cart.value.push(item); }
            function submitInquiry() {
              if (!inquiryName.value.trim() || !inquiryEmail.value.trim()) return;
              submitted.value = true;
              inquiryName.value = ''; inquiryEmail.value = ''; inquiryMsg.value = '';
            }
            return { SITE_META: SITE_META, ROUTES: ROUTES, homeSlug: homeSlug, activeSlug: activeSlug, is404: is404, matchedRoute: matchedRoute, navigateTo: navigateTo, search: search, selectedCategory: selectedCategory, lang: lang, cart: cart, inquiryName: inquiryName, inquiryEmail: inquiryEmail, inquiryMsg: inquiryMsg, submitted: submitted, t: t, categories: categories, filteredItems: filteredItems, addToCart: addToCart, submitInquiry: submitInquiry };
          }
        });
        app.mount('#app');
        window.parent.postMessage({ type: 'buildex_preview_ready', projectId: ${JSON.stringify(projectId)}, fileCount: ${files.length} }, '*');
      } catch (err) {
        window.parent.postMessage({ type: 'buildex_preview_error', projectId: ${JSON.stringify(projectId)}, file: 'src/App.vue', message: String(err) }, '*');
      }
    })();
  </script>
</body>
</html>`;
  }
}
