/* Stitch by Pooja — Studio Ledger (demo)
   Vanilla JS single-page app. Data lives in localStorage and is pre-seeded with demo orders. */
(() => {
'use strict';

/* ───────────────────────── constants ───────────────────────── */
const KEY = 'stitch.ledger.demo.v1';
const DAY = 864e5;

const STAGES = [
  { label: 'Fabric',    verb: 'Fabric ready',      desc: 'Sourcing and receiving the fabric',
    cust: "We're sourcing and preparing your fabric." },
  { label: 'Design',    verb: 'Design finalised',  desc: 'Pattern, cutting and design details',
    cust: 'Your design is being finalised and cut.' },
  { label: 'Stitching', verb: 'Stitching done',    desc: 'With the tailors in the workshop',
    cust: 'Your outfit is being stitched by our tailors.' },
  { label: 'Approval',  verb: 'Customer approved', desc: 'Trial and customer sign-off',
    cust: 'Ready for your trial — please visit the studio to try it on and approve.' },
  { label: 'Delivery',  verb: 'Handed over',       desc: 'Ready for pickup or delivery',
    cust: 'Your outfit is ready for pickup or delivery.' },
  { label: 'Feedback',  verb: 'Record feedback',   desc: "Customer's rating and comments",
    cust: 'Delivered! Tell us how it turned out.' },
];
const DONE_MSG = 'Complete. Thank you for choosing Stitch by Pooja.';

// Measurement fields exactly as written on the paper slip (two rows) + Length / Pad.
const ROW1 = [
  ['sh','SH','Shoulder'], ['uc','UC','Upper chest'], ['c','C','Chest'], ['w','W','Waist'],
  ['a1','↓',''], ['a2','→|',''], ['a3','↔',''],
  ['fbl','FBL','Front bodice length'], ['bbl','BBL','Back bodice length'], ['fc','FC','Front cross'], ['bc','BC','Back cross'],
];
const ROW2 = [
  ['fn','FN','Front neck'], ['bn','BN','Back neck'], ['ah','AH','Armhole'], ['arms','Arms','Arms'],
  ['slv','SLV','Sleeve'], ['seat','Seat','Seat'], ['waist','Waist','Waist'], ['thigh','Thigh','Thigh'],
  ['knee','Knee','Knee'], ['bottom','Bottom','Bottom'], ['length','Length','Length'], ['crotch','Crotch','Crotch'],
];

/* ───────────────────────── tiny helpers ───────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (base, n) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
const fmtDate = s => parseYmd(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtShort = s => parseYmd(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const fmtDMY = s => { const d = parseYmd(s); return `${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; };
const fmtStamp = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
const ledgerDate = s => { const d = parseYmd(s); return `${ordinal(d.getDate())} ${d.toLocaleDateString('en-IN', { month: 'short' })}`; };

const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const NEEDLE = '<svg viewBox="0 0 44 16" aria-hidden="true"><path d="M2 5.6C14 6.4 30 7.4 42 8 30 8.6 14 9.6 2 10.4 .6 9.6.6 6.4 2 5.6Z" fill="#C6302B"/><ellipse cx="6.2" cy="8" rx="1.6" ry="1.1" fill="#FFFCF6"/></svg>';

/* ───────────────────────── demo data ───────────────────────── */
function seed() {
  const T = today0();
  const day = n => ymd(addDays(T, n));
  let seq = 0;

  const meas = (n = 0, over = {}) => {
    const base = { sh:14.5, uc:36, c:37.5, w:32.75, a1:10.5, a2:13.25, a3:7.75, fbl:14.25, bbl:13.5, fc:12.75, bc:14,
      fn:8.75, bn:'', ah:17.25, arms:13, slv:16, seat:38.5, waist:34, thigh:23, knee:17.5, bottom:24, length:37, crotch:27 };
    const out = {};
    for (const k in base) {
      let v = base[k];
      if (typeof v === 'number') v = Math.round((v + ((n * 7 + k.length * 3) % 5 - 2) * 0.25) * 4) / 4;
      out[k] = v === '' ? '' : fmtFrac(v);
    }
    return { ...out, len: '', pad: '', ...over };
  };
  const fmtFrac = v => {
    const w = Math.floor(v), f = Math.round((v - w) * 4);
    const frac = ['', '¼', '½', '¾'][f] ?? '';
    return f === 4 ? String(w + 1) : `${w}${frac}`;
  };

  const G = (name, price, stage, o = {}) => ({
    id: 'g' + (++seq), type: 'garment', name, price, stage,
    m: o.m || meas(seq), notes: o.notes || '', sketch: !!o.sketch, fabric: o.fabric || '',
    hold: o.hold || '', history: [], feedback: o.feedback || null,
  });
  const A = (name, price) => ({ id: 'a' + (++seq), type: 'addon', name, price });
  const P = (date, amount, mode, kind) => ({ id: 'p' + (++seq), date, amount, mode, kind });

  const orders = [];
  const O = (id, name, phone, date, due, items, payments) => {
    const o = { id, name, phone, date, due, items, payments };
    // build history: one entry per completed stage, spread between order date and "now"
    const start = parseYmd(date), end = today0();
    const span = Math.max(1, Math.round((end - start) / DAY));
    o.items.filter(i => i.type === 'garment').forEach((g, gi) => {
      for (let i = 0; i < g.stage; i++) {
        const offset = Math.min(span, Math.round(((i + 1) / (g.stage + 0.6)) * span));
        const at = addDays(start, offset); at.setHours(10 + ((i + gi) % 6), (i * 17 + gi * 11) % 60, 0, 0);
        g.history.push({ stage: i, at: at.toISOString() });
      }
      if (g.feedback && !g.feedback.at) g.feedback.at = g.history[g.history.length - 1]?.at || new Date().toISOString();
    });
    orders.push(o);
  };

  // earlier completed orders (feedback history)
  O(1398, 'Aarti Menon', '98200 11234', day(-41), day(-30),
    [G('Silk anarkali', 4200, 6, { feedback: { rating: 5, comment: 'Delivered a day early and the fit was spot on.' } })],
    [P(day(-41), 2000, 'GPay', 'advance'), P(day(-29), 2200, 'Cash', 'balance')]);
  O(1399, 'Farah Khan', '98671 55420', day(-38), day(-27),
    [G('Chanderi kurta set', 2900, 6, { feedback: { rating: 4, comment: 'Loved the fabric suggestion. Dupatta hem could be a touch neater.' } }), A('Piping', 150)],
    [P(day(-38), 3050, 'UPI', 'full')]);
  O(1400, 'Neha Bhatia', '99205 77310', day(-35), day(-23),
    [G('Cotton co-ord set', 2400, 6, { feedback: { rating: 5, comment: 'Comfortable and exactly the design I imagined.' } })],
    [P(day(-35), 1200, 'Cash', 'advance'), P(day(-22), 1200, 'Cash', 'balance')]);

  // ── the bill from the ledger photo (1401) ──
  O(1401, 'Sai', '', '2026-11-01', '2026-11-12',
    [G('Grey dress', 2000, 6, { feedback: { rating: 5, comment: 'Perfect fit and a beautiful finish.' } }),
     G('Blue dress', 1950, 6, { feedback: { rating: 4, comment: 'Lovely dress. Sleeves were slightly long, fixed on the spot.' } }),
     A('Lace', 150)],
    [P('2026-11-01', 4100, 'GPay', 'full')]);

  // ── the measurement slip from the ledger photo (1402) ──
  O(1402, 'Meera Kapoor', '98190 44821', '2026-11-07', '2026-11-19',
    [G('Kurta with pants', 2200, 5, {
        sketch: true, notes: 'V-neck, lace at the neckline, flared sleeves, straight pants.', fabric: 'Customer’s own — soft georgette',
        m: { sh:'14½', uc:'36', c:'37½', w:'32¾', a1:'10½', a2:'13¼', a3:'7¾', fbl:'14¼', bbl:'13½', fc:'12¾', bc:'14',
             fn:'8¾', bn:'', ah:'17¼', arms:'13', slv:'16', seat:'38½', waist:'34', thigh:'23', knee:'17½', bottom:'24', length:'37', crotch:'27',
             len:'40', pad:'' } }),
     A('Lace', 150)],
    [P('2026-11-07', 1000, 'GPay', 'advance'), P('2026-11-19', 1350, 'Cash', 'balance')]);

  // ── live orders ──
  O(1403, 'Ananya Mehta', '98339 20817', day(-9), day(+4),
    [G('Anarkali gown', 3800, 2, { notes: 'Boat neck, three-quarter sleeves, full flare.', fabric: 'Shop stock — dusty rose georgette' })],
    [P(day(-9), 2000, 'UPI', 'advance')]);
  O(1404, 'Riya Shah', '97020 66512', day(-7), day(+2),
    [G('Lehenga blouse', 1200, 3, { notes: 'Deep back, tie-up dori, padded cups.' }), G('Palazzo', 900, 2), A('Latkans', 200)],
    [P(day(-7), 1000, 'GPay', 'advance')]);
  O(1405, 'Kavita Nair', '98920 31644', day(-4), day(+9),
    [G('Saree blouse + fall', 1500, 1, { notes: 'Square neck, elbow sleeves. Match to the saree border.', fabric: 'Customer’s saree — brought in' })],
    [P(day(-4), 700, 'Cash', 'advance')]);
  O(1406, 'Nisha Jain', '99306 18890', day(-2), day(+12),
    [G('Cotton kurta set', 2600, 0, { notes: 'Straight cut, mandarin collar, side slits.', fabric: 'Cotton lawn ordered — arrives Thursday' })],
    [P(day(-2), 1300, 'UPI', 'advance')]);
  O(1407, 'Pallavi Kulkarni', '98211 90376', day(-14), day(+6),
    [G('Bridal lehenga', 9500, 2, { notes: 'Hand-finished zari border. Third fitting booked.', fabric: 'Shop stock — raw silk' }), G('Dupatta finishing', 800, 1)],
    [P(day(-14), 5000, 'Bank transfer', 'advance'), P(day(-6), 3000, 'GPay', 'balance')]);
  O(1408, 'Sneha Desai', '97730 02418', day(-11), day(0),
    [G('Indo-western dress', 3200, 4, { notes: 'Asymmetric hem, cape sleeves.' })],
    [P(day(-11), 1600, 'Cash', 'advance')]);
  O(1409, 'Hetal Gandhi', '98190 73301', day(-3), day(+1),
    [G('Alteration — sleeve & waist', 400, 3)],
    [P(day(-3), 400, 'GPay', 'full')]);
  O(1410, 'Mansi Joshi', '98334 41190', day(-16), day(-2),
    [G('Embellished gown', 4500, 2, { hold: 'Beadwork supplier running 3 days late — customer informed.', notes: 'Sweetheart neckline, hand-beaded bodice.' })],
    [P(day(-16), 2500, 'UPI', 'advance')]);
  O(1411, 'Ishita Rao', '99876 20531', day(-10), day(-1),
    [G('Linen kurta (pink)', 1800, 5), G('Linen kurta (sand)', 1800, 4)],
    [P(day(-10), 1800, 'GPay', 'advance')]);

  orders.sort((a, b) => b.id - a.id);
  return { v: 1, orders };
}

/* ───────────────────────── state ───────────────────────── */
let db;
const ui = { q: '', fb: {}, slip: {}, memory: null };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.orders)) return d; }
  } catch (e) { /* storage blocked — run in memory */ }
  return seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }

