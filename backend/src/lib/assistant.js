import { Area, Category } from '../models/index.js';
import { config } from '../config.js';
import { TIME_SLOTS } from './utils.js';

/**
 * Built-in assistant: answers from live data (categories, prices, areas) and a small recycling knowledge base.
 * Used when no Gemini key is configured, and as a fallback when the AI service is down or rate limited.
 * It never invents account data, request numbers or payments.
 */

const CUR = (config.stripe?.currency || 'usd').toUpperCase();
const price = (n) => `${Number(n).toFixed(2)} ${CUR}`;
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9&+\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const singular = (w) => w.replace(/(ies)$/, 'y').replace(/(ses|xes)$/, (m) => m.slice(0, -2)).replace(/s$/, '');
const words = (s) => norm(s).split(' ').filter(Boolean).map(singular);

const MATERIAL_ALIASES = [
  { key: 'plastic', re: /plastic|bottle|pet\b|hdpe/ },
  { key: 'paper', re: /paper|card|newspaper|magazine|carton|box/ },
  { key: 'glass', re: /glass|jar/ },
  { key: 'metal', re: /metal|aluminium|aluminum|steel|tin\b|can\b|foil/ },
  { key: 'ewaste', re: /e-?waste|electronic|phone|laptop|charger|cable|battery|gadget|computer|keyboard/ },
  { key: 'organic', re: /organic|food|compost|peel|scrap|garden|banana|fruit|vegetable|apple|leftover|coffee ground|tea bag|egg shell/ },
];

const PROCESS = {
  plastic: 'Plastic is sorted by type, shredded into flakes, washed, melted and turned into pellets that become new bottles, containers or fibres. Rinsing your containers first keeps the batch clean.',
  paper: 'Paper and cardboard are pulped in water, de-inked and screened, then pressed into new sheets. Fibres can be reused about 5–7 times, so keep paper dry and clean.',
  glass: 'Glass is crushed into cullet, melted and moulded into new jars and bottles. It can be recycled endlessly without losing quality. Do not mix in mirrors, ceramics or oven glass.',
  metal: 'Metals are shredded, melted and cast into new products. Recycling aluminium uses up to 95% less energy than making it from ore. Rinse cans before you hand them over.',
  ewaste: 'Electronics are dismantled by specialists, and valuable metals such as copper and gold are recovered. Batteries and hazardous parts are handled separately and safely.',
  organic: 'Organic waste is composted or digested into soil conditioner and biogas. Keep it out of dry recyclables so paper and card stay clean.',
};

const SPECIAL = [
  { re: /pizza/, text: 'The clean lid of a pizza box can go with paper, but the greasy bottom cannot – grease spoils paper recycling. Put that part in general waste.' },
  { re: /plastic bag|carrier|cling film|crisp packet|wrapper/, text: 'Soft plastic film and bags jam sorting machines, so do not put them in with recyclables, and do not bag your recyclables in them either. Reuse them or use a store drop-off.' },
  { re: /battery|batteries/, text: 'Never put batteries in general waste – they are a fire risk. Take them to a battery collection point. Small electronics with batteries removed can go in an e-waste pickup.' },
  { re: /light bulb|bulb|lamp/, text: 'Bulbs are not packaging glass. Use a bulb or electrical recycling point rather than the glass bin.' },
  { re: /coffee cup|paper cup|disposable cup/, text: 'Most takeaway cups have a plastic lining, so they are usually not recyclable with paper. A reusable cup is the best fix.' },
  { re: /tissue|paper towel|napkin|kitchen roll/, text: 'Used tissues and paper towels are too short-fibred to recycle. Compost them if they are clean and food-safe, otherwise general waste.' },
  { re: /mirror|ceramic|mug|plate|drinking glass|pyrex/, text: 'Mirrors, ceramics and drinking or oven glass melt at different temperatures from bottle glass and contaminate the batch. Keep them out of the glass recycling.' },
  { re: /paint|chemical|medical|syringe|asbestos|hazard/, text: 'That counts as hazardous waste. Please contact your local authority for safe disposal – I only have guidance for the categories EcoCycle lists.' },
];

