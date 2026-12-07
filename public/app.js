let orderId = null;

async function startOrder(itemId) {
  const buyerName = prompt('Your name:');
  const buyerContact = prompt('Your WhatsApp/contact:');
  if (!buyerName) return;

  const r = await fetch('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'whatsapp', itemId, buyerName, buyerContact })
  });
  const d = await r.json();
  if (d.error) return alert('Unavailable');

  orderId = d.orderId;
  document.getElementById('shop').classList.add('hidden');
  document.getElementById('pay').classList.remove('hidden');
  document.getElementById('amt').textContent = d.amount.toLocaleString();
  document.getElementById('acc').textContent = d.opay;
  document.getElementById('accname').textContent = d.opayName;
  document.getElementById('oid').textContent = orderId;
}

async function checkStatus() {
  document.getElementById('anim').classList.remove('hidden');
  await new Promise(r => setTimeout(r, 1500));

  const r = await fetch('/api/order/' + orderId);
  const d = await r.json();

  if (d.status === 'paid') {
    document.getElementById('pay').classList.add('hidden');
    document.getElementById('done').classList.remove('hidden');
    document.getElementById('num').textContent = d.item.number;
  } else {
    document.getElementById('anim').classList.add('hidden');
    alert('Payment not confirmed yet. Seller is checking.');
  }
}
