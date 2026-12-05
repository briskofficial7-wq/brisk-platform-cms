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
