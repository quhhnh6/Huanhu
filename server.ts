import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type TutorMode =
  | 'explain_grammar'
  | 'generate_examples'
  | 'explain_mistake'
  | 'writing_feedback'
  | 'study_plan';

interface TutorRequestBody {
  mode?: TutorMode;
  payload?: Record<string, unknown>;
}

function buildTutorPrompt(mode: TutorMode, payload: Record<string, unknown>): string {
  const level = String(payload.level || 'Sơ cấp');
  switch (mode) {
    case 'explain_grammar': {
      const pattern = String(payload.pattern || '');
      return `Giải thích ngắn gọn, dễ hiểu bằng tiếng Việt cho mẫu ngữ pháp tiếng Hàn "${pattern}" ở trình độ ${level}. Gồm: 1) Cấu trúc kết hợp, 2) Cách dùng tự nhiên, 3) 2 câu ví dụ tiếng Hàn kèm phiên âm và dịch tiếng Việt, 4) Lưu ý lỗi người Việt hay mắc.`;
    }
    case 'generate_examples': {
      const term = String(payload.term || '');
      const meaning = String(payload.meaning || '');
      return `Tạo 3 câu ví dụ tiếng Hàn tự nhiên phù hợp trình độ ${level} sử dụng từ/mẫu câu "${term}" (nghĩa: ${meaning}). Mỗi câu ghi rõ: câu tiếng Hàn, phiên âm tham khảo và dịch nghĩa tiếng Việt.`;
    }
    case 'explain_mistake': {
      const question = String(payload.question || '');
      const userAnswer = String(payload.userAnswer || '');
      const correctAnswer = String(payload.correctAnswer || '');
      return `Học viên trình độ ${level} vừa làm câu hỏi: "${question}". Học viên chọn "${userAnswer}", đáp án đúng là "${correctAnswer}". Hãy giải thích nhẹ nhàng bằng tiếng Việt vì sao đáp án đúng chính xác và mẹo ghi nhớ để lần sau không nhầm.`;
    }
    case 'writing_feedback': {
      const prompt = String(payload.prompt || '');
      const answer = String(payload.answer || '');
      return `Đây là bài viết luyện tập tiếng Hàn (không phải chấm thi TOPIK chính thức). Đề bài: "${prompt}". Bài viết của học viên: "${answer}". Hãy nhận xét tham khảo bằng tiếng Việt theo 3 tiêu chí: 1) Ngữ pháp & chính tả, 2) Độ phù hợp ngữ cảnh & văn phong, 3) Gợi ý 1 câu viết lại tự nhiên hơn bằng tiếng Hàn. Nhấn mạnh đây là gợi ý tham khảo luyện tập.`;
    }
    case 'study_plan': {
      const xp = Number(payload.xp || 0);
      const learnedWords = Number(payload.learnedWords || 0);
      const dailyGoal = Number(payload.dailyGoal || 10);
      const weakTopics = Array.isArray(payload.weakTopics)
        ? payload.weakTopics.join(', ')
        : 'Chưa có';
      return `Lập kế hoạch học tiếng Hàn 7 ngày ngắn gọn bằng tiếng Việt cho học viên trình độ ${level} (đã học ${learnedWords} từ, ${xp} XP, mục tiêu ${dailyGoal} từ/ngày, chủ đề cần cải thiện: ${weakTopics}). Chia theo 3 bước mỗi ngày (~20 phút/ngày) sử dụng Tra cứu, Flashcard, Nghe-Nói, Quiz và TOPIK.`;
    }
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const client = getGeminiClient();
    res.json({
      available: client !== null,
      model: client ? 'gemini-4-hydrogen' : null,
    });
  });

  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    const client = getGeminiClient();
    if (!client) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Đang dùng tài liệu giải thích nội bộ.',
        code: 'API_KEY_NOT_CONFIGURED',
      });
      return;
    }

    const body = (req.body || {}) as TutorRequestBody;
    const mode = body.mode;
    const payload = body.payload || {};

    if (
      !mode ||
      !['explain_grammar', 'generate_examples', 'explain_mistake', 'writing_feedback', 'study_plan'].includes(mode)
    ) {
      res.status(400).json({ error: 'Chế độ hỗ trợ học tập không hợp lệ.' });
      return;
    }

    try {
      const prompt = buildTutorPrompt(mode, payload);
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là giảng viên tiếng Hàn thân thiện, giải thích rõ ràng bằng tiếng Việt và viết ví dụ tiếng Hàn chuẩn xác. Không tự nhận là giám khảo chấm thi TOPIK chính thức.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = response.text?.trim() || '';
      res.json({ text, source: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI.';
      res.status(502).json({
        error: `Không thể tạo phản hồi AI lúc này: ${message}`,
        code: 'AI_UPSTREAM_ERROR',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Korean Master server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
