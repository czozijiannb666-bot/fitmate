require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(GEMINI_API_KEY && GEMINI_API_KEY !== 'your_gemini_api_key_here')
  });
});

app.post('/api/analyze-food', async (req, res) => {
  try {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.status(503).json({
        error: '服务器尚未配置 GEMINI_API_KEY，请在 .env 文件中设置后重启服务。'
      });
    }

    const { imageBase64, mimeType, note } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ error: '缺少食物图片数据' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const prompt = `你是一位专业的临床营养师与运动营养师。请仔细分析这张食物图片${note ? `（用户补充说明：${note}）` : ''}。
要求：
1. 识别图片中的每一种食物（如果有多道菜或多种食材，请分别列出）。
2. 识别主要食材和烹饪方式（如清蒸、水煮、煎炒、油炸、卤制等）。
3. 估算每种食物的克重（g）、热量（kcal）、蛋白质（g）、碳水化合物（g）、脂肪（g）。
4. 如果图片缺少参照物或无法准确判断份量，将 needsWeightConfirm 设为 true，并在 weightQuestion 中礼貌询问用户具体份量（例如碗大小、几片、多少克），不要盲目编造高确定性数据。
5. 严格只返回合法 JSON，不要包含 Markdown 代码块或额外解释，格式如下：
{
  "mealSuggestion": "早餐|午餐|晚餐|加餐",
  "needsWeightConfirm": false,
  "weightQuestion": "",
  "confidenceNote": "AI 基于视觉特征估算，非实验室检测结果",
  "items": [
    {
      "name": "食物名称",
      "ingredients": "主要食材",
      "cookingMethod": "烹饪方式",
      "grams": 180,
      "calories": 320,
      "protein": 24,
      "carbs": 28,
      "fat": 12
    }
  ]
}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const apiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: cleanBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      return res.status(apiRes.status).json({ error: `AI 服务请求失败: ${errText}` });
    }

    const data = await apiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    console.error('analyze-food error:', err);
    res.status(500).json({ error: err.message || '图片分析失败' });
  }
});

app.post('/api/coach', async (req, res) => {
  try {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.status(503).json({
        error: '服务器尚未配置 GEMINI_API_KEY'
      });
    }

    const { question, contextSummary } = req.body || {};
    const prompt = `你是 FITMATE 的 AI 私人健身与营养教练，专注于女性身体重组（Body Recomposition：减脂增肌、改善身体线条、力量进阶与可持续饮食）。
用户今日及近期数据摘要：
${JSON.stringify(contextSummary || {}, null, 2)}

用户问题：${question || '请分析我今天的饮食和训练表现，并给出明天的建议。'}

请遵循以下原则回答：
1. 语气温柔、专业、客观、不制造焦虑。如果用户吃了高热量食物，不要批评指责，而是结合全天热量和蛋白质给出温和的调整建议。
2. 重点关注：蛋白质是否达标（及是否连续多日偏低）、热量是否在合理身体重组区间、力量训练量与肌群恢复（避免同一肌群连续高强度训练）、是否需要休息日。
3. 结合具体数字给出可执行建议，控制在 250 字以内，条理清晰。`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const apiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5 }
      })
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      return res.status(apiRes.status).json({ error: 'AI 教练服务暂时不可用' });
    }

    const data = await apiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || '暂时无法生成回复，请稍后再试。';
    res.json({ reply });
  } catch (err) {
    console.error('coach error:', err);
    res.status(500).json({ error: err.message || 'AI 教练请求失败' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`FITMATE PWA server running at http://localhost:${PORT}`);
});
