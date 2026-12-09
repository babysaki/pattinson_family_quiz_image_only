import { getStore } from '@netlify/blobs';

const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-allow-methods': 'GET, POST, OPTIONS'
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  try {
    const store = getStore('pattinson-quiz');
    if (req.method === 'GET') {
      const data = await store.get('quiz-config', { type: 'json' });
      return data ? json(data) : json({ error: 'No published configuration yet' }, 404);
    }
    if (req.method === 'POST') {
      const data = await req.json();
      if (!Array.isArray(data.characters) || data.characters.length !== 5 ||
          !Array.isArray(data.questions) || data.questions.length !== 10) {
        return json({ error: 'ข้อมูลต้องมีตัวละคร 5 คนและคำถาม 10 ข้อ' }, 400);
      }
      for (const q of data.questions) {
        if (!q.text || !Array.isArray(q.options) || q.options.length !== 5 ||
            q.options.some(o => !Array.isArray(o.scores) || o.scores.length !== 5)) {
          return json({ error: 'แต่ละคำถามต้องมีตัวเลือก 5 ข้อและคะแนนตัวละคร 5 คน' }, 400);
        }
      }
      await store.setJSON('quiz-config', data);
      return json({ ok: true });
    }
    return json({ error: 'Method not allowed' }, 405);
  } catch (error) {
    console.error('quiz-data function error:', error);
    return json({ error: 'Unable to process quiz data' }, 500);
  }
};
