export type InvoiceOrder = {
  _id: string;
  amount: number;
  currency?: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  shippingAddress?: string;
  phone?: string;
  transactionId?: string;
  listing?: { title?: string; price?: number };
  buyer?: { name?: string; email?: string };
  seller?: { name?: string; businessName?: string; email?: string };
};

function esc(v: unknown): string {
  return String(v ?? '').replace(/[<>&"']/g, (c) => {
    const map: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[c] || c;
  });
}

function fmtAmount(n: number): string {
  return `৳${Number(n || 0).toLocaleString('en-IN')}`;
}

function fmtDateFull(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || '—');
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildInvoiceHtml(order: InvoiceOrder): string {
  const orderId = String(order._id || '—');
  const shortRef = orderId.length > 8 ? orderId.slice(-8).toUpperCase() : orderId;
  const itemTitle = order.listing?.title || 'Marketplace Item';
  const unitPrice = typeof order.listing?.price === 'number' ? order.listing.price : order.amount;
  const sellerName = order.seller?.businessName || order.seller?.name || 'Bechedaw Seller';
  const buyerName = order.buyer?.name || '';
  const buyerEmail = order.buyer?.email || '';
  const paymentStatus = String(order.paymentStatus || 'pending');
  const orderStatus = String(order.orderStatus || 'pending');
  const isPaid = paymentStatus === 'paid';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bechedaw Invoice #${esc(shortRef)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #f5f5f4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 780px;
      margin: 0 auto 16px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      border: 1px solid #d6d3d1;
      background: #ffffff;
      color: #0f172a;
      border-radius: 999px;
      padding: 9px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-primary {
      border-color: #047857;
      background: #047857;
      color: #ffffff;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e7e5e4;
      border-radius: 16px;
      padding: 36px;
      box-shadow: 0 10px 30px -15px rgba(15, 23, 42, 0.14);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 24px;
      border-bottom: 2px solid #e7e5e4;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #047857;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 18px;
    }
    .brand-name {
      font-size: 22px;
      font-weight: 800;
      color: #047857;
      letter-spacing: -0.02em;
    }
    .brand-dot { color: #f59e0b; }
    .brand-sub {
      margin: 4px 0 0;
      font-size: 12px;
      color: #64748b;
    }
    .doc-meta { text-align: right; }
    .doc-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #0f172a;
    }
    .meta-line {
      margin: 4px 0 0;
      font-size: 12px;
      color: #475569;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .badges {
      margin-top: 10px;
      display: inline-flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      background: #f1f5f9;
      color: #334155;
    }
    .badge-paid { background: #d1fae5; color: #065f46; }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-top: 24px;
    }
    .box {
      background: #fafaf9;
      border: 1px solid #e7e5e4;
      border-radius: 12px;
      padding: 16px;
    }
    .box h3 {
      margin: 0 0 8px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
    }
    .box p {
      margin: 3px 0;
      font-size: 13px;
      line-height: 1.5;
      color: #1e293b;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 24px;
    }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      background: #fafaf9;
      border-top: 1px solid #e7e5e4;
      border-bottom: 1px solid #e7e5e4;
      padding: 11px 12px;
    }
    td {
      padding: 14px 12px;
      font-size: 14px;
      border-bottom: 1px solid #f1f5f9;
      color: #0f172a;
    }
    .num { text-align: right; white-space: nowrap; }
    .summary {
      margin-top: 20px;
      display: flex;
      justify-content: flex-end;
    }
    .summary-table {
      width: 100%;
      max-width: 320px;
      border-collapse: collapse;
      margin: 0;
    }
    .summary-table td {
      padding: 7px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
    }
    .summary-total td {
      padding-top: 12px;
      border-bottom: none;
      font-size: 16px;
      font-weight: 800;
      color: #047857;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #e7e5e4;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    @media (max-width: 600px) {
      .sheet { padding: 20px; }
      .header { flex-direction: column; }
      .doc-meta { text-align: left; }
      .grid { grid-template-columns: 1fr; }
    }
    @page { margin: 14mm; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .no-print { display: none !important; }
      .sheet {
        box-shadow: none;
        border: none;
        border-radius: 0;
        padding: 0;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <button type="button" class="btn" onclick="window.close()">Close</button>
    <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <main class="sheet">
    <header class="header">
      <div>
        <div class="brand">
          <span class="brand-mark">B</span>
          <span class="brand-name">Bechedaw<span class="brand-dot">.</span></span>
        </div>
        <p class="brand-sub">Community Buy &amp; Sell Marketplace · Dhaka, Bangladesh</p>
      </div>
      <div class="doc-meta">
        <h1 class="doc-title">INVOICE / RECEIPT</h1>
        <p class="meta-line">Order Ref: <strong class="mono">${esc(orderId)}</strong></p>
        <p class="meta-line">Date: ${esc(fmtDateFull(order.createdAt))}</p>
        <div class="badges">
          <span class="badge ${isPaid ? 'badge-paid' : ''}">Payment: ${esc(paymentStatus)}</span>
          <span class="badge">Order: ${esc(orderStatus)}</span>
        </div>
      </div>
    </header>

    <section class="grid">
      <div class="box">
        <h3>Delivery &amp; Buyer</h3>
        ${buyerName ? `<p><strong>${esc(buyerName)}</strong></p>` : ''}
        ${buyerEmail ? `<p>${esc(buyerEmail)}</p>` : ''}
        <p><strong>Ship to:</strong> ${esc(order.shippingAddress || '—')}</p>
        ${order.phone ? `<p><strong>Phone:</strong> ${esc(order.phone)}</p>` : ''}
      </div>
      <div class="box">
        <h3>Seller &amp; Payment</h3>
        <p><strong>${esc(sellerName)}</strong></p>
        ${order.seller?.email ? `<p>${esc(order.seller.email)}</p>` : ''}
        <p><strong>Method:</strong> Stripe Checkout (BDT)</p>
        ${order.transactionId ? `<p><strong>Transaction:</strong> <span class="mono">${esc(order.transactionId)}</span></p>` : ''}
      </div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${esc(itemTitle)}</strong></td>
          <td class="num">1</td>
          <td class="num">${esc(fmtAmount(unitPrice))}</td>
          <td class="num"><strong>${esc(fmtAmount(order.amount))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary">
      <table class="summary-table">
        <tr>
          <td>Subtotal</td>
          <td class="num">${esc(fmtAmount(order.amount))}</td>
        </tr>
        <tr class="summary-total">
          <td>${isPaid ? 'Total Paid (BDT)' : 'Order Total (BDT)'}</td>
          <td class="num">${esc(fmtAmount(order.amount))}</td>
        </tr>
      </table>
    </div>

    <footer class="footer">
      <span>Generated directly from your Bechedaw order record.</span>
      <span>Order #${esc(shortRef)}</span>
    </footer>
  </main>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;
}

export function openOrderInvoice(order: InvoiceOrder): boolean {
  if (typeof window === 'undefined') return false;
  const html = buildInvoiceHtml(order);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank');
  if (!win) {
    // Fallback download link if pop-ups are blocked
    const a = document.createElement('a');
    a.href = blobUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  return true;
}
