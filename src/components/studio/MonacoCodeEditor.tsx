import React, { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';

// Configure safe local worker fallback so Monaco runs cleanly in Vite without missing worker 404 errors
if (typeof window !== 'undefined' && !(window as any).MonacoEnvironment) {
  (window as any).MonacoEnvironment = {
    getWorker(_moduleId: string, _label: string) {
      const blob = new Blob(['self.onmessage = function() {};'], { type: 'application/javascript' });
      return new Worker(URL.createObjectURL(blob));
    }
  };
}

interface MonacoCodeEditorProps {
  value: string;
  language: string;
  path: string;
  theme: 'light' | 'dark';
  errorLineMessage?: string | null;
  onChange: (value: string) => void;
  onSaveShortcut?: () => void;
}

function mapLanguage(lang: string, path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.tsx') || lower.endsWith('.ts')) return 'typescript';
  if (lower.endsWith('.jsx') || lower.endsWith('.js')) return 'javascript';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.html') || lower.endsWith('.vue')) return 'html';
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.sql')) return 'sql';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.md')) return 'markdown';
  return lang || 'plaintext';
}

export const MonacoCodeEditor: React.FC<MonacoCodeEditorProps> = ({
  value,
  language,
  path,
  theme,
  errorLineMessage,
  onChange,
  onSaveShortcut
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSaveShortcut);
  const suppressChangeRef = useRef(false);

  onChangeRef.current = onChange;
  onSaveRef.current = onSaveShortcut;

  useEffect(() => {
    if (!containerRef.current) return;

    const editor = monaco.editor.create(containerRef.current, {
      value,
      language: mapLanguage(language, path),
      theme: theme === 'dark' ? 'vs-dark' : 'vs',
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 13,
      lineHeight: 21,
      fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      tabSize: 2,
      padding: { top: 12, bottom: 12 },
      smoothScrolling: true
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSaveRef.current?.();
    });

    const disposable = editor.onDidChangeModelContent(() => {
      if (suppressChangeRef.current) return;
      onChangeRef.current(editor.getValue());
    });

    editorRef.current = editor;
    return () => {
      disposable.dispose();
      editor.dispose();
      editorRef.current = null;
    };
  }, []);

  // Update theme dynamically
  useEffect(() => {
    monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
  }, [theme]);

  // Sync file switch or external edits
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model) return;

    const monacoLang = mapLanguage(language, path);
    if (model.getLanguageId() !== monacoLang) {
      monaco.editor.setModelLanguage(model, monacoLang);
    }

    if (editor.getValue() !== value) {
      suppressChangeRef.current = true;
      editor.setValue(value);
      suppressChangeRef.current = false;
    }
  }, [value, language, path]);

  // Surface preview/compile diagnostics as Monaco editor markers
  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (!model) return;
    if (errorLineMessage) {
      monaco.editor.setModelMarkers(model, 'buildex-preview', [
        {
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: 1,
          endColumn: 40,
          message: errorLineMessage,
          severity: monaco.MarkerSeverity.Error
        }
      ]);
    } else {
      monaco.editor.setModelMarkers(model, 'buildex-preview', []);
    }
  }, [errorLineMessage, path]);

  return <div ref={containerRef} className="w-full h-full min-h-[260px]" />;
};