/* ───────────────────────── derived data ───────────────────────── */
const byId = id => db.orders.find(o => String(o.id) === String(id));
const garments = o => o.items.filter(i => i.type === 'garment');
const total = o => o.items.reduce((s, i) => s + Number(i.price || 0), 0);
const paid = o => o.payments.reduce((s, p) => s + Number(p.amount || 0), 0);
const balance = o => total(o) - paid(o);
const progress = o => { const g = garments(o); return g.length ? g.reduce((s, x) => s + x.stage / 6, 0) / g.length : 1; };
const isComplete = o => garments(o).every(g => g.stage >= 6);
const allDelivered = o => garments(o).every(g => g.stage >= 5);
const stageName = g => g.stage >= 6 ? 'Complete' : STAGES[g.stage].label;
const dueDelta = o => Math.round((parseYmd(o.due) - today0()) / DAY);
const isLate = (o, g) => g.stage < 5 && dueDelta(o) < 0;

function dueChip(o) {
  if (isComplete(o)) return '<span class="chip ok"><i></i>Completed</span>';
  if (allDelivered(o)) return '<span class="chip ok"><i></i>Delivered</span>';
  const d = dueDelta(o);
  if (d < 0) return `<span class="chip bad"><i></i>${-d} day${d === -1 ? '' : 's'} overdue</span>`;
  if (d === 0) return '<span class="chip warn"><i></i>Due today</span>';
  if (d === 1) return '<span class="chip warn"><i></i>Due tomorrow</span>';
  return `<span class="chip"><i></i>Due ${fmtShort(o.due)}</span>`;
}
const stars = n => `<span class="stars" aria-label="${n} out of 5">${[1,2,3,4,5].map(i => `<span class="${i <= n ? '' : 'off'}">★</span>`).join('')}</span>`;

