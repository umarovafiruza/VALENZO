/**
 * telegramNotify.js — Sends new order notifications to Admin via Telegram Bot API
 * Fails gracefully (never blocks order creation if token/chat_id is missing or network fails).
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

function getTelegramConfig() {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatIds = (process.env.TELEGRAM_ADMIN_CHAT_ID || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean);

  return {
    configured: Boolean(token && chatIds.length > 0),
    token,
    chatIds
  };
}

function formatOrderMessage(order) {
  const paymentLabel = order.payment_method === 'card_on_delivery'
    ? 'Yetkazilganda karta orqali'
    : 'Yetkazilganda naqd pul';

  const itemsLines = (order.items || []).map((item, idx) =>
    `${idx + 1}. <b>${escapeHtml(item.name_snapshot)}</b> (${escapeHtml(item.size)}, ${escapeHtml(item.color)}) × ${item.qty} — ${formatUzs(item.unit_price * item.qty)}`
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
    `<b>Yetkazib berish:</b> ${order.shipping === 0 ? 'Bepul' : formatUzs(order.shipping)}`,
    `<b>Jami summa:</b> ${formatUzs(order.total)}`
  ].filter(line => line !== '');

  return lines.join('\n');
}

async function sendTelegramText(text) {
  const { configured, token, chatIds } = getTelegramConfig();
  if (!configured) {
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const results = await Promise.all(
    chatIds.map(async (chatId) => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        throw new Error(json.description || `Telegram API error (${res.status})`);
      }
      return true;
    })
  );

  return { sent: results.length > 0 };
}

/**
 * Notify admins about a newly created order (non-blocking)
 * @param {Object} order
 */
async function notifyNewOrder(order) {
  try {
    const message = formatOrderMessage(order);
    return await sendTelegramText(message);
  } catch (err) {
    console.warn('[Telegram Notify] Failed to send order alert:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = {
  getTelegramConfig,
  formatOrderMessage,
  sendTelegramText,
  notifyNewOrder
};