const TIPS = [
  'Rinse containers and keep paper dry – clean material is far more likely to be recycled.',
  'Flatten boxes to save space and make pickups easier.',
  'Separate glass, metal, plastic and paper before handing them over.',
  'Bundle cables and small electronics in one bag so they can be collected together.',
  'Choose reusable bottles, cups and bags to cut waste at the source.',
];

const reply = (text, suggestions = []) => ({ reply: text, suggestions: suggestions.slice(0, 4) });
const MAIN = ['How do I request a pickup?', 'What do you collect?', 'How much does it cost?', 'Recycling tips'];

function matchCategory(t, cats) {
  const tw = new Set(words(t));
  const tn = ` ${norm(t)} `;
  let best = null;
  for (const c of cats) {
    let score = 0;
    const nameWords = words(c.name).filter((w) => w.length > 2 && w !== '&');
    if (nameWords.some((w) => tw.has(w))) score += 3;
    for (const ex of c.acceptedExamples || []) {
      const en = norm(ex);
      if (en && tn.includes(` ${en} `)) score += 4;
      else if (words(ex).some((w) => w.length >= 4 && tw.has(w))) score += 2;
    }
    if (score && (!best || score > best.score)) best = { c, score };
  }
  if (best) return best.c;
  for (const { key, re } of MATERIAL_ALIASES) {
    if (re.test(t)) {
      const c = cats.find((x) => MATERIAL_ALIASES.find((m) => m.key === key).re.test(norm(x.name)));
      if (c) return c;
    }
  }
  return null;
}
const materialKey = (t) => MATERIAL_ALIASES.find((m) => m.re.test(t))?.key;

function describeCategory(c) {
  const ex = c.acceptedExamples?.length ? ` Examples: ${c.acceptedExamples.join(', ')}.` : '';
  return `**${c.name}** – ${price(c.pricePerKg)} per kg. ${c.description || ''}${ex}`.replace(/\s+/g, ' ');
}