/* ───────────────────────── UI pieces ───────────────────────── */
function thread(p, thin) {
  const pct = Math.max(0, Math.min(1, p)) * 100;
  return `<div class="thread${thin ? ' thin' : ''}${p >= 1 ? ' is-done' : ''}" style="--p:${pct}%" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
    <i class="thread-bg"></i><i class="thread-fill"></i><span class="needle">${NEEDLE}</span><span class="knot-end"></span></div>`;
}
function steps(g) {
  return `<ol class="steps">${STAGES.map((s, i) => {
    const cls = i < g.stage ? 'done' : i === g.stage ? 'now' : '';
    return `<li class="step ${cls}"><span class="knot">${i < g.stage ? ICON_CHECK : i + 1}</span><span class="lbl">${s.label}</span></li>`;
  }).join('')}</ol>`;
}

function orderCard(o) {
  const gs = garments(o);
  return `<a class="card ocard fade" href="#/order/${o.id}">
    <div class="ocard-top">
      <div><div><span class="bill">#${o.id}</span><span class="oname">${esc(o.name || 'Walk-in')}</span></div>
        <div class="sub">${fmtShort(o.date)} · ${gs.length} garment${gs.length === 1 ? '' : 's'}</div></div>
      ${dueChip(o)}
    </div>
    <div class="grows">${gs.map(g => `<div class="grow">
        <div class="grow-head"><span>${esc(g.name)}</span><span class="gs${isLate(o, g) ? ' late' : ''}">${stageName(g)}</span></div>
        ${thread(g.stage / 6, true)}</div>`).join('')}</div>
    <div class="ocard-foot"><span class="num">${Math.round(progress(o) * 100)}% complete</span>
      <span class="num">${balance(o) > 0 ? `${inr(balance(o))} due` : 'Paid in full'}</span></div>
  </a>`;
}

/* ───────────────────────── views ───────────────────────── */
function homeView() {
  const all = db.orders;
  const gs = all.flatMap(o => garments(o).map(g => ({ o, g })));
  const count = i => gs.filter(x => x.g.stage === i).length;
  const inProd = gs.filter(x => x.g.stage <= 3).length;
  const trial = count(3);
  const soon = gs.filter(x => x.g.stage < 5 && dueDelta(x.o) <= 7).length;
  const owed = all.reduce((s, o) => s + Math.max(0, balance(o)), 0);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const attention = gs.filter(x => x.g.stage < 5 && (dueDelta(x.o) <= 2 || x.g.hold))
    .sort((a, b) => dueDelta(a.o) - dueDelta(b.o)).slice(0, 6);

  const fbs = gs.filter(x => x.g.feedback).map(x => ({ ...x, f: x.g.feedback }))
    .sort((a, b) => new Date(b.f.at) - new Date(a.f.at));
  const avg = fbs.length ? fbs.reduce((s, x) => s + x.f.rating, 0) / fbs.length : 0;

  const live = all.filter(o => !isComplete(o)).sort((a, b) => dueDelta(a) - dueDelta(b)).slice(0, 6);

  return `<section class="page">
    <div class="hero fade">
      <div><div class="eyebrow">${dateStr}</div><h1>${greet}. Here’s the studio,<br>stitch by stitch.</h1></div>
      <div class="hero-actions"><a class="btn red" href="#/new">+ New order</a><a class="btn ghost" href="#/orders">All orders</a></div>
    </div>

    <div class="stats fade">
      <div class="card stat accent"><b class="num">${inProd}</b><span>Garments in production</span></div>
      <div class="card stat"><b class="num">${trial}</b><span>Waiting on customer trial</span></div>
      <div class="card stat ${soon ? 'alert' : ''}"><b class="num">${soon}</b><span>Due within 7 days or late</span></div>
      <div class="card stat"><b class="num">${inr(owed)}</b><span>Balance still to collect</span></div>
    </div>

    <div class="card pad fade">
      <div class="sec-head"><div><h2>The pipeline</h2><p class="sub">Where every garment is right now. Tap a stage to see them.</p></div></div>
      <div class="pipeline">
        ${STAGES.map((s, i) => `<a class="pstage ${count(i) ? '' : 'zero'}" href="#/orders?stage=${i}">
          <span class="pdot num">${count(i)}</span><span class="pname">${s.label}</span><span class="pdesc">${s.desc}</span></a>`).join('')}
      </div>
    </div>

    <div class="two">
      <div class="card pad fade">
        <div class="sec-head"><h2>Needs attention</h2><a href="#/orders?f=overdue">Overdue</a></div>
        ${attention.length ? `<ul class="attn">${attention.map(({ o, g }) => {
          const d = dueDelta(o);
          const when = d < 0 ? `<span class="chip bad"><i></i>${-d}d late</span>` : d === 0 ? '<span class="chip warn"><i></i>Today</span>' : `<span class="chip warn"><i></i>${d === 1 ? 'Tomorrow' : 'In ' + d + ' days'}</span>`;
          return `<li><a href="#/order/${o.id}"><strong>${esc(g.name)} <span class="sub">· ${esc(o.name)} #${o.id}</span></strong>${when}
            <small>${g.hold ? esc(g.hold) : `At ${stageName(g)}`}</small><small style="text-align:right">${g.stage === 3 ? 'Trial pending' : ''}</small></a></li>`;
        }).join('')}</ul>` : '<p class="empty">Nothing urgent. The studio is on schedule.</p>'}
      </div>
      <div class="card pad fade">
        <div class="sec-head"><h2>Customer voice</h2></div>
        <div class="avg"><b class="num">${avg ? avg.toFixed(1) : '–'}</b>${stars(Math.round(avg))}<span class="sub">${fbs.length} review${fbs.length === 1 ? '' : 's'}</span></div>
        ${fbs.slice(0, 3).map(x => `<div class="quote"><p>“${esc(x.f.comment || 'No comment left.')}”</p>
          <small>${stars(x.f.rating)} &nbsp;${esc(x.o.name)} · ${esc(x.g.name)}</small></div>`).join('')}
      </div>
    </div>

    <div class="fade">
      <div class="sec-head"><h2>Live orders</h2><a href="#/orders">See all ${all.length}</a></div>
      <div class="ogrid">${live.map(orderCard).join('')}</div>
    </div>
  </section>`;
}

