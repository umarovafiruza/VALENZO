/**
 * api/notify-order.js — Vercel Serverless Function
 * Sends new order notifications to Admin via Telegram Bot API.
 * Requires TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID in Vercel Environment Variables.
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatUzs(amount) {
  return `${new Intl.NumberFormat('uz-UZ').format(Number(amount) || 0).replace(/,/g, ' ')} soʻm`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatIds = (process.env.TELEGRAM_ADMIN_CHAT_ID || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean);

  if (!token || chatIds.length === 0) {
    return res.status(200).json({ ok: true, sent: false, reason: 'NOT_CONFIGURED' });
  }

  const order = req.body || {};
  if (!order.number || !order.customer_name || !order.phone || !Array.isArray(order.items)) {
    return res.status(400).json({ ok: false, error: 'Invalid order payload' });
  }

  const paymentLabel = order.payment_method === 'card_on_delivery'
    ? 'Yetkazilganda karta orqali'
    : 'Yetkazilganda naqd pul';

  const itemsLines = order.items.map((item, idx) =>
    `${idx + 1}. <b>${escapeHtml(item.name_snapshot)}</b> (${escapeHtml(item.size)}, ${escapeHtml(item.color)}) × ${Number(item.qty) || 1} — ${formatUzs((Number(item.unit_price) || 0) * (Number(item.qty) || 1))}`
  );

  const lines = [
    `<b>Yangi buyurtma: ${escapeHtml(order.number)}</b>`,
    '',
    `<b>Mijoz:</b> ${escapeHtml(order.customer_name)}`,
    `<b>Telefon:</b> ${escapeHtml(order.phone)}`,
    `<b>Manzil:</b> ${escapeHtml(order.address)}`,
    `<b>Toʻlov:</b> ${paymentLabel}`,
    order.note ? `<b>Izoh:</b> ${escapeHtml(order.note)}` : '',
    '',
    '<b>Tarkib:</b>',
    ...itemsLines,
    '',
    `<b>Yetkazib berish:</b> ${Number(order.shipping) === 0 ? 'Bepul' : formatUzs(order.shipping)}`,
    `<b>Jami summa:</b> ${formatUzs(order.total)}`
  ].filter(line => line !== '');

  const text = lines.join('\n');
  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    await Promise.all(
      chatIds.map(async (chatId) => {
        const tgRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true
          })
        });
        if (!tgRes.ok) {
          throw new Error(`Telegram API ${tgRes.status}`);
        }
      })
    );
    return res.status(200).json({ ok: true, sent: true });
  } catch (err) {
    return res.status(200).json({ ok: true, sent: false, reason: err.message });
  }
};
