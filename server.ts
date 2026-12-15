import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ImageTask, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ASPECT_RATIOS = new Set(['9:16', '3:4', '1:1', '4:3', '16:9']);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PROMPT_LENGTH = 800;
const MAX_IMAGE_BASE64_LENGTH = 10_000_000;

function createImageBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.post('/api/layers/generate', async (req, res) => {
    try {
      const imageBetaAi = createImageBetaClient();
      if (!imageBetaAi) {
        res.status(503).json({
          error:
            'کلید API جمنای تنظیم نشده است. برای استفاده از تولید لایه‌های هوشمند، کلید دارای صورتحساب خود را در Settings > Secrets تنظیم کنید.',
        });
        return;
      }

      const body = req.body as {
        prompt?: unknown;
        aspectRatio?: unknown;
        imageDataUrl?: unknown;
      };

      const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!rawPrompt || rawPrompt.length > MAX_PROMPT_LENGTH) {
        res.status(400).json({
          error: 'لطفاً شرح کوتاه و معتبری برای ساخت لایه‌های گرافیکی وارد کنید.',
        });
        return;
      }

      const aspectRatio =
        typeof body.aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
          ? body.aspectRatio
          : '9:16';

      const parts: Array<
        | { text: string }
        | { inlineData: { data: string; mimeType: string } }
      > = [];

      if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.trim()) {
        const match = body.imageDataUrl
          .trim()
          .match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
        if (!match) {
          res.status(400).json({ error: 'فرمت تصویر ارسالی معتبر نیست.' });
          return;
        }
        const mimeType = match[1];
        const base64Data = match[2].replace(/\s+/g, '');
        if (!ALLOWED_MIME_TYPES.has(mimeType) || base64Data.length > MAX_IMAGE_BASE64_LENGTH) {
          res.status(400).json({ error: 'حجم یا فرمت تصویر پشتیبانی نمی‌شود.' });
          return;
        }
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
      }

      parts.push({
        text: `Design a clean, layered editable SVG graphic for an artisanal bakery and cafe story poster. Organize distinct elements into semantic <g> layers (background, decorative frame, product illustration, typography). Prompt: ${rawPrompt}`,
      });

      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: { parts },
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
            aspectRatio,
          },
        },
      });

      let svgMarkup = '';
      let previewDataUrl = '';

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? '';
          if (mime === 'image/svg+xml') {
            svgMarkup = Buffer.from(part.inlineData.data, 'base64').toString('utf-8');
          } else if (mime.startsWith('image/')) {
            previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error: 'خروجی لایه‌ای SVG از مدل دریافت نشد. لطفاً دوباره امتحان کنید.',
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewDataUrl: previewDataUrl || null,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status =
        typeof errorObj?.status === 'number' && errorObj.status >= 400 && errorObj.status < 600
          ? errorObj.status
          : 500;
      const rawMessage = errorObj?.message || 'خطای غیرمنتظره در ارتباط با سرویس تولید لایه.';

      if (status === 403 || status === 400 && rawMessage.includes('API_KEY_INVALID')) {
        res.status(status).json({
          error:
            'کلید API معتبر نیست یا دسترسی لازم ندارد. لطفاً کلید خود را در بخش Settings > Secrets بررسی کنید.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'این قابلیت نیازمند کلید API دارای صورتحساب (Paid Tier) است. لطفاً کلید خود را در Settings > Secrets تنظیم کنید.',
        });
        return;
      }

      res.status(status).json({ error: rawMessage });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isDev = process.env.NODE_ENV === 'development' || !hasDistBuild;

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  const port = isDev ? 3000 : Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port} (${isDev ? 'dev' : 'production'})`);
  });
}

void startServer();