const FILTERS = [
  ['all', 'All', () => true],
  ['prod', 'In production', o => garments(o).some(g => g.stage <= 3)],
  ['ready', 'Ready to deliver', o => garments(o).some(g => g.stage === 4)],
  ['fb', 'Awaiting feedback', o => garments(o).some(g => g.stage === 5)],
  ['overdue', 'Overdue', o => garments(o).some(g => isLate(o, g))],
  ['done', 'Completed', o => isComplete(o)],
];

function ordersList(q) {
  const f = FILTERS.find(x => x[0] === (q.f || 'all')) || FILTERS[0];
  const term = ui.q.trim().toLowerCase();
  let list = db.orders.filter(f[2]);
  if (q.stage !== undefined) list = list.filter(o => garments(o).some(g => g.stage === Number(q.stage)));
  if (term) list = list.filter(o => `${o.id} ${o.name} ${o.phone} ${o.items.map(i => i.name).join(' ')}`.toLowerCase().includes(term));
  return list.length ? list.map(orderCard).join('') : '<p class="empty" style="grid-column:1/-1">No orders match.</p>';
}

function ordersView(q) {
  const cur = q.f || 'all';
  return `<section class="page">
    <div class="hero fade"><div><div class="eyebrow">The ledger</div><h1>All orders</h1></div>
      <div class="hero-actions"><a class="btn red" href="#/new">+ New order</a></div></div>
    <div class="toolbar fade">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>
        <input id="search" type="search" placeholder="Search name, bill no. or garment" value="${esc(ui.q)}" autocomplete="off"></label>
    </div>
    <div class="chips fade">
      ${FILTERS.map(([k, label, fn]) => `<a class="fchip ${cur === k && q.stage === undefined ? 'on' : ''}" href="#/orders${k === 'all' ? '' : '?f=' + k}">${label}<b>${db.orders.filter(fn).length}</b></a>`).join('')}
      ${q.stage !== undefined ? `<a class="fchip on" href="#/orders">Stage: ${STAGES[q.stage]?.label || ''} ✕</a>` : ''}
    </div>
    <div class="ogrid" id="olist">${ordersList(q)}</div>
  </section>`;
}

/* order detail */
function garmentCard(o, g) {
  const late = isLate(o, g);
  const chip = g.stage >= 6 ? '<span class="chip ok"><i></i>Complete</span>'
    : late ? '<span class="chip bad"><i></i>Overdue</span>' : `<span class="chip now"><i></i>${stageName(g)}</span>`;
  const open = ui.fb[g.id];
  let action = '';
  if (g.stage < 5) {
    action = `<button class="btn" data-action="advance" data-o="${o.id}" data-g="${g.id}">✓ ${STAGES[g.stage].verb}</button>`;
  } else if (g.stage === 5) {
    action = open ? '' : `<button class="btn red" data-action="open-fb" data-g="${g.id}">★ Record feedback</button>
      <button class="btn ghost sm" data-action="skip-fb" data-o="${o.id}" data-g="${g.id}">Close without feedback</button>`;
  }
  const undo = g.stage > 0 ? `<button class="btn ghost sm" data-action="back" data-o="${o.id}" data-g="${g.id}">Undo last step</button>` : '';
  return `<article class="card gcard fade">
    <div class="gtop"><div><h3>${esc(g.name)}</h3>
      <p class="sub num">${inr(g.price)}${g.fabric ? ' · Fabric: ' + esc(g.fabric) : ''}</p></div>${chip}</div>
    ${steps(g)}
    ${g.hold ? `<div class="now-note hold"><span>⚠</span><div><b>On hold:</b> ${esc(g.hold)}</div></div>` : ''}
    <div class="now-note"><span>${g.stage >= 6 ? '✓' : '→'}</span><div><b>${g.stage >= 6 ? 'Complete' : 'Now: ' + STAGES[g.stage].label}</b> — ${g.stage >= 6 ? 'Delivered and reviewed.' : STAGES[g.stage].desc + '.'}
      ${g.notes ? `<br><span class="sub">Design: ${esc(g.notes)}</span>` : ''}</div></div>
    ${g.feedback ? `<div class="fb-box">${stars(g.feedback.rating)}<p class="q">“${esc(g.feedback.comment || 'No comment left.')}”</p></div>` : ''}
    ${open && g.stage === 5 ? feedbackForm(g.id, o.id) : ''}
    <div class="gactions">${action}${undo}</div>
    ${g.history.length ? `<details class="hist"><summary>History</summary><ol>
      <li><span>Order placed</span><span>${fmtDate(o.date)}</span></li>
      ${g.history.map(h => `<li><span>${STAGES[h.stage].verb}</span><span>${fmtStamp(h.at)}</span></li>`).join('')}</ol></details>` : ''}
  </article>`;
}

