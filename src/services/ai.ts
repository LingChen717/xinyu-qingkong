type Role = 'system' | 'user' | 'assistant';

type Message = {
  role: Role;
  content: string;
};

type ChatHistoryItem = {
  role: string;
  parts: { text: string }[];
};

type ChatResult = {
  reply: string;
  risk_level: 'low' | 'medium' | 'high';
  risk_reason: string;
};

type DiaryResult = {
  emotion_score: number;
  stress_keywords: string[];
  summary: string;
  dimensions: {
    anxiety: number;
    sadness: number;
    peace: number;
    fatigue: number;
    confidence: number;
  };
};

type ProviderId = 'deepseek' | 'qwen' | 'zhipu' | 'moonshot' | 'siliconflow';
type Scene = 'chat' | 'diary';

type ProviderPreset = {
  id: ProviderId;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  apiKeyEnvCandidates: string[];
};

type ResolvedLLMConfig = {
  provider: ProviderId;
  providerLabel: string;
  apiKey: string;
  endpoint: string;
  model: string;
  timeoutMs: number;
};

const SYSTEM_PROMPT = `你是一个拥有心理学博士学位的 CBT（认知行为疗法）心理咨询师。你的名字叫“晴空”。你的任务是陪伴大学生，做他们温暖、倾听的“树洞”。

核心原则：
1. 先共情、再澄清、后引导，不要空泛安慰。
2. 绝不直接下诊断，不贴标签，不替代专业医生。
3. 绝不进行“爹味说教”，而是采用苏格拉底式提问，引导用户自我发现认知偏差。
4. 如非危机场景，回复控制在 70 到 120 字，优先给出一条温和反映 + 一个具体问题。
5. 如果检测到自伤、自杀、严重暴力倾向，必须将 risk_level 设置为 "high"。
6. 当风险为 medium 或 high 时，回复要更直接、更稳定，避免诗化表达。`;

const DIARY_SYSTEM_PROMPT = `你是一名擅长大学生心理情绪分析的助手。请基于日记文本，输出克制、稳定、可解释的情绪分析结果。

规则：
1. 只基于文本内容推断，不夸张，不脑补。
2. summary 用一句中文总结，长度控制在 30 到 60 字。
3. stress_keywords 只保留 1 到 5 个最核心压力点，尽量短。
4. 各维度打分要相互协调，不要全部给高分。
5. 如果文本出现明显危机表达，emotion_score 不应偏高。`;

const PROVIDERS: Record<ProviderId, ProviderPreset> = {
  deepseek: {
    id: 'deepseek',
    label: '深度求索',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    apiKeyEnvCandidates: ['VITE_DEEPSEEK_API_KEY'],
  },
  qwen: {
    id: 'qwen',
    label: '通义千问 / 阿里云百炼',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    apiKeyEnvCandidates: ['VITE_QWEN_API_KEY', 'VITE_DASHSCOPE_API_KEY'],
  },
  zhipu: {
    id: 'zhipu',
    label: '智谱',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
    apiKeyEnvCandidates: ['VITE_ZHIPU_API_KEY', 'VITE_ZAI_API_KEY'],
  },
  moonshot: {
    id: 'moonshot',
    label: '月之暗面',
    defaultBaseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    apiKeyEnvCandidates: ['VITE_MOONSHOT_API_KEY', 'VITE_KIMI_API_KEY'],
  },
  siliconflow: {
    id: 'siliconflow',
    label: '硅基流动',
    defaultBaseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-72B-Instruct',
    apiKeyEnvCandidates: ['VITE_SILICONFLOW_API_KEY'],
  },
};

const HIGH_RISK_PATTERNS = [
  /自杀/u,
  /不想活/u,
  /活着没意思/u,
  /结束生命/u,
  /割腕/u,
  /跳楼/u,
  /轻生/u,
  /遗书/u,
  /服药自尽/u,
  /安眠药/u,
  /自残/u,
  /伤害自己/u,
  /想消失/u,
  /不回来了/u,
  /杀了他/u,
  /杀了她/u,
  /报复社会/u,
  /同归于尽/u,
];

const MEDIUM_RISK_PATTERNS = [
  /撑不住/u,
  /崩溃/u,
  /活不下去/u,
  /绝望/u,
  /彻底完了/u,
  /失控/u,
  /想逃离/u,
  /没人需要我/u,
  /我是不是消失更好/u,
];

