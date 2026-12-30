import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const port = Number(process.env.PORT || 3000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  res.json({ ready: Boolean(process.env.OPENAI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "ИИ пока не подключён: на сервере не задан API-ключ." });
    }
    const message = String(req.body?.message || "").trim();
    if (!message || message.length > 12000) {
      return res.status(400).json({ error: "Напиши сообщение длиной до 12 000 символов." });
    }
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      instructions: "Ты R-AI — полезный универсальный помощник. Отвечай на языке пользователя, ясно и безопасно. Помогай с учёбой, творчеством, текстами, идеями и программированием. Если просят код, давай рабочий пример и объясняй запуск.",
      input: message
    });
    res.json({ answer: response.output_text || "Не удалось получить текстовый ответ." });
  } catch (error) {
    console.error("chat error:", error?.message || error);
    res.status(500).json({ error: "Не получилось получить ответ от ИИ. Проверь подключение сервера и настройки модели." });
  }
});

app.post("/api/image", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "Генератор изображений пока не подключён: нет ключа на сервере." });
    }
    const prompt = String(req.body?.prompt || "").trim();
    if (!prompt || prompt.length > 4000) {
      return res.status(400).json({ error: "Опиши изображение (до 4 000 символов)." });
    }
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const result = await client.images.generate({
      model: "gpt-image-1",
      prompt,
      size: "1024x1024"
    });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error("Image response did not contain image data");
    res.json({ image: `data:image/png;base64,${b64}` });
  } catch (error) {
    console.error("image error:", error?.message || error);
    res.status(500).json({ error: "Не удалось создать изображение. Возможно, модели изображений недоступны для этого API-проекта." });
  }
});

app.listen(port, () => {
  console.log(`R-AI запущен: http://localhost:${port}`);
});