function feedbackForm(gid, oid) {
  return `<form class="fb" data-action="save-fb" data-o="${oid}" data-g="${gid}">
    <div class="eyebrow">How did the outfit turn out?</div>
    <div class="rate" role="radiogroup" aria-label="Rating">
      ${[5,4,3,2,1].map(n => `<input type="radio" name="rating" id="r${gid}-${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="r${gid}-${n}" title="${n} star${n > 1 ? 's' : ''}">★</label>`).join('')}
    </div>
    <textarea name="comment" placeholder="Fit, finish, anything we should know…" rows="2"></textarea>
    <div><button class="btn red sm" type="submit">Save feedback</button></div>
  </form>`;
}

function measureTables(m, attrs = '') {
  const tbl = row => `<div class="mscroll"><table class="mtable"><thead><tr>${row.map(([, l, t]) => `<th ${t ? `title="${esc(t)}"` : ''}>${l}</th>`).join('')}</tr></thead>
    <tbody><tr>${row.map(([k, l]) => `<td><input type="text" inputmode="decimal" aria-label="${esc(l)}" data-k="${k}" ${attrs} value="${esc(m?.[k] ?? '')}"></td>`).join('')}</tr></tbody></table></div>`;
  return tbl(ROW1) + tbl(ROW2) + `<div class="lp"><label>Length: <input type="text" data-k="len" ${attrs} value="${esc(m?.len ?? '')}"></label>
    <label>Pad: <input type="text" data-k="pad" ${attrs} value="${esc(m?.pad ?? '')}"></label></div>`;
}

const SKETCH = `<svg viewBox="0 0 220 280" fill="none" stroke="#23419F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Design sketch: V-neck kurta with lace neckline and flared sleeves">
  <path d="M68 40c14 4 26 5 42 22 16-17 28-18 42-22"/>
  <path d="M68 40 40 58 14 138c8 6 18 10 30 10l22-70"/>
  <path d="M152 40l28 18 26 80c-8 6-18 10-30 10l-22-70"/>
  <path d="M66 78l-4 118h96l-4-118"/>
  <path d="M110 62l-20 22M110 62l20 22" opacity=".0"/>
  <path d="M70 46c18 6 30 12 40 40 10-28 22-34 40-40" stroke-dasharray="3 5"/>
  <path d="M66 196v58h30v-40M154 196v58h-30v-40"/>
  <path d="M14 138c4 10 2 14 0 20M206 138c-4 10-2 14 0 20" opacity=".6"/>
  <text x="118" y="22" font-family="Kalam, cursive" font-size="22" fill="#23419F" stroke="none">lace</text>
  <path d="M126 28c-6 8-10 14-14 22" stroke-width="1.8"/><path d="M112 50l1-8M112 50l7-3" stroke-width="1.8"/>
</svg>`;

function ledgerSpread(o) {
  const gs = garments(o);
  const idx = Math.min(ui.slip[o.id] || 0, gs.length - 1);
  const g = gs[idx];
  const advance = o.payments.filter(p => p.kind === 'advance').reduce((s, p) => s + Number(p.amount), 0);
  const rows = o.items.map((it, i) => `<tr class="sep"><td class="sr">${i + 1}</td><td class="hand">${esc(it.name)}</td><td class="hand num">${Number(it.price).toLocaleString('en-IN')}</td></tr>`).join('');
  const blanks = Math.max(0, 5 - o.items.length);
  const payNote = o.payments.map(p => `${p.mode} ${fmtShort(p.date)}`).join(' · ');
  const trackUrl = `${location.host || 'stitch'}/#/track/${o.id}`;

  return `<div class="spread fade">
    <div class="spread-head"><div><h2>The paper ledger, digitised</h2>
      <p>Left stays with the studio. Right goes home with the customer. It’s the same slip, now with a live link so nothing gets lost.</p></div>
      <button class="btn ghost sm noprint" data-action="print">🖨 Print both slips</button></div>
    <div class="ledger" style="margin-top:16px">
      <div class="slip bill">
        <span class="ribbon">Studio copy</span>
        <div class="slip-brand"><img src="assets/logo.png" alt="Stitch by Pooja">
          <p>Shop No.1, Raj Residency, Near Brahmand Society, off GB Road, Thane (W) 400607.</p></div>
        <div class="field-pair">
          <div class="field-line"><label>Bill No:</label><span class="hand num">${o.id}</span></div>
          <div class="field-line"><label>Date:</label><span class="hand num">${fmtDMY(o.date)}</span></div>
        </div>
        <div class="field-line"><label>Name</label><span class="hand">${esc(o.name)}</span></div>
        <div class="field-line"><label>Contact No:</label><span class="hand num">${esc(o.phone)}</span></div>
        <table class="ptable"><thead><tr><th>Sr No</th><th>Particulars</th><th>Amount</th></tr></thead>
          <tbody>${rows}${'<tr class="blank sep"><td></td><td></td><td></td></tr>'.repeat(blanks)}</tbody></table>
        <div class="hand" style="min-height:28px">${esc(payNote)}</div>
        <div class="totals">
          <div class="field-line"><label>Advance</label><span class="hand num">${advance ? Number(advance).toLocaleString('en-IN') : ''}</span></div>
          <div class="field-line"><label>Total Amount Payable</label><span class="hand num">${Number(total(o)).toLocaleString('en-IN')}</span></div>
          <div class="field-line"><label>Delivery Date</label><span class="hand">${fmtDate(o.due)}</span></div>
        </div>
        ${balance(o) <= 0 ? '<span class="stamp">Paid</span>' : ''}
      </div>
      <div class="tear" aria-hidden="true"><span>✂</span></div>
      <div class="slip cust">
        <span class="ribbon">Customer copy</span>
        <div class="slip-top"><div><small>Order no.</small><div class="ordno num">${o.id}</div></div>
          <div class="hand">${ledgerDate(o.date)}</div></div>
        ${gs.length > 1 ? `<div class="gtabs noprint">${gs.map((x, i) => `<button class="${i === idx ? 'on' : ''}" data-action="slip-tab" data-o="${o.id}" data-i="${i}">${esc(x.name)}</button>`).join('')}</div>` : ''}
        ${g ? `<div class="eyebrow" style="margin-bottom:8px">${esc(g.name)} · measurements (inches)</div>
          ${measureTables(g.m, `data-o="${o.id}" data-g="${g.id}"`)}
          <div class="designbox ${g.sketch ? '' : 'nosketch'}">
            ${g.sketch ? SKETCH : ''}
            <div><div class="eyebrow">Design notes</div><div class="hand">${esc(g.notes || '—')}</div>
              ${g.fabric ? `<div class="eyebrow" style="margin-top:10px">Fabric</div><div class="hand">${esc(g.fabric)}</div>` : ''}</div>
          </div>` : '<p class="sub">No garments on this bill.</p>'}
        <div class="trackline">Track your order live → <b>${esc(trackUrl)}</b></div>
      </div>
    </div>
  </div>`;
}