export async function answer(messages) {
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const t = norm(last);
  const [cats, areas] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    Area.find({ isActive: true }).sort({ name: 1 }).lean().catch(() => []),
  ]);

  if (/^(hi|hello|hey|hiya|salam|assalamu|good (morning|afternoon|evening))\b/.test(t) && t.split(' ').length <= 5)
    return reply('Hello! I\'m Eco 🌱 I can help you sort your waste, check what we collect and what it costs, and walk you through booking a pickup. What would you like to know?', MAIN);
  if (/^(thanks|thank you|thx|great|ok thanks|cheers)\b/.test(t)) return reply('You\'re welcome! Anything else about recycling or booking a pickup?', MAIN);
  if (/^(bye|goodbye|see you)\b/.test(t)) return reply('Goodbye – and thank you for recycling! 🌍');

  const hit = SPECIAL.find((s) => s.re.test(t));
  const cat = matchCategory(t, cats);

  if (/(price|cost|how much|fee|rate|charge|per kg|pricing|expensive|cheap)/.test(t)) {
    if (cat) return reply(`${describeCategory(cat)}\n\nYou pay the price per kg × the weight the operator actually measures at pickup.`, ['How do I request a pickup?', 'What do you collect?']);
    if (!cats.length) return reply('There are no active categories right now, so I cannot quote a price yet.');
    return reply(`Current prices per kg:\n${cats.map((c) => `• ${c.name}: ${price(c.pricePerKg)}`).join('\n')}\n\nThe final fee is the price per kg × the real weight measured at pickup. You can also try the cost estimator on the Services page.`, ['How do I request a pickup?', 'When do I pay?']);
  }

  if (/(service area|which areas|areas do|coverage|do you (serve|cover)|available in|my area|my city|my location)/.test(t))
    return reply(areas.length ? `We currently serve: ${areas.map((a) => a.name).join(', ')}. You choose your area when you book a pickup.` : 'I do not have the list of service areas right now. You can see the available areas in the pickup form.', ['How do I request a pickup?']);

  if (/(cancel)/.test(t)) return reply('You can cancel a request while it is Requested, Approved or Scheduled: open Dashboard → My Requests → the request → Cancel. Once collection has started it can no longer be cancelled.', ['How do I request a pickup?']);

  if (/(pay|payment|card|stripe|checkout|invoice|receipt)/.test(t))
    return reply('You pay after collection. The operator records the real weight and confirms the final fee, your request moves to "Awaiting payment", and you pay online by card in Dashboard → My Requests → Pay now. If a payment fails you can simply retry. You can print or save a receipt from the request page.', ['How much does it cost?', 'How do I request a pickup?']);

  if (/(track|status|my request|my order|where is my|my payment|my history)/.test(t))
    return reply('I cannot see your account, but you can follow every request live in Dashboard → My Requests. Each one shows a progress timeline: Requested → Approved → Scheduled → Collected → Paid → Completed, and you get a notification at each step.', ['How do I request a pickup?']);

  if (/(time slot|slot|what time|when (do|can|will)|opening|working hours|schedule)/.test(t))
    return reply(`When you book, you choose a date and one of these time slots: ${TIME_SLOTS.join(', ')}. The operator confirms the exact schedule after your request is approved.`, ['How do I request a pickup?']);

  if (/(request|book|arrange|order|pickup|pick up|collect me|how does (it|this) work|how do i start|get started|steps|process)/.test(t) && !/(how (is|are|do).*(recycl))/.test(t) && !hit)
    return reply('Here\'s how to book a pickup:\n1. Register or log in.\n2. Dashboard → New pickup request.\n3. Pick your waste categories and an estimated weight for each.\n4. Enter your address, area, date and time slot.\n5. We approve and schedule it; the operator collects and weighs the waste.\n6. You pay the final fee online, then see your recycling summary.', ['What do you collect?', 'How much does it cost?', 'Can I cancel?']);

  if (/(how (is|are|do|does).*(recycl|process|made)|what happens (to|with)|recycling process)/.test(t)) {
    const k = materialKey(t);
    if (k) return reply(PROCESS[k], ['Recycling tips', 'What do you collect?']);
    return reply('Tell me the material and I\'ll explain – for example plastic, paper, glass, metal or e-waste. In short: waste is sorted, cleaned, broken down and turned into raw material for new products.', ['How is plastic recycled?', 'How is glass recycled?', 'How is e-waste recycled?']);
  }

  if (/(tip|reduce|reuse|less waste|sustainab|eco friendly|zero waste|advice)/.test(t))
    return reply(`Quick tips:\n${TIPS.map((x) => `• ${x}`).join('\n')}`, ['What do you collect?', 'How do I request a pickup?']);

  if (hit) return reply(hit.text, ['What do you collect?', 'Recycling tips']);

  if (/(accept|categories|category|what (do|can) you (collect|take)|types of waste|list)/.test(t) && !cat)
    return reply(cats.length ? `We collect:\n${cats.map((c) => `• ${c.name} (${price(c.pricePerKg)}/kg)`).join('\n')}\n\nAsk me about any of them, or tell me an item and I\'ll find the right category.` : 'No categories are active right now.', ['How much does it cost?', 'How do I request a pickup?']);

  if (cat) {
    const mentionedItem = (cat.acceptedExamples || []).find((ex) => words(t).some((w) => w.length >= 4 && words(ex).includes(w)));
    const lead = mentionedItem ? `Yes – "${mentionedItem}" belongs in **${cat.name}**.\n\n` : '';
    return reply(`${lead}${describeCategory(cat)}`, ['How do I request a pickup?', 'Recycling tips']);
  }

  return reply('I can help with: what we collect, prices, how to book a pickup, payments, cancelling, and how different materials are recycled. Try asking about an item like "phone chargers" or "glass jars".', MAIN);
}