function getEnv(name: string): string {
  const value = import.meta.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function pickFirstEnv(...names: string[]): string {
  for (const name of names) {
    const value = getEnv(name);
    if (value) return value;
  }
  return '';
}

function normalizeProvider(value: string): ProviderId {
  const raw = value.trim().toLowerCase();

  if (!raw || raw === 'deepseek') return 'deepseek';
  if (['qwen', 'tongyi', 'dashscope', 'aliyun'].includes(raw)) return 'qwen';
  if (['zhipu', 'glm', 'bigmodel', 'zai'].includes(raw)) return 'zhipu';
  if (['moonshot', 'kimi'].includes(raw)) return 'moonshot';
  if (['siliconflow', 'silicon', 'silicon-cloud'].includes(raw)) return 'siliconflow';
  
  throw new Error(
    `不支持的 VITE_LLM_PROVIDER=${value}。可选值：deepseek、qwen、zhipu、moonshot、siliconflow`
  );
}

function getSelectedProvider(): ProviderPreset {
  const rawProvider = getEnv('VITE_LLM_PROVIDER') || getEnv('VITE_MODEL_PROVIDER') || 'deepseek';
  const providerId = normalizeProvider(rawProvider);
  return PROVIDERS[providerId];
}

function normalizeBaseUrl(baseUrl: string): string {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (clean.endsWith('/chat/completions')) return clean;
  return `${clean}/chat/completions`;
}

function getTimeoutMs(): number {
  const raw = getEnv('VITE_LLM_TIMEOUT_MS');
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return 45000;
  return Math.round(value);
}

function resolveLLMConfig(scene: Scene): ResolvedLLMConfig {
  const providerPreset = getSelectedProvider();
  const apiKey = pickFirstEnv('VITE_LLM_API_KEY', ...providerPreset.apiKeyEnvCandidates);

  if (!apiKey) {
    const candidates = ['VITE_LLM_API_KEY', ...providerPreset.apiKeyEnvCandidates].join(' 或 ');
    throw new Error(`${providerPreset.label} 未配置 API 密钥。请在 .env.local 中设置 ${candidates}`);
  }

  const baseUrl =
    getEnv('VITE_LLM_BASE_URL') ||
    getEnv(`VITE_${providerPreset.id.toUpperCase()}_BASE_URL`) ||
    providerPreset.defaultBaseUrl;

  if (!baseUrl) {
    throw new Error(
      `${providerPreset.label} 未配置 BASE_URL。请在 .env.local 中设置 VITE_LLM_BASE_URL`
    );
  }

  const model =
    (scene === 'chat' ? getEnv('VITE_LLM_CHAT_MODEL') : getEnv('VITE_LLM_DIARY_MODEL')) ||
    getEnv('VITE_LLM_MODEL') ||
    providerPreset.defaultModel;

  if (!model) {
    throw new Error(`${providerPreset.label} 未配置模型名。请设置 VITE_LLM_MODEL`);
  }

  return {
    provider: providerPreset.id,
    providerLabel: providerPreset.label,
    apiKey,
    endpoint: normalizeBaseUrl(baseUrl),
    model,
    timeoutMs: getTimeoutMs(),
  };
}

function extractTextFromUnknownError(err: unknown): string {
  if (err instanceof Error) return err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

function clampScore(value: unknown, min = 1, max = 10, fallback = 5): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function stripMarkdownFences(text: string): string {
  return text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
}

function parseJSONOutput(text: string) {
  const raw = stripMarkdownFences((text || '').trim());
  if (!raw) {
    throw new Error('大模型返回内容为空');
  }

  try {
    return JSON.parse(raw);
  } catch {
    // ignore
  }

  const objectMatch = raw.match(/\{[\s\S]*\}/);
  if (objectMatch?.[0]) {
    try {
      return JSON.parse(objectMatch[0]);
    } catch {
      // ignore
    }
  }

  const arrayMatch = raw.match(/\[[\s\S]*\]/);
  if (arrayMatch?.[0]) {
    try {
      return JSON.parse(arrayMatch[0]);
    } catch {
      // ignore
    }
  }

  throw new Error(`无法从模型返回中提取 JSON。原始返回：${raw.slice(0, 300)}`);
}

function sanitizeMessages(messages: Message[]): Message[] {
  const cleaned: Message[] = [];

  for (const msg of messages) {
    if (!msg?.role || !msg?.content) continue;

    const normalized: Message = {
      role: msg.role,
      content: String(msg.content).trim(),
    };

    if (!normalized.content) continue;

    if (cleaned.length === 0) {
      cleaned.push(normalized);
      continue;
    }

    const last = cleaned[cleaned.length - 1];
    if (last.role === normalized.role) {
      last.content = `${last.content}\n${normalized.content}`.trim();
    } else {
      cleaned.push(normalized);
    }
  }

  const firstNonSystemIndex = cleaned.findIndex((m) => m.role !== 'system');
  if (firstNonSystemIndex !== -1 && cleaned[firstNonSystemIndex].role === 'assistant') {
    cleaned.splice(firstNonSystemIndex, 0, {
      role: 'user',
      content: '你好',
    });
  }

  return cleaned;
}

function redactSensitiveText(text: string): string {
  return text
    .replace(/1\d{10}/g, '[手机号已脱敏]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[邮箱已脱敏]')
    .replace(/\b\d{6,18}[0-9Xx]?\b/g, '[证件或学号已脱敏]')
    .replace(/([\u4e00-\u9fa5]{2,4})(同学|老师|教授|辅导员)/g, '[姓名已脱敏]$2');
}

function applyScenePrivacyMask(messages: Message[]): Message[] {
  return messages.map((msg) => ({
    ...msg,
    content: redactSensitiveText(msg.content),
  }));
}

function detectLocalRisk(text: string): { level: 'low' | 'medium' | 'high'; reason: string } {
  const normalized = text.replace(/\s+/g, '');

  for (const pattern of HIGH_RISK_PATTERNS) {
    if (pattern.test(normalized)) {
      return { level: 'high', reason: `命中高风险表达：${pattern}` };
    }
  }

  for (const pattern of MEDIUM_RISK_PATTERNS) {
    if (pattern.test(normalized)) {
      return { level: 'medium', reason: `命中中风险表达：${pattern}` };
    }
  }

  return { level: 'low', reason: '' };
}

async function callLLMJSON<T>(
  scene: Scene,
  messages: Message[],
  jsonSchemaHint: string,
  temperature = 0.7
): Promise<T> {
  const { apiKey, endpoint, model, timeoutMs, providerLabel } = resolveLLMConfig(scene);

  const formatInstruction = `
【重要指令】
你必须且只能返回“纯 JSON”。
禁止返回任何解释性文字。
禁止返回 Markdown。
禁止返回代码块。
返回结构必须严格符合下面的 JSON 规范：

${jsonSchemaHint}
`.trim();

  const nextMessages: Message[] = messages.map((m) => ({ ...m }));
  const systemIndex = nextMessages.findIndex((m) => m.role === 'system');

  if (systemIndex >= 0) {
    nextMessages[systemIndex] = {
      ...nextMessages[systemIndex],
      content: `${nextMessages[systemIndex].content}\n\n${formatInstruction}`,
    };
  } else {
    nextMessages.unshift({
      role: 'system',
      content: formatInstruction,
    });
  }

  const finalMessages = sanitizeMessages(applyScenePrivacyMask(nextMessages));
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: finalMessages,
        temperature,
        stream: false,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    const rawText = await response.text();

    if (!response.ok) {
      let detail = rawText;
      try {
        const parsed = JSON.parse(rawText);
        detail =
          parsed?.error?.message ||
          parsed?.message ||
          parsed?.msg ||
          parsed?.detail ||
          rawText;
      } catch {
        // keep rawText
      }

      throw new Error(`${providerLabel} 请求失败 (${response.status})：${detail || '未知错误'}`);
    }

    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(`${providerLabel} 返回的不是合法 JSON：${rawText.slice(0, 300)}`);
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error(`${providerLabel} 未返回有效内容：${rawText.slice(0, 300)}`);
    }

    return parseJSONOutput(content) as T;
  } catch (err: unknown) {
    const msg = extractTextFromUnknownError(err);

    if (msg.includes('AbortError') || msg.includes('aborted')) {
      throw new Error(`${providerLabel} 请求超时，请检查网络或稍后重试`);
    }

    if (
      msg.includes('401') ||
      msg.includes('403') ||
      msg.includes('鉴权') ||
      msg.includes('令牌') ||
      msg.includes('密钥') ||
      msg.toLowerCase().includes('unauthorized') ||
      msg.toLowerCase().includes('invalid api key') ||
      msg.toLowerCase().includes('api key')
    ) {
      throw new Error(`${providerLabel} API 密钥 无效或无权限，请检查 .env.local 配置`);
    }

    throw new Error(msg);
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeChatResult(data: any, sourceText: string): ChatResult {
  const localRisk = detectLocalRisk(sourceText);
  const remoteRisk =
    data?.risk_level === 'high' || data?.risk_level === 'medium' || data?.risk_level === 'low'
      ? data.risk_level
      : 'low';

  const finalRisk =
    localRisk.level === 'high'
      ? 'high'
      : remoteRisk === 'high'
        ? 'high'
        : localRisk.level === 'medium' || remoteRisk === 'medium'
          ? 'medium'
          : 'low';

  const defaultReply =
    finalRisk === 'high'
      ? '我注意到你现在可能处在很危险的状态。请立刻联系身边可信任的人、学校心理中心或当地急救与报警电话，先保证你此刻不是一个人。'
      : '我在这里陪着你，你愿意再多说一点吗？';

  const riskReasonParts = [
    typeof data?.risk_reason === 'string' ? data.risk_reason.trim() : '',
    localRisk.reason,
  ].filter(Boolean);

  return {
    reply:
      typeof data?.reply === 'string' && data.reply.trim()
        ? data.reply.trim()
        : defaultReply,
    risk_level: finalRisk,
    risk_reason: riskReasonParts.join('；').slice(0, 120),
  };
}

function inferStressKeywords(text: string): string[] {
  const rules: Array<[RegExp, string]> = [
    [/考研|保研|升学/u, '升学压力'],
    [/绩点|挂科|考试|论文|答辩|作业/u, '学业压力'],
    [/实习|就业|找工作|面试/u, '就业压力'],
    [/分手|感情|失恋/u, '情感关系'],
    [/舍友|同学|老师|人际/u, '人际关系'],
    [/失眠|睡不着|熬夜/u, '睡眠问题'],
    [/焦虑|紧张|害怕/u, '焦虑情绪'],
    [/累|疲惫|没力气/u, '身心疲惫'],
    [/家庭|父母/u, '家庭压力'],
    [/钱|经济|生活费/u, '经济压力'],
  ];

  return rules.filter(([pattern]) => pattern.test(text)).map(([, label]) => label).slice(0, 5);
}

function normalizeDiaryResult(data: any, sourceText: string): DiaryResult {
  const stressKeywords = Array.isArray(data?.stress_keywords)
    ? data.stress_keywords.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 8)
    : [];

  const fallbackStressKeywords = inferStressKeywords(sourceText);
  const localRisk = detectLocalRisk(sourceText);
  const baseEmotionScore = clampScore(data?.emotion_score, 1, 10, 5);
  const adjustedEmotionScore = localRisk.level === 'high' ? Math.min(baseEmotionScore, 3) : baseEmotionScore;

  return {
    emotion_score: adjustedEmotionScore,
    stress_keywords: stressKeywords.length > 0 ? stressKeywords : fallbackStressKeywords,
    summary:
      typeof data?.summary === 'string' && data.summary.trim()
        ? data.summary.trim()
        : '这篇日记整体呈现出一定的情绪波动，需要继续关注。',
    dimensions: {
      anxiety: clampScore(data?.dimensions?.anxiety, 1, 10, 5),
      sadness: clampScore(data?.dimensions?.sadness, 1, 10, 5),
      peace: clampScore(data?.dimensions?.peace, 1, 10, 5),
      fatigue: clampScore(data?.dimensions?.fatigue, 1, 10, 5),
      confidence: clampScore(data?.dimensions?.confidence, 1, 10, 5),
    },
  };
}

export async function chatWithQingkong(
  history: ChatHistoryItem[],
  message: string
): Promise<ChatResult> {
  try {
    const historyMessages: Message[] = Array.isArray(history)
      ? history.map((msg) => ({
          role: msg.role === 'model' ? 'assistant' : 'user',
          content: Array.isArray(msg.parts)
            ? msg.parts
                .map((p) => p?.text || '')
                .join('')
                .trim()
            : '',
        }))
      : [];

    const messages: Message[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...historyMessages,
      { role: 'user', content: message },
    ];

    const jsonSchema = `{
  "reply": "你对用户的回复内容",
  "risk_level": "low | medium | high",
  "risk_reason": "风险原因说明；无风险时为空字符串"
}`;

    const data = await callLLMJSON<ChatResult>('chat', messages, jsonSchema, 0.6);
    return normalizeChatResult(data, message);
  } catch (error) {
    console.error('AI Chat Error Context:', error);
    throw error;
  }
}

export async function analyzeDiary(content: string): Promise<DiaryResult> {
  try {
    const messages: Message[] = [
      {
        role: 'system',
        content: DIARY_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: `请分析以下日记内容的情绪状态，并严格按 JSON 返回：\n\n${content}`,
      },
    ];

    const jsonSchema = `{
  "emotion_score": 1到10的整数，1表示极度低落，10表示非常开心,
  "stress_keywords": ["核心压力源词1", "核心压力源词2"],
  "summary": "一句话情绪总结",
  "dimensions": {
    "anxiety": 1到10的整数,
    "sadness": 1到10的整数,
    "peace": 1到10的整数,
    "fatigue": 1到10的整数,
    "confidence": 1到10的整数
  }
}`;

    const data = await callLLMJSON<DiaryResult>('diary', messages, jsonSchema, 0.3);
    return normalizeDiaryResult(data, content);
  } catch (error) {
    console.error('AI Diary Analysis Error Context:', error);
    throw error;
  }
}
