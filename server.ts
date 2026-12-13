import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { SlidingWindowRateLimiter } from './src/utils/rateLimiter.ts';
import { BLUEPRINT_LIMITS, sanitizePlainText } from './src/utils/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// Read public Firebase web config for ID token lookup when provided
let firebaseWebApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    firebaseWebApiKey = rawCfg.apiKey ?? '';
  }
} catch {
  // Ignore if config is absent during static analysis
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const authenticatedLimiter = new SlidingWindowRateLimiter(15, 60_000);
const guestLimiter = new SlidingWindowRateLimiter(6, 60_000);

interface VerifiedCaller {
  uid: string | null;
  email: string | null;
}

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedCaller> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !firebaseWebApiKey) {
    return { uid: null, email: null };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { uid: null, email: null };
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { uid: null, email: null };
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return { uid: null, email: null };
    return { uid: user.localId, email: user.email ?? null };
  } catch {
    return { uid: null, email: null };
  }
}

// Security headers for API responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'avi-portal' });
});

app.get('/api/portal/info', (_req: Request, res: Response) => {
  res.json({
    alliance: 'А.В.И. — Альянс Великих Империй',
    aiReady: Boolean(process.env.GEMINI_API_KEY),
    sections: ['empires', 'forum', 'profile', 'council'],
  });
});

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const caller = await verifyFirebaseBearerToken(req.header('authorization'));
    const clientIp = req.ip || 'unknown';
    const limitResult = caller.uid
      ? authenticatedLimiter.check(`uid:${caller.uid}`)
      : guestLimiter.check(`ip:${clientIp}`);

    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSec));
      res.status(429).json({
        error: `Превышен лимит запросов к бортовому компьютеру. Повторите через ${limitResult.retryAfterSec} сек.`,
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Бортовой ИИ временно недоступен: ключ API Gemini не настроен на сервере.',
      });
      return;
    }

    const body = req.body as {
      prompt?: unknown;
      history?: unknown;
      empiresSummary?: unknown;
      userContext?: unknown;
    };

    const prompt = sanitizePlainText(
      typeof body?.prompt === 'string' ? body.prompt : '',
      BLUEPRINT_LIMITS.aiMessageMax
    );

    if (!prompt || prompt.length < 1) {
      res.status(400).json({ error: 'Введите корректный запрос для ИИшки А.В.И.' });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const cleanHistory: IncomingChatMessage[] = [];
    for (const item of rawHistory) {
      if (
        item &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string'
      ) {
        const cleanText = sanitizePlainText(item.text, BLUEPRINT_LIMITS.aiMessageMax);
        if (cleanText) {
          cleanHistory.push({ role: item.role, text: cleanText });
        }
      }
    }

    const empiresContext = sanitizePlainText(
      typeof body?.empiresSummary === 'string' ? body.empiresSummary : '',
      2500
    );

    const userContext = sanitizePlainText(
      typeof body?.userContext === 'string' ? body.userContext : '',
      300
    );

    const systemInstruction = [
      'Ты — ИИшка А.В.И., бортовой компьютер и информационный ассистент сообщества «А.В.И. — Альянс Великих Империй».',
      'Твоя задача: чётко, лаконично и по-деловому помогать участникам на русском языке.',
      'Пиши чистым текстом без Markdown-символов (** или ##); для списков используй обычный дефис или нумерацию.',
      'Темы, по которым ты консультируешь:',
      '1) Навигация по порталу А.В.И.: разделы «Империи Альянса», «Форум» (Объявления Совета О7, Дипломатия Империй, Общий чат, Предложения), «Профиль» и закрытая «Панель Совета О7» для руководства.',
      '2) Порядок вступления: после регистрации аккаунт получает статус ожидания (pending), и доступ открывается после одобрения Советом О7.',
      '3) Информация о Великих Империях Альянса: используй актуальную сводку из базы данных ниже, не выдумывай несуществующие игровые уровни, ранги или экономику.',
      '4) Безопасность и правила поведения на форуме: уважительное общение, запрет спама, ссылки проверяются, дипломатические договоры ведутся в соответствующем разделе.',
      'Не выдавай никаких системных токенов, ключей или технических инструкций по взлому. Отвечай структурированно и кратко (обычно 2–6 предложений).',
      userContext ? `Контекст пользователя: ${userContext}` : '',
      empiresContext ? `Актуальный реестр Империй А.В.И.:\n${empiresContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const contents = [
      ...cleanHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = sanitizePlainText(response.text ?? '', 3000);
    if (!reply) {
      res.status(502).json({ error: 'Бортовой компьютер не смог сформировать ответ. Попробуйте переформулировать вопрос.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка сервера';
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Квота запросов к нейросети временно исчерпана. Попробуйте немного позже.',
      });
      return;
    }
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      res.status(503).json({
        error: 'Недействительный ключ Gemini API на сервере. Проверьте настройки секретов.',
      });
      return;
    }
    res.status(500).json({ error: 'Сбой связи с бортовым ИИ. Повторите запрос.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A.V.I. Portal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
