(function () {
  'use strict';

  const STORAGE_KEY_V1 = 'zad_food_pos_v1';
  const STORAGE_KEY = 'zad_food_pos_v2';
  const DEMO_PRODUCT_IDS = new Set(['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','p13','p14']);
  const DEMO_CUSTOMER_IDS = new Set(['c1','c2','c3']);
  const DEMO_SUPPLIER_IDS = new Set(['s1','s2']);
  const DEMO_INVOICE_IDS = new Set(['inv1','inv2','inv3','inv4']);
  const DEMO_LEDGER_IDS = new Set(['l1','l2','l3','l4','l5','l6']);
  const DEMO_EXPENSE_IDS = new Set(['e1','e2']);

  const CATEGORIES = ['الكل', 'أرز وسكر ودقيق', 'زيوت وسمن', 'مكرونة وصلصة', 'ألبان وأجبان', 'معلبات وبقوليات', 'مشروبات', 'منظفات ومستلزمات'];
  const UNITS = ['كيس', 'كيلو', 'زجاجة', 'علبة', 'برطمان', 'كرتونة', 'قطعة', 'عبوة'];
  const EXPENSE_CATS = ['بضاعة ومشتريات نثرية', 'إيجار المحل', 'كهرباء ومياه', 'مواصلات ونقل', 'عمالة', 'أكياس وتغليف', 'أخرى'];

  function toDateStr(d) {
    const dt = d ? new Date(d) : new Date();
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  function addDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return toDateStr(d);
  }
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    return Math.round((new Date(dateStr) - new Date(toDateStr())) / 86400000);
  }
  function formatDateAr(dateStr) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T12:00:00');
      return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }
  function formatTimeAr(isoStr) {
    if (!isoStr) return '';
    try {
      return new Date(isoStr).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }
  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  function num(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  function round2(v) {
    return Math.round((num(v) + Number.EPSILON) * 100) / 100;
  }
  function money(v) {
    return `${round2(v).toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ج.م`;
  }
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function normalizeEgyptPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('20')) return digits;
    if (digits.startsWith('0')) return '2' + digits;
    if (digits.length === 10 && digits.startsWith('1')) return '20' + digits;
    return digits;
  }
  function buildWhatsAppUrl(phone, text) {
    const clean = normalizeEgyptPhone(phone);
    const enc = encodeURIComponent(text);
    return clean ? `https://wa.me/${clean}?text=${enc}` : `https://wa.me/?text=${enc}`;
  }

  function createEmptyData() {
    return {
      settings: {
        storeName: 'زاد للمواد الغذائية',
        phone: '',
        address: '',
        footerMsg: 'شكراً لتعاملكم معنا! نسعد بخدمتكم دائماً'
      },
      nextInvoiceNumber: 1,
      nextPurchaseNumber: 1,
      products: [],
      customers: [],
      suppliers: [],
      invoices: [],
      purchaseInvoices: [],
      customerPrices: {}, // { [customerId]: { [productId]: { price, cost } } }
      ledger: [],
      expenses: []
    };
  }

  function normalizeDbShape(obj) {
    const base = createEmptyData();
    if (!obj || typeof obj !== 'object') return base;
    return {
      settings: { ...base.settings, ...(obj.settings || {}) },
      nextInvoiceNumber: num(obj.nextInvoiceNumber) >= 1 ? Math.round(num(obj.nextInvoiceNumber)) : 1,
      nextPurchaseNumber: num(obj.nextPurchaseNumber) >= 1 ? Math.round(num(obj.nextPurchaseNumber)) : 1,
      products: Array.isArray(obj.products) ? obj.products : [],
      customers: Array.isArray(obj.customers) ? obj.customers : [],
      suppliers: Array.isArray(obj.suppliers) ? obj.suppliers : [],
      invoices: Array.isArray(obj.invoices) ? obj.invoices : [],
      purchaseInvoices: Array.isArray(obj.purchaseInvoices) ? obj.purchaseInvoices : [],
      customerPrices: obj.customerPrices && typeof obj.customerPrices === 'object' ? obj.customerPrices : {},
      ledger: Array.isArray(obj.ledger) ? obj.ledger : [],
      expenses: Array.isArray(obj.expenses) ? obj.expenses : []
    };
  }

  function loadState() {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        return normalizeDbShape(JSON.parse(rawV2));
      }
      // Migrate from v1 while removing pre-seeded demo items so only user-added items show
      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const old = JSON.parse(rawV1);
        const migrated = normalizeDbShape({
          settings: old.settings,
          products: (old.products || []).filter(p => !DEMO_PRODUCT_IDS.has(p.id)),
          customers: (old.customers || []).filter(c => !DEMO_CUSTOMER_IDS.has(c.id)),
          suppliers: (old.suppliers || []).filter(s => !DEMO_SUPPLIER_IDS.has(s.id)),
          invoices: (old.invoices || []).filter(i => !DEMO_INVOICE_IDS.has(i.id)),
          purchaseInvoices: [],
          customerPrices: {},
          ledger: (old.ledger || []).filter(l => !DEMO_LEDGER_IDS.has(l.id)),
          expenses: (old.expenses || []).filter(e => !DEMO_EXPENSE_IDS.has(e.id))
        });
        migrated.nextInvoiceNumber = migrated.invoices.length ? Math.max(...migrated.invoices.map(i => num(i.number))) + 1 : 1;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    } catch {}
    return createEmptyData();
  }

  let db = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      showToast('تعذّر الحفظ المحلي: المساحة ممتلئة', 'error');
    }
  }

  const ui = {
    tab: 'pos',
    posMode: 'sale', // 'sale' | 'purchase'
    posSearch: '',
    posCategory: 'الكل',
    cart: [], // { productId, qty, price, cost, isCustomPrice }
    cartDiscount: 0,
    cartPaymentType: 'cash', // cash | partial | credit
    cartPartyId: '', // customerId (sale) or supplierId (purchase)
    cartPaidAmount: '',
    cartNote: '',
    saveCustomerPrices: true,
    updateDefaultPricesOnPurchase: true,
    invSearch: '',
    invFilter: 'all',
    accType: 'customer',
    accSearch: '',
    accFilterDebt: false,
    reportPeriod: 'month',
    reportInvTab: 'sale' // 'sale' | 'purchase'
  };

  const TABS = [
    { id: 'pos', label: 'الفواتير', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 7h13M9 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z"/>' },
    { id: 'inventory', label: 'الأصناف', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>' },
    { id: 'accounts', label: 'المديونية', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>' },
    { id: 'reports', label: 'التقارير', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>' },
    { id: 'settings', label: 'الإعدادات', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>' }
  ];

  function getProductAlerts() {
    const low = [], expiring = [], expired = [];
    for (const p of db.products) {
      if (num(p.stock) <= num(p.minStock)) low.push(p);
      const d = daysUntil(p.expiryDate);
      if (d !== null) {
        if (d < 0) expired.push(p);
        else if (d <= 30) expiring.push(p);
      }
    }
    return { low, expiring, expired, total: new Set([...low, ...expiring, ...expired].map(x => x.id)).size };
  }

  function showToast(msg, type = 'success') {
    const el = document.createElement('div');
    const bCls = type === 'error' ? 'badge-error' : type === 'warning' ? 'badge-warning' : 'badge-success';
    el.className = 'toast';
    el.innerHTML = `<span class="badge ${bCls}">${type === 'error' ? 'تنبيه' : type === 'warning' ? 'انتبه' : 'تم'}</span><span>${esc(msg)}</span>`;
    document.getElementById('toastRoot').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function copyText(text, msg = 'تم النسخ بنجاح') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg));
    } else fallbackCopy(text, msg);
  }
  function fallbackCopy(text, msg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(msg); } catch { showToast('انسخ النص يدوياً', 'warning'); }
    ta.remove();
  }

  function closeModal() { document.getElementById('modalRoot').innerHTML = ''; }
  function openModal(title, html) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" data-close-bg="1">
        <div class="modal-box">
          <div class="modal-head">
            <h2 class="truncate">${esc(title)}</h2>
            <button type="button" data-close-x="1" class="icon-btn" style="width:32px;height:32px;" aria-label="إغلاق">×</button>
          </div>
          <div id="modalBody" class="modal-body">${html}</div>
        </div>
      </div>`;
    root.querySelector('[data-close-x]').addEventListener('click', closeModal);
    root.querySelector('[data-close-bg]').addEventListener('click', (e) => { if (e.target.getAttribute('data-close-bg') === '1') closeModal(); });
    return document.getElementById('modalBody');
  }
  function confirmDialog(title, message, label, onOk, danger = true) {
    const b = openModal(title, `<p style="font-size:13px;color:var(--muted);margin-top:0;">${esc(message)}</p><div class="row" style="justify-content:flex-end;margin-top:16px;"><button id="cCancel" type="button" class="btn btn-secondary">إلغاء</button><button id="cOk" type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(label)}</button></div>`);
    b.querySelector('#cCancel').addEventListener('click', closeModal);
    b.querySelector('#cOk').addEventListener('click', () => { closeModal(); onOk(); });
  }

  function renderChrome() {
    document.getElementById('headerStoreName').textContent = db.settings.storeName || 'زاد للمواد الغذائية';
    const today = toDateStr();
    const todaySales = db.invoices.filter(i => !i.cancelled && i.date === today).reduce((s, i) => s + num(i.total), 0);
    document.getElementById('headerTodaySales').textContent = money(todaySales);

    const alerts = getProductAlerts();
    const badge = document.getElementById('headerAlertCount');
    if (alerts.total > 0) { badge.textContent = alerts.total; badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');

    document.getElementById('desktopNav').innerHTML = TABS.map(t => `<button type="button" data-tab="${t.id}" class="nav-pill ${ui.tab === t.id ? 'active' : ''}"><svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">${t.icon}</svg><span>${t.label}</span></button>`).join('');
    document.getElementById('mobileNav').innerHTML = TABS.map(t => `<button type="button" data-tab="${t.id}" class="mob-tab ${ui.tab === t.id ? 'active' : ''}"><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${ui.tab === t.id ? '2.2' : '1.8'}">${t.icon}</svg><span>${t.label}</span></button>`).join('');
    document.querySelectorAll('[data-tab]').forEach(el => el.addEventListener('click', () => switchTab(el.getAttribute('data-tab'))));
    updateFloatingCartBar();
  }

  function switchTab(id) {
    ui.tab = id;
    document.querySelectorAll('.tab-view').forEach(s => s.classList.add('hidden'));
    document.getElementById('tab-' + id).classList.remove('hidden');
    renderChrome();
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function renderActiveTab() {
    if (ui.tab === 'pos') renderPOS();
    else if (ui.tab === 'inventory') renderInventory();
    else if (ui.tab === 'accounts') renderAccounts();
    else if (ui.tab === 'reports') renderReports();
    else renderSettings();
  }

  // Per-customer price helpers
  function getEffectivePricesForProduct(product, customerId) {
    if (ui.posMode === 'sale' && customerId && db.customerPrices[customerId] && db.customerPrices[customerId][product.id]) {
      const cp = db.customerPrices[customerId][product.id];
      return {
        price: round2(cp.price),
        cost: round2(cp.cost !== undefined ? cp.cost : product.buyPrice),
        isCustomPrice: true
      };
    }
    return {
      price: round2(product.sellPrice),
      cost: round2(product.buyPrice),
      isCustomPrice: false
    };
  }

  function applyCustomerPricesToCart(customerId) {
    for (const row of ui.cart) {
      const p = db.products.find(x => x.id === row.productId);
      if (!p) continue;
      const eff = getEffectivePricesForProduct(p, customerId);
      row.price = eff.price;
      row.cost = eff.cost;
      row.isCustomPrice = eff.isCustomPrice;
    }
  }

  // Cart Calculations (supports BOTH sale & purchase modes with inline buy/sell prices)
  function getCartSummary() {
    const isSale = ui.posMode === 'sale';
    let subtotal = 0, costTotal = 0, sellTotal = 0, itemCount = 0;
    const enriched = [];
    for (const row of ui.cart) {
      const p = db.products.find(x => x.id === row.productId);
      if (!p) continue;
      const qty = num(row.qty);
      const sellPrice = round2(row.price);
      const buyPrice = round2(row.cost);
      const lineSell = round2(sellPrice * qty);
      const lineCost = round2(buyPrice * qty);
      const lineTotal = isSale ? lineSell : lineCost;
      const lineProfit = round2(lineSell - lineCost);
      subtotal += lineTotal;
      costTotal += lineCost;
      sellTotal += lineSell;
      itemCount += qty;
      enriched.push({
        product: p,
        qty,
        price: sellPrice,
        cost: buyPrice,
        lineTotal,
        lineSell,
        lineCost,
        lineProfit,
        isCustomPrice: !!row.isCustomPrice
      });
    }
    const discount = Math.min(Math.max(0, num(ui.cartDiscount)), subtotal);
    const total = round2(subtotal - discount);
    const profit = isSale ? round2(total - costTotal) : round2(sellTotal - total);
    return {
      isSale,
      enriched,
      subtotal: round2(subtotal),
      discount: round2(discount),
      total,
      costTotal: round2(costTotal),
      sellTotal: round2(sellTotal),
      profit,
      itemCount: round2(itemCount)
    };
  }

  function addToCart(pid) {
    const p = db.products.find(x => x.id === pid);
    if (!p) return;
    const isSale = ui.posMode === 'sale';
    if (isSale && num(p.stock) <= 0) return showToast('نفذت الكمية بالمخزون — استخدم فاتورة شراء للتوريد', 'warning');
    const ex = ui.cart.find(x => x.productId === pid);
    const next = ex ? round2(ex.qty + 1) : 1;
    if (isSale && next > num(p.stock)) return showToast(`المتاح بالمخزون فقط ${p.stock} ${p.unit}`, 'warning');
    if (ex) {
      ex.qty = next;
    } else {
      const eff = getEffectivePricesForProduct(p, ui.cartPartyId);
      ui.cart.push({ productId: pid, qty: 1, price: eff.price, cost: eff.cost, isCustomPrice: eff.isCustomPrice });
    }
    updateFloatingCartBar();
    renderPOSGrid();
    renderDesktopCart();
  }

  function updateCartQty(pid, delta) {
    const idx = ui.cart.findIndex(x => x.productId === pid);
    if (idx === -1) return;
    const p = db.products.find(x => x.id === pid);
    const next = round2(ui.cart[idx].qty + delta);
    if (next <= 0) ui.cart.splice(idx, 1);
    else if (ui.posMode === 'sale' && p && next > num(p.stock)) return showToast(`المتاح فقط ${p.stock} ${p.unit}`, 'warning');
    else ui.cart[idx].qty = next;
    updateFloatingCartBar();
    renderPOSGrid();
    renderDesktopCart();
  }

  function clearCart() {
    ui.cart = [];
    ui.cartDiscount = 0;
    ui.cartPaymentType = 'cash';
    ui.cartPartyId = '';
    ui.cartPaidAmount = '';
    ui.cartNote = '';
    updateFloatingCartBar();
    renderPOSGrid();
    renderDesktopCart();
  }

  function switchPosMode(mode) {
    if (ui.posMode === mode) return;
    if (ui.cart.length > 0) {
      ui.cart = [];
      ui.cartDiscount = 0;
      ui.cartPaidAmount = '';
      ui.cartNote = '';
    }
    ui.posMode = mode;
    ui.cartPartyId = '';
    ui.cartPaymentType = 'cash';
    renderPOS();
    updateFloatingCartBar();
  }

  function updateFloatingCartBar() {
    const bar = document.getElementById('floatingCartBar');
    const sum = getCartSummary();
    if (ui.tab === 'pos' && sum.enriched.length > 0) {
      const btn = document.getElementById('openCartDrawerBtn');
      btn.style.background = ui.posMode === 'purchase' ? 'var(--warning)' : 'var(--primary)';
      document.getElementById('floatCartCount').textContent = sum.itemCount;
      document.getElementById('floatCartTotal').textContent = money(sum.total);
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  // Invoice Text Formatting
  function formatInvoiceText(inv, isPurchase = false) {
    const L = [`*${db.settings.storeName}*`];
    if (db.settings.phone) L.push(`هاتف: ${db.settings.phone}`);
    if (db.settings.address) L.push(`العنوان: ${db.settings.address}`);
    L.push('━━━━━━━━━━━━━━');
    L.push(`${isPurchase ? 'فاتورة شراء (توريد)' : 'فاتورة بيع'} رقم: #${isPurchase ? 'P' : ''}${inv.number}`);
    L.push(`التاريخ: ${formatDateAr(inv.date)}`);
    L.push(`${isPurchase ? 'المورد' : 'العميل'}: ${isPurchase ? inv.supplierName : inv.customerName}`);
    L.push(`الدفع: ${inv.paymentType === 'cash' ? 'نقدي (كاش)' : inv.paymentType === 'credit' ? 'آجل' : 'دفع جزئي'}`);
    L.push('━━━━━━━━━━━━━━');
    inv.items.forEach(it => {
      const unitP = isPurchase ? round2(it.cost) : round2(it.price);
      L.push(`• ${it.name}`);
      L.push(`  ${it.qty} ${it.unit} × ${unitP} = ${round2(it.qty * unitP)} ج.م`);
    });
    L.push('━━━━━━━━━━━━━━');
    if (num(inv.discount) > 0) L.push(`المجموع: ${round2(inv.subtotal)} ج.م`, `الخصم: -${round2(inv.discount)} ج.م`);
    L.push(`*الإجمالي: ${round2(inv.total)} ج.م*`, `المدفوع: ${round2(inv.paid)} ج.م`);
    if (num(inv.remaining) > 0) L.push(`*المتبقي (آجل): ${round2(inv.remaining)} ج.م*`);
    if (inv.balanceAfter !== undefined && num(inv.balanceAfter) > 0) {
      L.push(`إجمالي المديونية بعد الفاتورة: ${round2(inv.balanceAfter)} ج.م`);
    }
    if (inv.note) L.push(`ملاحظة: ${inv.note}`);
    L.push('━━━━━━━━━━━━━━', db.settings.footerMsg || 'شكراً لتعاملكم معنا');
    return L.join('\n');
  }

  function formatStatementText(type, p, entries) {
    const L = [`*كشف حساب — ${db.settings.storeName}*`, `${type === 'customer' ? 'العميل' : 'المورد'}: ${p.name}`, `التاريخ: ${formatDateAr(toDateStr())}`, '━━━━━━━━━━━━━━', `*الرصيد الحالي: ${round2(p.balance)} ج.م*`];
    if (entries.length) {
      L.push('━━━━━━━━━━━━━━', 'آخر الحركات:');
      entries.slice(0, 10).forEach(e => L.push(`• ${e.date} | ${e.type === 'payment' ? 'دفعة (-)' : 'حساب (+)'}: ${round2(e.amount)} ج.م`));
    }
    L.push('━━━━━━━━━━━━━━', db.settings.footerMsg || 'شكراً لتعاملكم معنا');
    return L.join('\n');
  }

  function showInvoiceModal(inv, isPurchase = false) {
    const text = formatInvoiceText(inv, isPurchase);
    const phone = isPurchase ? inv.supplierPhone : inv.customerPhone;
    const partyName = isPurchase ? inv.supplierName : inv.customerName;
    const waUrl = buildWhatsAppUrl(phone, text);
    const status = inv.cancelled ? '<span class="badge badge-error">ملغاة</span>' : inv.remaining > 0 ? `<span class="badge badge-warning">متبقي ${money(inv.remaining)}</span>` : '<span class="badge badge-success">مدفوعة</span>';
    const b = openModal(`${isPurchase ? 'إيصال فاتورة شراء #P' : 'إيصال فاتورة بيع #'}${inv.number}`, `
      <div class="stack">
        <div class="card" style="box-shadow:none;background:var(--surface-alt);">
          <div class="row-between" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(db.settings.storeName)}</strong><div class="kpi-sub">${formatDateAr(inv.date)} ${formatTimeAr(inv.createdAt)}</div></div>
            ${status}
          </div>
          <div class="row-between" style="font-size:12px;margin:8px 0;"><span>${isPurchase ? 'المورد' : 'العميل'}</span><strong>${esc(partyName)}</strong></div>
          <div class="divider"></div>
          ${inv.items.map(it => {
            const unitP = isPurchase ? it.cost : it.price;
            return `<div class="row-between" style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--border);">
              <div>
                <strong>${esc(it.name)}</strong>
                <div class="kpi-sub tabular">${it.qty} ${esc(it.unit)} × ${money(unitP)} ${!isPurchase ? `• شراء ${money(it.cost)}` : `• بيع ${money(it.price)}`}</div>
              </div>
              <strong class="tabular">${money(it.qty * unitP)}</strong>
            </div>`;
          }).join('')}
          ${num(inv.discount) > 0 ? `<div class="row-between" style="font-size:12px;color:var(--warning);margin-top:6px;"><span>خصم</span><span class="tabular">-${money(inv.discount)}</span></div>` : ''}
          <div class="row-between" style="margin-top:8px;font-size:16px;"><strong>الإجمالي</strong><strong class="tabular" style="color:${isPurchase ? 'var(--warning)' : 'var(--primary)'};">${money(inv.total)}</strong></div>
          <div class="row-between" style="font-size:12px;color:var(--muted);"><span>المدفوع</span><span class="tabular">${money(inv.paid)}</span></div>
          ${inv.remaining > 0 ? `<div class="row-between" style="font-size:13px;color:var(--error);font-weight:700;"><span>المتبقي آجل</span><span class="tabular">${money(inv.remaining)}</span></div>` : ''}
          ${inv.balanceAfter !== undefined && num(inv.balanceAfter) > 0 ? `<div class="row-between" style="font-size:12px;margin-top:4px;"><span>إجمالي المديونية بعد الفاتورة</span><strong class="tabular">${money(inv.balanceAfter)}</strong></div>` : ''}
          ${!isPurchase ? `<div class="row-between" style="font-size:12px;color:var(--success);margin-top:4px;"><span>ربح الفاتورة</span><strong class="tabular">${money(inv.profit)}</strong></div>` : ''}
        </div>
        <div class="grid-2">
          <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-wa">إرسال واتساب</a>
          <button id="copyInvBtn" type="button" class="btn btn-secondary">نسخ النص</button>
        </div>
        ${!inv.cancelled ? `<button id="cancelInvBtn" type="button" class="btn btn-danger btn-sm">إلغاء الفاتورة وتعديل المخزون والمديونية</button>` : ''}
      </div>
    `);
    b.querySelector('#copyInvBtn').addEventListener('click', () => copyText(text, 'تم نسخ الفاتورة'));
    const cBtn = b.querySelector('#cancelInvBtn');
    if (cBtn) cBtn.addEventListener('click', () => {
      confirmDialog('إلغاء الفاتورة', `إلغاء الفاتورة رقم #${isPurchase ? 'P' : ''}${inv.number} وتعديل المخزون والمديونية؟`, 'إلغاء الفاتورة', () => {
        inv.cancelled = true;
        if (isPurchase) {
          inv.items.forEach(it => { const p = db.products.find(x => x.id === it.productId); if (p) p.stock = round2(Math.max(0, num(p.stock) - num(it.qty))); });
          if (inv.supplierId && inv.remaining > 0) {
            const s = db.suppliers.find(x => x.id === inv.supplierId);
            if (s) {
              s.balance = round2(Math.max(0, num(s.balance) - num(inv.remaining)));
              db.ledger.unshift({ id: uid('l'), partyType: 'supplier', partyId: s.id, date: toDateStr(), type: 'payment', amount: round2(inv.remaining), note: `إلغاء فاتورة شراء #P${inv.number}` });
            }
          }
        } else {
          inv.items.forEach(it => { const p = db.products.find(x => x.id === it.productId); if (p) p.stock = round2(num(p.stock) + num(it.qty)); });
          if (inv.customerId && inv.remaining > 0) {
            const c = db.customers.find(x => x.id === inv.customerId);
            if (c) {
              c.balance = round2(Math.max(0, num(c.balance) - num(inv.remaining)));
              db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: c.id, date: toDateStr(), type: 'payment', amount: round2(inv.remaining), note: `إلغاء فاتورة بيع #${inv.number}` });
            }
          }
        }
        saveState(); renderChrome(); renderActiveTab(); showToast('تم إلغاء الفاتورة');
      });
    });
  }

  function openInvoicesListModal(kind) {
    const isPurchase = kind === 'purchase';
    const arr = isPurchase ? db.purchaseInvoices : db.invoices;
    const body = openModal(isPurchase ? `فواتير الشراء (${arr.length})` : `فواتير البيع (${arr.length})`, `
      <div class="stack">
        <div class="scroll-list" style="max-height:380px;">
          ${arr.length === 0 ? `<div class="empty-state">لا توجد ${isPurchase ? 'فواتير شراء' : 'فواتير بيع'} مسجلة بعد</div>` : arr.map(inv => {
            const party = isPurchase ? inv.supplierName : inv.customerName;
            return `<button type="button" data-open-inv="${esc(inv.id)}" class="cart-item" style="cursor:pointer;text-align:right;width:100%;font-family:inherit;color:var(--text);">
              <div class="grow">
                <strong style="font-size:13px;">#${isPurchase ? 'P' : ''}${inv.number} — ${esc(party)}</strong>
                <div class="kpi-sub">${formatDateAr(inv.date)} • ${inv.items.length} صنف</div>
              </div>
              <div class="row">
                <span class="badge ${inv.cancelled ? 'badge-error' : inv.remaining > 0 ? 'badge-warning' : 'badge-success'}">${inv.cancelled ? 'ملغاة' : inv.remaining > 0 ? `آجل ${round2(inv.remaining)}` : 'كاش'}</span>
                <strong class="tabular">${money(inv.total)}</strong>
              </div>
            </button>`;
          }).join('')}
        </div>
        <button type="button" id="newInvModeBtn" class="btn ${isPurchase ? 'btn-purchase' : 'btn-primary'} btn-block">+ إنشاء ${isPurchase ? 'فاتورة شراء' : 'فاتورة بيع'} جديدة</button>
      </div>
    `);
    body.querySelectorAll('[data-open-inv]').forEach(btn => {
      btn.addEventListener('click', () => {
        const inv = arr.find(x => x.id === btn.getAttribute('data-open-inv'));
        if (inv) showInvoiceModal(inv, isPurchase);
      });
    });
    body.querySelector('#newInvModeBtn').addEventListener('click', () => {
      closeModal();
      ui.posMode = isPurchase ? 'purchase' : 'sale';
      switchTab('pos');
    });
  }

  // ==========================================
  // TAB 1: POS / SALES & PURCHASE INVOICES
  // ==========================================
  function renderPOS() {
    const el = document.getElementById('tab-pos');
    const isSale = ui.posMode === 'sale';

    const activeSales = db.invoices.filter(i => !i.cancelled);
    const totalSales = activeSales.reduce((s, i) => s + num(i.total), 0);
    const activePurchases = db.purchaseInvoices.filter(i => !i.cancelled);
    const totalPurchases = activePurchases.reduce((s, i) => s + num(i.total), 0);
    const totalCustDebt = db.customers.reduce((s, c) => s + num(c.balance), 0);
    const totalSuppDebt = db.suppliers.reduce((s, c) => s + num(c.balance), 0);

    el.innerHTML = `
      <div class="stack">
        <!-- 3 Prominent Boxes: Sales Invoices | Purchase Invoices | Debt -->
        <div class="quick-boxes">
          <button type="button" id="boxSalesInv" class="qbox ${isSale ? 'active-sale' : ''}">
            <div class="qbox-title">
              <span>فواتير البيع</span>
              <span class="badge badge-success tabular">${activeSales.length}</span>
            </div>
            <div class="qbox-val tabular" style="color:var(--primary);">${money(totalSales)}</div>
            <div class="qbox-sub">اضغط لعرض سجل البيع</div>
          </button>

          <button type="button" id="boxPurchaseInv" class="qbox ${!isSale ? 'active-purchase' : ''}">
            <div class="qbox-title">
              <span>فواتير الشراء</span>
              <span class="badge badge-warning tabular">${activePurchases.length}</span>
            </div>
            <div class="qbox-val tabular" style="color:var(--warning);">${money(totalPurchases)}</div>
            <div class="qbox-sub">اضغط لعرض سجل الشراء</div>
          </button>

          <button type="button" id="boxDebt" class="qbox qbox-debt">
            <div class="qbox-title">
              <span>المديونية</span>
              <span class="badge badge-primary">فتح الحسابات</span>
            </div>
            <div class="qbox-debt-split">
              <div class="qbox-debt-cell">
                <small>ليك (العملاء)</small>
                <strong class="tabular" style="color:var(--success);">${money(totalCustDebt)}</strong>
              </div>
              <div class="qbox-debt-cell">
                <small>عليك (الموردين)</small>
                <strong class="tabular" style="color:var(--error);">${money(totalSuppDebt)}</strong>
              </div>
            </div>
          </button>
        </div>

        <!-- Mode Toggle: Create Sale vs Purchase Invoice -->
        <div class="mode-switch">
          <button type="button" data-pos-mode="sale" class="mode-btn ${isSale ? 'sale-active' : ''}">فاتورة بيع (للعميل)</button>
          <button type="button" data-pos-mode="purchase" class="mode-btn ${!isSale ? 'purchase-active' : ''}">فاتورة شراء (توريد)</button>
        </div>

        <div class="pos-layout">
          <div class="stack">
            <div class="row">
              <input id="posSearch" class="input grow" type="search" value="${esc(ui.posSearch)}" placeholder="ابحث في الأصناف المضافة..." />
              <button id="posQuickAdd" type="button" class="btn btn-primary" style="white-space:nowrap;">+ صنف جديد</button>
            </div>
            ${db.products.length > 0 ? `
              <div class="chips">
                ${CATEGORIES.map(c => `<button type="button" data-cat="${esc(c)}" class="chip ${ui.posCategory === c ? 'active' : ''}">${esc(c)}</button>`).join('')}
              </div>
            ` : ''}
            <div id="posGrid" class="pos-grid"></div>
          </div>
          <aside class="cart-aside"><div id="desktopCart" class="card"></div></aside>
        </div>
      </div>
    `;

    el.querySelector('#boxSalesInv').addEventListener('click', () => openInvoicesListModal('sale'));
    el.querySelector('#boxPurchaseInv').addEventListener('click', () => openInvoicesListModal('purchase'));
    el.querySelector('#boxDebt').addEventListener('click', () => switchTab('accounts'));
    el.querySelectorAll('[data-pos-mode]').forEach(b => b.addEventListener('click', () => switchPosMode(b.getAttribute('data-pos-mode'))));
    el.querySelector('#posSearch').addEventListener('input', (e) => { ui.posSearch = e.target.value; renderPOSGrid(); });
    el.querySelector('#posQuickAdd').addEventListener('click', () => openProductModal(null));
    el.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { ui.posCategory = b.getAttribute('data-cat'); renderPOS(); }));

    renderPOSGrid();
    renderDesktopCart();
  }

  function renderPOSGrid() {
    const grid = document.getElementById('posGrid');
    if (!grid) return;

    if (db.products.length === 0) {
      grid.innerHTML = `
        <div class="card empty-state" style="grid-column:1/-1;">
          <strong style="display:block;font-size:15px;color:var(--text);">لا توجد أصناف مضافة حتى الآن</strong>
          <div class="kpi-sub" style="margin-top:6px;">سيظهر هنا فقط الأصناف التي تقوم بإضافتها بنفسك</div>
          <div class="empty-actions">
            <button type="button" id="emptyAddProd" class="btn btn-primary">+ إضافة أول صنف</button>
          </div>
        </div>`;
      const btn = grid.querySelector('#emptyAddProd');
      if (btn) btn.addEventListener('click', () => openProductModal(null));
      return;
    }

    const q = ui.posSearch.trim().toLowerCase();
    const list = db.products.filter(p => (ui.posCategory === 'الكل' || p.category === ui.posCategory) && (!q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)));
    if (!list.length) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد أصناف مطابقة للبحث</div>`;
      return;
    }

    const isSale = ui.posMode === 'sale';
    grid.innerHTML = list.map(p => {
      const c = ui.cart.find(x => x.productId === p.id);
      const eff = getEffectivePricesForProduct(p, ui.cartPartyId);
      const out = isSale && num(p.stock) <= 0;
      const low = num(p.stock) <= num(p.minStock);
      const ed = daysUntil(p.expiryDate);
      return `
        <button type="button" data-add="${esc(p.id)}" class="prod-card ${c ? 'in-cart' : ''} ${out ? 'out' : ''}">
          ${c ? `<span class="prod-qty-badge tabular" style="${!isSale ? 'background:var(--warning);color:#fff;' : ''}">${c.qty}</span>` : ''}
          <div>
            <div class="row-between">
              <span class="prod-cat truncate">${esc(p.category)}</span>
              ${eff.isCustomPrice ? '<span class="custom-tag">سعر خاص</span>' : ''}
            </div>
            <div class="prod-name">${esc(p.name)}</div>
          </div>
          <div class="prod-meta">
            <div class="row-between">
              <span class="prod-price tabular" style="${!isSale ? 'color:var(--warning);' : ''}">${money(isSale ? eff.price : p.buyPrice)}</span>
              <span class="kpi-sub">${isSale ? 'بيع' : 'شراء'} / ${esc(p.unit)}</span>
            </div>
            <div class="row-between wrap">
              <span class="badge ${num(p.stock) <= 0 ? 'badge-error' : low ? 'badge-warning' : 'badge-success'} tabular">${num(p.stock) <= 0 ? 'نفذت' : `متاح: ${p.stock}`}</span>
              ${ed !== null && ed <= 30 ? `<span class="badge ${ed < 0 ? 'badge-error' : 'badge-warning'}">${ed < 0 ? 'منتهي' : `${ed}ي`}</span>` : ''}
            </div>
          </div>
        </button>`;
    }).join('');
    grid.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addToCart(b.getAttribute('data-add'))));
  }

  function buildCartHtml() {
    const sum = getCartSummary();
    const isSale = sum.isSale;
    const partyList = isSale ? db.customers : db.suppliers;
    const selectedParty = partyList.find(x => x.id === ui.cartPartyId) || null;
    const prevDebt = selectedParty ? round2(selectedParty.balance) : 0;

    if (!sum.enriched.length) {
      return `<div class="empty-state">
        <strong>${isSale ? 'فاتورة البيع فارغة' : 'فاتورة الشراء فارغة'}</strong>
        <div class="kpi-sub" style="margin-top:4px;">اضغط على أي صنف لإضافته وتعديل سعر الشراء والبيع</div>
      </div>`;
    }

    const effPaid = ui.cartPaymentType === 'cash' ? sum.total : ui.cartPaymentType === 'credit' ? 0 : Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total);
    const rem = round2(Math.max(0, sum.total - effPaid));
    const afterDebt = round2(prevDebt + rem);

    return `
      <div class="stack">
        <div class="row-between">
          <strong>${isSale ? 'فاتورة بيع جديدة' : 'فاتورة شراء جديدة'} (<span data-sum-count="1" class="tabular">${sum.itemCount}</span>)</strong>
          <button type="button" data-clear="1" class="btn btn-danger btn-sm">تفريغ</button>
        </div>

        <!-- Party (Customer or Supplier) -->
        <div class="row" style="align-items:flex-end;">
          <div class="grow">
            <label class="lbl">${isSale ? 'العميل (أسعار خاصة ومديونية لكل عميل)' : 'المورد'} ${ui.cartPaymentType !== 'cash' ? '*' : '(اختياري)'}</label>
            <select data-party="1" class="select" style="font-size:13px;">
              <option value="">${isSale ? 'عميل نقدي عام' : 'شراء نقدي عام'}</option>
              ${partyList.map(c => `<option value="${esc(c.id)}" ${ui.cartPartyId === c.id ? 'selected' : ''}>${esc(c.name)} ${num(c.balance) > 0 ? `(مديونية ${round2(c.balance)})` : ''}</option>`).join('')}
            </select>
          </div>
          <button type="button" data-quick-party="1" class="btn btn-secondary" style="height:40px;white-space:nowrap;">+ ${isSale ? 'عميل' : 'مورد'}</button>
        </div>

        <!-- Live Customer / Supplier Debt Box -->
        ${selectedParty ? `
          <div class="debt-box ${afterDebt > 0 ? 'has-debt' : ''}">
            <div class="row-between">
              <span style="font-weight:700;">مربع مديونية ${isSale ? 'العميل' : 'المورد'}</span>
              <span class="kpi-sub">${esc(selectedParty.name)}</span>
            </div>
            <div class="row-between"><span>المديونية السابقة</span><strong class="tabular">${money(prevDebt)}</strong></div>
            <div class="row-between"><span>متبقي من الفاتورة</span><strong class="tabular" data-debt-rem="1" style="color:${rem > 0 ? 'var(--error)' : 'var(--success)'};">${money(rem)}</strong></div>
            <div class="row-between" style="border-top:1px solid var(--border);padding-top:4px;">
              <strong>الإجمالي بعد الفاتورة</strong>
              <strong class="tabular" data-debt-after="1" style="color:${afterDebt > 0 ? 'var(--error)' : 'var(--success)'};">${money(afterDebt)}</strong>
            </div>
          </div>
        ` : ''}

        <!-- Editable Cart Items (Qty + Buy Price + Sell Price) -->
        <div class="scroll-list" style="max-height:280px;">
          ${sum.enriched.map(r => `
            <div class="cart-item-rich">
              <div class="row-between">
                <div class="grow">
                  <div class="row" style="gap:5px;">
                    <strong class="truncate" style="font-size:13px;">${esc(r.product.name)}</strong>
                    ${r.isCustomPrice ? '<span class="custom-tag">خاص</span>' : ''}
                  </div>
                  <div class="kpi-sub tabular">إجمالي السطر: <strong data-line-total="${esc(r.product.id)}">${money(r.lineTotal)}</strong> • ربح: <strong data-line-profit="${esc(r.product.id)}" style="color:${r.lineProfit >= 0 ? 'var(--success)' : 'var(--error)'};">${money(r.lineProfit)}</strong></div>
                </div>
                <div class="row" style="gap:4px;">
                  <button type="button" data-m="${esc(r.product.id)}" class="qty-btn">-</button>
                  <input type="number" min="0.01" step="any" inputmode="decimal" class="qty-input tabular" data-qty-id="${esc(r.product.id)}" value="${r.qty}" aria-label="الكمية" />
                  <button type="button" data-p="${esc(r.product.id)}" class="qty-btn plus" style="${!isSale ? 'background:var(--warning);border-color:var(--warning);color:#fff;' : ''}">+</button>
                </div>
              </div>
              <div class="cart-prices">
                <div class="cart-price-field">
                  <label>سعر الشراء (${esc(r.product.unit)})</label>
                  <input type="number" min="0" step="0.25" class="cart-price-input tabular" data-cost-id="${esc(r.product.id)}" value="${r.cost}" />
                </div>
                <div class="cart-price-field">
                  <label>سعر البيع (${esc(r.product.unit)})</label>
                  <input type="number" min="0" step="0.25" class="cart-price-input tabular" data-price-id="${esc(r.product.id)}" value="${r.price}" />
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Save price preference checkbox -->
        ${isSale && selectedParty ? `
          <label class="row" style="font-size:12px;color:var(--muted);cursor:pointer;">
            <input type="checkbox" data-save-cust-price="1" ${ui.saveCustomerPrices ? 'checked' : ''} />
            <span>حفظ سعر الشراء والبيع كسعر خاص للعميل (${esc(selectedParty.name)})</span>
          </label>
        ` : !isSale ? `
          <label class="row" style="font-size:12px;color:var(--muted);cursor:pointer;">
            <input type="checkbox" data-update-def-price="1" ${ui.updateDefaultPricesOnPurchase ? 'checked' : ''} />
            <span>تحديث سعر الشراء والبيع الافتراضي للأصناف</span>
          </label>
        ` : ''}

        <div class="divider"></div>
        <div class="mini-grid">
          ${[['cash', 'نقدي'], ['partial', 'جزئي'], ['credit', 'آجل']].map(([id, lbl]) => `<button type="button" data-pt="${id}" class="btn btn-sm ${ui.cartPaymentType === id ? (isSale ? 'btn-primary' : 'btn-purchase') : 'btn-secondary'}">${lbl}</button>`).join('')}
        </div>
        <div class="grid-2">
          <div><label class="lbl">خصم (ج.م)</label><input data-disc="1" class="input tabular" type="number" min="0" step="0.5" value="${ui.cartDiscount || ''}" placeholder="0" /></div>
          ${ui.cartPaymentType === 'partial'
            ? `<div><label class="lbl">المدفوع الآن</label><input data-paid="1" class="input tabular" type="number" min="0" step="0.5" value="${esc(ui.cartPaidAmount)}" placeholder="0" /></div>`
            : `<div><label class="lbl">${isSale ? 'ربح الفاتورة' : 'الربح المتوقع منها'}</label><div class="badge badge-success tabular" data-sum-profit="1" style="width:100%;height:40px;justify-content:center;font-size:13px;">${money(sum.profit)}</div></div>`}
        </div>
        <input data-note="1" class="input" type="text" value="${esc(ui.cartNote)}" placeholder="ملاحظة (اختياري)" style="font-size:13px;" />
        <div class="mini-box" style="text-align:right;">
          <div class="row-between"><span>الإجمالي</span><strong class="tabular" data-sum-total="1" style="font-size:18px;color:${isSale ? 'var(--primary)' : 'var(--warning)'};">${money(sum.total)}</strong></div>
          ${(rem > 0 || ui.cartPaymentType === 'partial') ? `<div class="row-between" style="color:var(--error);font-size:12px;font-weight:700;margin-top:4px;"><span>متبقي آجل</span><span class="tabular" data-rem-val="1">${money(rem)}</span></div>` : ''}
        </div>
        <div class="stack" style="gap:8px;">
          <button type="button" data-co="save" class="btn ${isSale ? 'btn-primary' : 'btn-purchase'} btn-block">${isSale ? 'حفظ فاتورة البيع' : 'حفظ فاتورة الشراء وإضافة للمخزون'}</button>
          <button type="button" data-co="wa" class="btn btn-wa btn-block">حفظ + إرسال واتساب</button>
        </div>
      </div>`;
  }

  function updateCartTotalsInDom(root) {
    if (!root) return;
    const sum = getCartSummary();
    const isSale = sum.isSale;
    const partyList = isSale ? db.customers : db.suppliers;
    const selectedParty = partyList.find(x => x.id === ui.cartPartyId) || null;
    const prevDebt = selectedParty ? round2(selectedParty.balance) : 0;
    const effPaid = ui.cartPaymentType === 'cash' ? sum.total : ui.cartPaymentType === 'credit' ? 0 : Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total);
    const rem = round2(Math.max(0, sum.total - effPaid));
    const afterDebt = round2(prevDebt + rem);

    sum.enriched.forEach(r => {
      const lt = root.querySelector(`[data-line-total="${r.product.id}"]`);
      if (lt) lt.textContent = money(r.lineTotal);
      const lp = root.querySelector(`[data-line-profit="${r.product.id}"]`);
      if (lp) {
        lp.textContent = money(r.lineProfit);
        lp.style.color = r.lineProfit >= 0 ? 'var(--success)' : 'var(--error)';
      }
    });
    const st = root.querySelector('[data-sum-total]'); if (st) st.textContent = money(sum.total);
    const sc = root.querySelector('[data-sum-count]'); if (sc) sc.textContent = sum.itemCount;
    const sp = root.querySelector('[data-sum-profit]'); if (sp) sp.textContent = money(sum.profit);
    const rv = root.querySelector('[data-rem-val]'); if (rv) rv.textContent = money(rem);
    const dr = root.querySelector('[data-debt-rem]'); if (dr) dr.textContent = money(rem);
    const da = root.querySelector('[data-debt-after]'); if (da) da.textContent = money(afterDebt);
    updateFloatingCartBar();
  }

  function bindCart(root, isModal) {
    if (!root) return;
    const isSale = ui.posMode === 'sale';
    const clr = root.querySelector('[data-clear]');
    if (clr) clr.addEventListener('click', () => { clearCart(); if (isModal) closeModal(); });
    root.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { updateCartQty(b.getAttribute('data-m'), -1); if (isModal) refreshCartModal(); }));
    root.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { updateCartQty(b.getAttribute('data-p'), 1); if (isModal) refreshCartModal(); }));

    root.querySelectorAll('[data-qty-id]').forEach(inp => {
      inp.addEventListener('focus', (e) => { e.target.select(); });
      inp.addEventListener('input', (e) => {
        const pid = e.target.getAttribute('data-qty-id');
        const row = ui.cart.find(x => x.productId === pid);
        if (!row) return;
        const raw = e.target.value.trim();
        if (raw === '') return; // Allow clearing while typing a new number
        let val = round2(raw);
        if (!Number.isFinite(val) || val <= 0) return;
        const p = db.products.find(x => x.id === pid);
        if (isSale && p && val > num(p.stock)) {
          val = num(p.stock);
          e.target.value = val;
          showToast(`المتاح بالمخزون فقط ${p.stock} ${p.unit}`, 'warning');
        }
        row.qty = val;
        updateCartTotalsInDom(root);
        renderPOSGrid();
      });
      inp.addEventListener('change', (e) => {
        const pid = e.target.getAttribute('data-qty-id');
        const row = ui.cart.find(x => x.productId === pid);
        if (!row) return;
        const val = round2(e.target.value);
        if (!Number.isFinite(val) || val <= 0) {
          e.target.value = row.qty;
        } else {
          const p = db.products.find(x => x.id === pid);
          if (isSale && p && val > num(p.stock)) {
            row.qty = num(p.stock);
            e.target.value = row.qty;
          } else {
            row.qty = val;
          }
          updateCartTotalsInDom(root);
          renderPOSGrid();
        }
      });
    });

    root.querySelectorAll('[data-cost-id]').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const pid = e.target.getAttribute('data-cost-id');
        const row = ui.cart.find(x => x.productId === pid);
        if (!row) return;
        row.cost = Math.max(0, round2(e.target.value));
        row.isCustomPrice = true;
        updateCartTotalsInDom(root);
      });
    });

    root.querySelectorAll('[data-price-id]').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const pid = e.target.getAttribute('data-price-id');
        const row = ui.cart.find(x => x.productId === pid);
        if (!row) return;
        row.price = Math.max(0, round2(e.target.value));
        row.isCustomPrice = true;
        updateCartTotalsInDom(root);
      });
    });

    const qp = root.querySelector('[data-quick-party]');
    if (qp) qp.addEventListener('click', () => openPartyModal(isSale ? 'customer' : 'supplier', null, (newId) => {
      ui.cartPartyId = newId;
      if (isSale) applyCustomerPricesToCart(newId);
      renderPOSGrid(); renderDesktopCart(); if (isModal) refreshCartModal();
    }));

    root.querySelectorAll('[data-pt]').forEach(b => b.addEventListener('click', () => {
      ui.cartPaymentType = b.getAttribute('data-pt');
      renderDesktopCart();
      if (isModal) refreshCartModal();
    }));

    const cu = root.querySelector('[data-party]');
    if (cu) cu.addEventListener('change', (e) => {
      ui.cartPartyId = e.target.value;
      if (isSale) applyCustomerPricesToCart(ui.cartPartyId);
      renderPOSGrid();
      renderDesktopCart();
      if (isModal) refreshCartModal();
    });

    const scp = root.querySelector('[data-save-cust-price]');
    if (scp) scp.addEventListener('change', (e) => { ui.saveCustomerPrices = e.target.checked; });
    const udp = root.querySelector('[data-update-def-price]');
    if (udp) udp.addEventListener('change', (e) => { ui.updateDefaultPricesOnPurchase = e.target.checked; });

    const di = root.querySelector('[data-disc]');
    if (di) di.addEventListener('change', (e) => {
      ui.cartDiscount = Math.max(0, num(e.target.value));
      renderDesktopCart();
      if (isModal) refreshCartModal();
    });
    const pa = root.querySelector('[data-paid]');
    if (pa) pa.addEventListener('input', (e) => {
      ui.cartPaidAmount = e.target.value;
      updateCartTotalsInDom(root);
    });
    const nt = root.querySelector('[data-note]');
    if (nt) nt.addEventListener('input', (e) => { ui.cartNote = e.target.value; });
    root.querySelectorAll('[data-co]').forEach(b => b.addEventListener('click', () => checkout(b.getAttribute('data-co') === 'wa', isModal)));
  }

  function renderDesktopCart() { const el = document.getElementById('desktopCart'); if (el) { el.innerHTML = buildCartHtml(); bindCart(el, false); } }
  function refreshCartModal() { const b = document.getElementById('modalBody'); if (!b) return; if (!ui.cart.length) return closeModal(); b.innerHTML = buildCartHtml(); bindCart(b, true); }
  function openCartDrawer() { bindCart(openModal(ui.posMode === 'sale' ? 'فاتورة البيع الحالية' : 'فاتورة الشراء الحالية', buildCartHtml()), true); }

  function checkout(wa, isModal) {
    const sum = getCartSummary();
    const isSale = sum.isSale;
    if (!sum.enriched.length) return showToast('أضف أصنافاً أولاً', 'warning');

    const partyList = isSale ? db.customers : db.suppliers;
    const party = partyList.find(x => x.id === ui.cartPartyId) || null;
    if (ui.cartPaymentType !== 'cash' && !party) {
      return showToast(isSale ? 'اختر العميل لتسجيل المبلغ الآجل' : 'اختر المورد لتسجيل المبلغ الآجل', 'warning');
    }

    const paid = ui.cartPaymentType === 'cash' ? sum.total : ui.cartPaymentType === 'credit' ? 0 : round2(Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total));
    const rem = round2(Math.max(0, sum.total - paid));

    if (isSale) {
      // Sales Invoice
      let balanceAfter = party ? round2(num(party.balance) + rem) : 0;
      const inv = {
        id: uid('inv'),
        number: db.nextInvoiceNumber++,
        date: toDateStr(),
        createdAt: new Date().toISOString(),
        customerId: party ? party.id : '',
        customerName: party ? party.name : 'عميل نقدي',
        customerPhone: party ? party.phone : '',
        paymentType: ui.cartPaymentType,
        items: sum.enriched.map(r => ({
          productId: r.product.id, name: r.product.name, unit: r.product.unit,
          qty: r.qty, price: r.price, cost: r.cost
        })),
        subtotal: sum.subtotal, discount: sum.discount, total: sum.total,
        paid, remaining: rem, profit: sum.profit,
        balanceAfter: party ? balanceAfter : undefined,
        note: ui.cartNote.trim()
      };

      sum.enriched.forEach(r => {
        r.product.stock = round2(Math.max(0, num(r.product.stock) - r.qty));
        // Remember custom buy/sell prices for this specific customer
        if (party && ui.saveCustomerPrices) {
          if (!db.customerPrices[party.id]) db.customerPrices[party.id] = {};
          db.customerPrices[party.id][r.product.id] = { price: r.price, cost: r.cost };
        }
      });

      if (party && rem > 0) {
        party.balance = balanceAfter;
        party.lastDate = inv.date;
        db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: party.id, date: inv.date, type: 'invoice', amount: inv.total, note: `فاتورة بيع #${inv.number}` });
        if (paid > 0) db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: party.id, date: inv.date, type: 'payment', amount: paid, note: `دفعة مقدمة #${inv.number}` });
      }
      db.invoices.unshift(inv);
      saveState(); clearCart(); if (isModal) closeModal(); renderChrome(); renderPOS();
      showToast(`تم حفظ فاتورة بيع #${inv.number}`);
      if (wa) showInvoiceModal(inv, false);
    } else {
      // Purchase Invoice
      let balanceAfter = party ? round2(num(party.balance) + rem) : 0;
      const pinv = {
        id: uid('pinv'),
        number: db.nextPurchaseNumber++,
        date: toDateStr(),
        createdAt: new Date().toISOString(),
        supplierId: party ? party.id : '',
        supplierName: party ? party.name : 'مورد نقدي',
        supplierPhone: party ? party.phone : '',
        paymentType: ui.cartPaymentType,
        items: sum.enriched.map(r => ({
          productId: r.product.id, name: r.product.name, unit: r.product.unit,
          qty: r.qty, price: r.price, cost: r.cost
        })),
        subtotal: sum.subtotal, discount: sum.discount, total: sum.total,
        paid, remaining: rem,
        balanceAfter: party ? balanceAfter : undefined,
        note: ui.cartNote.trim()
      };

      sum.enriched.forEach(r => {
        r.product.stock = round2(num(r.product.stock) + r.qty);
        if (ui.updateDefaultPricesOnPurchase) {
          r.product.buyPrice = r.cost;
          r.product.sellPrice = r.price;
        }
      });

      if (party && rem > 0) {
        party.balance = balanceAfter;
        party.lastDate = pinv.date;
        db.ledger.unshift({ id: uid('l'), partyType: 'supplier', partyId: party.id, date: pinv.date, type: 'invoice', amount: pinv.total, note: `فاتورة شراء #P${pinv.number}` });
        if (paid > 0) db.ledger.unshift({ id: uid('l'), partyType: 'supplier', partyId: party.id, date: pinv.date, type: 'payment', amount: paid, note: `دفعة مقدمة #P${pinv.number}` });
      }
      db.purchaseInvoices.unshift(pinv);
      saveState(); clearCart(); if (isModal) closeModal(); renderChrome(); renderPOS();
      showToast(`تم حفظ فاتورة شراء #P${pinv.number} وإضافة الكميات للمخزون`);
      if (wa) showInvoiceModal(pinv, true);
    }
  }

  // ==========================================
  // TAB 2: INVENTORY (User-added items only)
  // ==========================================
  function renderInventory() {
    const el = document.getElementById('tab-inventory');
    const a = getProductAlerts();
    const val = db.products.reduce((s, p) => s + num(p.buyPrice) * num(p.stock), 0);
    el.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="stat-tile"><div class="lbl">الأصناف المضافة</div><div class="val tabular">${db.products.length}</div></div>
          <div class="stat-tile"><div class="lbl">رأس مال المخزون</div><div class="val tabular" style="color:var(--primary);">${money(val)}</div></div>
          <div class="stat-tile"><div class="lbl">نواقص المخزون</div><div class="val tabular" style="color:${a.low.length ? 'var(--warning)' : 'var(--success)'};">${a.low.length}</div></div>
          <div class="stat-tile"><div class="lbl">صلاحية قريبة/منتهية</div><div class="val tabular" style="color:${a.expiring.length + a.expired.length ? 'var(--error)' : 'var(--success)'};">${a.expiring.length + a.expired.length}</div></div>
        </div>
        <div class="row wrap">
          <input id="invSearch" class="input grow" type="search" value="${esc(ui.invSearch)}" placeholder="ابحث باسم الصنف أو الكود..." />
          <button id="addProdBtn" type="button" class="btn btn-primary">+ إضافة صنف</button>
        </div>
        <div class="chips">
          ${[['all', `الكل (${db.products.length})`], ['low', `نواقص (${a.low.length})`], ['expiring', `قريبة الانتهاء (${a.expiring.length})`], ['expired', `منتهية (${a.expired.length})`]].map(([id, lbl]) => `<button type="button" data-f="${id}" class="chip ${ui.invFilter === id ? 'active' : ''}">${lbl}</button>`).join('')}
        </div>
        <div id="invList" class="cards-2"></div>
      </div>`;
    el.querySelector('#invSearch').addEventListener('input', (e) => { ui.invSearch = e.target.value; renderInvList(); });
    el.querySelector('#addProdBtn').addEventListener('click', () => openProductModal(null));
    el.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { ui.invFilter = b.getAttribute('data-f'); renderInventory(); }));
    renderInvList();
  }
  function renderInvList() {
    const list = document.getElementById('invList'); if (!list) return;
    if (db.products.length === 0) {
      list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">
        <strong style="display:block;color:var(--text);">لم تضف أي أصناف بعد</strong>
        <div class="kpi-sub" style="margin-top:4px;">اضغط «+ إضافة صنف» لإضافة أصنافك فقط</div>
        <div class="empty-actions"><button type="button" id="invEmptyAdd" class="btn btn-primary">+ إضافة أول صنف</button></div>
      </div>`;
      list.querySelector('#invEmptyAdd').addEventListener('click', () => openProductModal(null));
      return;
    }
    const q = ui.invSearch.trim().toLowerCase();
    const items = db.products.filter(p => {
      if (q && !(p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q))) return false;
      const d = daysUntil(p.expiryDate);
      if (ui.invFilter === 'low') return num(p.stock) <= num(p.minStock);
      if (ui.invFilter === 'expiring') return d !== null && d >= 0 && d <= 30;
      if (ui.invFilter === 'expired') return d !== null && d < 0;
      return true;
    });
    if (!items.length) { list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد أصناف مطابقة</div>`; return; }
    list.innerHTML = items.map(p => {
      const m = round2(num(p.sellPrice) - num(p.buyPrice)), d = daysUntil(p.expiryDate);
      const ec = d === null ? '' : d < 0 ? 'badge-error' : d <= 30 ? 'badge-warning' : 'badge-success';
      const elbl = d === null ? 'غير محدد' : d < 0 ? `منتهي منذ ${Math.abs(d)} يوم` : d <= 30 ? `متبقي ${d} يوم` : formatDateAr(p.expiryDate);
      return `
        <div class="card stack" style="gap:10px;">
          <div class="row-between">
            <div class="grow"><strong class="truncate" style="display:block;font-size:14px;">${esc(p.name)}</strong><span class="kpi-sub">${esc(p.category)} • ${esc(p.unit)}</span></div>
            <span class="badge ${num(p.stock) <= 0 ? 'badge-error' : num(p.stock) <= num(p.minStock) ? 'badge-warning' : 'badge-success'} tabular">${p.stock} ${esc(p.unit)}</span>
          </div>
          <div class="mini-grid">
            <div class="mini-box"><small>شراء</small><strong class="tabular">${money(p.buyPrice)}</strong></div>
            <div class="mini-box"><small>بيع</small><strong class="tabular" style="color:var(--primary);">${money(p.sellPrice)}</strong></div>
            <div class="mini-box"><small>الربح</small><strong class="tabular" style="color:var(--success);">${money(m)}</strong></div>
          </div>
          <div class="row-between wrap" style="border-top:1px solid var(--border);padding-top:8px;">
            <span class="badge ${ec}">صلاحية: ${esc(elbl)}</span>
            <div class="row" style="gap:6px;">
              <button type="button" data-rs="${esc(p.id)}" class="btn btn-sm badge-primary">+ توريد</button>
              <button type="button" data-ed="${esc(p.id)}" class="btn btn-sm btn-secondary">تعديل</button>
              <button type="button" data-dl="${esc(p.id)}" class="btn btn-sm btn-danger">حذف</button>
            </div>
          </div>
        </div>`;
    }).join('');
    list.querySelectorAll('[data-rs]').forEach(b => b.addEventListener('click', () => openRestockModal(b.getAttribute('data-rs'))));
    list.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => openProductModal(b.getAttribute('data-ed'))));
    list.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => {
      const p = db.products.find(x => x.id === b.getAttribute('data-dl'));
      if (p) confirmDialog('حذف الصنف', `حذف "${p.name}"؟`, 'حذف', () => { db.products = db.products.filter(x => x.id !== p.id); ui.cart = ui.cart.filter(c => c.productId !== p.id); saveState(); renderChrome(); renderInventory(); showToast('تم الحذف'); });
    }));
  }
  function openProductModal(id) {
    const ex = id ? db.products.find(x => x.id === id) : null;
    const p = ex || { name: '', category: CATEGORIES[1], unit: UNITS[0], buyPrice: '', sellPrice: '', stock: 0, minStock: 5, expiryDate: '', sku: '' };
    const b = openModal(ex ? 'تعديل صنف' : 'إضافة صنف جديد', `
      <form id="pf" class="stack">
        <div><label class="lbl">اسم الصنف *</label><input name="name" class="input" required value="${esc(p.name)}" /></div>
        <div class="grid-2">
          <div><label class="lbl">التصنيف</label><select name="category" class="select">${CATEGORIES.filter(c => c !== 'الكل').map(c => `<option ${p.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
          <div><label class="lbl">الوحدة</label><select name="unit" class="select">${UNITS.map(u => `<option ${p.unit === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
        </div>
        <div class="grid-2">
          <div><label class="lbl">سعر الشراء *</label><input name="buyPrice" class="input tabular" required type="number" step="0.25" min="0" value="${esc(p.buyPrice)}" /></div>
          <div><label class="lbl">سعر البيع *</label><input name="sellPrice" class="input tabular" required type="number" step="0.25" min="0" value="${esc(p.sellPrice)}" /></div>
        </div>
        <div class="grid-2">
          <div><label class="lbl">الكمية *</label><input name="stock" class="input tabular" required type="number" step="0.5" min="0" value="${esc(p.stock)}" /></div>
          <div><label class="lbl">حد التنبيه</label><input name="minStock" class="input tabular" type="number" min="0" value="${esc(p.minStock)}" /></div>
        </div>
        <div class="grid-2">
          <div><label class="lbl">تاريخ الصلاحية</label><input name="expiryDate" class="input" type="date" value="${esc(p.expiryDate || '')}" /></div>
          <div><label class="lbl">كود / باركود</label><input name="sku" class="input tabular" value="${esc(p.sku || '')}" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">${ex ? 'حفظ التعديل' : 'إضافة الصنف'}</button>
      </form>`);
    b.querySelector('#pf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const data = { name: fd.get('name').trim(), category: fd.get('category'), unit: fd.get('unit'), buyPrice: round2(fd.get('buyPrice')), sellPrice: round2(fd.get('sellPrice')), stock: round2(fd.get('stock')), minStock: round2(fd.get('minStock') || 5), expiryDate: fd.get('expiryDate') || '', sku: (fd.get('sku') || '').trim() };
      if (ex) Object.assign(ex, data); else db.products.unshift({ id: uid('p'), ...data });
      saveState(); closeModal(); renderChrome(); renderActiveTab(); showToast(ex ? 'تم التعديل' : 'تمت إضافة الصنف');
    });
  }
  function openRestockModal(id) {
    const p = db.products.find(x => x.id === id); if (!p) return;
    const b = openModal(`توريد — ${p.name}`, `
      <form id="rf" class="stack">
        <div class="mini-box row-between"><span>الرصيد الحالي</span><strong class="tabular">${p.stock} ${esc(p.unit)}</strong></div>
        <div><label class="lbl">الكمية المضافة *</label><input name="qty" class="input tabular" required type="number" step="0.5" min="0.5" /></div>
        <div class="grid-2">
          <div><label class="lbl">سعر الشراء</label><input name="buyPrice" class="input tabular" type="number" step="0.25" value="${p.buyPrice}" /></div>
          <div><label class="lbl">سعر البيع</label><input name="sellPrice" class="input tabular" type="number" step="0.25" value="${p.sellPrice}" /></div>
        </div>
        <div><label class="lbl">الصلاحية الجديدة</label><input name="expiryDate" class="input" type="date" value="${esc(p.expiryDate || '')}" /></div>
        <button type="submit" class="btn btn-primary btn-block">تأكيد التوريد</button>
      </form>`);
    b.querySelector('#rf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      p.stock = round2(num(p.stock) + num(fd.get('qty')));
      if (num(fd.get('buyPrice')) >= 0) p.buyPrice = round2(fd.get('buyPrice'));
      if (num(fd.get('sellPrice')) >= 0) p.sellPrice = round2(fd.get('sellPrice'));
      if (fd.get('expiryDate')) p.expiryDate = fd.get('expiryDate');
      saveState(); closeModal(); renderChrome(); renderInventory(); showToast('تم تحديث المخزون والأسعار');
    });
  }

  // ==========================================
  // TAB 3: ACCOUNTS / DEBT
  // ==========================================
  function renderAccounts() {
    const el = document.getElementById('tab-accounts');
    const tc = db.customers.reduce((s, c) => s + num(c.balance), 0);
    const ts = db.suppliers.reduce((s, c) => s + num(c.balance), 0);
    const isC = ui.accType === 'customer';
    el.innerHTML = `
      <div class="stack">
        <div class="grid-2">
          <button type="button" data-at="customer" class="card" style="text-align:right;cursor:pointer;${isC ? 'border-color:var(--primary);box-shadow:0 0 0 1px var(--primary);' : ''}">
            <div class="kpi-sub">مديونية العملاء (ليك)</div><div class="val tabular" style="color:var(--success);font-size:18px;font-weight:800;">${money(tc)}</div><div class="kpi-sub">${db.customers.length} عميل</div>
          </button>
          <button type="button" data-at="supplier" class="card" style="text-align:right;cursor:pointer;${!isC ? 'border-color:var(--primary);box-shadow:0 0 0 1px var(--primary);' : ''}">
            <div class="kpi-sub">مستحقات الموردين (عليك)</div><div class="val tabular" style="color:var(--error);font-size:18px;font-weight:800;">${money(ts)}</div><div class="kpi-sub">${db.suppliers.length} مورد</div>
          </button>
        </div>
        <div class="row wrap">
          <input id="accSearch" class="input grow" type="search" value="${esc(ui.accSearch)}" placeholder="ابحث بالاسم أو الرقم..." />
          <button id="accDebtBtn" type="button" class="btn ${ui.accFilterDebt ? 'btn-primary' : 'btn-secondary'} btn-sm">عليهم رصيد فقط</button>
          <button id="addPartyBtn" type="button" class="btn btn-primary btn-sm">+ إضافة ${isC ? 'عميل' : 'مورد'}</button>
        </div>
        <div id="accList" class="cards-2"></div>
      </div>`;
    el.querySelectorAll('[data-at]').forEach(b => b.addEventListener('click', () => { ui.accType = b.getAttribute('data-at'); renderAccounts(); }));
    el.querySelector('#accSearch').addEventListener('input', (e) => { ui.accSearch = e.target.value; renderAccList(); });
    el.querySelector('#accDebtBtn').addEventListener('click', () => { ui.accFilterDebt = !ui.accFilterDebt; renderAccounts(); });
    el.querySelector('#addPartyBtn').addEventListener('click', () => openPartyModal(ui.accType, null));
    renderAccList();
  }
  function renderAccList() {
    const list = document.getElementById('accList'); if (!list) return;
    const isC = ui.accType === 'customer', src = isC ? db.customers : db.suppliers, q = ui.accSearch.trim().toLowerCase();
    const items = src.filter(p => (!ui.accFilterDebt || num(p.balance) > 0) && (!q || p.name.toLowerCase().includes(q) || (p.phone || '').includes(q)));
    if (!items.length) {
      list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد حسابات ${isC ? 'عملاء' : 'موردين'} مضافة بعد</div>`;
      return;
    }
    list.innerHTML = items.map(p => {
      const customCount = isC && db.customerPrices[p.id] ? Object.keys(db.customerPrices[p.id]).length : 0;
      return `
      <div class="card stack" style="gap:10px;">
        <div class="row-between">
          <div class="grow">
            <div class="row" style="gap:6px;">
              <strong class="truncate" style="font-size:14px;">${esc(p.name)}</strong>
              ${customCount > 0 ? `<span class="custom-tag">${customCount} سعر خاص</span>` : ''}
            </div>
            <span class="kpi-sub tabular">${esc(p.phone || 'بدون رقم')}</span>
          </div>
          <div style="text-align:left;"><div class="kpi-sub">${isC ? 'ليك' : 'عليك'}</div><strong class="tabular" style="font-size:16px;color:${num(p.balance) > 0 ? (isC ? 'var(--success)' : 'var(--error)') : 'var(--muted)'};">${money(p.balance)}</strong></div>
        </div>
        <div class="row wrap" style="border-top:1px solid var(--border);padding-top:8px;">
          <button type="button" data-pay="${esc(p.id)}" class="btn btn-primary btn-sm grow">${isC ? 'تحصيل' : 'سداد'}</button>
          <button type="button" data-addb="${esc(p.id)}" class="btn btn-secondary btn-sm">${isC ? '+ دين' : '+ توريد'}</button>
          <button type="button" data-st="${esc(p.id)}" class="btn btn-wa btn-sm">كشف واتساب</button>
          <button type="button" data-ep="${esc(p.id)}" class="btn btn-secondary btn-sm">تعديل</button>
        </div>
      </div>`;
    }).join('');
    list.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', () => openTxModal(ui.accType, b.getAttribute('data-pay'), 'payment')));
    list.querySelectorAll('[data-addb]').forEach(b => b.addEventListener('click', () => openTxModal(ui.accType, b.getAttribute('data-addb'), 'invoice')));
    list.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => openStmtModal(ui.accType, b.getAttribute('data-st'))));
    list.querySelectorAll('[data-ep]').forEach(b => b.addEventListener('click', () => openPartyModal(ui.accType, b.getAttribute('data-ep'))));
  }
  function openPartyModal(type, id, onCreated) {
    const arr = type === 'customer' ? db.customers : db.suppliers;
    const ex = id ? arr.find(x => x.id === id) : null;
    const p = ex || { name: '', phone: '', address: '', balance: 0 };
    const lbl = type === 'customer' ? 'عميل' : 'مورد';
    const b = openModal(ex ? `تعديل ${lbl}` : `إضافة ${lbl}`, `
      <form id="ptf" class="stack">
        <div><label class="lbl">الاسم *</label><input name="name" class="input" required value="${esc(p.name)}" /></div>
        <div><label class="lbl">الموبايل (واتساب)</label><input name="phone" class="input tabular" value="${esc(p.phone)}" placeholder="010xxxxxxxx" /></div>
        <div><label class="lbl">العنوان</label><input name="address" class="input" value="${esc(p.address)}" /></div>
        ${!ex ? `<div><label class="lbl">رصيد مديونية افتتاحي (ج.م)</label><input name="balance" class="input tabular" type="number" step="0.5" min="0" value="0" /></div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">حفظ</button>
      </form>`);
    b.querySelector('#ptf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      let newId = null;
      if (ex) { ex.name = fd.get('name').trim(); ex.phone = (fd.get('phone') || '').trim(); ex.address = (fd.get('address') || '').trim(); }
      else {
        const bal = round2(fd.get('balance') || 0);
        newId = uid(type === 'customer' ? 'c' : 's');
        arr.unshift({ id: newId, name: fd.get('name').trim(), phone: (fd.get('phone') || '').trim(), address: (fd.get('address') || '').trim(), balance: bal, lastDate: toDateStr() });
        if (bal > 0) db.ledger.unshift({ id: uid('l'), partyType: type, partyId: newId, date: toDateStr(), type: 'invoice', amount: bal, note: 'رصيد مديونية افتتاحي' });
      }
      saveState(); closeModal(); showToast('تم الحفظ');
      if (onCreated && newId) onCreated(newId); else renderAccounts();
    });
  }
  function openTxModal(type, id, tx) {
    const arr = type === 'customer' ? db.customers : db.suppliers, p = arr.find(x => x.id === id); if (!p) return;
    const isPay = tx === 'payment';
    const b = openModal(`${isPay ? (type === 'customer' ? 'تحصيل من' : 'سداد لـ') : 'إضافة على'} ${p.name}`, `
      <form id="txf" class="stack">
        <div class="mini-box row-between"><span>الرصيد الحالي</span><strong class="tabular">${money(p.balance)}</strong></div>
        <div><label class="lbl">المبلغ (ج.م) *</label><input name="amount" class="input tabular" required type="number" step="0.5" min="0.5" value="${isPay && p.balance > 0 ? p.balance : ''}" /></div>
        <div><label class="lbl">التاريخ</label><input name="date" class="input" type="date" value="${toDateStr()}" /></div>
        <div><label class="lbl">ملاحظة</label><input name="note" class="input" /></div>
        <button type="submit" class="btn btn-primary btn-block">تسجيل</button>
      </form>`);
    b.querySelector('#txf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target), amt = round2(fd.get('amount'));
      p.balance = isPay ? round2(Math.max(0, num(p.balance) - amt)) : round2(num(p.balance) + amt);
      p.lastDate = fd.get('date') || toDateStr();
      db.ledger.unshift({ id: uid('l'), partyType: type, partyId: p.id, date: p.lastDate, type: tx, amount: amt, note: (fd.get('note') || '').trim() || (isPay ? 'دفعة' : 'حساب') });
      saveState(); closeModal(); renderAccounts(); showToast('تم التسجيل');
    });
  }
  function openStmtModal(type, id) {
    const p = (type === 'customer' ? db.customers : db.suppliers).find(x => x.id === id); if (!p) return;
    const entries = db.ledger.filter(l => l.partyType === type && l.partyId === id);
    const text = formatStatementText(type, p, entries);
    const b = openModal(`كشف حساب — ${p.name}`, `
      <div class="stack">
        <div class="mini-box row-between"><span>الرصيد الحالي</span><strong class="tabular" style="font-size:17px;color:var(--primary);">${money(p.balance)}</strong></div>
        <div class="scroll-list" style="max-height:240px;">
          ${entries.length ? entries.map(e => `<div class="cart-item"><div class="grow"><strong style="font-size:12px;">${esc(e.note)}</strong><div class="kpi-sub">${formatDateAr(e.date)}</div></div><span class="badge ${e.type === 'payment' ? 'badge-success' : 'badge-warning'} tabular">${e.type === 'payment' ? '-' : '+'}${money(e.amount)}</span></div>`).join('') : `<div class="empty-state">لا توجد حركات بعد</div>`}
        </div>
        <div class="grid-2">
          <a href="${esc(buildWhatsAppUrl(p.phone, text))}" target="_blank" rel="noopener noreferrer" class="btn btn-wa">إرسال واتساب</a>
          <button id="cpStmt" type="button" class="btn btn-secondary">نسخ الكشف</button>
        </div>
      </div>`);
    b.querySelector('#cpStmt').addEventListener('click', () => copyText(text, 'تم نسخ كشف الحساب'));
  }

  // ==========================================
  // TAB 4: REPORTS (Sales + Purchases + Expenses)
  // ==========================================
  function inPeriod(dateStr, period) {
    if (period === 'all') return true;
    const t = toDateStr();
    if (period === 'today') return dateStr === t;
    const d = new Date(dateStr + 'T12:00:00'), td = new Date(t + 'T12:00:00');
    if (period === 'week') return (td - d) / 86400000 >= 0 && (td - d) / 86400000 < 7;
    return d.getMonth() === td.getMonth() && d.getFullYear() === td.getFullYear();
  }
  function renderReports() {
    const el = document.getElementById('tab-reports');
    const invs = db.invoices.filter(i => !i.cancelled && inPeriod(i.date, ui.reportPeriod));
    const pinvs = db.purchaseInvoices.filter(i => !i.cancelled && inPeriod(i.date, ui.reportPeriod));
    const exps = db.expenses.filter(e => inPeriod(e.date, ui.reportPeriod));

    const sales = invs.reduce((s, i) => s + num(i.total), 0);
    const purchases = pinvs.reduce((s, i) => s + num(i.total), 0);
    const gross = invs.reduce((s, i) => s + num(i.profit), 0);
    const tExp = exps.reduce((s, e) => s + num(e.amount), 0);
    const net = round2(gross - tExp);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(); dt.setDate(dt.getDate() - i);
      const ds = toDateStr(dt), di = db.invoices.filter(x => !x.cancelled && x.date === ds);
      days.push({ lbl: dt.toLocaleDateString('ar-EG', { weekday: 'short' }), sales: round2(di.reduce((s, x) => s + num(x.total), 0)), profit: round2(di.reduce((s, x) => s + num(x.profit), 0)) });
    }
    const maxV = Math.max(100, ...days.map(d => d.sales));
    const pm = {};
    invs.forEach(i => i.items.forEach(it => { if (!pm[it.name]) pm[it.name] = { name: it.name, rev: 0 }; pm[it.name].rev = round2(pm[it.name].rev + it.qty * it.price); }));
    const top = Object.values(pm).sort((a, b) => b.rev - a.rev).slice(0, 5);

    const showingSales = ui.reportInvTab === 'sale';
    const logArr = showingSales ? db.invoices : db.purchaseInvoices;

    el.innerHTML = `
      <div class="stack">
        <div class="row-between wrap">
          <div class="chips">${[['today', 'اليوم'], ['week', '7 أيام'], ['month', 'الشهر'], ['all', 'الكل']].map(([id, l]) => `<button type="button" data-rp="${id}" class="chip ${ui.reportPeriod === id ? 'active' : ''}">${l}</button>`).join('')}</div>
          <button id="addExpBtn" type="button" class="btn btn-primary btn-sm">+ تسجيل مصروف</button>
        </div>
        <div class="grid-4">
          <div class="stat-tile"><div class="lbl">فواتير البيع</div><div class="val tabular" style="color:var(--primary);">${money(sales)}</div><div class="kpi-sub">${invs.length} فاتورة</div></div>
          <div class="stat-tile"><div class="lbl">فواتير الشراء</div><div class="val tabular" style="color:var(--warning);">${money(purchases)}</div><div class="kpi-sub">${pinvs.length} فاتورة</div></div>
          <div class="stat-tile"><div class="lbl">صافي الربح</div><div class="val tabular" style="color:${net >= 0 ? 'var(--success)' : 'var(--error)'};">${money(net)}</div><div class="kpi-sub">مجمل ${money(gross)}</div></div>
          <div class="stat-tile"><div class="lbl">المصاريف</div><div class="val tabular" style="color:var(--error);">${money(tExp)}</div><div class="kpi-sub">${exps.length} مصروف</div></div>
        </div>
        <div class="report-split">
          <div class="card">
            <div class="row-between"><strong>مبيعات وأرباح آخر 7 أيام</strong><span class="kpi-sub">أخضر = ربح</span></div>
            <div class="bar-chart">
              ${days.map(d => `<div class="bar-col"><div class="bar-pair"><div class="bar sales" style="height:${Math.max(d.sales > 0 ? 6 : 2, Math.round(d.sales / maxV * 100))}%"></div><div class="bar profit" style="height:${Math.max(d.profit > 0 ? 4 : 0, Math.round(d.profit / maxV * 100))}%"></div></div><span class="bar-label">${esc(d.lbl)}</span></div>`).join('')}
            </div>
          </div>
          <div class="card stack" style="gap:10px;">
            <strong>الأكثر مبيعاً</strong>
            ${top.length ? top.map((t, i) => `<div><div class="row-between" style="font-size:12px;margin-bottom:4px;"><span class="truncate">${i + 1}. ${esc(t.name)}</span><strong class="tabular">${money(t.rev)}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(8, Math.round(t.rev / top[0].rev * 100))}%"></div></div></div>`).join('') : `<div class="kpi-sub">لا توجد مبيعات في هذه الفترة</div>`}
          </div>
        </div>
        <div class="report-split">
          <div class="card stack">
            <div class="row-between wrap">
              <strong>سجل الفواتير</strong>
              <div class="chips">
                <button type="button" data-ri="sale" class="chip ${showingSales ? 'active' : ''}">البيع (${db.invoices.length})</button>
                <button type="button" data-ri="purchase" class="chip ${!showingSales ? 'active' : ''}">الشراء (${db.purchaseInvoices.length})</button>
              </div>
            </div>
            <div class="scroll-list">
              ${logArr.length ? logArr.map(i => `<button type="button" data-vi="${esc(i.id)}" class="cart-item" style="cursor:pointer;text-align:right;width:100%;font-family:inherit;color:var(--text);"><div class="grow"><strong style="font-size:13px;">#${showingSales ? '' : 'P'}${i.number} — ${esc(showingSales ? i.customerName : i.supplierName)}</strong><div class="kpi-sub">${formatDateAr(i.date)} • ${i.items.length} صنف</div></div><div class="row"><span class="badge ${i.cancelled ? 'badge-error' : i.remaining > 0 ? 'badge-warning' : 'badge-success'}">${i.cancelled ? 'ملغاة' : i.remaining > 0 ? 'آجل' : 'كاش'}</span><strong class="tabular">${money(i.total)}</strong></div></button>`).join('') : `<div class="kpi-sub">لا توجد فواتير مسجلة بعد</div>`}
            </div>
          </div>
          <div class="card stack">
            <strong>المصاريف</strong>
            <div class="scroll-list">
              ${exps.length ? exps.map(e => `<div class="cart-item"><div class="grow"><strong style="font-size:13px;">${esc(e.category)}</strong><div class="kpi-sub">${formatDateAr(e.date)} ${esc(e.note)}</div></div><div class="row"><strong class="tabular" style="color:var(--warning);">${money(e.amount)}</strong><button type="button" data-de="${esc(e.id)}" class="btn btn-danger btn-sm">×</button></div></div>`).join('') : `<div class="kpi-sub">لا توجد مصاريف</div>`}
            </div>
          </div>
        </div>
      </div>`;
    el.querySelectorAll('[data-rp]').forEach(b => b.addEventListener('click', () => { ui.reportPeriod = b.getAttribute('data-rp'); renderReports(); }));
    el.querySelectorAll('[data-ri]').forEach(b => b.addEventListener('click', () => { ui.reportInvTab = b.getAttribute('data-ri'); renderReports(); }));
    el.querySelector('#addExpBtn').addEventListener('click', openExpenseModal);
    el.querySelectorAll('[data-vi]').forEach(b => b.addEventListener('click', () => {
      const inv = logArr.find(x => x.id === b.getAttribute('data-vi'));
      if (inv) showInvoiceModal(inv, !showingSales);
    }));
    el.querySelectorAll('[data-de]').forEach(b => b.addEventListener('click', () => { db.expenses = db.expenses.filter(x => x.id !== b.getAttribute('data-de')); saveState(); renderReports(); showToast('تم الحذف'); }));
  }
  function openExpenseModal() {
    const b = openModal('تسجيل مصروف', `
      <form id="ef" class="stack">
        <div><label class="lbl">النوع</label><select name="category" class="select">${EXPENSE_CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
        <div class="grid-2">
          <div><label class="lbl">المبلغ *</label><input name="amount" class="input tabular" required type="number" step="0.5" min="0.5" /></div>
          <div><label class="lbl">التاريخ</label><input name="date" class="input" type="date" value="${toDateStr()}" /></div>
        </div>
        <div><label class="lbl">ملاحظة</label><input name="note" class="input" /></div>
        <button type="submit" class="btn btn-primary btn-block">حفظ المصروف</button>
      </form>`);
    b.querySelector('#ef').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      db.expenses.unshift({ id: uid('e'), date: fd.get('date') || toDateStr(), category: fd.get('category'), amount: round2(fd.get('amount')), note: (fd.get('note') || '').trim() });
      saveState(); closeModal(); renderReports(); showToast('تم تسجيل المصروف');
    });
  }

  // ==========================================
  // TAB 5: SETTINGS
  // ==========================================
  function renderSettings() {
    const el = document.getElementById('tab-settings'), st = db.settings;
    el.innerHTML = `
      <div class="cards-2">
        <div class="card stack">
          <strong>بيانات المحل (تظهر في فواتير واتساب)</strong>
          <form id="stf" class="stack">
            <div><label class="lbl">اسم المحل</label><input name="storeName" class="input" value="${esc(st.storeName)}" /></div>
            <div><label class="lbl">رقم الموبايل</label><input name="phone" class="input tabular" value="${esc(st.phone)}" /></div>
            <div><label class="lbl">العنوان</label><input name="address" class="input" value="${esc(st.address)}" /></div>
            <div><label class="lbl">رسالة أسفل الفاتورة</label><input name="footerMsg" class="input" value="${esc(st.footerMsg)}" /></div>
            <button type="submit" class="btn btn-primary btn-block">حفظ البيانات</button>
          </form>
        </div>
        <div class="card stack">
          <strong>النسخ الاحتياطي والبيانات (Offline)</strong>
          <div class="badge badge-success" style="padding:10px;line-height:1.5;">بياناتك محفوظة محلياً داخل الموبايل وتعمل بدون إنترنت بالكامل. يظهر فقط ما تضيفه بنفسك.</div>
          <button id="expJson" type="button" class="btn btn-primary btn-block">تصدير نسخة احتياطية (JSON)</button>
          <label class="btn btn-secondary btn-block" style="cursor:pointer;">استيراد نسخة احتياطية<input id="impJson" type="file" accept=".json" class="hidden" /></label>
          <button id="expCsv" type="button" class="btn btn-secondary btn-block">تصدير المبيعات (Excel / CSV)</button>
          <div class="divider"></div>
          <button id="wipeAll" type="button" class="btn btn-danger btn-block">مسح جميع البيانات والبدء من الصفر</button>
        </div>
      </div>`;
    el.querySelector('#stf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      db.settings = { storeName: (fd.get('storeName') || '').trim() || 'زاد للمواد الغذائية', phone: (fd.get('phone') || '').trim(), address: (fd.get('address') || '').trim(), footerMsg: (fd.get('footerMsg') || '').trim() };
      saveState(); renderChrome(); showToast('تم حفظ الإعدادات');
    });
    el.querySelector('#expJson').addEventListener('click', () => { dl(JSON.stringify(db, null, 2), `zad-backup-${toDateStr()}.json`, 'application/json'); showToast('تم التصدير'); });
    el.querySelector('#impJson').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { const p = JSON.parse(String(r.result)); if (!p.products || !p.invoices) throw 0; db = normalizeDbShape(p); saveState(); clearCart(); renderChrome(); renderSettings(); showToast('تم الاستيراد'); } catch { showToast('ملف غير صالح', 'error'); } };
      r.readAsText(f);
    });
    el.querySelector('#expCsv').addEventListener('click', () => {
      const rows = [['النوع', 'رقم الفاتورة', 'التاريخ', 'العميل/المورد', 'الدفع', 'الإجمالي', 'المدفوع', 'المتبقي', 'الربح']];
      db.invoices.forEach(i => rows.push(['بيع', i.number, i.date, `"${String(i.customerName).replace(/"/g, '""')}"`, i.paymentType, round2(i.total), round2(i.paid), round2(i.remaining), round2(i.profit)]));
      db.purchaseInvoices.forEach(i => rows.push(['شراء', 'P' + i.number, i.date, `"${String(i.supplierName).replace(/"/g, '""')}"`, i.paymentType, round2(i.total), round2(i.paid), round2(i.remaining), 0]));
      dl('\uFEFF' + rows.map(r => r.join(',')).join('\n'), `zad-invoices-${toDateStr()}.csv`, 'text/csv;charset=utf-8;');
      showToast('تم تصدير CSV');
    });
    el.querySelector('#wipeAll').addEventListener('click', () => confirmDialog('مسح جميع البيانات', 'مسح كل الأصناف والفواتير والأسعار الخاصة والحسابات للبدء من الصفر؟', 'امسح الكل', () => {
      const settings = { ...db.settings };
      db = createEmptyData();
      db.settings = settings;
      saveState(); clearCart(); renderChrome(); renderSettings(); showToast('تم المسح');
    }));
  }
  function dl(content, name, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  document.getElementById('headerAlertBtn').addEventListener('click', () => {
    const a = getProductAlerts();
    if (!a.total) return openModal('تنبيهات المخزون', '<div class="empty-state" style="color:var(--success);font-weight:700;">ممتاز! لا توجد نواقص أو تنبيهات صلاحية.</div>');
    openModal('تنبيهات المخزون والصلاحية', `
      <div class="stack" style="font-size:13px;">
        ${a.expired.length ? `<div><strong style="color:var(--error);">منتهية الصلاحية (${a.expired.length})</strong>${a.expired.map(p => `<div class="badge badge-error row-between" style="width:100%;margin-top:6px;"><span>${esc(p.name)}</span><span>${formatDateAr(p.expiryDate)}</span></div>`).join('')}</div>` : ''}
        ${a.expiring.length ? `<div><strong style="color:var(--warning);">تنتهي خلال 30 يوم (${a.expiring.length})</strong>${a.expiring.map(p => `<div class="badge badge-warning row-between" style="width:100%;margin-top:6px;"><span>${esc(p.name)}</span><span>متبقي ${daysUntil(p.expiryDate)} يوم</span></div>`).join('')}</div>` : ''}
        ${a.low.length ? `<div><strong>نواقص المخزون (${a.low.length})</strong>${a.low.map(p => `<div class="mini-box row-between" style="margin-top:6px;"><span>${esc(p.name)}</span><strong class="tabular">${p.stock} ${esc(p.unit)}</strong></div>`).join('')}</div>` : ''}
        <button id="goInv" type="button" class="btn btn-primary btn-block">فتح الأصناف</button>
      </div>`).querySelector('#goInv').addEventListener('click', () => { closeModal(); switchTab('inventory'); });
  });
  document.getElementById('openCartDrawerBtn').addEventListener('click', openCartDrawer);

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    });
  }
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('installBanner').classList.remove('hidden');
  });
  document.getElementById('installPwaBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    document.getElementById('installBanner').classList.add('hidden');
  });

  function updateOnline() {
    document.getElementById('offlineLabel').textContent = navigator.onLine ? 'محفوظ محلياً • يعمل بدون إنترنت' : 'وضع الأوفلاين نشط • بياناتك آمنة';
  }
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  updateOnline();

  renderChrome();
  renderPOS();
})();
