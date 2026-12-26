(function () {
  'use strict';

  const STORAGE_KEY = 'zad_food_pos_v1';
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

  function createSeedData() {
    return {
      settings: {
        storeName: 'زاد للمواد الغذائية',
        phone: '01000000000',
        address: 'القاهرة — مصر',
        footerMsg: 'شكراً لتعاملكم معنا! نسعد بخدمتكم دائماً'
      },
      nextInvoiceNumber: 1005,
      products: [
        { id: 'p1', name: 'سكر أبيض فاخر 1 كجم', category: 'أرز وسكر ودقيق', unit: 'كيس', buyPrice: 30, sellPrice: 35, stock: 42, minStock: 15, expiryDate: addDays(240), sku: '1001' },
        { id: 'p2', name: 'أرز مصري ممتاز 1 كجم', category: 'أرز وسكر ودقيق', unit: 'كيس', buyPrice: 28, sellPrice: 33, stock: 30, minStock: 10, expiryDate: addDays(180), sku: '1002' },
        { id: 'p3', name: 'زيت خليط للقلي 800 مل', category: 'زيوت وسمن', unit: 'زجاجة', buyPrice: 54, sellPrice: 62, stock: 18, minStock: 8, expiryDate: addDays(210), sku: '2001' },
        { id: 'p4', name: 'سمنة نباتي علبة 700 جم', category: 'زيوت وسمن', unit: 'علبة', buyPrice: 68, sellPrice: 78, stock: 6, minStock: 8, expiryDate: addDays(160), sku: '2002' },
        { id: 'p5', name: 'مكرونة قلم 400 جم', category: 'مكرونة وصلصة', unit: 'كيس', buyPrice: 12, sellPrice: 15, stock: 55, minStock: 20, expiryDate: addDays(300), sku: '3001' },
        { id: 'p6', name: 'صلصة طماطم برطمان 300 جم', category: 'مكرونة وصلصة', unit: 'برطمان', buyPrice: 20, sellPrice: 25, stock: 22, minStock: 10, expiryDate: addDays(95), sku: '3002' },
        { id: 'p7', name: 'دقيق أبيض فاخر 1 كجم', category: 'أرز وسكر ودقيق', unit: 'كيس', buyPrice: 21, sellPrice: 25, stock: 14, minStock: 10, expiryDate: addDays(120), sku: '1003' },
        { id: 'p8', name: 'لبن كامل الدسم 1 لتر', category: 'ألبان وأجبان', unit: 'عبوة', buyPrice: 38, sellPrice: 44, stock: 12, minStock: 6, expiryDate: addDays(12), sku: '4001' },
        { id: 'p9', name: 'جبنة بيضاء 500 جم', category: 'ألبان وأجبان', unit: 'علبة', buyPrice: 36, sellPrice: 42, stock: 5, minStock: 6, expiryDate: addDays(8), sku: '4002' },
        { id: 'p10', name: 'شاي أسود ناعم 250 جم', category: 'مشروبات', unit: 'علبة', buyPrice: 45, sellPrice: 54, stock: 16, minStock: 5, expiryDate: addDays(400), sku: '6001' },
        { id: 'p11', name: 'تونة قطع 185 جم', category: 'معلبات وبقوليات', unit: 'علبة', buyPrice: 48, sellPrice: 58, stock: 20, minStock: 8, expiryDate: addDays(320), sku: '5001' },
        { id: 'p12', name: 'فول مدمس معلب 400 جم', category: 'معلبات وبقوليات', unit: 'علبة', buyPrice: 17, sellPrice: 22, stock: 26, minStock: 10, expiryDate: addDays(250), sku: '5002' },
        { id: 'p13', name: 'عدس أصفر 500 جم', category: 'معلبات وبقوليات', unit: 'كيس', buyPrice: 32, sellPrice: 38, stock: 19, minStock: 6, expiryDate: addDays(150), sku: '5003' },
        { id: 'p14', name: 'مسحوق غسيل أوتوماتيك 1 كجم', category: 'منظفات ومستلزمات', unit: 'كيس', buyPrice: 65, sellPrice: 76, stock: 4, minStock: 6, expiryDate: addDays(500), sku: '7001' }
      ],
      customers: [
        { id: 'c1', name: 'أبو أحمد (سوبر ماركت الهدى)', phone: '01012345678', address: 'شارع النصر', balance: 420, lastDate: addDays(-1) },
        { id: 'c2', name: 'أم محمد', phone: '01123456789', address: 'بجوار المسجد الكبير', balance: 155, lastDate: addDays(-2) },
        { id: 'c3', name: 'مطعم النور للمأكولات', phone: '01234567890', address: 'الميدان الرئيسي', balance: 0, lastDate: addDays(-3) }
      ],
      suppliers: [
        { id: 's1', name: 'شركة البركة لتجارة الجملة', phone: '01098765432', address: 'سوق الجملة - العبور', balance: 1800, lastDate: addDays(-2) },
        { id: 's2', name: 'مخازن النيل للألبان والزيوت', phone: '01287654321', address: 'المنطقة الصناعية', balance: 650, lastDate: addDays(-4) }
      ],
      invoices: [
        {
          id: 'inv1', number: 1001, date: addDays(-3), createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
          customerId: 'c3', customerName: 'مطعم النور للمأكولات', customerPhone: '01234567890', paymentType: 'cash',
          items: [
            { productId: 'p3', name: 'زيت خليط للقلي 800 مل', unit: 'زجاجة', qty: 6, price: 62, cost: 54 },
            { productId: 'p2', name: 'أرز مصري ممتاز 1 كجم', unit: 'كيس', qty: 10, price: 33, cost: 28 }
          ],
          subtotal: 702, discount: 12, total: 690, paid: 690, remaining: 0, profit: 86, note: 'توصيل للمطعم'
        },
        {
          id: 'inv2', number: 1002, date: addDays(-2), createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
          customerId: 'c2', customerName: 'أم محمد', customerPhone: '01123456789', paymentType: 'partial',
          items: [
            { productId: 'p1', name: 'سكر أبيض فاخر 1 كجم', unit: 'كيس', qty: 3, price: 35, cost: 30 },
            { productId: 'p8', name: 'لبن كامل الدسم 1 لتر', unit: 'عبوة', qty: 2, price: 44, cost: 38 },
            { productId: 'p10', name: 'شاي أسود ناعم 250 جم', unit: 'علبة', qty: 2, price: 54, cost: 45 },
            { productId: 'p5', name: 'مكرونة قلم 400 جم', unit: 'كيس', qty: 4, price: 15, cost: 12 }
          ],
          subtotal: 361, discount: 6, total: 355, paid: 200, remaining: 155, profit: 51, note: 'باقي الحساب يوم السبت'
        },
        {
          id: 'inv3', number: 1003, date: addDays(-1), createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
          customerId: 'c1', customerName: 'أبو أحمد (سوبر ماركت الهدى)', customerPhone: '01012345678', paymentType: 'credit',
          items: [
            { productId: 'p4', name: 'سمنة نباتي علبة 700 جم', unit: 'علبة', qty: 3, price: 78, cost: 68 },
            { productId: 'p11', name: 'تونة قطع 185 جم', unit: 'علبة', qty: 2, price: 58, cost: 48 },
            { productId: 'p1', name: 'سكر أبيض فاخر 1 كجم', unit: 'كيس', qty: 2, price: 35, cost: 30 }
          ],
          subtotal: 420, discount: 0, total: 420, paid: 0, remaining: 420, profit: 60, note: 'حساب أسبوعي'
        },
        {
          id: 'inv4', number: 1004, date: toDateStr(), createdAt: new Date().toISOString(),
          customerId: '', customerName: 'عميل نقدي', customerPhone: '', paymentType: 'cash',
          items: [
            { productId: 'p3', name: 'زيت خليط للقلي 800 مل', unit: 'زجاجة', qty: 2, price: 62, cost: 54 },
            { productId: 'p6', name: 'صلصة طماطم برطمان 300 جم', unit: 'برطمان', qty: 3, price: 25, cost: 20 },
            { productId: 'p9', name: 'جبنة بيضاء 500 جم', unit: 'علبة', qty: 2, price: 42, cost: 36 },
            { productId: 'p12', name: 'فول مدمس معلب 400 جم', unit: 'علبة', qty: 4, price: 22, cost: 17 }
          ],
          subtotal: 371, discount: 0, total: 371, paid: 371, remaining: 0, profit: 63, note: ''
        }
      ],
      ledger: [
        { id: 'l1', partyType: 'customer', partyId: 'c1', date: addDays(-1), type: 'invoice', amount: 420, note: 'فاتورة مبيعات آجل #1003' },
        { id: 'l2', partyType: 'customer', partyId: 'c2', date: addDays(-2), type: 'invoice', amount: 355, note: 'فاتورة مبيعات #1002 (دفع جزئي)' },
        { id: 'l3', partyType: 'customer', partyId: 'c2', date: addDays(-2), type: 'payment', amount: 200, note: 'دفعة مقدمة من فاتورة #1002' },
        { id: 'l4', partyType: 'supplier', partyId: 's1', date: addDays(-4), type: 'invoice', amount: 3000, note: 'توريد بضاعة سكر وأرز ومكرونة' },
        { id: 'l5', partyType: 'supplier', partyId: 's1', date: addDays(-2), type: 'payment', amount: 1200, note: 'سداد دفعة نقدية للمورد' },
        { id: 'l6', partyType: 'supplier', partyId: 's2', date: addDays(-4), type: 'invoice', amount: 650, note: 'توريد ألبان وأجبان' }
      ],
      expenses: [
        { id: 'e1', date: addDays(-1), category: 'مواصلات ونقل', amount: 65, note: 'نقل كراتين بضاعة من السوق' },
        { id: 'e2', date: toDateStr(), category: 'أكياس وتغليف', amount: 45, note: 'شنط بلاستيك وأكياس تعبئة' }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.invoices)) return parsed;
      }
    } catch {}
    return createSeedData();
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
    posSearch: '',
    posCategory: 'الكل',
    cart: [],
    cartDiscount: 0,
    cartPaymentType: 'cash',
    cartCustomerId: '',
    cartPaidAmount: '',
    cartNote: '',
    invSearch: '',
    invFilter: 'all',
    accType: 'customer',
    accSearch: '',
    accFilterDebt: false,
    reportPeriod: 'month'
  };

  const TABS = [
    { id: 'pos', label: 'الكاشير', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 7h13M9 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z"/>' },
    { id: 'inventory', label: 'المخزون', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>' },
    { id: 'accounts', label: 'الحسابات', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>' },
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

  // Cart
  function getCartSummary() {
    let subtotal = 0, costTotal = 0, itemCount = 0;
    const enriched = [];
    for (const row of ui.cart) {
      const p = db.products.find(x => x.id === row.productId);
      if (!p) continue;
      const lineTotal = round2(num(p.sellPrice) * num(row.qty));
      const lineCost = round2(num(p.buyPrice) * num(row.qty));
      subtotal += lineTotal; costTotal += lineCost; itemCount += num(row.qty);
      enriched.push({ product: p, qty: num(row.qty), lineTotal, lineCost });
    }
    const discount = Math.min(Math.max(0, num(ui.cartDiscount)), subtotal);
    const total = round2(subtotal - discount);
    return { enriched, subtotal: round2(subtotal), discount: round2(discount), total, profit: round2(total - costTotal), itemCount: round2(itemCount) };
  }
  function addToCart(pid) {
    const p = db.products.find(x => x.id === pid);
    if (!p) return;
    if (num(p.stock) <= 0) return showToast('نفذت الكمية بالمخزون', 'warning');
    const ex = ui.cart.find(x => x.productId === pid);
    const next = ex ? ex.qty + 1 : 1;
    if (next > num(p.stock)) return showToast(`المتاح بالمخزون فقط ${p.stock} ${p.unit}`, 'warning');
    if (ex) ex.qty = next; else ui.cart.push({ productId: pid, qty: 1 });
    updateFloatingCartBar(); renderPOSGrid(); renderDesktopCart();
  }
  function updateCartQty(pid, delta) {
    const idx = ui.cart.findIndex(x => x.productId === pid);
    if (idx === -1) return;
    const p = db.products.find(x => x.id === pid);
    const next = round2(ui.cart[idx].qty + delta);
    if (next <= 0) ui.cart.splice(idx, 1);
    else if (p && next > num(p.stock)) return showToast(`المتاح فقط ${p.stock} ${p.unit}`, 'warning');
    else ui.cart[idx].qty = next;
    updateFloatingCartBar(); renderPOSGrid(); renderDesktopCart();
  }
  function clearCart() {
    ui.cart = []; ui.cartDiscount = 0; ui.cartPaymentType = 'cash'; ui.cartCustomerId = ''; ui.cartPaidAmount = ''; ui.cartNote = '';
    updateFloatingCartBar(); renderPOSGrid(); renderDesktopCart();
  }
  function updateFloatingCartBar() {
    const bar = document.getElementById('floatingCartBar');
    const sum = getCartSummary();
    if (ui.tab === 'pos' && sum.enriched.length > 0) {
      document.getElementById('floatCartCount').textContent = sum.itemCount;
      document.getElementById('floatCartTotal').textContent = money(sum.total);
      bar.classList.remove('hidden');
    } else bar.classList.add('hidden');
  }

  function formatInvoiceText(inv) {
    const L = [`*${db.settings.storeName}*`];
    if (db.settings.phone) L.push(`هاتف: ${db.settings.phone}`);
    if (db.settings.address) L.push(`العنوان: ${db.settings.address}`);
    L.push('━━━━━━━━━━━━━━', `فاتورة رقم: #${inv.number}`, `التاريخ: ${formatDateAr(inv.date)}`, `العميل: ${inv.customerName}`);
    L.push(`الدفع: ${inv.paymentType === 'cash' ? 'نقدي (كاش)' : inv.paymentType === 'credit' ? 'آجل' : 'دفع جزئي'}`, '━━━━━━━━━━━━━━');
    inv.items.forEach(it => L.push(`• ${it.name}`, `  ${it.qty} ${it.unit} × ${round2(it.price)} = ${round2(it.qty * it.price)} ج.م`));
    L.push('━━━━━━━━━━━━━━');
    if (num(inv.discount) > 0) L.push(`المجموع: ${round2(inv.subtotal)} ج.م`, `الخصم: -${round2(inv.discount)} ج.م`);
    L.push(`*الإجمالي: ${round2(inv.total)} ج.م*`, `المدفوع: ${round2(inv.paid)} ج.م`);
    if (num(inv.remaining) > 0) L.push(`*المتبقي (آجل): ${round2(inv.remaining)} ج.م*`);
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

  function showInvoiceModal(inv) {
    const text = formatInvoiceText(inv);
    const waUrl = buildWhatsAppUrl(inv.customerPhone, text);
    const status = inv.cancelled ? '<span class="badge badge-error">ملغاة</span>' : inv.remaining > 0 ? `<span class="badge badge-warning">متبقي ${money(inv.remaining)}</span>` : '<span class="badge badge-success">مدفوعة</span>';
    const b = openModal(`إيصال فاتورة #${inv.number}`, `
      <div class="stack">
        <div class="card" style="box-shadow:none;background:var(--surface-alt);">
          <div class="row-between" style="padding-bottom:8px;border-bottom:1px solid var(--border);">
            <div><strong>${esc(db.settings.storeName)}</strong><div class="kpi-sub">${formatDateAr(inv.date)} ${formatTimeAr(inv.createdAt)}</div></div>
            ${status}
          </div>
          <div class="row-between" style="font-size:12px;margin:8px 0;"><span>العميل</span><strong>${esc(inv.customerName)}</strong></div>
          <div class="divider"></div>
          ${inv.items.map(it => `<div class="row-between" style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--border);"><div><strong>${esc(it.name)}</strong><div class="kpi-sub tabular">${it.qty} ${esc(it.unit)} × ${money(it.price)}</div></div><strong class="tabular">${money(it.qty * it.price)}</strong></div>`).join('')}
          <div class="row-between" style="margin-top:8px;font-size:16px;"><strong>الإجمالي</strong><strong class="tabular" style="color:var(--primary);">${money(inv.total)}</strong></div>
          <div class="row-between" style="font-size:12px;color:var(--muted);"><span>المدفوع</span><span class="tabular">${money(inv.paid)}</span></div>
          ${inv.remaining > 0 ? `<div class="row-between" style="font-size:13px;color:var(--error);font-weight:700;"><span>المتبقي آجل</span><span class="tabular">${money(inv.remaining)}</span></div>` : ''}
        </div>
        <div class="grid-2">
          <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-wa">إرسال واتساب</a>
          <button id="copyInvBtn" type="button" class="btn btn-secondary">نسخ النص</button>
        </div>
        ${!inv.cancelled ? `<button id="cancelInvBtn" type="button" class="btn btn-danger btn-sm">إلغاء الفاتورة وإرجاع المخزون</button>` : ''}
      </div>
    `);
    b.querySelector('#copyInvBtn').addEventListener('click', () => copyText(text, 'تم نسخ الفاتورة'));
    const cBtn = b.querySelector('#cancelInvBtn');
    if (cBtn) cBtn.addEventListener('click', () => {
      confirmDialog('إلغاء الفاتورة', `إلغاء فاتورة #${inv.number} وإرجاع الكميات للمخزون؟`, 'إلغاء الفاتورة', () => {
        inv.cancelled = true;
        inv.items.forEach(it => { const p = db.products.find(x => x.id === it.productId); if (p) p.stock = round2(num(p.stock) + num(it.qty)); });
        if (inv.customerId && inv.remaining > 0) {
          const c = db.customers.find(x => x.id === inv.customerId);
          if (c) {
            c.balance = round2(Math.max(0, num(c.balance) - num(inv.remaining)));
            db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: c.id, date: toDateStr(), type: 'payment', amount: round2(inv.remaining), note: `إلغاء فاتورة #${inv.number}` });
          }
        }
        saveState(); renderChrome(); renderActiveTab(); showToast('تم إلغاء الفاتورة');
      });
    });
  }

  // TAB 1: POS
  function renderPOS() {
    const el = document.getElementById('tab-pos');
    el.innerHTML = `
      <div class="pos-layout">
        <div class="stack">
          <div class="row">
            <input id="posSearch" class="input grow" type="search" value="${esc(ui.posSearch)}" placeholder="ابحث عن منتج (سكر، زيت، أرز...)" />
            <button id="posQuickAdd" type="button" class="btn btn-secondary" style="white-space:nowrap;">+ صنف</button>
          </div>
          <div class="chips">
            ${CATEGORIES.map(c => `<button type="button" data-cat="${esc(c)}" class="chip ${ui.posCategory === c ? 'active' : ''}">${esc(c)}</button>`).join('')}
          </div>
          <div id="posGrid" class="pos-grid"></div>
        </div>
        <aside class="cart-aside"><div id="desktopCart" class="card"></div></aside>
      </div>
    `;
    el.querySelector('#posSearch').addEventListener('input', (e) => { ui.posSearch = e.target.value; renderPOSGrid(); });
    el.querySelector('#posQuickAdd').addEventListener('click', () => openProductModal(null));
    el.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { ui.posCategory = b.getAttribute('data-cat'); renderPOS(); }));
    renderPOSGrid(); renderDesktopCart();
  }
  function renderPOSGrid() {
    const grid = document.getElementById('posGrid');
    if (!grid) return;
    const q = ui.posSearch.trim().toLowerCase();
    const list = db.products.filter(p => (ui.posCategory === 'الكل' || p.category === ui.posCategory) && (!q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)));
    if (!list.length) { grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد أصناف مطابقة</div>`; return; }
    grid.innerHTML = list.map(p => {
      const c = ui.cart.find(x => x.productId === p.id);
      const out = num(p.stock) <= 0, low = !out && num(p.stock) <= num(p.minStock), ed = daysUntil(p.expiryDate);
      return `
        <button type="button" data-add="${esc(p.id)}" class="prod-card ${c ? 'in-cart' : ''} ${out ? 'out' : ''}">
          ${c ? `<span class="prod-qty-badge tabular">${c.qty}</span>` : ''}
          <div>
            <div class="prod-cat truncate">${esc(p.category)}</div>
            <div class="prod-name">${esc(p.name)}</div>
          </div>
          <div class="prod-meta">
            <div class="row-between"><span class="prod-price tabular">${money(p.sellPrice)}</span><span class="kpi-sub">/ ${esc(p.unit)}</span></div>
            <div class="row-between wrap">
              <span class="badge ${out ? 'badge-error' : low ? 'badge-warning' : 'badge-success'} tabular">${out ? 'نفذت' : `متاح: ${p.stock}`}</span>
              ${ed !== null && ed <= 30 ? `<span class="badge ${ed < 0 ? 'badge-error' : 'badge-warning'}">${ed < 0 ? 'منتهي' : `${ed}ي`}</span>` : ''}
            </div>
          </div>
        </button>`;
    }).join('');
    grid.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addToCart(b.getAttribute('data-add'))));
  }
  function buildCartHtml() {
    const sum = getCartSummary();
    if (!sum.enriched.length) return `<div class="empty-state"><strong>السلة فارغة</strong><div class="kpi-sub" style="margin-top:4px;">اضغط على أي صنف لإضافته للفاتورة</div></div>`;
    const effPaid = ui.cartPaymentType === 'cash' ? sum.total : ui.cartPaymentType === 'credit' ? 0 : Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total);
    const rem = round2(Math.max(0, sum.total - effPaid));
    return `
      <div class="stack">
        <div class="row-between"><strong>الفاتورة الحالية (${sum.itemCount})</strong><button type="button" data-clear="1" class="btn btn-danger btn-sm">تفريغ</button></div>
        <div class="scroll-list" style="max-height:240px;">
          ${sum.enriched.map(r => `
            <div class="cart-item">
              <div class="grow">
                <div class="truncate" style="font-size:13px;font-weight:700;">${esc(r.product.name)}</div>
                <div class="kpi-sub tabular">${money(r.product.sellPrice)} × ${r.qty} = <strong>${money(r.lineTotal)}</strong></div>
              </div>
              <div class="row" style="gap:4px;">
                <button type="button" data-m="${esc(r.product.id)}" class="qty-btn">-</button>
                <strong class="tabular" style="min-width:22px;text-align:center;font-size:13px;">${r.qty}</strong>
                <button type="button" data-p="${esc(r.product.id)}" class="qty-btn plus">+</button>
              </div>
            </div>`).join('')}
        </div>
        <div class="divider"></div>
        <div class="mini-grid">
          ${[['cash', 'نقدي'], ['partial', 'جزئي'], ['credit', 'آجل']].map(([id, lbl]) => `<button type="button" data-pt="${id}" class="btn btn-sm ${ui.cartPaymentType === id ? 'btn-primary' : 'btn-secondary'}">${lbl}</button>`).join('')}
        </div>
        <div>
          <label class="lbl">العميل ${ui.cartPaymentType !== 'cash' ? '*' : '(اختياري)'}</label>
          <select data-cust="1" class="select" style="font-size:13px;">
            <option value="">عميل نقدي عام</option>
            ${db.customers.map(c => `<option value="${esc(c.id)}" ${ui.cartCustomerId === c.id ? 'selected' : ''}>${esc(c.name)} ${num(c.balance) > 0 ? `(عليه ${round2(c.balance)})` : ''}</option>`).join('')}
          </select>
        </div>
        <div class="grid-2">
          <div><label class="lbl">خصم (ج.م)</label><input data-disc="1" class="input tabular" type="number" min="0" step="0.5" value="${ui.cartDiscount || ''}" placeholder="0" /></div>
          ${ui.cartPaymentType === 'partial' ? `<div><label class="lbl">المدفوع الآن</label><input data-paid="1" class="input tabular" type="number" min="0" step="0.5" value="${esc(ui.cartPaidAmount)}" placeholder="0" /></div>` : `<div><label class="lbl">الربح المتوقع</label><div class="badge badge-success tabular" style="width:100%;height:40px;justify-content:center;font-size:13px;">${money(sum.profit)}</div></div>`}
        </div>
        <input data-note="1" class="input" type="text" value="${esc(ui.cartNote)}" placeholder="ملاحظة (اختياري)" style="font-size:13px;" />
        <div class="mini-box" style="text-align:right;">
          <div class="row-between"><span>الإجمالي</span><strong class="tabular" style="font-size:18px;color:var(--primary);">${money(sum.total)}</strong></div>
          ${(rem > 0 || ui.cartPaymentType === 'partial') ? `<div class="row-between" style="color:var(--error);font-size:12px;font-weight:700;margin-top:4px;"><span>متبقي آجل</span><span class="tabular" data-rem-val="1">${money(rem)}</span></div>` : ''}
        </div>
        <div class="stack" style="gap:8px;">
          <button type="button" data-co="save" class="btn btn-primary btn-block">حفظ الفاتورة</button>
          <button type="button" data-co="wa" class="btn btn-wa btn-block">حفظ + إرسال واتساب</button>
        </div>
      </div>`;
  }
  function bindCart(root, isModal) {
    if (!root) return;
    const clr = root.querySelector('[data-clear]'); if (clr) clr.addEventListener('click', () => { clearCart(); if (isModal) closeModal(); });
    root.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { updateCartQty(b.getAttribute('data-m'), -1); if (isModal) refreshCartModal(); }));
    root.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { updateCartQty(b.getAttribute('data-p'), 1); if (isModal) refreshCartModal(); }));
    root.querySelectorAll('[data-pt]').forEach(b => b.addEventListener('click', () => { ui.cartPaymentType = b.getAttribute('data-pt'); renderDesktopCart(); if (isModal) refreshCartModal(); }));
    const cu = root.querySelector('[data-cust]'); if (cu) cu.addEventListener('change', (e) => { ui.cartCustomerId = e.target.value; });
    const di = root.querySelector('[data-disc]'); if (di) di.addEventListener('change', (e) => { ui.cartDiscount = Math.max(0, num(e.target.value)); renderDesktopCart(); if (isModal) refreshCartModal(); });
    const pa = root.querySelector('[data-paid]'); if (pa) pa.addEventListener('input', (e) => {
      ui.cartPaidAmount = e.target.value;
      const sum = getCartSummary();
      const rem = round2(Math.max(0, sum.total - Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total)));
      const rv = root.querySelector('[data-rem-val]'); if (rv) rv.textContent = money(rem);
    });
    const nt = root.querySelector('[data-note]'); if (nt) nt.addEventListener('input', (e) => { ui.cartNote = e.target.value; });
    root.querySelectorAll('[data-co]').forEach(b => b.addEventListener('click', () => checkout(b.getAttribute('data-co') === 'wa', isModal)));
  }
  function renderDesktopCart() { const el = document.getElementById('desktopCart'); if (el) { el.innerHTML = buildCartHtml(); bindCart(el, false); } }
  function refreshCartModal() { const b = document.getElementById('modalBody'); if (!b) return; if (!ui.cart.length) return closeModal(); b.innerHTML = buildCartHtml(); bindCart(b, true); }
  function openCartDrawer() { bindCart(openModal('الفاتورة الحالية', buildCartHtml()), true); }
  function checkout(wa, isModal) {
    const sum = getCartSummary();
    if (!sum.enriched.length) return showToast('أضف أصنافاً أولاً', 'warning');
    const cust = db.customers.find(c => c.id === ui.cartCustomerId);
    if (ui.cartPaymentType !== 'cash' && !cust) return showToast('اختر العميل لتسجيل المبلغ الآجل', 'warning');
    const paid = ui.cartPaymentType === 'cash' ? sum.total : ui.cartPaymentType === 'credit' ? 0 : round2(Math.min(Math.max(0, num(ui.cartPaidAmount)), sum.total));
    const rem = round2(Math.max(0, sum.total - paid));
    const inv = {
      id: uid('inv'), number: db.nextInvoiceNumber++, date: toDateStr(), createdAt: new Date().toISOString(),
      customerId: cust ? cust.id : '', customerName: cust ? cust.name : 'عميل نقدي', customerPhone: cust ? cust.phone : '',
      paymentType: ui.cartPaymentType,
      items: sum.enriched.map(r => ({ productId: r.product.id, name: r.product.name, unit: r.product.unit, qty: r.qty, price: num(r.product.sellPrice), cost: num(r.product.buyPrice) })),
      subtotal: sum.subtotal, discount: sum.discount, total: sum.total, paid, remaining: rem, profit: sum.profit, note: ui.cartNote.trim()
    };
    sum.enriched.forEach(r => { r.product.stock = round2(Math.max(0, num(r.product.stock) - r.qty)); });
    if (cust && rem > 0) {
      cust.balance = round2(num(cust.balance) + rem); cust.lastDate = inv.date;
      db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: cust.id, date: inv.date, type: 'invoice', amount: inv.total, note: `فاتورة #${inv.number}` });
      if (paid > 0) db.ledger.unshift({ id: uid('l'), partyType: 'customer', partyId: cust.id, date: inv.date, type: 'payment', amount: paid, note: `دفعة مقدمة #${inv.number}` });
    }
    db.invoices.unshift(inv); saveState(); clearCart(); if (isModal) closeModal(); renderChrome(); showToast(`تم حفظ فاتورة #${inv.number}`);
    if (wa) showInvoiceModal(inv);
  }

  // TAB 2: INVENTORY
  function renderInventory() {
    const el = document.getElementById('tab-inventory');
    const a = getProductAlerts();
    const val = db.products.reduce((s, p) => s + num(p.buyPrice) * num(p.stock), 0);
    el.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="stat-tile"><div class="lbl">إجمالي الأصناف</div><div class="val tabular">${db.products.length}</div></div>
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
    const q = ui.invSearch.trim().toLowerCase();
    const items = db.products.filter(p => {
      if (q && !(p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q))) return false;
      const d = daysUntil(p.expiryDate);
      if (ui.invFilter === 'low') return num(p.stock) <= num(p.minStock);
      if (ui.invFilter === 'expiring') return d !== null && d >= 0 && d <= 30;
      if (ui.invFilter === 'expired') return d !== null && d < 0;
      return true;
    });
    if (!items.length) { list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد أصناف هنا</div>`; return; }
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
    const p = ex || { name: '', category: CATEGORIES[1], unit: UNITS[0], buyPrice: '', sellPrice: '', stock: '', minStock: 5, expiryDate: '', sku: '' };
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
      saveState(); closeModal(); renderChrome(); renderActiveTab(); showToast(ex ? 'تم التعديل' : 'تمت الإضافة');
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
          <div><label class="lbl">الصلاحية الجديدة</label><input name="expiryDate" class="input" type="date" value="${esc(p.expiryDate || '')}" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">تأكيد التوريد</button>
      </form>`);
    b.querySelector('#rf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      p.stock = round2(num(p.stock) + num(fd.get('qty')));
      if (num(fd.get('buyPrice')) > 0) p.buyPrice = round2(fd.get('buyPrice'));
      if (fd.get('expiryDate')) p.expiryDate = fd.get('expiryDate');
      saveState(); closeModal(); renderChrome(); renderInventory(); showToast('تم تحديث المخزون');
    });
  }

  // TAB 3: ACCOUNTS
  function renderAccounts() {
    const el = document.getElementById('tab-accounts');
    const tc = db.customers.reduce((s, c) => s + num(c.balance), 0);
    const ts = db.suppliers.reduce((s, c) => s + num(c.balance), 0);
    const isC = ui.accType === 'customer';
    el.innerHTML = `
      <div class="stack">
        <div class="grid-2">
          <button type="button" data-at="customer" class="card" style="text-align:right;cursor:pointer;${isC ? 'border-color:var(--primary);box-shadow:0 0 0 1px var(--primary);' : ''}">
            <div class="kpi-sub">ديون العملاء (ليك)</div><div class="val tabular" style="color:var(--success);font-size:18px;font-weight:800;">${money(tc)}</div><div class="kpi-sub">${db.customers.length} عميل</div>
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
    if (!items.length) { list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">لا توجد حسابات مطابقة</div>`; return; }
    list.innerHTML = items.map(p => `
      <div class="card stack" style="gap:10px;">
        <div class="row-between">
          <div class="grow"><strong class="truncate" style="display:block;font-size:14px;">${esc(p.name)}</strong><span class="kpi-sub tabular">${esc(p.phone || 'بدون رقم')}</span></div>
          <div style="text-align:left;"><div class="kpi-sub">${isC ? 'ليك' : 'عليك'}</div><strong class="tabular" style="font-size:16px;color:${num(p.balance) > 0 ? (isC ? 'var(--success)' : 'var(--error)') : 'var(--muted)'};">${money(p.balance)}</strong></div>
        </div>
        <div class="row wrap" style="border-top:1px solid var(--border);padding-top:8px;">
          <button type="button" data-pay="${esc(p.id)}" class="btn btn-primary btn-sm grow">${isC ? 'تحصيل' : 'سداد'}</button>
          <button type="button" data-addb="${esc(p.id)}" class="btn btn-secondary btn-sm">${isC ? '+ دين' : '+ توريد'}</button>
          <button type="button" data-st="${esc(p.id)}" class="btn btn-wa btn-sm">كشف واتساب</button>
          <button type="button" data-ep="${esc(p.id)}" class="btn btn-secondary btn-sm">تعديل</button>
        </div>
      </div>`).join('');
    list.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', () => openTxModal(ui.accType, b.getAttribute('data-pay'), 'payment')));
    list.querySelectorAll('[data-addb]').forEach(b => b.addEventListener('click', () => openTxModal(ui.accType, b.getAttribute('data-addb'), 'invoice')));
    list.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => openStmtModal(ui.accType, b.getAttribute('data-st'))));
    list.querySelectorAll('[data-ep]').forEach(b => b.addEventListener('click', () => openPartyModal(ui.accType, b.getAttribute('data-ep'))));
  }
  function openPartyModal(type, id) {
    const arr = type === 'customer' ? db.customers : db.suppliers;
    const ex = id ? arr.find(x => x.id === id) : null;
    const p = ex || { name: '', phone: '', address: '', balance: 0 };
    const lbl = type === 'customer' ? 'عميل' : 'مورد';
    const b = openModal(ex ? `تعديل ${lbl}` : `إضافة ${lbl}`, `
      <form id="ptf" class="stack">
        <div><label class="lbl">الاسم *</label><input name="name" class="input" required value="${esc(p.name)}" /></div>
        <div><label class="lbl">الموبايل (واتساب)</label><input name="phone" class="input tabular" value="${esc(p.phone)}" placeholder="010xxxxxxxx" /></div>
        <div><label class="lbl">العنوان</label><input name="address" class="input" value="${esc(p.address)}" /></div>
        ${!ex ? `<div><label class="lbl">رصيد افتتاحي (ج.م)</label><input name="balance" class="input tabular" type="number" step="0.5" min="0" value="0" /></div>` : ''}
        <button type="submit" class="btn btn-primary btn-block">حفظ</button>
      </form>`);
    b.querySelector('#ptf').addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      if (ex) { ex.name = fd.get('name').trim(); ex.phone = (fd.get('phone') || '').trim(); ex.address = (fd.get('address') || '').trim(); }
      else {
        const bal = round2(fd.get('balance') || 0), nid = uid(type === 'customer' ? 'c' : 's');
        arr.unshift({ id: nid, name: fd.get('name').trim(), phone: (fd.get('phone') || '').trim(), address: (fd.get('address') || '').trim(), balance: bal, lastDate: toDateStr() });
        if (bal > 0) db.ledger.unshift({ id: uid('l'), partyType: type, partyId: nid, date: toDateStr(), type: 'invoice', amount: bal, note: 'رصيد افتتاحي' });
      }
      saveState(); closeModal(); renderAccounts(); showToast('تم الحفظ');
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

  // TAB 4: REPORTS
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
    const exps = db.expenses.filter(e => inPeriod(e.date, ui.reportPeriod));
    const sales = invs.reduce((s, i) => s + num(i.total), 0);
    const gross = invs.reduce((s, i) => s + num(i.profit), 0);
    const cash = invs.reduce((s, i) => s + num(i.paid), 0);
    const def = invs.reduce((s, i) => s + num(i.remaining), 0);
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

    el.innerHTML = `
      <div class="stack">
        <div class="row-between wrap">
          <div class="chips">${[['today', 'اليوم'], ['week', '7 أيام'], ['month', 'الشهر'], ['all', 'الكل']].map(([id, l]) => `<button type="button" data-rp="${id}" class="chip ${ui.reportPeriod === id ? 'active' : ''}">${l}</button>`).join('')}</div>
          <button id="addExpBtn" type="button" class="btn btn-primary btn-sm">+ تسجيل مصروف</button>
        </div>
        <div class="grid-4">
          <div class="stat-tile"><div class="lbl">المبيعات</div><div class="val tabular" style="color:var(--primary);">${money(sales)}</div><div class="kpi-sub">${invs.length} فاتورة</div></div>
          <div class="stat-tile"><div class="lbl">صافي الربح</div><div class="val tabular" style="color:${net >= 0 ? 'var(--success)' : 'var(--error)'};">${money(net)}</div><div class="kpi-sub">مجمل ${money(gross)}</div></div>
          <div class="stat-tile"><div class="lbl">المصاريف</div><div class="val tabular" style="color:var(--warning);">${money(tExp)}</div><div class="kpi-sub">${exps.length} مصروف</div></div>
          <div class="stat-tile"><div class="lbl">نقدي / آجل</div><div class="val tabular" style="font-size:16px;">${money(cash)}</div><div class="kpi-sub" style="color:var(--error);">آجل: ${money(def)}</div></div>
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
            ${top.length ? top.map((t, i) => `<div><div class="row-between" style="font-size:12px;margin-bottom:4px;"><span class="truncate">${i + 1}. ${esc(t.name)}</span><strong class="tabular">${money(t.rev)}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(8, Math.round(t.rev / top[0].rev * 100))}%"></div></div></div>`).join('') : `<div class="kpi-sub">لا توجد مبيعات</div>`}
          </div>
        </div>
        <div class="report-split">
          <div class="card stack">
            <strong>سجل الفواتير (${db.invoices.length})</strong>
            <div class="scroll-list">
              ${db.invoices.map(i => `<button type="button" data-vi="${esc(i.id)}" class="cart-item" style="cursor:pointer;text-align:right;width:100%;font-family:inherit;color:var(--text);"><div class="grow"><strong style="font-size:13px;">فاتورة #${i.number} — ${esc(i.customerName)}</strong><div class="kpi-sub">${formatDateAr(i.date)} • ${i.items.length} صنف</div></div><div class="row"><span class="badge ${i.cancelled ? 'badge-error' : i.remaining > 0 ? 'badge-warning' : 'badge-success'}">${i.cancelled ? 'ملغاة' : i.remaining > 0 ? 'آجل' : 'كاش'}</span><strong class="tabular">${money(i.total)}</strong></div></button>`).join('')}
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
    el.querySelector('#addExpBtn').addEventListener('click', openExpenseModal);
    el.querySelectorAll('[data-vi]').forEach(b => b.addEventListener('click', () => { const inv = db.invoices.find(x => x.id === b.getAttribute('data-vi')); if (inv) showInvoiceModal(inv); }));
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

  // TAB 5: SETTINGS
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
          <div class="badge badge-success" style="padding:10px;line-height:1.5;">بياناتك محفوظة محلياً داخل الموبايل وتعمل بدون إنترنت بالكامل.</div>
          <button id="expJson" type="button" class="btn btn-primary btn-block">تصدير نسخة احتياطية (JSON)</button>
          <label class="btn btn-secondary btn-block" style="cursor:pointer;">استيراد نسخة احتياطية<input id="impJson" type="file" accept=".json" class="hidden" /></label>
          <button id="expCsv" type="button" class="btn btn-secondary btn-block">تصدير المبيعات (Excel / CSV)</button>
          <div class="divider"></div>
          <div class="grid-2">
            <button id="rstDemo" type="button" class="btn btn-sm badge-warning">استعادة التجريبي</button>
            <button id="wipeAll" type="button" class="btn btn-sm btn-danger">مسح الكل</button>
          </div>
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
      r.onload = () => { try { const p = JSON.parse(String(r.result)); if (!p.products || !p.invoices) throw 0; db = p; saveState(); clearCart(); renderChrome(); renderSettings(); showToast('تم الاستيراد'); } catch { showToast('ملف غير صالح', 'error'); } };
      r.readAsText(f);
    });
    el.querySelector('#expCsv').addEventListener('click', () => {
      const rows = [['رقم الفاتورة', 'التاريخ', 'العميل', 'الدفع', 'الإجمالي', 'المدفوع', 'المتبقي', 'الربح']];
      db.invoices.forEach(i => rows.push([i.number, i.date, `"${String(i.customerName).replace(/"/g, '""')}"`, i.paymentType, round2(i.total), round2(i.paid), round2(i.remaining), round2(i.profit)]));
      dl('\uFEFF' + rows.map(r => r.join(',')).join('\n'), `zad-sales-${toDateStr()}.csv`, 'text/csv;charset=utf-8;');
      showToast('تم تصدير CSV');
    });
    el.querySelector('#rstDemo').addEventListener('click', () => confirmDialog('استعادة التجريبي', 'استبدال البيانات الحالية بالتجريبية؟', 'استعادة', () => { db = createSeedData(); saveState(); clearCart(); renderChrome(); renderSettings(); showToast('تمت الاستعادة'); }, false));
    el.querySelector('#wipeAll').addEventListener('click', () => confirmDialog('مسح جميع البيانات', 'مسح كل الأصناف والفواتير والحسابات للبدء من الصفر؟', 'امسح الكل', () => { db = { settings: { ...db.settings }, nextInvoiceNumber: 1, products: [], customers: [], suppliers: [], invoices: [], ledger: [], expenses: [] }; saveState(); clearCart(); renderChrome(); renderSettings(); showToast('تم المسح'); }));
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
        <button id="goInv" type="button" class="btn btn-primary btn-block">فتح المخزون</button>
      </div>`).querySelector('#goInv').addEventListener('click', () => { closeModal(); switchTab('inventory'); });
  });
  document.getElementById('openCartDrawerBtn').addEventListener('click', openCartDrawer);

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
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
