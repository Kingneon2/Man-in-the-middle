require('dotenv').config();
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });
const CHAT_ID = process.env.CHAT_ID;

// in-memory store (swap for a DB later if you scale)
const orders = {};
const stock = {
  whatsapp: [
    { id: 1, number: '+2348012345678', price: 5000, sold: false },
    { id: 2, number: '+2348098765432', price: 5000, sold: false }
  ]
};

// create order
app.post('/api/order', (req, res) => {
  const { type, itemId, buyerName, buyerContact } = req.body;
  const item = stock[type]?.find(i => i.id === itemId);
  if (!item || item.sold) return res.status(400).json({ error: 'unavailable' });

  const orderId = 'ORD' + Date.now();
  orders[orderId] = {
    id: orderId, type, itemId, item, buyerName, buyerContact,
    status: 'pending_payment', createdAt: Date.now()
  };

  bot.sendMessage(CHAT_ID,
    `🛒 *New order*\nID: ${orderId}\nItem: ${type} #${itemId}\nPrice: ₦${item.price}\nBuyer: ${buyerName}\nContact: ${buyerContact}\n\nBuyer must send ₦${item.price} to ${process.env.OPAY_ACCOUNT} (${process.env.OPAY_NAME}).\nApprove with /approve_${orderId} once money lands.`,
    { parse_mode: 'Markdown' });

  res.json({ orderId, amount: item.price, opay: process.env.OPAY_ACCOUNT, opayName: process.env.OPAY_NAME });
});

// check status
app.get('/api/order/:id', (req, res) => {
  const o = orders[req.params.id];
  if (!o) return res.status(404).json({ error: 'not found' });
  res.json({ status: o.status, item: o.status === 'paid' ? o.item : null });
});

// bot command: approve
bot.onText(/\/approve_(.+)/, (msg, match) => {
  if (String(msg.chat.id) !== String(CHAT_ID)) return;
  const id = match[1];
  const o = orders[id];
  if (!o) return bot.sendMessage(CHAT_ID, `No order ${id}`);
  o.status = 'paid';
  o.item.sold = true;
  bot.sendMessage(CHAT_ID, `✅ Approved ${id}. Delivering to buyer.`);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('running on ' + PORT));
