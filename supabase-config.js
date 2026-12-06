const SUPABASE_URL = "https://ekdrfjroglrmbtosdfrz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_UyCTVLRlpIN1prWb2EEAsg_H4-MlYam";

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function showAlert(id, message, type = "error") {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.className = "alert-box " + (type === "success" ? "success" : type === "info" ? "info" : "error");
  el.style.display = "block";
}

function togglePass(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  const isPwd = inp.type === "password";
  inp.type = isPwd ? "text" : "password";
  if (btn) btn.textContent = isPwd ? "🙈" : "👁️";
}

function checkPasswordStrength(val, barId, textId) {
  const bar = document.getElementById(barId);
  const txt = document.getElementById(textId);
  if (!bar || !txt) return;
  let score = 0;
  if (val.length >= 6) score++;
  if (val.length >= 8) score++;
  if (/[a-zA-Z؀-ۿ]/.test(val) && /[0-9]/.test(val)) score++;
  if (/[^a-zA-Z0-9؀-ۿ]/.test(val)) score++;

  const levels = [
    { w: "0%", c: "#DC2626", t: "" },
    { w: "25%", c: "#DC2626", t: "ضعيفة" },
    { w: "50%", c: "#D97706", t: "متوسطة" },
    { w: "75%", c: "#2563EB", t: "جيدة" },
    { w: "100%", c: "#16A34A", t: "قوية" }
  ];
  const lvl = val.length === 0 ? levels[0] : levels[Math.max(1, score)];
  bar.style.width = lvl.w;
  bar.style.background = lvl.c;
  txt.textContent = lvl.t;
  txt.style.color = lvl.c;
}

// === BRISK SMART WHATSAPP SUPPORT HELPER ===
const BRISK_DEFAULT_WA_PHONE = "970593696413";

function extractWaNumber(urlOrPhone) {
  if (!urlOrPhone) return BRISK_DEFAULT_WA_PHONE;
  const digits = String(urlOrPhone).replace(/[^0-9]/g, "");
  return digits.length >= 9 ? digits : BRISK_DEFAULT_WA_PHONE;
}

function buildBriskWhatsAppHelpUrl(opts = {}) {
  let waNum = BRISK_DEFAULT_WA_PHONE;
  try {
    if (opts.whatsappUrl) waNum = extractWaNumber(opts.whatsappUrl);
  } catch (_) {}

  const lines = [
    "السلام عليكم فريق دعم BRISK 👋",
    "أحتاج مساعدة سريعة عبر المنصة:"
  ];
  if (opts.issue) lines.push(`• المشكلة: ${String(opts.issue).trim()}`);
  if (opts.studentName) lines.push(`• الاسم: ${String(opts.studentName).trim()}`);
  if (opts.memberCode) lines.push(`• رقم العضوية: ${String(opts.memberCode).trim()}`);
  if (opts.email) lines.push(`• البريد الإلكتروني: ${String(opts.email).trim()}`);
  if (opts.courseName) {
    const feePart = opts.fee ? ` (${String(opts.fee).trim()})` : "";
    lines.push(`• الدورة: ${String(opts.courseName).trim()}${feePart}`);
  }
  if (opts.notes) lines.push(`• تفاصيل إضافية: ${String(opts.notes).trim()}`);

  const msg = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${waNum}?text=${msg}`;
}

async function openBriskSmartWhatsApp(opts = {}) {
  let whatsappUrl = opts.whatsappUrl || null;
  if (!whatsappUrl) {
    try {
      if (window.BRISK && typeof window.BRISK.getSiteSettings === "function") {
        const ss = await window.BRISK.getSiteSettings();
        if (ss?.whatsapp_url) whatsappUrl = ss.whatsapp_url;
      } else if (window.sb) {
        const { data } = await window.sb.from("site_settings").select("whatsapp_url").eq("id", "default").maybeSingle();
        if (data?.whatsapp_url) whatsappUrl = data.whatsapp_url;
      }
    } catch (_) {}
  }
  const url = buildBriskWhatsAppHelpUrl({ ...opts, whatsappUrl });
  window.open(url, "_blank", "noopener,noreferrer");
}