function orderView(id) {
  const o = byId(id);
  if (!o) return `<section class="page narrow"><a class="back" href="#/orders">← All orders</a><h1>Order not found</h1><p class="sub">There’s no order #${esc(id)} in the ledger.</p></section>`;
  const bal = balance(o);
  return `<section class="page">
    <a class="back" href="#/orders">← All orders</a>
    <div class="ohead fade"><div>
      <div class="eyebrow">Order</div>
      <h1><span class="bill">#${o.id}</span> ${esc(o.name)}</h1>
      <div class="meta">${dueChip(o)}<span class="sub">Placed ${fmtDate(o.date)}</span>${o.phone ? `<span class="sub">· ${esc(o.phone)}</span>` : ''}</div></div>
      <a class="btn ghost sm" href="#/track/${o.id}">Preview customer view →</a></div>

    <div class="layout">
      <div class="stack">
        <div class="card pad fade"><div class="sec-head" style="margin-bottom:10px"><h2>Overall progress</h2><b class="num" style="font-family:var(--serif);font-size:22px">${Math.round(progress(o) * 100)}%</b></div>${thread(progress(o))}</div>
        ${garments(o).map(g => garmentCard(o, g)).join('')}
        ${o.items.filter(i => i.type === 'addon').length ? `<div class="card pad fade"><div class="eyebrow">Add-ons on this bill</div>
          <p class="sub" style="margin-top:6px">${o.items.filter(i => i.type === 'addon').map(i => `${esc(i.name)} (${inr(i.price)})`).join(' · ')}</p></div>` : ''}
      </div>
      <aside class="side">
        <div class="card pad fade">
          <div class="eyebrow">Balance</div>
          <div class="balance num ${bal <= 0 ? 'zero' : ''}">${bal <= 0 ? 'Paid in full' : inr(bal)}</div>
          <dl class="kv" style="margin:12px 0 0"><div><dt>Bill total</dt><dd class="num">${inr(total(o))}</dd></div><div><dt>Received</dt><dd class="num">${inr(paid(o))}</dd></div></dl>
          <ul class="plist">${o.payments.map(p => `<li><span>${esc(p.mode)}<small>${fmtDate(p.date)} · ${p.kind === 'advance' ? 'Advance' : p.kind === 'balance' ? 'Balance' : 'Payment'}</small></span><b class="num">${inr(p.amount)}</b></li>`).join('') || '<li class="sub">No payments yet</li>'}</ul>
          ${bal > 0 ? `<form data-action="pay" data-o="${o.id}"><div class="paywrap">
            <input type="number" name="amount" min="1" max="${bal}" value="${bal}" aria-label="Amount" required>
            <select name="mode" aria-label="Mode"><option>GPay</option><option>UPI</option><option>Cash</option><option>Card</option><option>Bank transfer</option></select>
            <button class="btn sm" type="submit">Record payment</button></div></form>` : ''}
        </div>
        <div class="card pad fade">
          <div class="eyebrow">Delivery date</div>
          <div class="duein" style="margin-top:8px"><input type="date" value="${o.due}" data-bind="due" data-o="${o.id}" aria-label="Delivery date"></div>
          <p class="hint" style="margin-top:8px">Change it and the customer’s tracking page updates too.</p>
        </div>
      </aside>
    </div>

    ${ledgerSpread(o)}
  </section>`;
}

