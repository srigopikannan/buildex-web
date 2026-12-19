import { UserRepo } from '../db/repositories/user.repo.js';

export interface CompletionOptions {
  userId?: string;
  provider?: 'auto' | 'gemini' | 'openai' | 'anthropic' | 'local';
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface CompletionResult {
  content: string;
  providerUsed: string;
  modelUsed: string;
  usedExternalApi: boolean;
}

export class AIProviderService {
  private static instance: AIProviderService;

  private constructor() {}

  public static getInstance(): AIProviderService {
    if (!AIProviderService.instance) {
      AIProviderService.instance = new AIProviderService();
    }
    return AIProviderService.instance;
  }

  public getConfiguredKeys(userId?: string) {
    const userSettings = userId ? UserRepo.getSettings(userId) : undefined;
    const raw = userSettings?.rawApiKeys || {};
    const gemini = raw.gemini || process.env.GEMINI_API_KEY || '';
    const openai = raw.openai || process.env.OPENAI_API_KEY || '';
    const anthropic = raw.anthropic || process.env.ANTHROPIC_API_KEY || '';

    return {
      defaultProvider: userSettings?.defaultProvider || 'auto',
      gemini,
      openai,
      anthropic,
      hasAnyExternalKey: Boolean(gemini || openai || anthropic)
    };
  }

  public async complete(prompt: string, options: CompletionOptions = {}): Promise<CompletionResult | null> {
    const cfg = this.getConfiguredKeys(options.userId);
    const chosen = options.provider || (cfg.defaultProvider as CompletionOptions['provider']) || 'auto';

    if (chosen === 'local') {
      return null;
    }

    if ((chosen === 'gemini' || chosen === 'auto') && cfg.gemini) {
      try {
        return await this.callGemini(prompt, cfg.gemini, options);
      } catch (err: any) {
        console.warn('[BUILDEX AI] Gemini request failed:', err?.message);
      }
    }

    if ((chosen === 'openai' || chosen === 'auto') && cfg.openai) {
      try {
        return await this.callOpenAI(prompt, cfg.openai, options);
      } catch (err: any) {
        console.warn('[BUILDEX AI] OpenAI request failed:', err?.message);
      }
    }

    if ((chosen === 'anthropic' || chosen === 'auto') && cfg.anthropic) {
      try {
        return await this.callAnthropic(prompt, cfg.anthropic, options);
      } catch (err: any) {
        console.warn('[BUILDEX AI] Anthropic request failed:', err?.message);
      }
    }

    return null;
  }

  private async readJsonOnce(res: Response): Promise<{ json: any; rawText: string }> {
    const rawText = await res.text();
    if (!rawText) return { json: null, rawText: '' };
    try {
      return { json: JSON.parse(rawText), rawText };
    } catch {
      return { json: null, rawText };
    }
  }

  private async callGemini(prompt: string, apiKey: string, opts: CompletionOptions): Promise<CompletionResult> {
    const model = 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(opts.systemPrompt ? { systemInstruction: { parts: [{ text: opts.systemPrompt }] } } : {}),
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: opts.temperature ?? 0.35,
          maxOutputTokens: opts.maxTokens ?? 4096
        }
      })
    });

    const { json } = await this.readJsonOnce(res);
    if (!res.ok) {
      throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
    }
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) throw new Error('Empty Gemini response');
    return {
      content: text,
      providerUsed: 'gemini',
      modelUsed: model,
      usedExternalApi: true
    };
  }

  private async callOpenAI(prompt: string, apiKey: string, opts: CompletionOptions): Promise<CompletionResult> {
    const model = 'gpt-4o-mini';
    const messages = [
      ...(opts.systemPrompt ? [{ role: 'system', content: opts.systemPrompt }] : []),
      { role: 'user', content: prompt }
    ];

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts.temperature ?? 0.35,
        max_tokens: opts.maxTokens ?? 4096
      })
    });

    const { json } = await this.readJsonOnce(res);
    if (!res.ok) {
      throw new Error(json?.error?.message || `OpenAI HTTP ${res.status}`);
    }
    const text = json?.choices?.[0]?.message?.content || '';
    if (!text) throw new Error('Empty OpenAI response');
    return {
      content: text,
      providerUsed: 'openai',
      modelUsed: model,
      usedExternalApi: true
    };
  }

  private async callAnthropic(prompt: string, apiKey: string, opts: CompletionOptions): Promise<CompletionResult> {
    const model = 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        max_tokens: opts.maxTokens ?? 4096,
        ...(opts.systemPrompt ? { system: opts.systemPrompt } : {}),
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const { json } = await this.readJsonOnce(res);
    if (!res.ok) {
      throw new Error(json?.error?.message || `Anthropic HTTP ${res.status}`);
    }
    const text = json?.content?.[0]?.text || '';
    if (!text) throw new Error('Empty Anthropic response');
    return {
      content: text,
      providerUsed: 'anthropic',
      modelUsed: model,
      usedExternalApi: true
    };
  }
}
