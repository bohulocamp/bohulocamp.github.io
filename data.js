/* ==========================
   DATA DUMMY - Outletmu
   Ganti URL "img" dengan foto lokal (mis. "img/americano.jpg") bila perlu.
   Jika gambar gagal dimuat, kartu otomatis menampilkan placeholder.
   ========================== */

const U = (id) => `image/${id}?auto=format&fit=crop&w=700&q=75`;

const OUTLET = {
  brandName: "Bohulo Camp",   // teks di header (kosongkan jika logo sudah memuat nama)
  logo: "",                  // URL logo brand (diunggah lewat admin > Pengaturan)
  name: "Masa Rehat",
  tagline: "Jeda sebentar kerjamu, beri stimulan agar fokus terjaga!",
  badge: "Demo POS Basic",
  meja: "Meja 01",
  jamBuka: "08.00 - 22.00",
  area: "Indoor",
  sesi: "2 jam",
  heroImg: ""
};

const CATEGORIES = ["Semua", "Kopi", "Non Coffee", "Snack", "Makanan", "Dessert"];

const MENU = [
  // Kopi
  { id: 1,  name: "Kopi Susu Gula Aren", price: 22000, cat: "Kopi", fav: true, best: true, img: "", desc: "Espresso, susu segar, dan gula aren" },
  { id: 2,  name: "Americano Hot",       price: 20000, cat: "Kopi", fav: true, img: "", desc: "Espresso dengan air panas" },
  { id: 3,  name: "Cafe Latte",          price: 24000, cat: "Kopi", fav: true, img: "", desc: "Espresso dengan susu steamed dan latte art" },
  { id: 4,  name: "Cappuccino",          price: 23000, cat: "Kopi", fav: true, img: "", desc: "Espresso, susu, dan foam tebal" },
  { id: 5,  name: "Espresso Double",     price: 18000, cat: "Kopi", img: "", desc: "Dua shot espresso pekat" },
  { id: 6,  name: "Es Kopi Hitam",       price: 19000, cat: "Kopi", img: "", desc: "Kopi hitam dingin yang menyegarkan" },
  { id: 7,  name: "Caramel Macchiato",   price: 28000, cat: "Kopi", img: "", desc: "Susu vanila, espresso, dan saus karamel" },

  // Non Coffee
  { id: 8,  name: "Matcha Latte",        price: 26000, cat: "Non Coffee", img: "", desc: "Matcha premium dengan susu" },
  { id: 9,  name: "Chocolate Ice",       price: 24000, cat: "Non Coffee", img: "", desc: "Cokelat pekat dengan es dan susu" },
  { id: 10, name: "Thai Tea",            price: 20000, cat: "Non Coffee", img: "", desc: "Teh Thailand manis creamy" },
  { id: 11, name: "Lemon Tea",           price: 17000, cat: "Non Coffee", img: "", desc: "Teh dengan perasan lemon segar" },

  // Snack
  { id: 12, name: "Kentang Goreng",      price: 18000, cat: "Snack", img: "", desc: "Kentang goreng renyah dengan saus" },
  { id: 13, name: "Roti Bakar Cokelat",  price: 19000, cat: "Snack", img: "", desc: "Roti bakar dengan selai cokelat dan keju" },
  { id: 14, name: "Pisang Goreng",       price: 15000, cat: "Snack", img: "", desc: "Pisang goreng crispy dengan topping madu" },
  { id: 15, name: "Croissant Butter",    price: 22000, cat: "Snack", img: "", desc: "Croissant butter hangat yang berlapis" },

  // Makanan
  { id: 16, name: "Nasi Ayam Geprek",    price: 28000, cat: "Makanan", fav: true, layout: "row", img: "", desc: "Ayam geprek pedas dengan nasi hangat & lalapan" },
  { id: 17, name: "Nasi Goreng Spesial", price: 30000, cat: "Makanan", layout: "row", img: "", desc: "Nasi goreng dengan telur, ayam, dan acar" },
  { id: 18, name: "Mie Goreng Jawa",     price: 27000, cat: "Makanan", layout: "row", img: "", desc: "Mie goreng bumbu khas Jawa dengan telur" },
  { id: 19, name: "Chicken Katsu Rice",  price: 32000, cat: "Makanan", layout: "row", img: "", desc: "Ayam katsu crispy dengan saus dan nasi" },

  // Dessert
  { id: 20, name: "Tiramisu Cup",        price: 26000, cat: "Dessert", img: "", desc: "Lapisan krim mascarpone dan kopi" },
  { id: 21, name: "Brownies Ice Cream",  price: 27000, cat: "Dessert", img: "", desc: "Brownies hangat dengan es krim vanila" },
  { id: 22, name: "Cheesecake Slice",    price: 29000, cat: "Dessert", img: "", desc: "Cheesecake lembut dengan saus berry" }
];