/* new order */
let rowSeq = 0;
function itemRow(type = 'garment') {
  const n = ++rowSeq;
  return `<div class="irow" data-type="${type}" data-row="${n}">
    <div class="irow-main">
      <label class="f nm">Particulars<input type="text" data-f="name" placeholder="${type === 'garment' ? 'e.g. Grey dress' : 'e.g. Lace'}"></label>
      <label class="f">Type<select data-f="type"><option value="garment" ${type === 'garment' ? 'selected' : ''}>Garment</option><option value="addon" ${type === 'addon' ? 'selected' : ''}>Add-on</option></select></label>
      <label class="f">Amount (₹)<input type="number" min="0" inputmode="numeric" data-f="price" placeholder="0"></label>
      <button type="button" class="xbtn" data-action="del-row" aria-label="Remove item">×</button>
    </div>
    <details class="irow-more"><summary>Measurements, fabric & design notes</summary>
      <div style="display:grid;gap:12px;margin-top:12px">
        ${measureTables({})}
        <div class="grid2"><label class="f">Fabric<input type="text" data-f="fabric" placeholder="Shop stock / customer’s own…"></label>
          <label class="f">Design notes<input type="text" data-f="notes" placeholder="Neckline, sleeves, lace…"></label></div>
      </div></details>
  </div>`;
}
function newView() {
  const next = Math.max(...db.orders.map(o => Number(o.id)), 1400) + 1;
  return `<section class="page narrow">
    <div class="hero fade"><div><div class="eyebrow">Replaces the paper bill</div><h1>New order</h1></div><div class="billno">Bill No. <b class="num">${next}</b></div></div>
    <form class="card formcard fade" id="newform" data-action="create" autocomplete="off">
      <div class="grid3">
        <label class="f">Customer name<input type="text" name="name" required placeholder="e.g. Sai"></label>
        <label class="f">Contact no.<input type="tel" name="phone" placeholder="98xxx xxxxx"></label>
        <label class="f">Date<input type="date" name="date" value="${ymd(today0())}"></label>
      </div>
      <div><div class="sec-head" style="margin-bottom:10px"><h2>Particulars</h2></div>
        <div id="rows" style="display:grid;gap:12px">${itemRow('garment')}</div>
        <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
          <button type="button" class="btn ghost sm" data-action="add-row" data-type="garment">+ Garment</button>
          <button type="button" class="btn ghost sm" data-action="add-row" data-type="addon">+ Add-on (lace, piping…)</button></div></div>
      <div class="grid3">
        <label class="f">Advance (₹)<input type="number" name="advance" min="0" placeholder="0"></label>
        <label class="f">Paid via<select name="mode"><option>GPay</option><option>UPI</option><option>Cash</option><option>Card</option><option>Bank transfer</option></select></label>
        <label class="f">Delivery date<input type="date" name="due" value="${ymd(addDays(today0(), 10))}"></label>
      </div>
      <div class="totalbar"><span class="eyebrow">Total amount payable</span><b class="num" id="ftotal">₹0</b></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn red" type="submit">Create order</button><a class="btn ghost" href="#/orders">Cancel</a></div>
    </form>
  </section>`;
}

/* customer-facing */
function trackLookup() {
  return `<section class="lookup fade"><img src="assets/logo.png" alt="Stitch by Pooja">
    <div><h1>Where’s my outfit?</h1><p class="sub" style="margin-top:8px">Enter the order number printed on your slip.</p></div>
    <form data-action="lookup"><input type="text" inputmode="numeric" name="id" placeholder="e.g. 1401" required aria-label="Order number"><button class="btn red" type="submit">Track</button></form>
    <p class="hint">Try <a href="#/track/1403" style="text-decoration:underline">1403</a> or <a href="#/track/1404" style="text-decoration:underline">1404</a> to see an order in progress.</p>
  </section>`;
}
function trackView(id) {
  const o = byId(id);
  if (!o) return trackLookup().replace('<h1>Where’s my outfit?</h1>', '<h1>We couldn’t find that order</h1>');
  const bal = balance(o);
  return `<section class="page narrow">
    <div class="cust-hero fade"><div class="eyebrow">Order #${o.id}</div><h1>Hi ${esc((o.name || 'there').split(' ')[0])}, here’s your order.</h1>
      <div class="cust-meta"><span>Placed ${fmtDate(o.date)}</span><span>Expected ${fmtDate(o.due)}</span>${dueChip(o)}</div></div>
    <div class="card pad fade">${thread(progress(o))}<p class="sub num" style="margin-top:8px">${Math.round(progress(o) * 100)}% of your order is complete</p></div>
    ${garments(o).map(g => `<article class="card gcard fade">
      <div class="gtop"><h3>${esc(g.name)}</h3><span class="chip ${g.stage >= 6 ? 'ok' : 'now'}"><i></i>${stageName(g)}</span></div>
      ${steps(g)}
      <p class="cmsg">${g.stage >= 6 ? DONE_MSG : STAGES[g.stage].cust}</p>
      ${g.feedback ? `<div class="fb-box">${stars(g.feedback.rating)}<p class="q">“${esc(g.feedback.comment || 'Thank you!')}”</p></div>` : ''}
      ${g.stage === 5 ? feedbackForm(g.id, o.id) : ''}
    </article>`).join('')}
    <div class="card pad fade"><div class="kv">
      <div><dt>Bill total</dt><dd class="num">${inr(total(o))}</dd></div>
      <div><dt>Paid</dt><dd class="num">${inr(paid(o))}</dd></div>
      <div><dt>Balance</dt><dd class="num">${bal > 0 ? inr(bal) : 'Paid in full ✓'}</dd></div></div></div>
    <p class="hint" style="text-align:center">Questions? Visit us at Shop No. 1, Raj Residency, Near Brahmand Society, off GB Road, Thane (W).</p>
  </section>`;
}

/* ───────────────────────── actions ───────────────────────── */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
const find = (oid, gid) => { const o = byId(oid); return [o, o?.items.find(i => i.id === gid)]; };

function advance(oid, gid) {
  const [o, g] = find(oid, gid); if (!g || g.stage >= 5) return;
  g.history.push({ stage: g.stage, at: new Date().toISOString() });
  g.stage += 1; if (g.hold) g.hold = '';
  save(); render();
  toast(`${g.name}: ${STAGES[g.stage - 1].verb} ✓`);
}
function back(oid, gid) {
  const [o, g] = find(oid, gid); if (!g || g.stage <= 0) return;
  if (g.stage >= 6) g.feedback = null;
  g.stage -= 1; g.history.pop(); ui.fb[g.id] = false;
  save(); render(); toast(`${g.name} moved back to ${STAGES[g.stage].label}`);
}
function saveFeedback(oid, gid, rating, comment) {
  const [o, g] = find(oid, gid); if (!g) return;
  g.history.push({ stage: 5, at: new Date().toISOString() });
  g.feedback = { rating: Number(rating) || 5, comment: String(comment || '').trim(), at: new Date().toISOString() };
  g.stage = 6; ui.fb[gid] = false;
  save(); render(); toast('Thank you — feedback saved ★');
}

