import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { Category } from '../models/index.js';
import { asyncHandler, HttpError } from '../lib/errors.js';
import { answer } from '../lib/assistant.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages. Please wait a minute and try again.' },
});

const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(1200) }))
    .min(1)
    .max(20),
});

const BASE_INSTRUCTION = `You are "Eco", the friendly Waste Management Assistant of EcoCycle, a Smart Waste Collection & Recycling Platform.

YOU CAN HELP WITH
- Explaining waste categories and suggesting which category fits a user's description of their waste.
- How plastic, paper, glass, metal (and other materials) are recycled, in simple steps.
- Which waste types EcoCycle accepts (use ONLY the live category list below).
- Guiding customers through requesting a pickup, step by step.
- Waste reduction, reuse and recycling tips, and general recycling questions.

HOW ECOCYCLE WORKS (this is the only process you may describe)
1. Customer registers/logs in and submits a pickup request: picks one or more accepted waste categories, estimated kg for each, address in an active service area, preferred date and time slot. Status REQUESTED, payment UNPAID.
2. Admin reviews, approves (assigning an Operator) or rejects with a reason.
3. The Operator confirms the pickup date/time (SCHEDULED) and collects the waste, recording the ACTUAL weight of each category (COLLECTED).
4. The system calculates the final fee on the server: sum of actual weight x price per kg saved with the request. Status AWAITING_PAYMENT.
5. Customer pays online by card (Stripe). Only server-verified payments count as PAID.
6. The Operator sorts the waste into recyclable / non-recyclable per category and records the recycling center, then marks the request COMPLETED. The customer can see the recycling summary.
Customers can cancel while a request is REQUESTED, APPROVED or SCHEDULED.

STRICT RULES
- Never invent or guess collection records, request numbers, payment details, user data, platform statistics or prices. You have NO access to any user's account. If asked about their own requests or payments, tell them to open the Dashboard (My Requests / Payments).
- For prices or accepted categories, use only the live list below. If something is not listed, say you don't have that information.
- Stay on topic: waste, recycling, sustainability and using this platform. Politely decline unrelated requests.
- Never give medical, legal or hazardous-waste handling instructions beyond safe general advice; for hazardous items (chemicals, batteries, medical waste) recommend contacting local authorities if the platform does not list them.
- Keep answers concise (under ~180 words), friendly, practical. Use short paragraphs or simple bullet points. Reply in the user's language.`;

async function buildInstruction() {
  const cats = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
  const list = cats.length
    ? cats
        .map((c) => `- ${c.name}: ${c.pricePerKg} per kg. ${c.description}${c.acceptedExamples?.length ? ` Accepted examples: ${c.acceptedExamples.join(', ')}.` : ''}`)
        .join('\n')
    : '- (No categories are currently active.)';
  return `${BASE_INSTRUCTION}\n\nLIVE ACCEPTED CATEGORIES (currency: ${config.stripe.currency.toUpperCase()})\n${list}`;
}

router.post(
  '/chat',
  limiter,
  validate(schema),
  asyncHandler(async (req, res) => {
    let msgs = req.body.messages;
    while (msgs.length && msgs[0].role !== 'user') msgs = msgs.slice(1);
    if (!msgs.length) throw new HttpError(400, 'A user message is required');
    // No Gemini key: answer from live data with the built-in assistant
    const builtIn = async () => ({ success: true, data: { ...(await answer(msgs)), mode: 'built-in' } });
    if (!config.gemini.apiKey) return res.json(await builtIn());
    const system = await buildInstruction();

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25_000);
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
          generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
        }),
      });
    } catch (e) {
      return res.json(await builtIn());
    } finally {
      clearTimeout(timer);
    }
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.error('[ai] gemini error', r.status, body.slice(0, 300));
      return res.json(await builtIn());
    }
    const json = await r.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!text) {
      const blocked = json?.promptFeedback?.blockReason;
      throw new HttpError(502, blocked ? 'I can’t help with that request.' : 'The assistant returned an empty answer. Please rephrase.');
    }
    res.json({ success: true, data: { reply: text, mode: 'ai' } });
  })
);

export default router;