/* Pajak & Service Charge DITAMBAHKAN di atas harga menu. Harus sama dengan payable() di firestore.rules. */
function addFee(base, sRate, tRate, step) {
  const s = Number(sRate) || 0, t = Number(tRate) || 0, r = Number(step) || 0;
  const service = Math.round(base * s / 100), tax = Math.round(base * t / 100), raw = base + service + tax;
  const total = r > 0 ? Math.ceil(raw / r) * r : raw;
  return { mode: "add", sRate: s, tRate: t, step: r, base, service, tax, round: total - raw, total };
}

/* ---------- Pesanan besar yang dipecah: digabung lagi HANYA di tampilan ----------
   app.js memecah keranjang menjadi beberapa dokumen (maks. 7 jenis menu) berkode berurutan. Pecahan dikenali dari:
   kode berurutan + meja, sesi, nama, catatan sama + waktu berdekatan. Pesanan bayar di awal tidak pernah dipecah. */
const SPLIT_LIVE = ["baru", "diproses", "siap", "selesai"];
const msTime = (t) => (t && t.toMillis ? t.toMillis() : t ? +new Date(t) : Date.now());

function batchMap(orders) { // id pesanan -> id pecahan pertama
  const map = {}, last = {};
  const num = (o) => Number(String(o.code || "").replace(/\D/g, ""));
  [...orders].sort((a, b) => msTime(a.createdAt) - msTime(b.createdAt) || num(a) - num(b)).forEach((o) => {
    map[o.id] = o.id;
    if (o.payMethod) return;
    const key = [o.mejaId || o.mejaName, o.sessionId, o.custName, o.note].map((v) => v || "").join("|");
    const p = last[key], gap = p ? (num(o) - p.num + 1000000) % 1000000 : 0;
    const same = p && gap >= 1 && gap <= 2 && Math.abs(msTime(o.createdAt) - p.time) < 180000;
    if (same) map[o.id] = p.head;
    last[key] = { head: map[o.id], num: num(o), time: msTime(o.createdAt) };
  });
  return map;
}

function mergeOrders(parts) {
  if (parts.length === 1) return parts[0];
  const head = parts[0], sum = (f) => parts.reduce((a, o) => a + (Number(f(o)) || 0), 0);
  const all = (list) => parts.every((o) => list.includes(o.status));
  const fee = { ...(head.fee || {}) };
  ["service", "tax", "base", "round"].forEach((k) => { if (parts.some((o) => o.fee && o.fee[k] !== undefined)) fee[k] = sum((o) => (o.fee || {})[k]); });
  const crew = {};
  parts.forEach((o) => Object.entries(o.crew || {}).forEach(([k, v]) => { crew[k] = [...new Set([...(crew[k] ? crew[k].split(", ") : []), ...String(v).split(", ")])].join(", "); }));
  return {
    ...head, parts, fee, crew,
    status: parts.every((o) => o.status === head.status) ? head.status : all(["siap", "selesai"]) ? "siap" : "diproses",
    items: parts.flatMap((o) => o.items || []), voids: parts.flatMap((o) => o.voids || []),
    total: sum((o) => o.total), count: sum((o) => o.count),
    dueAmount: sum((o) => o.dueAmount), refundAmount: sum((o) => o.refundAmount),
    refundStatus: parts.some((o) => o.refundStatus === "perlu") ? "perlu" : head.refundStatus
  };
}

// kelompokkan tanpa mengubah urutan daftar; bagian di dalam kelompok diurutkan menurut kode pertama
function groupBy(list, keyFn) {
  const g = new Map();
  list.forEach((x) => { const k = keyFn(x); if (!g.has(k)) g.set(k, []); g.get(k).push(x); });
  return [...g.values()];
}

// pesanan yang batal / lunas-belum lunas tetap terpisah supaya angka dan tombolnya tidak keliru
function groupOrders(orders, map = batchMap(orders)) {
  return groupBy(orders, (o) => map[o.id] + "|" + (SPLIT_LIVE.includes(o.status) ? "live" : o.status) + "|" + (o.payStatus || ""))
    .map((g) => mergeOrders(g.sort((a, b) => (map[a.id] === a.id ? -1 : map[b.id] === b.id ? 1 : String(a.code).localeCompare(String(b.code))))));
}
