import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Trash2,
  Undo2,
  Redo2,
  CheckCircle2,
  Loader2,
  Wand2
} from 'lucide-react';
import { applyAiDesignRequest } from '../../../shared/ai-design-assistant';
import { Button } from '../ui/Button';
import type { AiAssistantMessage, BuildexCustomization, ProjectSpecification } from '../../types/buildex';

interface AiDesignAssistantPanelProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  canUndo: boolean;
  canRedo: boolean;
  onApplyChange: (next: BuildexCustomization) => void;
  onUndo: () => void;
  onRedo: () => void;
}

const QUICK_COMMANDS: Array<{ label: string; prompt: string }> = [
  { label: 'Dark Navy & Purple Gradient', prompt: 'Create a premium modern website with a dark navy and purple gradient theme, glassmorphism cards, modern typography, smooth transitions, and animated product cards.' },
  { label: 'Make More Premium', prompt: 'Make the design more premium and luxury with refined typography and spacious layout.' },
  { label: 'Make More Modern', prompt: 'Make the design more modern with Bento Grid layout and smooth animations.' },
  { label: 'Simplify Design', prompt: 'Simplify the design to Modern Minimal with clean hairline borders and subtle motion.' },
  { label: 'Sidebar Navigation', prompt: 'Change the navigation to a collapsible sidebar navigation.' },
  { label: 'Improve Typography', prompt: 'Improve typography hierarchy and readability across all roles.' },
  { label: 'Improve Product Cards', prompt: 'Improve product cards with floating elevation, hover zoom, and smooth animations.' },
  { label: 'Improve Layout', prompt: 'Improve layout with split-screen hero and balanced multi-column grid.' },
  { label: 'Fix Contrast & Quality', prompt: 'Audit and fix colour contrast, accessibility, and design quality issues.' }
];

export const AiDesignAssistantPanel: React.FC<AiDesignAssistantPanelProps> = ({
  spec,
  customization,
  canUndo,
  canRedo,
  onApplyChange,
  onUndo,
  onRedo
}) => {
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const messages = customization.aiHistory || [];
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, thinking]);

  const sendPrompt = (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || thinking) return;

    setInput('');
    setThinking(true);

    const userMsg: AiAssistantMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString()
    };

    // Short visual beat so the user sees the AI processing indicator cleanly
    setTimeout(() => {
      const result = applyAiDesignRequest(clean, spec, customization);
      const aiMsg: AiAssistantMessage = {
        id: `msg_a_${Date.now() + 1}`,
        role: 'assistant',
        content: result.reply,
        changes: result.changes,
        timestamp: new Date().toISOString()
      };

      onApplyChange({
        ...result.next,
        aiHistory: [...messages, userMsg, aiMsg].slice(-30)
      });
      setThinking(false);
    }, 260);
  };

  const clearHistory = () => {
    onApplyChange({ ...customization, aiHistory: [] });
  };

  return (
    <div className="flex flex-col h-full min-h-[480px] max-h-[68vh] space-y-3">
      {/* Header Controls */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E8E7ED]">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#8B7CF6]" />
          <span className="text-xs font-bold text-[#182238]">AI Design Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo AI change"
            className="p-1.5 rounded-lg border border-[#E8E7ED] bg-white text-[#182238] disabled:opacity-40 hover:bg-[#F1EFFA]"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo change"
            className="p-1.5 rounded-lg border border-[#E8E7ED] bg-white text-[#182238] disabled:opacity-40 hover:bg-[#F1EFFA]"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              title="Clear conversation"
              className="p-1.5 rounded-lg border border-[#E8E7ED] bg-white text-[#D85C67] hover:bg-[#FCEEEF]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Action Presets */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Quick Design Commands</span>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              onClick={() => sendPrompt(cmd.prompt)}
              disabled={thinking}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1EFFA] hover:bg-[#8B7CF6] hover:text-white border border-[#8B7CF6]/25 text-[10px] font-semibold text-[#5B4BC4] transition"
            >
              <Wand2 className="w-2.5 h-2.5" />
              <span>{cmd.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1">
        {messages.length === 0 ? (
          <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] text-center space-y-2">
            <Sparkles className="w-6 h-6 text-[#8B7CF6] mx-auto" />
            <div className="text-xs font-bold text-[#182238]">Describe Your Ideal Design</div>
            <p className="text-[11px] text-[#657087] leading-relaxed">
              Ask in plain English to update visual styles, gradients, typography, navigation, spacing, cards, or animations. Unrelated manual edits are always preserved.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-3 text-xs space-y-1.5 ${
                msg.role === 'user'
                  ? 'bg-[#182238] text-white ml-6'
                  : 'bg-[#F8F7F4] border border-[#E8E7ED] text-[#182238] mr-4'
              }`}
            >
              <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider opacity-65">
                <span>{msg.role === 'user' ? 'You' : 'BUILDEX AI'}</span>
                <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <p className="leading-relaxed whitespace-pre-wrap">{msg.content.replace(/\*\*/g, '')}</p>
              {Array.isArray(msg.changes) && msg.changes.length > 0 && (
                <ul className="space-y-1 pt-1.5 border-t border-black/10 text-[10px]">
                  {msg.changes.map((chg, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 text-[#1D7F5D]">
                      <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{chg}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}

        {thinking && (
          <div className="rounded-2xl p-3 bg-[#F1EFFA] border border-[#8B7CF6]/30 text-xs text-[#5B4BC4] flex items-center gap-2 mr-6">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Applying structured design updates...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="pt-2 border-t border-[#E8E7ED] space-y-2"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt(input);
            }
          }}
          placeholder="e.g. Dark navy and purple gradient, glassmorphism cards, modern typography..."
          className="w-full rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] px-3 py-2 text-xs text-[#182238] focus:outline-none focus:border-[#8B7CF6] resize-none"
        />
        <Button
          type="submit"
          size="sm"
          variant="primary"
          className="w-full"
          disabled={!input.trim() || thinking}
          leftIcon={<Send className="w-3.5 h-3.5" />}
        >
          Apply AI Design Changes
        </Button>
      </form>
    </div>
  );
};
