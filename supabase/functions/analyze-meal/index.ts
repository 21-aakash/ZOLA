// Supabase Edge Function: analyze-meal
// Uses Google Gemini (gemini-2.5-flash) to parse text or photo meal inputs into structured JSON.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface AnalyzedItem {
  name: string;
  estimated_grams: number;
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

const SYSTEM_PROMPT = `You are a calm, accurate nutrition analyst.
Given a meal description and/or meal photo, identify each food or drink item, estimate its portion weight in grams, and estimate calories, carbohydrates (g), protein (g), and fat (g).
Support home-cooked and regional dishes from any cuisine.
If no food or drink is present or recognizable in the input, return:
{"recognized": false}
Otherwise return valid JSON matching this exact structure:
{
  "recognized": true,
  "title": "Short meal title",
  "items": [
    {
      "name": "Item name with quantity",
      "estimated_grams": 120,
      "calories": 320,
      "carbs_g": 60.0,
      "protein_g": 10.0,
      "fat_g": 4.0
    }
  ],
  "nutrition_note": "One brief, neutral sentence on what the meal provides.",
  "confidence": "low" | "medium" | "high"
}`;

function roundOne(n: number): number {
  return Math.round(n * 10) / 10;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'UNAUTHORIZED' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  if (!geminiKey) {
    return new Response(JSON.stringify({ error: 'MISSING_GEMINI_API_KEY' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as {
      input_type?: 'text' | 'photo';
      text?: string;
      image_base64?: string;
      mime_type?: string;
    };

    const parts: Array<Record<string, unknown>> = [{ text: SYSTEM_PROMPT }];
    if (body.text?.trim()) {
      parts.push({ text: `Meal description: ${body.text.trim()}` });
    }
    if (body.image_base64) {
      const cleaned = body.image_base64.replace(/^data:image\/\w+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: body.mime_type ?? 'image/jpeg',
          data: cleaned,
        },
      });
    }

    if (parts.length === 1) {
      return new Response(
        JSON.stringify({
          error: 'UNRECOGNIZED_FOOD',
          message: 'Please provide a meal description or photo.',
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      },
    );

    if (!geminiResp.ok) {
      const errText = await geminiResp.text();
      return new Response(
        JSON.stringify({ error: 'AI_PROVIDER_ERROR', detail: errText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const geminiData = (await geminiResp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(rawText) as {
      recognized?: boolean;
      title?: string;
      items?: AnalyzedItem[];
      nutrition_note?: string;
      confidence?: 'low' | 'medium' | 'high';
    };

    if (!parsed.recognized || !Array.isArray(parsed.items) || parsed.items.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'UNRECOGNIZED_FOOD',
          message:
            'Could not identify food items from the provided input. Please describe the meal or try a clearer photo.',
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const items = parsed.items.map((item) => ({
      name: String(item.name || 'Food item'),
      estimated_grams: Math.max(0, roundOne(Number(item.estimated_grams) || 0)),
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      carbs_g: Math.max(0, roundOne(Number(item.carbs_g) || 0)),
      protein_g: Math.max(0, roundOne(Number(item.protein_g) || 0)),
      fat_g: Math.max(0, roundOne(Number(item.fat_g) || 0)),
    }));

    const totals = items.reduce(
      (acc, it) => ({
        estimated_grams: roundOne(acc.estimated_grams + it.estimated_grams),
        calories: acc.calories + it.calories,
        carbs_g: roundOne(acc.carbs_g + it.carbs_g),
        protein_g: roundOne(acc.protein_g + it.protein_g),
        fat_g: roundOne(acc.fat_g + it.fat_g),
      }),
      { estimated_grams: 0, calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
    );

    return new Response(
      JSON.stringify({
        title: parsed.title || items.map((i) => i.name).join(', '),
        items,
        totals,
        nutrition_note: parsed.nutrition_note ?? null,
        confidence: parsed.confidence ?? 'medium',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'INTERNAL_ERROR', message: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
