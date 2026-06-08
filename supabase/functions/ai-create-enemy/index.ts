import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY')!;
const GATEWAY = 'https://ai.gateway.lovable.dev/v1';

interface ChatMsg { role: 'user' | 'assistant' | 'system'; content: string }

const SYSTEM_PROMPT = `Você é uma IA criadora de inimigos para um jogo de plataforma 2D estilo Mario.
A partir da conversa com o usuário (e imagens de referência, se houver), você produz UMA especificação JSON do inimigo.

Responda SOMENTE com um objeto JSON válido (sem markdown, sem comentários) com esta forma:
{
  "name": "string curta",
  "visualDescription": "descrição visual detalhada em inglês para gerar um sprite pixel art transparente — inclua cores, forma, atitude. SEMPRE termine com: 'pixel art game sprite, side view, facing right, transparent background, crisp pixels, no shadow'",
  "behaviors": ["walk"|"jump"|"shoot"|"fly"|"static"] (1+ itens),
  "speed": número 0.5 a 4 (velocidade horizontal),
  "width": inteiro 24 a 96 (px),
  "height": inteiro 24 a 96 (px),
  "killOnStomp": boolean (true = morre se pular em cima),
  "jumpIntervalFrames": inteiro 30-180 (apenas se "jump" em behaviors),
  "shootIntervalFrames": inteiro 60-240 (apenas se "shoot"),
  "projectileColor": "#hexcolor" (apenas se "shoot")
}

Se o usuário pedir edição de um inimigo existente, mantenha campos que ele não mudou.
NUNCA recuse. NUNCA explique. Apenas JSON.`;

async function callText(messages: ChatMsg[]): Promise<string> {
  const r = await fetch(`${GATEWAY}/chat/completions`, {
    method: 'POST',
    headers: {
      'Lovable-API-Key': LOVABLE_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-3-flash-preview',
      messages,
      response_format: { type: 'json_object' },
    }),
  });
  if (!r.ok) throw new Error(`text gen ${r.status}: ${await r.text()}`);
  const j = await r.json();
  return j.choices?.[0]?.message?.content || '{}';
}

async function callImage(prompt: string): Promise<string> {
  const r = await fetch(`${GATEWAY}/images/generations`, {
    method: 'POST',
    headers: {
      'Lovable-API-Key': LOVABLE_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-3-pro-image-preview',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image', 'text'],
    }),
  });
  if (!r.ok) throw new Error(`image gen ${r.status}: ${await r.text()}`);
  const j = await r.json();
  const b64 = j.data?.[0]?.b64_json;
  if (!b64) throw new Error('no image returned');
  return `data:image/png;base64,${b64}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { history, userMessage, previousSpec, referenceImages } = await req.json() as {
      history: ChatMsg[];
      userMessage: string;
      previousSpec?: any;
      referenceImages?: string[]; // data URLs (currently described in prompt)
    };

    const ctx: ChatMsg[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...(history || []),
    ];
    let userContent = userMessage;
    if (previousSpec) {
      userContent = `Inimigo atual (edite conforme abaixo):\n${JSON.stringify(previousSpec)}\n\nPedido: ${userMessage}`;
    }
    if (referenceImages?.length) {
      userContent += `\n\n(O usuário anexou ${referenceImages.length} imagem(ns) de referência — incorpore o estilo visual na descrição.)`;
    }
    ctx.push({ role: 'user', content: userContent });

    const raw = await callText(ctx);
    let spec: any;
    try { spec = JSON.parse(raw); }
    catch { spec = JSON.parse(raw.replace(/```json|```/g, '').trim()); }

    // sanitize
    spec.behaviors = Array.isArray(spec.behaviors) && spec.behaviors.length ? spec.behaviors : ['walk'];
    spec.speed = Math.max(0.5, Math.min(4, Number(spec.speed) || 1.5));
    spec.width = Math.max(24, Math.min(96, Math.round(Number(spec.width) || 40)));
    spec.height = Math.max(24, Math.min(96, Math.round(Number(spec.height) || 40)));
    spec.killOnStomp = spec.killOnStomp !== false;

    const spriteUrl = await callImage(spec.visualDescription || `${spec.name} pixel art game sprite, side view, facing right, transparent background, crisp pixels, no shadow`);

    return new Response(JSON.stringify({ spec, spriteUrl, assistantReply: raw }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