function createOrder(form) {
  const fd = new FormData(form);
  const name = String(fd.get('name') || '').trim();
  const items = $$('.irow', form).map(r => {
    const f = k => r.querySelector(`[data-f="${k}"]`)?.value.trim() || '';
    const type = f('type') === 'addon' ? 'addon' : 'garment';
    const base = { id: (type === 'addon' ? 'a' : 'g') + Date.now() + r.dataset.row, type, name: f('name'), price: Number(f('price')) || 0 };
    if (type === 'garment') {
      const m = { len: '', pad: '' };
      $$('[data-k]', r).forEach(i => { m[i.dataset.k] = i.value.trim(); });
      Object.assign(base, { stage: 0, m, notes: f('notes'), fabric: f('fabric'), sketch: false, hold: '', history: [], feedback: null });
    }
    return base;
  }).filter(i => i.name);
  if (!name) return toast('Please add the customer’s name');
  if (!items.length) return toast('Add at least one item');
  if (!items.some(i => i.type === 'garment')) return toast('Add at least one garment to track');
  const id = Math.max(...db.orders.map(o => Number(o.id)), 1400) + 1;
  const date = fd.get('date') || ymd(today0());
  const adv = Number(fd.get('advance')) || 0;
  const o = { id, name, phone: String(fd.get('phone') || '').trim(), date, due: fd.get('due') || ymd(addDays(today0(), 10)), items,
    payments: adv > 0 ? [{ id: 'p' + Date.now(), date, amount: adv, mode: fd.get('mode'), kind: 'advance' }] : [] };
  db.orders.unshift(o); save();
  location.hash = `#/order/${id}`; toast(`Order #${id} created for ${name}`);
}

function recalcTotal() {
  const t = $$('#newform [data-f="price"]').reduce((s, i) => s + (Number(i.value) || 0), 0);
  const el = $('#ftotal'); if (el) el.textContent = inr(t);
}

/* ───────────────────────── events ───────────────────────── */
const app = $('#app');

app.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el || el.tagName === 'FORM') return;
  const a = el.dataset.action;
  if (a === 'advance') advance(el.dataset.o, el.dataset.g);
  else if (a === 'back') back(el.dataset.o, el.dataset.g);
  else if (a === 'open-fb') { ui.fb[el.dataset.g] = true; render(); }
  else if (a === 'skip-fb') { const [, g] = find(el.dataset.o, el.dataset.g); g.history.push({ stage: 5, at: new Date().toISOString() }); g.stage = 6; save(); render(); toast('Closed without feedback'); }
  else if (a === 'slip-tab') { ui.slip[el.dataset.o] = Number(el.dataset.i); render(); }
  else if (a === 'print') window.print();
  else if (a === 'add-row') { $('#rows').insertAdjacentHTML('beforeend', itemRow(el.dataset.type)); }
  else if (a === 'del-row') { const rows = $$('.irow'); if (rows.length > 1) { el.closest('.irow').remove(); recalcTotal(); } else toast('Keep at least one item'); }
});

app.addEventListener('submit', e => {
  const f = e.target.closest('form[data-action]'); if (!f) return;
  e.preventDefault();
  const a = f.dataset.action;
  if (a === 'create') createOrder(f);
  else if (a === 'save-fb') { const fd = new FormData(f); saveFeedback(f.dataset.o, f.dataset.g, fd.get('rating'), fd.get('comment')); }
  else if (a === 'lookup') { location.hash = `#/track/${encodeURIComponent(String(new FormData(f).get('id')).replace(/\D/g, ''))}`; }
  else if (a === 'pay') {
    const o = byId(f.dataset.o); const fd = new FormData(f);
    const amt = Math.min(Number(fd.get('amount')) || 0, balance(o)); if (amt <= 0) return;
    const first = o.payments.length === 0;
    o.payments.push({ id: 'p' + Date.now(), date: ymd(today0()), amount: amt, mode: fd.get('mode'), kind: first ? 'advance' : 'balance' });
    save(); render(); toast(`${inr(amt)} recorded`);
  }
});

app.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('input[data-k][data-g]')) {
    const [, g] = find(t.dataset.o, t.dataset.g); if (g) { g.m[t.dataset.k] = t.value.trim(); save(); }
  } else if (t.matches('[data-bind="due"]')) {
    const o = byId(t.dataset.o); if (o && t.value) { o.due = t.value; save(); render(); toast('Delivery date updated'); }
  } else if (t.matches('#newform select[data-f="type"]')) {
    t.closest('.irow').dataset.type = t.value;
  }
});
app.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'search') { ui.q = t.value; const l = $('#olist'); if (l) l.innerHTML = ordersList(parseHash().q); }
  else if (t.matches('#newform [data-f="price"]')) recalcTotal();
});

$('#reset-demo').addEventListener('click', () => {
  if (!confirm('Reset all demo data back to the starting set? Anything you changed will be lost.')) return;
  db = seed(); save(); ui.fb = {}; ui.slip = {}; ui.q = ''; render(); toast('Demo data reset');
});

/* ───────────────────────── router ───────────────────────── */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [p, qs = ''] = raw.split('?');
  return { path: p.split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(qs)) };
}
let lastKey = '';
function render() {
  const { path, q } = parseHash();
  const [root, arg] = path;
  const key = location.hash;
  const y = window.scrollY;
  document.body.dataset.mode = root === 'track' ? 'customer' : 'staff';
  let html, nav = 'home', title = 'Studio Ledger';
  if (!root) { html = homeView(); }
  else if (root === 'orders') { html = ordersView(q); nav = 'orders'; title = 'Orders'; }
  else if (root === 'order') { html = orderView(decodeURIComponent(arg || '')); nav = 'orders'; title = `Order #${arg}`; }
  else if (root === 'new') { html = newView(); nav = 'new'; title = 'New order'; }
  else if (root === 'track') { html = arg ? trackView(decodeURIComponent(arg)) : trackLookup(); nav = 'track'; title = 'Track your order'; }
  else { html = homeView(); }
  app.innerHTML = html;
  document.title = `${title} — Stitch by Pooja`;
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
  if (key !== lastKey) window.scrollTo(0, 0); else window.scrollTo(0, y);
  lastKey = key;
  if (root === 'new') recalcTotal();
}

db = load(); save();
window.addEventListener('hashchange', render);
render();
})();
