/* ==========================================================================
   BRISK Platform - Shared Portal Shell, Auth Guard, BRISK Smart ID Engine,
   Facebook-Style Member Profile, Fullscreen Lightbox & Dynamic CMS
   ========================================================================== */
window.BRISK = (function () {
  let currentUser = null;
  let currentProfile = null;
  let notifications = [];
  let cmsPagesCache = null;
  let smartIdCache = null;
  let siteSettingsCache = null;
  let certTemplatesCache = null;
  let studentProgressCache = null;
  const DEFAULT_CERT_TEMPLATE = {
    id: "default",
    course_id: null,
    title_ar: "شهادة إتمام دورة تدريبية معتمدة",
    title_en: "Certificate of Completion",
    intro_text: "تشهد شركة BRISK للتطوير والتدريب بأن المتدرب/ة:",
    body_text: "قد اجتاز/ت بنجاح جميع متطلبات دورة «{course_title}» بواقع ({hours}) ساعة تدريبية وتطبيقية معتمدة.",
    extra_text: "",
    signer1_name: "م. أحمد أبو دقة",
    signer1_title: "المدير التنفيذي — BRISK",
    signer2_name: "إدارة الأكاديمية والتدريب",
    signer2_title: "شركة بريسك — BRISK",
    primary_color: "#4C2481",
    accent_color: "#e6b036",
    show_logo: true,
    show_qr: true,
    show_member_code: true,
    show_date: true,
    style_mode: "bilingual",
    bg_image_path: null,
    use_custom_bg: false,
    layout_config: {
      nameY: 46,
      courseY: 60,
      metaY: 71,
      qrX: 12,
      qrY: 74,
      qrSize: 82,
      textColor: "#4C2481",
      nameSize: 28,
      courseSize: 19
    }
  };
  const DEFAULT_SITE_SETTINGS = {
    id: "default",
    instagram_url: "https://instagram.com/brisk_2026",
    facebook_url: "https://facebook.com/BRISK.Official",
    whatsapp_url: "https://wa.me/970593696413",
    email: "briskofficial7@gmail.com",
    phone: "+970 59 369-6413",
    ai_edge_function_url: ""
  };
  let currentLang = localStorage.getItem("brisk_lang") || "ar";
  let currentOverlayPage = null;

  const CMS_STORAGE_BUCKET = "cms-media";
  const AVATAR_BUCKET = "avatars";
  const CMS_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];

  const DEFAULT_SMART_ID = {
    id: "default",
    photo_shape: "circle",
    photo_width: 118,
    photo_height: 118,
    photo_zoom: 1.0,
    photo_offset_x: 50,
    photo_offset_y: 50,
    photo_fit: "cover",
    photo_position: "top-center",
    show_department: true,
    show_join_date: true,
    show_status: true,
    show_qr: true,
    primary_color: "#4C2481",
    accent_color: "#e6b036",
    custom_logo_path: null
  };

  const ROLE_LABELS = {
    student: "طالب / متدرب",
    trainer: "مدرب معتمد",
    employee: "موظف",
    admin: "مدير",
    super_admin: "الإدارة العليا"
  };

  const ROLE_ROUTES = {
    student: "./student-portal.html",
    trainer: "./trainer-portal.html",
    employee: "./employee-portal.html",
    admin: "./admin-dashboard.html",
    super_admin: "./admin-dashboard.html"
  };

  const DEFAULT_CMS_PAGES = [
    { slug: "about",        title_ar: "من نحن",               title_en: "About Us",                    icon: "🏢", sort_order: 1,  is_visible: true },
    { slug: "why-brisk",    title_ar: "لماذا BRISK؟",         title_en: "Why BRISK?",                  icon: "⭐", sort_order: 2,  is_visible: true },
    { slug: "vision",       title_ar: "رؤيتنا",               title_en: "Our Vision",                  icon: "👁️", sort_order: 3,  is_visible: true },
    { slug: "mission",      title_ar: "رسالتنا",              title_en: "Our Mission",                 icon: "🎯", sort_order: 4,  is_visible: true },
    { slug: "goals",        title_ar: "أهدافنا",              title_en: "Our Goals",                   icon: "📌", sort_order: 5,  is_visible: true },
    { slug: "values",       title_ar: "قيمنا ومبادئنا",       title_en: "Our Values & Principles",     icon: "💎", sort_order: 6,  is_visible: true },
    { slug: "domains",      title_ar: "مجالات عملنا",         title_en: "Our Domains",                 icon: "💻", sort_order: 7,  is_visible: true },
    { slug: "services",     title_ar: "خدماتنا وحلولنا",      title_en: "Our Services & Solutions",    icon: "🛠️", sort_order: 8,  is_visible: true },
    { slug: "academy",      title_ar: "الأكاديمية التدريبية", title_en: "Training Academy",            icon: "🎓", sort_order: 9,  is_visible: true },
    { slug: "achievements", title_ar: "المشاريع والإنجازات",  title_en: "Projects & Achievements",     icon: "🏆", sort_order: 10, is_visible: true },
    { slug: "initiatives",  title_ar: "المبادرات المجتمعية",  title_en: "Community Initiatives",       icon: "🌱", sort_order: 11, is_visible: true },
    { slug: "partnerships", title_ar: "الشراكات والتعاون",    title_en: "Partnerships & Collaboration",icon: "🤝", sort_order: 12, is_visible: true },
    { slug: "articles",     title_ar: "المقالات والأخبار",    title_en: "Articles & News",             icon: "📰", sort_order: 13, is_visible: true },
    { slug: "faq",          title_ar: "الأسئلة الشائعة",      title_en: "FAQ",                         icon: "❓", sort_order: 14, is_visible: true },
    { slug: "team",         title_ar: "فريق العمل",           title_en: "Our Team",                    icon: "👥", sort_order: 15, is_visible: true },
    { slug: "contact",      title_ar: "تواصل معنا",           title_en: "Contact Us",                  icon: "📞", sort_order: 16, is_visible: true }
  ];

  const SLUG_ALIASES = { why: "why-brisk", fields: "domains", partners: "partnerships" };

  const STATUS_MAP = {
    pending: { label: "بانتظار المراجعة", cls: "badge-gold" },
    pending_review: { label: "قيد المراجعة", cls: "badge-gold" },
    awaiting_verification: { label: "بانتظار تأكيد البريد", cls: "badge-blue" },
    approved: { label: "معتمد", cls: "badge-green" },
    rejected: { label: "مرفوض", cls: "badge-red" },
    completed: { label: "مكتمل", cls: "badge-purple" },
    new: { label: "جديدة", cls: "badge-blue" },
    planning: { label: "قيد التخطيط", cls: "badge-blue" },
    in_progress: { label: "قيد التنفيذ", cls: "badge-gold" },
    on_hold: { label: "متوقف مؤقتاً", cls: "badge-gray" },
    needs_revision: { label: "تحتاج إلى تعديل", cls: "badge-red" },
    overdue: { label: "متأخرة", cls: "badge-red" },
    submitted: { label: "تم التسليم", cls: "badge-blue" },
    graded: { label: "تم التصحيح", cls: "badge-green" },
    pending_admin: { label: "بانتظار اعتماد الإدارة", cls: "badge-gold" },
    reviewed: { label: "تمت المراجعة", cls: "badge-green" },
    upcoming: { label: "قادم", cls: "badge-blue" },
    cancelled: { label: "ملغي", cls: "badge-red" },
    invited: { label: "مدعو", cls: "badge-gray" },
    confirmed: { label: "مؤكد الحضور", cls: "badge-green" },
    attended: { label: "حضر", cls: "badge-green" },
    absent: { label: "غائب", cls: "badge-red" },
    present: { label: "حاضر", cls: "badge-green" },
    late: { label: "متأخر", cls: "badge-gold" },
    excused: { label: "بعذر", cls: "badge-blue" },
    active: { label: "سارية ومفعّلة", cls: "badge-green" },
    suspended: { label: "موقوفة", cls: "badge-red" },
    ended: { label: "منتهية", cls: "badge-gray" }
  };

  const PRIORITY_MAP = {
    low: { label: "منخفضة", cls: "badge-gray" },
    medium: { label: "متوسطة", cls: "badge-blue" },
    high: { label: "عالية", cls: "badge-gold" },
    urgent: { label: "عاجلة", cls: "badge-red" }
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatDate(d) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString(currentLang === "en" ? "en-US" : "ar-EG", { year: "numeric", month: "short", day: "numeric" });
    } catch { return d; }
  }

  function formatDateTime(d) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleString(currentLang === "en" ? "en-US" : "ar-EG", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch { return d; }
  }

  function statusBadge(st) {
    const item = STATUS_MAP[st] || { label: st || "—", cls: "badge-gray" };
    return `<span class="badge ${item.cls}">${escapeHtml(item.label)}</span>`;
  }

  function priorityBadge(pr) {
    const item = PRIORITY_MAP[pr] || { label: pr || "—", cls: "badge-gray" };
    return `<span class="badge ${item.cls}">${escapeHtml(item.label)}</span>`;
  }

  function toast(msg, type = "info") {
    let box = document.getElementById("briskToastContainer");
    if (!box) {
      box = document.createElement("div");
      box.id = "briskToastContainer";
      box.className = "toast-container";
      document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("brisk_theme", theme);
    const btn = document.getElementById("briskThemeBtn");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  }

  function applyLang(lang) {
    currentLang = lang === "en" ? "en" : "ar";
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === "en" ? "ltr" : "rtl";
    localStorage.setItem("brisk_lang", currentLang);
    const btn = document.getElementById("briskLangBtn");
    if (btn) btn.textContent = currentLang === "en" ? "عربي" : "EN";
    document.querySelectorAll(".drawer-cms-item").forEach(el => {
      const slug = el.dataset.slug;
      const p = (cmsPagesCache || DEFAULT_CMS_PAGES).find(x => x.slug === slug);
      if (p) {
        el.textContent = `${p.icon || "📄"} ${currentLang === "en" ? (p.title_en || p.title_ar) : p.title_ar}`;
      }
    });
    if (currentOverlayPage && !["home", "profile", "card"].includes(currentOverlayPage)) {
      showInfoPage(currentOverlayPage);
    }
  }

  function toggleLang() {
    applyLang(currentLang === "ar" ? "en" : "ar");
  }

  function validateFile(file, allowedExts, maxMB = 15) {
    if (!file) return { ok: false, error: "لم يتم اختيار أي ملف." };
    const maxBytes = maxMB * 1024 * 1024;
    if (file.size > maxBytes) {
      return { ok: false, error: `حجم الملف يتجاوز الحد المسموح (${maxMB} ميجابايت).` };
    }
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (allowedExts && allowedExts.length && !allowedExts.includes(ext)) {
      return { ok: false, error: `صيغة الملف غير مدعومة. الصيغ المسموحة: ${allowedExts.join(", ")}` };
    }
    return { ok: true, ext };
  }

  async function uploadFile(bucket, path, file) {
    const { data, error } = await window.sb.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: true
    });
    if (error) throw error;
    return data.path;
  }

  async function getSignedUrl(bucket, path, expiresIn = 3600) {
    if (!path) return null;
    const { data, error } = await window.sb.storage.from(bucket).createSignedUrl(path, expiresIn);
    if (error) throw error;
    return data.signedUrl;
  }

  function getPublicUrl(bucket, path) {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;
    const { data } = window.sb.storage.from(bucket).getPublicUrl(path);
    return data?.publicUrl || null;
  }

  function getAvatarUrl(path) {
    return getPublicUrl(AVATAR_BUCKET, path);
  }

  function getVerifyUrl(type, code) {
    const base = new URL("./verify.html", window.location.href).href;
    return `${base}?type=${encodeURIComponent(type)}&code=${encodeURIComponent(code || "")}`;
  }

  function getCourseSmartUrl(courseId) {
    const base = new URL("./index.html", window.location.href).href;
    return `${base}?course=${encodeURIComponent(courseId || "")}`;
  }

  function goStudentTab(tab) {
    closeDrawer();
    const isStudentPage = window.location.pathname.includes("student-portal");
    if (isStudentPage && typeof window.switchTab === "function") {
      const infoOverlay = document.getElementById("briskInfoOverlay");
      const portalMain = document.getElementById("portalMainContent");
      if (infoOverlay) infoOverlay.classList.remove("active");
      if (portalMain) portalMain.style.display = "block";
      window.switchTab(tab);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.location.href = `./student-portal.html?tab=${encodeURIComponent(tab)}`;
    }
  }

  function getQrUrl(type, code, size = 180) {
    const verifyUrl = getVerifyUrl(type, code);
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&color=4C2481&bgcolor=FFFFFF&margin=4&data=${encodeURIComponent(verifyUrl)}`;
  }

  function getYouTubeEmbed(url) {
    if (!url) return null;
    const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
    return m ? `https://www.youtube.com/embed/${m[1]}` : null;
  }

  function exportCSV(filename, headers, rows) {
    const csvRows = [headers.join(",")];
    rows.forEach(r => {
      csvRows.push(r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
    });
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("open");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("open");
  }

  function openImageLightbox(src, caption = "") {
    if (!src) return;
    let lb = document.getElementById("briskLightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "briskLightbox";
      lb.className = "brisk-lightbox";
      lb.innerHTML = `
        <button class="brisk-lightbox-close" onclick="BRISK.closeImageLightbox()" aria-label="إغلاق">✕</button>
        <img id="briskLightboxImg" src="" alt="" />
        <div id="briskLightboxCap" class="brisk-lightbox-caption"></div>
      `;
      lb.addEventListener("click", (e) => {
        if (e.target === lb) closeImageLightbox();
      });
      document.body.appendChild(lb);
    }
    document.getElementById("briskLightboxImg").src = src;
    document.getElementById("briskLightboxCap").textContent = caption || "";
    lb.classList.add("open");
  }

  function closeImageLightbox() {
    document.getElementById("briskLightbox")?.classList.remove("open");
  }

  async function logAudit(action, targetTable, targetId, details = {}) {
    try {
      await window.sb.from("audit_logs").insert({
        actor_id: currentUser?.id,
        actor_email: currentProfile?.email || currentUser?.email,
        action,
        target_table: targetTable,
        target_id: String(targetId || ""),
        details
      });
    } catch (_) { /* non-blocking */ }
  }

  function normalizeSlug(slug) {
    return SLUG_ALIASES[slug] || slug;
  }

  async function getSmartIdSettings(forceRefresh = false) {
    if (smartIdCache && !forceRefresh) return smartIdCache;
    try {
      const { data, error } = await window.sb
        .from("smart_id_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();
      if (!error && data) {
        smartIdCache = { ...DEFAULT_SMART_ID, ...data };
        return smartIdCache;
      }
    } catch (_) {}
    smartIdCache = { ...DEFAULT_SMART_ID };
    return smartIdCache;
  }

  async function getSiteSettings(forceRefresh = false) {
    if (siteSettingsCache && !forceRefresh) return siteSettingsCache;
    try {
      const { data, error } = await window.sb
        .from("site_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();
      if (!error && data) {
        siteSettingsCache = { ...DEFAULT_SITE_SETTINGS, ...data };
        return siteSettingsCache;
      }
    } catch (_) {}
    siteSettingsCache = { ...DEFAULT_SITE_SETTINGS };
    return siteSettingsCache;
  }

  function renderSocialIconsHTML(settingsObj = null, langCode = null) {
    const s = { ...DEFAULT_SITE_SETTINGS, ...(siteSettingsCache || {}), ...(settingsObj || {}) };
    const isEn = (langCode || currentLang) === "en";
    const igSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`;
    const fbSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`;
    const waSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;
    const mailSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;

    const items = [
      s.instagram_url ? `<a href="${escapeHtml(s.instagram_url)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn instagram" aria-label="Instagram">${igSvg}<span>${isEn ? "Instagram" : "إنستغرام"}</span></a>` : "",
      s.facebook_url ? `<a href="${escapeHtml(s.facebook_url)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn facebook" aria-label="Facebook">${fbSvg}<span>${isEn ? "Facebook" : "فيسبوك"}</span></a>` : "",
      s.whatsapp_url ? `<a href="${escapeHtml(s.whatsapp_url)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn whatsapp" aria-label="WhatsApp">${waSvg}<span>${isEn ? "WhatsApp" : "واتساب"}</span></a>` : "",
      s.email ? `<a href="mailto:${escapeHtml(s.email)}" class="social-icon-btn email" aria-label="Email">${mailSvg}<span dir="ltr">${escapeHtml(s.email)}</span></a>` : ""
    ].filter(Boolean).join("");
    return items ? `<div class="social-icons-bar">${items}</div>` : "";
  }

  function ensureHtml2Canvas() {
    return new Promise((resolve, reject) => {
      if (typeof window.html2canvas === "function") return resolve(window.html2canvas);
      const sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      sc.onload = () => resolve(window.html2canvas);
      sc.onerror = () => reject(new Error("تعذر تحميل مكتبة التصدير كصورة."));
      document.head.appendChild(sc);
    });
  }

  async function downloadElementAsPng(elementId, filename = "BRISK-Card.png") {
    const el = document.getElementById(elementId);
    if (!el) return toast("تعذر العثور على العنصر للتحميل.", "error");
    try {
      toast("جاري تجهيز الصورة بدقة عالية (PNG)...", "info");
      const h2c = await ensureHtml2Canvas();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const canvas = await h2c(el, { scale: 3, useCORS: true, allowTaint: true, backgroundColor: "#ffffff", logging: false });
      const a = document.createElement("a");
      a.download = filename;
      a.href = canvas.toDataURL("image/png", 1.0);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast("تم تحميل الصورة بدقة عالية بنجاح!", "success");
    } catch (err) {
      toast("تعذر تحميل الصورة: " + (err.message || err), "error");
    }
  }

  async function renderElementToBlob(elementId, scale = 2.5) {
    const el = document.getElementById(elementId);
    if (!el) throw new Error("تعذر العثور على التصميم.");
    const h2c = await ensureHtml2Canvas();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const canvas = await h2c(el, { scale, useCORS: true, allowTaint: true, backgroundColor: "#ffffff", logging: false });
    return await new Promise((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error("تعذر تحويل التصميم إلى صورة.")), "image/png", 0.96);
    });
  }

  async function getCmsPages(forceRefresh = false) {
    if (cmsPagesCache && !forceRefresh) return cmsPagesCache;
    try {
      const { data, error } = await window.sb
        .from("cms_pages")
        .select("*")
        .order("sort_order", { ascending: true });
      if (!error && Array.isArray(data) && data.length) {
        const iconMap = Object.fromEntries(DEFAULT_CMS_PAGES.map(p => [p.slug, p.icon]));
        cmsPagesCache = data.map(p => ({ ...p, icon: p.icon || iconMap[p.slug] || "📄" }));
        return cmsPagesCache;
      }
    } catch (_) {}
    cmsPagesCache = DEFAULT_CMS_PAGES;
    return cmsPagesCache;
  }

  // =========================================================================
  // BRISK SMART ID LUXURY OFFICIAL RENDERER (310x480mm Proportion + 3x PNG)
  // =========================================================================
  function buildBriskEmblemSvg(primaryCol, accentCol, sizePx) {
    const p = primaryCol || "#4C2481";
    const g = accentCol || "#e6b036";
    return `<svg width="${sizePx}" height="${Math.round(sizePx * 0.96)}" viewBox="0 0 120 116" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
      <path d="M34 8H74C95 8 106 20 106 34C106 44 101 52 93 56H75C84 52 89 44 89 35C89 26 83 21 72 21H49V54H34V8Z" fill="${p}"/>
      <circle cx="26" cy="65" r="7.2" fill="${p}"/>
      <path d="M28 65H46C51 65 55 63 59 59.5" stroke="${p}" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M55 62L76 43" stroke="${g}" stroke-width="8.5"/>
      <polygon points="88,33 67.5,36 82,51.5" fill="${g}"/>
      <circle cx="26" cy="84" r="7.5" fill="${g}"/>
      <path fill-rule="evenodd" clip-rule="evenodd" d="M34 80C52 80 61 68 75 56H93C103 61 110 70 110 83C110 99 98 110 75 110H34V80ZM49 87V97H74C86 97 93 91 93 82C93 74 87 69 78 69C68 69 60 80 49 87Z" fill="${g}"/>
    </svg>`;
  }

  function buildBriskWordmarkSvg(primaryCol, accentCol, widthPx) {
    const p = primaryCol || "#4C2481";
    const g = accentCol || "#e6b036";
    const h = Math.round(widthPx * 0.21);
    return `<svg width="${widthPx}" height="${h}" viewBox="0 0 214 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;">
      <path fill-rule="evenodd" clip-rule="evenodd" d="M2 5H27C33.5 5 37.5 8.2 37.5 13.5C37.5 17.1 35.5 19.8 32 21C36.4 22.1 39 25.3 39 29.8C39 35.6 34.5 39 27.5 39H2V5ZM9.5 11.2V18.4H25.2C28.2 18.4 29.8 17.1 29.8 14.8C29.8 12.5 28.2 11.2 25.2 11.2H9.5ZM9.5 24.4V32.8H26C29.3 32.8 31.2 31.3 31.2 28.6C31.2 25.9 29.3 24.4 26 24.4H9.5Z" fill="${p}"/>
      <polygon points="69,24.5 78,24.5 88.5,39 79,39" fill="${g}"/>
      <path fill-rule="evenodd" clip-rule="evenodd" d="M51 5H76C83.2 5 88 9.2 88 15.8C88 21.8 83.8 25.8 77.2 26.4H58.5V39H51V5ZM58.5 11.4V20.2H74.8C78.4 20.2 80.3 18.6 80.3 15.8C80.3 13 78.4 11.4 74.8 11.4H58.5Z" fill="${p}"/>
      <rect x="101" y="5" width="7.8" height="34" rx="1" fill="${p}"/>
      <path d="M156 11.5H133.5C130.5 11.5 129 12.7 129 14.8C129 16.9 130.6 18.1 134 18.1H147C154.2 18.1 158.2 21.6 158.2 28.4C158.2 35.3 153.6 39 146 39H122V32.5H145.5C148.8 32.5 150.5 31.1 150.5 28.7C150.5 26.3 148.8 24.8 145.2 24.8H132.8C125.4 24.8 121.4 21.3 121.4 14.8C121.4 8.5 125.8 5 133.2 5H156V11.5Z" fill="${p}"/>
      <polygon points="178.5,21.5 198,5 208.5,5 186,24" fill="${g}"/>
      <path d="M171 5H178.8V39H171V5Z" fill="${p}"/>
      <polygon points="181.5,21 190.5,21 209.5,39 199.2,39" fill="${p}"/>
    </svg>`;
  }

  function getShapeCss(shape, w, h) {
    const sw = Math.max(60, Math.min(200, Number(w || 124)));
    const sh = Math.max(60, Math.min(200, Number(h || 124)));
    if (shape === "square") return `width:${sw}px;height:${sh}px;border-radius:4px;`;
    if (shape === "rounded") return `width:${sw}px;height:${sh}px;border-radius:18px;`;
    if (shape === "rectangle") return `width:${sw}px;height:${Math.round(sh * 1.15)}px;border-radius:12px;`;
    if (shape === "oval") return `width:${Math.round(sw * 0.92)}px;height:${Math.round(sh * 1.14)}px;border-radius:50%;`;
    if (shape === "hexagon") return `width:${sw}px;height:${sh}px;border-radius:0;clip-path:polygon(50% 0%,95% 25%,95% 75%,50% 100%,5% 75%,5% 25%);`;
    return `width:${sw}px;height:${sh}px;border-radius:50%;`;
  }

  function buildImgTransformStyle(zoom, posX, posY, fit) {
    const z = Math.max(0.5, Math.min(3, Number(zoom || 1)));
    const px = Math.max(0, Math.min(100, Number(posX ?? 50)));
    const py = Math.max(0, Math.min(100, Number(posY ?? 50)));
    const f = fit === "contain" ? "contain" : "cover";
    return `object-fit:${f};object-position:${px}% ${py}%;transform:scale(${z});transform-origin:${px}% ${py}%;`;
  }

  // =========================================================================
  // BRISK CONTINUOUS MEMBERSHIP TIERS, LOYALTY POINTS & CARD ELIGIBILITY
  // =========================================================================
  function computeStudentTier(completedCount = 0, cardUnlockedManually = false) {
    const cnt = Math.max(0, Number(completedCount || 0));
    const manual = !!cardUnlockedManually;
    if (cnt >= 10) {
      return {
        key: "elite",
        label: "نخبة وسفراء BRISK",
        shortLabel: "نخبة BRISK",
        icon: "👑",
        unlocked: true,
        nextTarget: null,
        nextLabel: "أعلى مستوى — استمر بجمع النقاط والساعات المعتمدة",
        progressPct: 100,
        headerBg: "linear-gradient(135deg, #2E1065 0%, #4C2481 55%, #B8860B 100%)",
        attestation: "👑 نخبة وسفراء شركة BRISK المعتمدون",
        perks: "بطاقة النخبة الملكية + هدايا وعروض حصرية + أولوية فرص التدريب العملي والتطوع"
      };
    }
    if (cnt >= 6) {
      const pct = Math.min(100, Math.round(((cnt - 6) / 4) * 100));
      return {
        key: "gold",
        label: "عضو متميّز — الذهبي",
        shortLabel: "عضو ذهبي",
        icon: "🥇",
        unlocked: true,
        nextTarget: 10,
        nextLabel: `المتبقي ${10 - cnt} دورات للترقية إلى «نخبة وسفراء BRISK»`,
        progressPct: Math.max(15, pct),
        headerBg: "linear-gradient(135deg, #4C2481 0%, #6D3B9E 55%, #C99118 100%)",
        attestation: "🥇 عضو متميّز (المستوى الذهبي) في شركة BRISK",
        perks: "بطاقة العضوية الذهبية + عروض وخصومات أعلى + مقاعد في الورش التطبيقية"
      };
    }
    if (cnt >= 3 || manual) {
      const pct = cnt >= 3 ? Math.min(100, Math.round(((cnt - 3) / 3) * 100)) : Math.round((cnt / 6) * 100);
      return {
        key: "silver",
        label: "عضو معتمد — الفضي",
        shortLabel: "عضو معتمد",
        icon: "🥈",
        unlocked: true,
        nextTarget: 6,
        nextLabel: `المتبقي ${Math.max(1, 6 - cnt)} دورات للترقية إلى «عضو متميّز — الذهبي»`,
        progressPct: Math.max(12, pct),
        headerBg: "linear-gradient(135deg, #4C2481 0%, #3A1B66 100%)",
        attestation: "✓ عضو معتمد وخريج رسمي في شركة BRISK",
        perks: "بطاقة العضوية الرسمية (QR) + أولوية التسجيل + خصومات أولية على الدورات القادمة"
      };
    }
    const pct = Math.round((cnt / 3) * 100);
    return {
      key: "trainee",
      label: "متدرب BRISK",
      shortLabel: "متدرب",
      icon: "🎓",
      unlocked: false,
      nextTarget: 3,
      nextLabel: `المتبقي ${3 - cnt} دورات معتمدة لتفعيل بطاقة العضوية الرسمية`,
      progressPct: pct,
      headerBg: "linear-gradient(135deg, #4C2481 0%, #3A1B66 100%)",
      attestation: "متدرب مسجّل في منظومة BRISK",
      perks: "الوصول الكامل لبوابة الطالب، الفواتير، وشهادات الدورات"
    };
  }

  async function fetchStudentProgress(forceRefresh = false, userIdOverride = null) {
    const uid = userIdOverride || currentUser?.id;
    if (!uid) return null;
    if (studentProgressCache && !forceRefresh && !userIdOverride) return studentProgressCache;
    try {
      const [enrRes, certRes] = await Promise.all([
        window.sb.from("enrollments").select("course_id, status, updated_at, created_at, courses(id, title, hours, skill_badge)").eq("student_id", uid).eq("status", "completed"),
        window.sb.from("certificates").select("course_id, certificate_code, issued_at, created_at, courses(id, title, hours, skill_badge)").eq("student_id", uid).eq("status", "approved")
      ]);
      const byCourse = new Map();
      (enrRes.data || []).forEach(e => {
        if (!e.course_id) return;
        byCourse.set(String(e.course_id), {
          course_id: e.course_id,
          title: e.courses?.title || "دورة تدريبية",
          hours: Number(e.courses?.hours || 0),
          skill_badge: e.courses?.skill_badge || null,
          completed_at: e.updated_at || e.created_at,
          certificate_code: null
        });
      });
      (certRes.data || []).forEach(c => {
        if (!c.course_id) return;
        const k = String(c.course_id);
        const prev = byCourse.get(k) || {};
        byCourse.set(k, {
          course_id: c.course_id,
          title: c.courses?.title || prev.title || "دورة تدريبية",
          hours: Number(c.courses?.hours ?? prev.hours ?? 0),
          skill_badge: c.courses?.skill_badge || prev.skill_badge || null,
          completed_at: c.issued_at || c.created_at || prev.completed_at,
          certificate_code: c.certificate_code
        });
      });

      const completedCourses = Array.from(byCourse.values());
      const completedCount = completedCourses.length;
      const totalHours = completedCourses.reduce((s, c) => s + Number(c.hours || 0), 0);
      const prof = (!userIdOverride || userIdOverride === currentUser?.id) ? (currentProfile || {}) : {};
      const manualSkills = Array.isArray(prof.skill_badges) ? prof.skill_badges : [];
      const skillSet = new Set([
        ...completedCourses.map(c => c.skill_badge).filter(Boolean),
        ...manualSkills.filter(Boolean)
      ]);
      const bonusPoints = Number(prof.bonus_points || 0);
      const briskPoints = (completedCount * 100) + bonusPoints;
      const tier = computeStudentTier(completedCount, prof.card_unlocked_manually === true);

      const prog = {
        completedCourses,
        completedCount,
        totalHours,
        briskPoints,
        bonusPoints,
        skillBadges: Array.from(skillSet),
        tier,
        cardUnlocked: tier.unlocked
      };
      if (!userIdOverride) studentProgressCache = prog;
      return prog;
    } catch (_) {
      const prof = currentProfile || {};
      const tier = computeStudentTier(0, prof.card_unlocked_manually === true);
      return {
        completedCourses: [],
        completedCount: 0,
        totalHours: 0,
        briskPoints: Number(prof.bonus_points || 0),
        bonusPoints: Number(prof.bonus_points || 0),
        skillBadges: Array.isArray(prof.skill_badges) ? prof.skill_badges : [],
        tier,
        cardUnlocked: tier.unlocked
      };
    }
  }

  function resolveProgressForProfile(p) {
    if (p && p._progress) return p._progress;
    if (p && (typeof p.completed_courses_count === "number" || typeof p.card_unlocked === "boolean")) {
      const cnt = Number(p.completed_courses_count || 0);
      const tier = computeStudentTier(cnt, p.card_unlocked_manually === true || (p.card_unlocked === true && cnt < 3));
      return {
        completedCourses: Array.isArray(p.completed_courses) ? p.completed_courses : [],
        completedCount: cnt,
        totalHours: Number(p.total_training_hours || 0),
        briskPoints: Number(p.brisk_points ?? (cnt * 100 + Number(p.bonus_points || 0))),
        skillBadges: Array.isArray(p.skill_badges) ? p.skill_badges : [],
        tier,
        cardUnlocked: p.card_unlocked === true || tier.unlocked
      };
    }
    if (studentProgressCache && currentProfile && p && p.id === currentProfile.id) {
      return studentProgressCache;
    }
    const tier = computeStudentTier(0, p?.card_unlocked_manually === true);
    return {
      completedCourses: [],
      completedCount: 0,
      totalHours: 0,
      briskPoints: Number(p?.bonus_points || 0),
      skillBadges: Array.isArray(p?.skill_badges) ? p.skill_badges : [],
      tier,
      cardUnlocked: tier.unlocked
    };
  }

  function renderTierProgressPanelHTML(prof, progObj = null, options = {}) {
    const p = prof || currentProfile || {};
    const prog = progObj || resolveProgressForProfile(p);
    const t = prog.tier;
    const cnt = prog.completedCount;
    const verifyHref = getVerifyUrl("member", p.membership_code || "");
    const steps = [
      { key: "trainee", icon: "🎓", title: "متدرب", req: "0–2 دورات", reached: true },
      { key: "silver",  icon: "🥈", title: "عضو معتمد", req: "3 دورات + البطاقة", reached: cnt >= 3 || p.card_unlocked_manually === true },
      { key: "gold",    icon: "🥇", title: "عضو ذهبي", req: "6 دورات", reached: cnt >= 6 },
      { key: "elite",   icon: "👑", title: "نخبة BRISK", req: "10+ دورات", reached: cnt >= 10 }
    ];

    return `
      <div class="tier-journey-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="tier-pill ${t.key}">${t.icon} ${escapeHtml(t.label)}</span>
            ${p.is_founding_member ? `<span class="founding-badge">🌟 الدفعة التأسيسية — أوائل BRISK</span>` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:800;">
            <span class="badge badge-gold">✨ ${prog.briskPoints} نقطة BRISK</span>
            <span class="badge badge-purple">⏱️ ${prog.totalHours} ساعة معتمدة</span>
            <span class="badge badge-green">🎓 ${cnt} دورات منجزة</span>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
          <strong style="color:var(--purple);">${escapeHtml(t.nextLabel)}</strong>
          <span style="font-weight:900;color:var(--text);">${t.nextTarget ? `${cnt} / ${t.nextTarget}` : `${cnt} دورات`}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${t.progressPct}%;"></div></div>

        <div class="tier-milestones">
          ${steps.map(st => `
            <div class="tier-step ${st.reached ? "reached" : ""} ${t.key === st.key ? "current" : ""}">
              <span class="step-icon">${st.icon}</span>
              <strong>${st.title}</strong>
              <small>${st.req}</small>
            </div>
          `).join("")}
        </div>

        ${prog.skillBadges.length ? `
          <div style="margin-top:12px;">
            <small style="font-weight:800;color:var(--text-muted);">🏅 أوسمة التخصصات المكتسبة:</small>
            <div class="skill-badges-wrap">
              ${prog.skillBadges.map(sb => `<span class="skill-badge-chip">🏅 ${escapeHtml(sb)}</span>`).join("")}
            </div>
          </div>
        ` : ""}

        ${options.showActions ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
            <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm">👁️ فتح السجل الأكاديمي الموثّق (QR)</a>
            <button type="button" class="btn btn-outline btn-sm" onclick="navigator.clipboard?.writeText('${escapeHtml(verifyHref)}').then(()=>BRISK.toast('تم نسخ رابط سجلك الموثّق لوضعه في الـ CV أو LinkedIn!','success'))">🔗 نسخ رابط السجل (CV / LinkedIn)</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.showInfoPage('card')">${t.unlocked ? "🪪 عرض بطاقة العضوية الرسمية" : `🔒 حالة بطاقة العضوية (${cnt}/3)`}</button>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderLockedStudentCardHTML(prof, progObj = null) {
    const p = prof || currentProfile || {};
    const prog = progObj || resolveProgressForProfile(p);
    const cnt = prog.completedCount;
    const rem = Math.max(1, 3 - cnt);
    const pct = Math.min(100, Math.round((cnt / 3) * 100));
    const verifyHref = getVerifyUrl("member", p.membership_code || "");

    return `
      <div class="locked-id-card">
        <div class="locked-id-icon">🔒</div>
        <h3 style="color:var(--purple);font-size:20px;font-weight:900;margin-bottom:6px;">بطاقة العضوية الرسمية مقفلة حالياً</h3>
        <div style="margin-bottom:10px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
          <span class="tier-pill trainee">🎓 متدرب BRISK</span>
          ${p.is_founding_member ? `<span class="founding-badge">🌟 الدفعة التأسيسية — أوائل BRISK</span>` : ""}
        </div>
        <p class="course-desc" style="max-width:430px;margin:0 auto 16px;line-height:1.8;">
          حرصاً على هيبة وموثوقية عضوية <strong>BRISK</strong>، تُفعَّل بطاقة العضوية المربعة الرسمية تلقائياً فور إتمامك <strong>3 دورات تدريبية معتمدة</strong>، لتنطلق بعدها في مسار الترقيات المستمر (<strong>الفضي ← الذهبي ← النخبة</strong>).
        </p>

        <div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:16px;text-align:right;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:13.5px;margin-bottom:8px;">
            <strong style="color:var(--purple);">تقدمك نحو تفعيل البطاقة الرسمية:</strong>
            <span class="badge badge-purple" style="font-size:13px;">${cnt} / 3 دورات</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
          <div class="course-desc" style="margin-top:8px;font-size:12.5px;">
            المتبقي لك <strong>${rem} ${rem === 1 ? "دورة واحدة" : "دورات"}</strong> فقط لفتح بطاقة «عضو معتمد — الفضي» والاستفادة من العروض والأولوية في الورش.
          </div>
        </div>

        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <a href="./student-portal.html?tab=courses" class="btn btn-primary btn-sm">🎓 تصفح الدورات والتسجيل الآن</a>
          <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm">📚 عرض سجلي الأكاديمي الموثّق</a>
        </div>
      </div>
    `;
  }

  function renderStudentOfficialFrontHTML(p, cfg) {
    const prim = cfg.primary_color || "#4C2481";
    const gold = cfg.accent_color || "#e6b036";
    const code = p.membership_code || p.temp_application_code || "BRISK-2026-PENDING";
    const av = getAvatarUrl(p.avatar_path);
    const initial = (p.full_name || p.email || "B").trim().charAt(0);
    const isActive = p.is_active !== false && p.membership_status !== "suspended" && p.account_status !== "suspended" && p.account_status !== "rejected";
    const customLogoUrl = cfg.custom_logo_path ? getPublicUrl(CMS_STORAGE_BUCKET, cfg.custom_logo_path) : null;

    const prog = resolveProgressForProfile(p);
    const tier = prog.tier;
    const avSet = p.avatar_settings || {};
    const imgCss = buildImgTransformStyle(avSet.zoom ?? 1, avSet.posX ?? 50, avSet.posY ?? 50, avSet.fit || "cover");

    const regionVal = (p.region || "").trim();
    const univVal = (p.university || p.department || "").trim();
    const collegeVal = (p.college || "").trim();
    const majorVal = (p.major || p.job_title || "").trim();

    const logoBlock = customLogoUrl
      ? `<img src="${escapeHtml(customLogoUrl)}" alt="BRISK" style="height:30px;max-width:96px;object-fit:contain;background:#fff;padding:2px 6px;border-radius:7px;" />`
      : `<div style="display:inline-flex;align-items:center;gap:6px;background:#FFFFFF;padding:4px 9px;border-radius:9px;direction:ltr;">
           ${buildBriskEmblemSvg(prim, gold, 24)}
           ${buildBriskWordmarkSvg(prim, gold, 54)}
         </div>`;

    return `
      <div style="width:330px;height:536px;position:relative;background:#FFFFFF;color:#1F1A2E;font-family:'Tajawal',Arial,sans-serif;overflow:hidden;border:1.5px solid rgba(76,36,129,0.22);border-radius:16px;display:flex;flex-direction:column;">
        <!-- Tier-Aware Official Header Bar -->
        <div style="background:${tier.headerBg};color:#FFFFFF;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid ${gold};flex-shrink:0;">
          <div style="text-align:right;">
            <div style="font-size:13px;font-weight:900;line-height:1.25;">${tier.icon} ${escapeHtml(tier.label)}</div>
            <div style="font-size:10px;color:#FDE6A8;font-weight:700;">شركة بريسك — BRISK Official</div>
          </div>
          ${logoBlock}
        </div>

        <!-- Subtle Background Watermark -->
        <div style="position:absolute;top:56%;left:50%;transform:translate(-50%,-50%);opacity:0.04;pointer-events:none;z-index:0;">
          ${buildBriskEmblemSvg(prim, gold, 200)}
        </div>

        <!-- Body -->
        <div style="position:relative;z-index:2;flex:1;padding:10px 16px 8px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;gap:6px;">
          <!-- LARGE SQUARE STUDENT PHOTO -->
          <div style="padding:3px;background:linear-gradient(135deg, ${prim}, ${gold});border-radius:12px;box-shadow:0 10px 24px -8px rgba(76,36,129,0.28);">
            <div class="smart-id-photo-box" style="width:138px;height:142px;border-radius:9px;border:2.5px solid #FFFFFF;background:#F4F0FA;">
              ${av
                ? `<img src="${escapeHtml(av)}" alt="${escapeHtml(p.full_name || "عضو BRISK")}" style="${imgCss}" crossorigin="anonymous" />`
                : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:${prim};">
                     ${buildBriskEmblemSvg(prim, gold, 54)}
                     <span style="font-size:10px;font-weight:900;color:${prim};">${escapeHtml(tier.shortLabel)}</span>
                   </div>`
              }
            </div>
          </div>

          <!-- Student Name + Official Tier Attestation + Founding Badge -->
          <div style="text-align:center;width:100%;">
            <div style="font-size:18px;font-weight:900;color:${prim};line-height:1.22;">${escapeHtml(p.full_name || p.email || "عضو BRISK")}</div>
            <div style="margin-top:4px;display:inline-flex;align-items:center;gap:4px;padding:2.5px 11px;border-radius:999px;background:rgba(230,176,54,0.22);border:1px solid ${gold};color:#7A4F00;font-size:10.5px;font-weight:900;">
              ${escapeHtml(tier.attestation)}
            </div>
            <div style="margin-top:5px;display:flex;justify-content:center;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="display:inline-block;padding:2.5px 11px;border-radius:8px;background:#F4F0FA;border:1px dashed ${prim};color:${prim};font-family:monospace,'Tajawal',sans-serif;font-size:12px;font-weight:900;letter-spacing:0.6px;" dir="ltr">
                ${escapeHtml(code)}
              </span>
              ${p.is_founding_member ? `<span style="display:inline-block;padding:2.5px 9px;border-radius:8px;background:#4C2481;color:#FDE6A8;font-size:9.8px;font-weight:900;">🌟 الدفعة التأسيسية</span>` : ""}
            </div>
          </div>

          <!-- Complete Student Details Box (Hides empty optional fields cleanly) -->
          <div style="width:100%;font-size:11px;color:#3E3952;background:#FAF8FE;border:1px solid #EAE4F5;border-radius:12px;padding:7px 11px;display:flex;flex-direction:column;gap:3px;">
            ${regionVal ? `<div style="display:flex;justify-content:space-between;gap:8px;"><strong style="color:${prim};white-space:nowrap;">المنطقة:</strong><span style="font-weight:700;text-align:left;">${escapeHtml(regionVal)}</span></div>` : ""}
            ${univVal ? `<div style="display:flex;justify-content:space-between;gap:8px;${regionVal ? "border-top:1px solid #EFEBF8;padding-top:2.5px;" : ""}"><strong style="color:${prim};white-space:nowrap;">الجامعة:</strong><span style="font-weight:700;text-align:left;">${escapeHtml(univVal)}</span></div>` : ""}
            ${collegeVal ? `<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid #EFEBF8;padding-top:2.5px;"><strong style="color:${prim};white-space:nowrap;">الكلية:</strong><span style="font-weight:600;text-align:left;">${escapeHtml(collegeVal)}</span></div>` : ""}
            ${majorVal ? `<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid #EFEBF8;padding-top:2.5px;"><strong style="color:${prim};white-space:nowrap;">التخصص:</strong><span style="font-weight:700;text-align:left;">${escapeHtml(majorVal)}</span></div>` : ""}
            <div style="display:flex;justify-content:space-between;gap:8px;${(regionVal || univVal || majorVal) ? "border-top:1px solid #EFEBF8;padding-top:2.5px;" : ""}">
              <strong style="color:${prim};white-space:nowrap;">السجل المعتمد:</strong>
              <span style="font-weight:800;color:${prim};">${prog.completedCount} دورات • ${prog.totalHours} ساعة</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid #EFEBF8;padding-top:2.5px;">
              <strong style="color:${prim};white-space:nowrap;">تاريخ العضوية:</strong>
              <span>${escapeHtml(formatDate(p.joined_at || p.created_at))}</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid #EFEBF8;padding-top:2.5px;">
              <strong style="color:${prim};white-space:nowrap;">حالة العضوية:</strong>
              <span style="font-weight:900;color:${isActive ? "#15803D" : "#B91C1C"};">${isActive ? "● سارية ومعتمدة" : "● غير سارية"}</span>
            </div>
          </div>
        </div>

        <!-- Bottom Official Strip -->
        <div style="background:${prim};color:#FDE6A8;font-size:9px;font-weight:800;text-align:center;padding:6px 10px;letter-spacing:0.8px;flex-shrink:0;" dir="ltr">
          BRISK CERTIFIED MEMBER • INNOVATE • DEVELOP • SECURE
        </div>
      </div>
    `;
  }

  function renderSmartIdFrontHTML(prof, cfgOverride = null) {
    const p = prof || currentProfile || {};
    const cfg = { ...DEFAULT_SMART_ID, ...(smartIdCache || {}), ...(cfgOverride || {}) };

    // Use dedicated Official Large-Square Student Membership Card for students (unless overridden explicitly in studio)
    if (p.role === "student" && !cfgOverride) {
      return renderStudentOfficialFrontHTML(p, cfg);
    }

    const prim = cfg.primary_color || "#4C2481";
    const gold = cfg.accent_color || "#e6b036";
    const code = p.membership_code || p.temp_application_code || "BRISK-PENDING";
    const av = getAvatarUrl(p.avatar_path);
    const initial = (p.full_name || p.email || "B").trim().charAt(0);
    const roleLabel = ROLE_LABELS[p.role] || p.membership_type || "عضو";
    const deptOrUni = p.department || p.university || "BRISK";
    const titleOrMajor = p.job_title || p.major || roleLabel;
    const isActive = p.is_active !== false && p.membership_status !== "suspended" && p.account_status !== "suspended" && p.account_status !== "rejected";
    const customLogoUrl = cfg.custom_logo_path ? getPublicUrl(CMS_STORAGE_BUCKET, cfg.custom_logo_path) : null;

    const avSet = p.avatar_settings || {};
    const effZoom = Number(cfg.photo_zoom ?? avSet.zoom ?? 1);
    const effX = Number(cfg.photo_offset_x ?? avSet.posX ?? 50);
    const effY = Number(cfg.photo_offset_y ?? avSet.posY ?? 50);
    const effFit = cfg.photo_fit || avSet.fit || "cover";

    const shapeCss = getShapeCss(cfg.photo_shape, cfg.photo_width, cfg.photo_height);
    const imgCss = buildImgTransformStyle(effZoom, effX, effY, effFit);
    const posAlign = cfg.photo_position === "top-right" ? "flex-start"
      : cfg.photo_position === "top-left" ? "flex-end" : "center";
    const isCenterLayout = cfg.photo_position === "center";

    const logoHTML = customLogoUrl
      ? `<img src="${escapeHtml(customLogoUrl)}" alt="BRISK" style="height:34px;max-width:124px;object-fit:contain;display:block;" />`
      : `<div style="display:inline-flex;align-items:center;gap:7px;direction:ltr;">
           ${buildBriskEmblemSvg(prim, gold, 32)}
           <div style="display:flex;flex-direction:column;align-items:flex-start;line-height:1;">
             ${buildBriskWordmarkSvg(prim, gold, 72)}
             <span style="font-size:6.2px;font-weight:800;letter-spacing:1.6px;color:${gold};margin-top:3px;">OFFICIAL MEMBER ID</span>
           </div>
         </div>`;

    const photoHTML = `
      <div style="display:flex;justify-content:${posAlign};width:100%;">
        <div style="padding:3.5px;background:linear-gradient(135deg, ${gold}, ${prim});border-radius:${cfg.photo_shape === 'circle' || cfg.photo_shape === 'oval' ? '9999px' : cfg.photo_shape === 'rounded' ? '20px' : cfg.photo_shape === 'rectangle' ? '14px' : '6px'};box-shadow:0 12px 26px -8px rgba(76,36,129,0.28);${cfg.photo_shape === 'hexagon' ? 'background:transparent;padding:0;' : ''}">
          <div class="smart-id-photo-box" style="${shapeCss}background:#F6F4FA;border:2px solid #FFFFFF;">
            ${av ? `<img src="${escapeHtml(av)}" alt="${escapeHtml(p.full_name || "BRISK")}" style="${imgCss}" crossorigin="anonymous" />` : escapeHtml(initial)}
          </div>
        </div>
      </div>
    `;

    const infoBlock = `
      <div style="text-align:center;width:100%;">
        <div style="font-size:19.5px;font-weight:900;color:${prim};line-height:1.22;">${escapeHtml(p.full_name || p.email || "عضو BRISK")}</div>
        <div style="font-size:12px;font-weight:700;color:#453F5E;margin-top:3px;">${escapeHtml(titleOrMajor)}</div>
        <div style="width:44px;height:3px;background:linear-gradient(90deg, ${prim}, ${gold});border-radius:99px;margin:7px auto 8px;"></div>
        <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 13px;border-radius:999px;background:#F5F1FC;border:1px solid rgba(76,36,129,0.22);color:${prim};font-family:monospace,'Tajawal',sans-serif;font-size:12.5px;font-weight:900;letter-spacing:0.6px;" dir="ltr">
          ${escapeHtml(code)}
        </div>
      </div>
    `;

    const metaRows = `
      <div style="width:100%;font-size:11.3px;color:#4B4662;background:#FAF8FE;border:1px solid #ECE7F6;border-radius:12px;padding:8px 11px;display:flex;flex-direction:column;gap:4px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="color:${prim};">الصفة الرسمية</strong><span style="font-weight:700;">${escapeHtml(roleLabel)}</span>
        </div>
        ${cfg.show_department !== false ? `<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #EFEBF8;padding-top:3px;"><strong style="color:${prim};">القسم / الجهة</strong><span style="font-weight:600;">${escapeHtml(deptOrUni)}</span></div>` : ""}
        ${p.region ? `<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #EFEBF8;padding-top:3px;"><strong style="color:${prim};">المنطقة</strong><span>${escapeHtml(p.region)}</span></div>` : ""}
        ${cfg.show_join_date !== false ? `<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #EFEBF8;padding-top:3px;"><strong style="color:${prim};">تاريخ العضوية</strong><span>${escapeHtml(formatDate(p.joined_at || p.created_at))}</span></div>` : ""}
        ${cfg.show_status !== false ? `<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #EFEBF8;padding-top:3px;"><strong style="color:${prim};">حالة البطاقة</strong><span style="font-weight:800;color:${isActive ? "#15803D" : "#B91C1C"};">${isActive ? "● سارية ومعتمدة" : "● غير سارية"}</span></div>` : ""}
      </div>
    `;

    return `
      <div style="width:330px;height:536px;position:relative;background:#FFFFFF;color:#1F1A2E;font-family:'Tajawal',Arial,sans-serif;overflow:hidden;border:1px solid rgba(76,36,129,0.14);border-radius:16px;">
        <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 330 536" preserveAspectRatio="none">
          <rect x="0" y="0" width="330" height="5" fill="${prim}" />
          <rect x="210" y="0" width="120" height="5" fill="${gold}" />
          <polygon points="0,0 58,0 0,58" fill="${prim}" />
          <polygon points="58,0 67,0 0,67 0,58" fill="${gold}" />
          <polygon points="330,468 330,536 262,536" fill="${prim}" />
          <polygon points="330,454 330,461 255,536 248,536" fill="${gold}" />
        </svg>
        <div style="position:absolute;top:52%;left:50%;transform:translate(-50%,-50%);opacity:0.045;pointer-events:none;">
          ${buildBriskEmblemSvg(prim, gold, 195)}
        </div>
        <div style="position:relative;z-index:2;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:18px 20px 14px;">
          <div style="display:flex;justify-content:flex-start;align-items:center;">${logoHTML}</div>
          ${isCenterLayout ? `${infoBlock}${photoHTML}` : `${photoHTML}${infoBlock}`}
          ${metaRows}
          <div style="text-align:left;font-size:8px;font-weight:800;color:#7C7696;letter-spacing:1.1px;" dir="ltr">BRISK • INNOVATE • DEVELOP • SECURE</div>
        </div>
      </div>
    `;
  }

  function renderSmartIdBackHTML(prof, cfgOverride = null) {
    const p = prof || currentProfile || {};
    const cfg = { ...DEFAULT_SMART_ID, ...(smartIdCache || {}), ...(cfgOverride || {}) };
    const prim = cfg.primary_color || "#4C2481";
    const gold = cfg.accent_color || "#e6b036";
    const code = p.membership_code || p.temp_application_code || "BRISK-PENDING";
    const qrSrc = getQrUrl("member", code, 210);
    const customLogoUrl = cfg.custom_logo_path ? getPublicUrl(CMS_STORAGE_BUCKET, cfg.custom_logo_path) : null;
    const isStudent = p.role === "student";

    return `
      <div style="width:330px;height:536px;position:relative;background:#FFFFFF;color:#1F1A2E;font-family:'Tajawal',Arial,sans-serif;overflow:hidden;border:1px solid rgba(76,36,129,0.14);border-radius:16px;">
        <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 330 536" preserveAspectRatio="none">
          <rect x="0" y="0" width="330" height="5" fill="${prim}" />
          <rect x="0" y="0" width="120" height="5" fill="${gold}" />
          <polygon points="330,0 280,0 330,50" fill="${prim}" />
          <polygon points="280,0 272,0 330,58 330,50" fill="${gold}" />
          <polygon points="0,472 0,536 64,536" fill="${prim}" />
          <polygon points="0,458 0,465 71,536 78,536" fill="${gold}" />
        </svg>
        <div style="position:relative;z-index:2;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:28px 22px 18px;text-align:center;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:7px;">
            ${customLogoUrl
              ? `<img src="${escapeHtml(customLogoUrl)}" alt="BRISK" style="height:76px;max-width:185px;object-fit:contain;" />`
              : `${buildBriskEmblemSvg(prim, gold, 80)}${buildBriskWordmarkSvg(prim, gold, 132)}`
            }
            <div style="font-size:11.5px;font-weight:800;color:${prim};margin-top:3px;">
              ${isStudent ? "شهادة عضوية طالب مسجّل في شركة BRISK" : "بطاقة عضوية ذكية رسمية معتمدة"}
            </div>
            <div style="font-size:10px;color:#5F5A72;max-width:255px;line-height:1.55;">
              ${isStudent ? "تؤكد شركة BRISK أن حامل هذه البطاقة طالب مسجّل ومعتمد في منظومتها وبرامجها التدريبية الرسمية." : "هذه البطاقة رسمية ومعتمدة لتمثيل عضو منظومة BRISK."}
            </div>
            <div style="width:44px;height:2.5px;background:${gold};border-radius:99px;"></div>
          </div>

          ${cfg.show_qr !== false ? `
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="position:relative;padding:9px;background:#FFFFFF;border-radius:12px;border:1px solid rgba(76,36,129,0.14);box-shadow:0 10px 24px -10px rgba(76,36,129,0.22);">
                <span style="position:absolute;top:-2px;left:-2px;width:12px;height:12px;border-top:2.5px solid ${gold};border-left:2.5px solid ${gold};border-top-left-radius:6px;"></span>
                <span style="position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-top:2.5px solid ${prim};border-right:2.5px solid ${prim};border-top-right-radius:6px;"></span>
                <span style="position:absolute;bottom:-2px;left:-2px;width:12px;height:12px;border-bottom:2.5px solid ${prim};border-left:2.5px solid ${prim};border-bottom-left-radius:6px;"></span>
                <span style="position:absolute;bottom:-2px;right:-2px;width:12px;height:12px;border-bottom:2.5px solid ${gold};border-right:2.5px solid ${gold};border-bottom-right-radius:6px;"></span>
                <img src="${escapeHtml(qrSrc)}" alt="QR ${escapeHtml(code)}" style="width:104px;height:104px;display:block;" crossorigin="anonymous" />
              </div>
              <div style="font-size:10px;font-weight:800;color:${prim};max-width:240px;line-height:1.5;">
                امسح الرمز للتحقق الفوري من سريان العضوية وفتح الملف الرقمي
              </div>
            </div>
          ` : `<div style="font-size:12px;color:#64607A;">رمز العضوية: <strong dir="ltr">${escapeHtml(code)}</strong></div>`}

          <div style="width:100%;border-top:1px solid #ECE7F6;padding-top:10px;display:flex;flex-direction:column;align-items:center;gap:2px;">
            <div style="font-size:10px;font-weight:700;color:#524E68;" dir="ltr">briskofficial7@gmail.com | +970 59 369-6413</div>
            <svg width="74" height="17" viewBox="0 0 120 32" fill="none" style="margin-top:3px;"><path d="M12 24C22 12 31 6 35 16C39 25 46 9 54 12C62 15 58 24 68 20C78 16 88 12 108 15" stroke="${prim}" stroke-width="1.8" stroke-linecap="round"/></svg>
            <div style="width:88px;height:1px;background:rgba(76,36,129,0.22);"></div>
            <div style="font-size:9.8px;font-weight:800;color:${prim};margin-top:2px;">الإدارة التنفيذية — BRISK</div>
            <div style="font-size:8.5px;color:#7C7696;">ابتكر • طوّر • أمّن</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMembershipCardHTML(prof, cfgOverride = null, options = {}) {
    const p = prof || currentProfile || {};
    const prog = p.role === "student" ? resolveProgressForProfile(p) : null;
    if (p.role === "student" && prog && !prog.cardUnlocked && !options.forceAdminPreview) {
      return renderLockedStudentCardHTML(p, prog);
    }
    const code = p.membership_code || p.temp_application_code || "BRISK-ID";
    const verifyHref = getVerifyUrl("member", code);
    const uid = "sid_" + Math.random().toString(36).slice(2, 8);
    const frontId = uid + "_front";
    const backId = uid + "_back";
    const frontHtml = renderSmartIdFrontHTML(p, cfgOverride);
    const backHtml = renderSmartIdBackHTML(p, cfgOverride);

    if (options.dual) {
      return `
        <div class="smart-id-wrapper">
          <div class="smart-id-dual">
            <div style="text-align:center;">
              <div class="course-desc no-print" style="margin-bottom:6px;font-weight:700;">الوجه الأمامي</div>
              <div id="${frontId}" class="smart-id-static">${frontHtml}</div>
            </div>
            <div style="text-align:center;">
              <div class="course-desc no-print" style="margin-bottom:6px;font-weight:700;">الوجه الخلفي (QR)</div>
              <div id="${backId}" class="smart-id-static">${backHtml}</div>
            </div>
          </div>
          ${options.hideActions ? "" : `
            <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.downloadElementAsPng('${frontId}', '${escapeHtml(code)}-front.png')">📸 تحميل الأمامي (PNG)</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="BRISK.downloadElementAsPng('${backId}', '${escapeHtml(code)}-back.png')">📸 تحميل الخلفي (PNG)</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة البطاقة</button>
              <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 فتح الملف الرقمي (QR)</a>
            </div>
          `}
        </div>
      `;
    }

    return `
      <div class="smart-id-wrapper">
        <div class="smart-id-scene" onclick="document.getElementById('${uid}').classList.toggle('flipped')" title="انقر لقلب البطاقة">
          <div id="${uid}" class="smart-id-flipper">
            <div id="${frontId}" class="smart-id-face front">${frontHtml}</div>
            <div id="${backId}" class="smart-id-face back">${backHtml}</div>
          </div>
        </div>
        ${options.hideActions ? "" : `
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('${uid}').classList.toggle('flipped')">🔄 قلب البطاقة</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.downloadElementAsPng('${frontId}', '${escapeHtml(code)}-front.png')">📸 تحميل PNG</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة</button>
            <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 تحقق QR</a>
          </div>
        `}
      </div>
    `;
  }

  // =========================================================================
  // BRISK CUSTOMIZABLE CERTIFICATE TEMPLATE ENGINE (PER-COURSE + DEFAULT)
  // =========================================================================
  async function getCertificateTemplates(forceRefresh = false) {
    if (certTemplatesCache && !forceRefresh) return certTemplatesCache;
    try {
      const { data, error } = await window.sb.from("certificate_templates").select("*");
      if (!error && Array.isArray(data)) {
        certTemplatesCache = data;
        return certTemplatesCache;
      }
    } catch (_) {}
    certTemplatesCache = [];
    return certTemplatesCache;
  }

  function resolveCertTemplate(courseId = null, listOverride = null) {
    const list = Array.isArray(listOverride) ? listOverride : (certTemplatesCache || []);
    const globalDef = list.find(t => t.id === "default" || !t.course_id) || {};
    const courseTpl = courseId ? (list.find(t => String(t.course_id) === String(courseId) || String(t.id) === String(courseId)) || {}) : {};
    const clean = (obj) => Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => v !== null && v !== undefined));
    return { ...DEFAULT_CERT_TEMPLATE, ...clean(globalDef), ...clean(courseTpl) };
  }

  function interpolateCertText(tplStr, vars) {
    if (!tplStr) return "";
    return String(tplStr)
      .replace(/\{student_name\}/g, vars.student_name || "")
      .replace(/\{course_title\}/g, vars.course_title || "")
      .replace(/\{hours\}/g, String(vars.hours ?? 0))
      .replace(/\{date\}/g, vars.date || "")
      .replace(/\{cert_code\}/g, vars.cert_code || "")
      .replace(/\{member_code\}/g, vars.member_code || "");
  }

  // =========================================================================
  // BRISK AI TRANSLATION, TRANSLITERATION & VISUAL GENERATION ENGINE
  // =========================================================================
  const AR_NAME_DICT = {
    "محمد": "Mohammed", "أحمد": "Ahmed", "احمد": "Ahmed", "رأفت": "Rafat", "رافت": "Rafat",
    "مالك": "Malik", "أبو": "Abu", "ابو": "Abu", "عجيرم": "Agiram", "دقة": "Daqqa", "دقه": "Daqqa",
    "حماد": "Hammad", "براء": "Baraa", "عبدالرحمن": "Abdulrahman", "عبد": "Abdul", "الرحمن": "Rahman",
    "الأسطل": "Al-Astal", "الاسطل": "Al-Astal", "منة": "Menna", "منه": "Menna", "مصطفى": "Mustafa",
    "إيمان": "Eman", "ايمان": "Eman", "رزق": "Rizq", "رغد": "Raghad", "فرحانة": "Farhana",
    "نصر": "Nasr", "السرسك": "Al-Sarsak", "أيمن": "Ayman", "ايمن": "Ayman", "حافظ": "Hafez",
    "بركة": "Baraka", "بركه": "Baraka", "عيسى": "Issa", "خالد": "Khaled", "عمر": "Omar",
    "علي": "Ali", "يوسف": "Youssef", "إبراهيم": "Ibrahim", "ابراهيم": "Ibrahim", "محمود": "Mahmoud",
    "سارة": "Sara", "نور": "Nour", "لينا": "Lina", "مريم": "Mariam", "فاطمة": "Fatima",
    "أسامة": "Osama", "اسامة": "Osama", "طارق": "Tarek", "بلال": "Bilal", "حسن": "Hassan",
    "حسين": "Hussein", "كريم": "Karim", "رامي": "Rami", "سامي": "Sami", "م.": "Eng.", "د.": "Dr."
  };

  function transliterateArabicToEnglish(text) {
    if (!text) return "";
    const raw = String(text).trim();
    if (!/[\u0600-\u06FF]/.test(raw)) return raw;
    const charMap = {
      "أ": "A", "إ": "E", "آ": "A", "ا": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "j",
      "ح": "h", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "س": "s", "ش": "sh",
      "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "q",
      "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "a", "و": "w", "ي": "y",
      "ى": "a", "ئ": "e", "ؤ": "o", "ء": ""
    };
    return raw.split(/\s+/).map(word => {
      if (AR_NAME_DICT[word]) return AR_NAME_DICT[word];
      if (!/[\u0600-\u06FF]/.test(word)) return word;
      let w = word;
      let prefix = "";
      if (w.startsWith("ال") && w.length > 3) { prefix = "Al-"; w = w.slice(2); }
      let out = "";
      for (const ch of w) out += (charMap[ch] !== undefined ? charMap[ch] : ch);
      out = out.replace(/[^a-zA-Z0-9\-]/g, "");
      if (!out) return "";
      return prefix + out.charAt(0).toUpperCase() + out.slice(1);
    }).filter(Boolean).join(" ");
  }

  function translateCourseTitleToEnglish(arTitle) {
    if (!arTitle) return "Accredited Training Program";
    const s = String(arTitle).trim();
    if (!/[\u0600-\u06FF]/.test(s)) return s;
    const rules = [
      [/تدريب\s*مدربين|tot/i, "Training of Trainers (TOT)"],
      [/بايثون|python/i, "Python Programming Track"],
      [/front[\s-]*end|تطوير\s*(ال)?ويب|واجهات/i, "Front-End Web Development"],
      [/أمن\s*سيبراني|سيبراني|osint|cyber/i, "Cybersecurity & OSINT Fundamentals"],
      [/ذكاء\s*اصطناعي|\bai\b/i, "Artificial Intelligence Applications"],
      [/icdl|الرخصة\s*الدولية|مهارات\s*حاسوب/i, "ICDL International Computer Driving License"],
      [/تصميم\s*جرافيك|جرافيكي|فوتوشوب|كانفا/i, "Graphic Design & Visual Branding"],
      [/إلكترونيات|الكترونيات|أردوينو|اردوينو/i, "Interactive Electronics & Arduino"],
      [/أوتوكاد|اوتوكاد|autocad|معمار/i, "AutoCAD & Architectural Drafting"],
      [/برمجة|برمجيات/i, "Software Programming & Development"],
      [/تسويق\s*رقمي|تسويق/i, "Digital Marketing & Content Strategy"],
      [/تمريض/i, "Fundamentals of Nursing"],
      [/إدارة\s*مشاريع|ريادة/i, "Project Management & Entrepreneurship"]
    ];
    for (const [rx, en] of rules) {
      if (rx.test(s)) return en;
    }
    return `BRISK Training Course (${transliterateArabicToEnglish(s)})`;
  }

  function buildAiPromptForTopic(kind, title = "", details = "") {
    const hay = `${title} ${details}`.toLowerCase();
    let subject = "modern university technology innovation workshop and digital collaboration";
    if (/أمن|سيبر|cyber|osint|اختراق|حماية/.test(hay)) {
      subject = "futuristic cybersecurity analyst with glowing holographic security shield and digital code streams";
    } else if (/بايثون|برمج|ويب|front|python|java|web|كود|تطبيق/.test(hay)) {
      subject = "confident young software developer working with sleek modern laptop and glowing UI code interfaces";
    } else if (/ذكاء|ai|بيانات|روبوت/.test(hay)) {
      subject = "modern artificial intelligence glowing neural network brain and sleek digital workspace";
    } else if (/تصميم|جرافيك|فوتوشوب|كانفا|هوية/.test(hay)) {
      subject = "creative graphic designer workspace with vibrant geometric shapes tablet stylus and branding boards";
    } else if (/معمار|هندس|اوتوكاد|بناء|مخطط/.test(hay)) {
      subject = "modern architectural engineer with sleek building maquette blueprint drawings and glowing grid";
    } else if (/إلكترون|الكترون|أردوينو|اردوينو/.test(hay)) {
      subject = "hands-on robotics and arduino circuit board engineering project with glowing LEDs";
    } else if (/icdl|حاسوب|مكتب|اكسل|مهارات/.test(hay)) {
      subject = "professional young specialist working confidently on sleek modern laptop with clean analytics charts";
    } else if (/تمريض|طب|صحة|إسعاف/.test(hay)) {
      subject = "confident young medical nurse professional holding stethoscope in crisp modern clinic lighting";
    } else if (/تدريب|tot|مدرب|ورشة|مخيم/.test(hay)) {
      subject = "inspiring professional trainer presenting modern tech workshop to engaged students";
    } else if (kind === "partnerships") {
      subject = "professional corporate executive handshake and strategic institutional partnership signing in modern office";
    } else if (kind === "initiatives") {
      subject = "energetic youth community tech education initiative workshop with students smiling and collaborating";
    } else if (kind === "achievements") {
      subject = "prestigious technology innovation exhibition trophy award showcase and celebrating team";
    } else if (kind === "about") {
      subject = "sleek luxury modern technology academy headquarters and collaborative engineering team";
    } else if (kind === "articles" || kind === "campaigns") {
      subject = "editorial modern technology innovation digital future banner with glowing purple and gold accents";
    } else if (kind === "portrait") {
      subject = "clean studio corporate headshot portrait of a confident young professional wearing smart formal attire, soft purple and warm gold rim lighting";
    }

    if (kind === "course_poster") {
      return `${subject}, clean isolated studio composition on pure bright white background, subtle royal purple #4C2481 and warm gold #e6b036 accents, ultra crisp commercial advertisement photography, high contrast, no text, no watermark`;
    }
    return `${subject}, luxury modern corporate editorial photography, royal purple #4C2481 and warm gold #e6b036 color accents, crisp studio lighting, ultra high quality 4k, clean composition, no text, no watermark`;
  }

  function buildAiImageUrl(promptText, opts = {}) {
    const w = opts.width || 960;
    const h = opts.height || 640;
    const seed = opts.seed || Math.floor(10000 + Math.random() * 899999);
    const cleanPrompt = encodeURIComponent(String(promptText || "modern technology workshop royal purple and gold aesthetic, no text").slice(0, 420));
    return `https://image.pollinations.ai/prompt/${cleanPrompt}?width=${w}&height=${h}&seed=${seed}&nologo=true&enhance=true`;
  }

  function buildFallbackArtDataUrl(topic = "BRISK", kind = "course_poster") {
    const isPoster = kind === "course_poster";
    const hay = String(topic || "").toLowerCase();
    let icon = "🚀";
    let label = "BRISK INNOVATION";
    if (/أمن|سيبر|cyber|osint/.test(hay)) { icon = "🛡️"; label = "CYBERSECURITY"; }
    else if (/بايثون|برمج|ويب|python|web|front/.test(hay)) { icon = "💻"; label = "SOFTWARE & WEB"; }
    else if (/ذكاء|ai/.test(hay)) { icon = "🤖"; label = "ARTIFICIAL INTELLIGENCE"; }
    else if (/تصميم|جرافيك|فوتوشوب/.test(hay)) { icon = "🎨"; label = "CREATIVE DESIGN"; }
    else if (/معمار|هندس|اوتوكاد/.test(hay)) { icon = "📐"; label = "ARCHITECTURE & CAD"; }
    else if (/شراك|تعاون/.test(hay) || kind === "partnerships") { icon = "🤝"; label = "PARTNERSHIP"; }
    else if (/مبادر/.test(hay) || kind === "initiatives") { icon = "🌱"; label = "COMMUNITY INITIATIVE"; }
    else if (/إنجاز|مشارك/.test(hay) || kind === "achievements") { icon = "🏆"; label = "ACHIEVEMENT"; }

    const svg = isPoster
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="620" viewBox="0 0 520 620">
           <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4C2481"/><stop offset="100%" stop-color="#2E1065"/></linearGradient></defs>
           <rect x="35" y="45" width="450" height="530" rx="46" fill="url(#g1)"/>
           <circle cx="260" cy="255" r="135" fill="rgba(230,176,54,0.18)" stroke="#e6b036" stroke-width="5"/>
           <circle cx="260" cy="255" r="95" fill="rgba(255,255,255,0.10)"/>
           <text x="260" y="292" font-size="112" text-anchor="middle">${icon}</text>
           <rect x="95" y="435" width="330" height="56" rx="28" fill="#e6b036"/>
           <text x="260" y="472" font-family="Arial,sans-serif" font-size="22" font-weight="900" fill="#2E1065" text-anchor="middle">${label}</text>
         </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
           <defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2E1065"/><stop offset="55%" stop-color="#4C2481"/><stop offset="100%" stop-color="#8F6214"/></linearGradient></defs>
           <rect width="960" height="540" fill="url(#g2)"/>
           <circle cx="760" cy="120" r="190" fill="rgba(230,176,54,0.18)"/>
           <circle cx="190" cy="430" r="220" fill="rgba(255,255,255,0.08)"/>
           <circle cx="480" cy="235" r="96" fill="rgba(255,255,255,0.12)" stroke="#e6b036" stroke-width="4"/>
           <text x="480" y="272" font-size="92" text-anchor="middle">${icon}</text>
           <rect x="290" y="370" width="380" height="52" rx="26" fill="#e6b036"/>
           <text x="480" y="404" font-family="Arial,sans-serif" font-size="22" font-weight="900" fill="#2E1065" text-anchor="middle">BRISK • ${label}</text>
         </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function formatCertNumericDate(d) {
    if (!d) return "—";
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return String(d);
      const dd = String(dt.getDate()).padStart(2, "0");
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const yy = dt.getFullYear();
      return `${dd}/${mm}/${yy}`;
    } catch { return String(d); }
  }

  function buildBriskGoldRosetteSvg(prim, gold) {
    const p = prim || "#4C2481";
    const g = gold || "#e6b036";
    // Scalloped 12-point golden rosette medallion with BRISK emblem inside
    return `<svg width="118" height="118" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="briskGoldGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FDE6A8"/>
          <stop offset="45%" stop-color="${g}"/>
          <stop offset="100%" stop-color="#A67412"/>
        </linearGradient>
      </defs>
      <path d="M60 4 L71 12 L85 10 L92 22 L106 26 L107 40 L117 50 L112 63 L117 76 L106 85 L105 99 L91 102 L83 114 L69 111 L60 118 L51 111 L37 114 L29 102 L15 99 L14 85 L3 76 L8 63 L3 50 L13 40 L14 26 L28 22 L35 10 L49 12 Z" fill="url(#briskGoldGrad)" stroke="#9A6700" stroke-width="1.5"/>
      <circle cx="60" cy="61" r="40" fill="${p}" stroke="#FDE6A8" stroke-width="2.5"/>
      <circle cx="60" cy="61" r="34" fill="none" stroke="${g}" stroke-width="1" stroke-dasharray="3 2"/>
      <g transform="translate(36, 33) scale(0.40)">
        <path d="M34 8H74C95 8 106 20 106 34C106 44 101 52 93 56H75C84 52 89 44 89 35C89 26 83 21 72 21H49V54H34V8Z" fill="#FFFFFF"/>
        <circle cx="26" cy="65" r="7.2" fill="#FFFFFF"/>
        <path d="M28 65H46C51 65 55 63 59 59.5" stroke="#FFFFFF" stroke-width="8.5" stroke-linecap="round"/>
        <path d="M55 62L76 43" stroke="${g}" stroke-width="8.5"/>
        <polygon points="88,33 67.5,36 82,51.5" fill="${g}"/>
        <circle cx="26" cy="84" r="7.5" fill="${g}"/>
        <path fill-rule="evenodd" clip-rule="evenodd" d="M34 80C52 80 61 68 75 56H93C103 61 110 70 110 83C110 99 98 110 75 110H34V80ZM49 87V97H74C86 97 93 91 93 82C93 74 87 69 78 69C68 69 60 80 49 87Z" fill="${g}"/>
      </g>
      <text x="60" y="92" fill="#FDE6A8" font-family="Arial,sans-serif" font-size="8.5" font-weight="900" text-anchor="middle" letter-spacing="1.4">BRISK</text>
    </svg>`;
  }

  function renderCertificateHTML(certData, tplOverride = null, options = {}) {
    const d = certData || {};
    const courseId = d.course_id || null;
    const tpl = tplOverride ? { ...DEFAULT_CERT_TEMPLATE, ...tplOverride } : resolveCertTemplate(courseId);
    const prim = tpl.primary_color || "#4C2481";
    const gold = tpl.accent_color || "#e6b036";
    const certCode = d.certificate_code || "BRISK-CERT-2026-0001";
    const studentName = d.student_name || currentProfile?.full_name || "اسم المتدرب";
    const studentNameEn = d.student_name_en || transliterateArabicToEnglish(studentName);
    const memberCode = d.membership_code || currentProfile?.membership_code || "—";
    const courseTitle = d.course_title || d.courses?.title || "الدورة التدريبية المعتمدة";
    const courseTitleEn = d.course_title_en || translateCourseTitleToEnglish(courseTitle);
    const courseHours = d.course_hours ?? d.courses?.hours ?? 30;
    const startRaw = d.course_start_date || d.start_date || d.courses?.start_date || d.issued_at || new Date().toISOString();
    const endRaw = d.course_end_date || d.end_date || d.courses?.end_date || d.issued_at || new Date().toISOString();
    const startFmt = formatCertNumericDate(startRaw);
    const endFmt = formatCertNumericDate(endRaw);
    const issueRaw = d.issued_at || d.created_at || new Date().toISOString();
    const issueDate = formatDate(issueRaw);
    const issueDateNum = formatCertNumericDate(issueRaw);
    const trainerAr = d.trainer_name || tpl.signer2_name || "فريق التدريب المعتمد — BRISK";
    const trainerEn = d.trainer_name_en || transliterateArabicToEnglish(trainerAr);

    const vars = {
      student_name: studentName,
      course_title: courseTitle,
      hours: courseHours,
      date: issueDate,
      cert_code: certCode,
      member_code: memberCode
    };

    const titleAr = interpolateCertText(tpl.title_ar, vars);
    const titleEn = interpolateCertText(tpl.title_en, vars);
    const introTxt = interpolateCertText(tpl.intro_text, vars);
    const bodyTxt = interpolateCertText(tpl.body_text, vars);
    const extraTxt = interpolateCertText(tpl.extra_text, vars);
    const s1Name = interpolateCertText(tpl.signer1_name, vars) || "م. أحمد أبو دقة";
    const s1Title = interpolateCertText(tpl.signer1_title, vars) || "المدير التنفيذي — BRISK";
    const s2Name = interpolateCertText(tpl.signer2_name, vars) || "إدارة الأكاديمية والتدريب";
    const s2Title = interpolateCertText(tpl.signer2_title, vars) || "شركة بريسك — BRISK";

    const qrUrl = getQrUrl("cert", certCode, 180);
    const vUrl = getVerifyUrl("cert", certCode);
    const elId = "cert_box_" + Math.random().toString(36).slice(2, 9);

    // 1) Custom Uploaded Certificate Design Background Mode
    const customBgUrl = (tpl.use_custom_bg && tpl.bg_image_path)
      ? getPublicUrl(CMS_STORAGE_BUCKET, tpl.bg_image_path)
      : null;

    if (customBgUrl) {
      const lc = { ...DEFAULT_CERT_TEMPLATE.layout_config, ...(tpl.layout_config || {}) };
      const txtCol = lc.textColor || prim;
      return `
        <div style="margin-bottom:18px;">
          <div id="${elId}" class="brisk-cert-custom-wrap">
            <img src="${escapeHtml(customBgUrl)}" alt="شهادة BRISK" class="brisk-cert-custom-bg" crossorigin="anonymous" />
            <div class="brisk-cert-overlay-field" style="top:${Number(lc.nameY ?? 46)}%;font-size:${Number(lc.nameSize ?? 28)}px;font-weight:900;color:${escapeHtml(txtCol)};">
              ${escapeHtml(studentName)}
            </div>
            <div class="brisk-cert-overlay-field" style="top:${Number(lc.courseY ?? 60)}%;font-size:${Number(lc.courseSize ?? 19)}px;font-weight:800;color:#1F1A2E;">
              ${escapeHtml(courseTitle)}
            </div>
            <div class="brisk-cert-overlay-field" style="top:${Number(lc.metaY ?? 71)}%;font-size:13.5px;font-weight:700;color:#453F5E;">
              ${courseHours ? `بواقع (${escapeHtml(courseHours)}) ساعة تدريبية` : ""}${tpl.show_date !== false ? ` &nbsp;•&nbsp; التاريخ: ${escapeHtml(issueDateNum)}` : ""}${tpl.show_member_code !== false ? ` &nbsp;•&nbsp; العضوية: ${escapeHtml(memberCode)}` : ""}
            </div>
            ${tpl.show_qr !== false ? `
              <div class="brisk-cert-overlay-qr" style="left:${Number(lc.qrX ?? 12)}%;top:${Number(lc.qrY ?? 74)}%;width:${Number(lc.qrSize ?? 82)}px;border-color:${gold};">
                <img src="${escapeHtml(qrUrl)}" alt="QR ${escapeHtml(certCode)}" crossorigin="anonymous" />
                <div style="font-size:8.5px;font-weight:900;color:${prim};margin-top:2px;font-family:monospace;" dir="ltr">${escapeHtml(certCode)}</div>
              </div>
            ` : ""}
          </div>
          ${options.hideActions ? "" : `
            <div class="no-print" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.downloadElementAsPng('${elId}', '${escapeHtml(certCode)}.png')">📸 تحميل الشهادة (PNG)</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة / حفظ PDF</button>
              <a href="${escapeHtml(vUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 التحقق من الشهادة (QR)</a>
            </div>
          `}
        </div>
      `;
    }

    // 2) NEW OFFICIAL DEFAULT MODE: BRISK Bilingual Luxury Certificate (AR + EN — Purple & Gold)
    if (tpl.style_mode !== "classic") {
      return `
        <div style="margin-bottom:18px;">
          <div class="brisk-bcert-stage">
            <div id="${elId}" class="brisk-bcert">
              <div class="brisk-bcert-grid-bg"></div>
              <div class="brisk-bcert-watermark"></div>

              <!-- BRISK Sweeping Geometric Purple & Gold Frame Ribbons -->
              <svg class="brisk-bcert-corner-svg" viewBox="0 0 860 590" preserveAspectRatio="none">
                <!-- Top-Right Diagonal Gold & Deep Purple Ribbon -->
                <polygon points="860,0 675,0 860,185" fill="${prim}" />
                <polygon points="675,0 650,0 860,210 860,185" fill="${gold}" />
                <polygon points="860,0 745,0 860,115" fill="#2E1065" opacity="0.72" />
                <!-- Top-Left Sweeping Luxury Swoosh under Rosette -->
                <path d="M0,0 L285,0 C240,68 152,126 0,126 Z" fill="${prim}" />
                <path d="M285,0 L312,0 C262,82 165,142 0,142 L0,126 C152,126 240,68 285,0 Z" fill="${gold}" />
                <!-- Subtle Bottom Border Bar -->
                <rect x="0" y="582" width="560" height="8" fill="${prim}" />
                <rect x="560" y="582" width="300" height="8" fill="${gold}" />
              </svg>

              <!-- Top-Left Gold Scalloped Rosette Medallion with BRISK Logo -->
              <div class="brisk-bcert-rosette">
                ${buildBriskGoldRosetteSvg(prim, gold)}
              </div>

              <!-- Top Center Calligraphic Dual Title + BRISK Identity -->
              <div class="brisk-bcert-header">
                <div class="brisk-bcert-title-row">
                  <span class="brisk-bcert-title-ar" style="color:${prim};">شَـهَـادَة</span>
                  <span class="brisk-bcert-title-en" style="color:${gold};">Certificate</span>
                </div>
                <div class="brisk-bcert-org-row">
                  ${tpl.show_logo !== false ? `<img src="./brisk-logo.png" alt="BRISK" crossorigin="anonymous" />` : ""}
                  <div style="text-align:right;">
                    <div class="brisk-bcert-org-ar" style="color:${prim};">شركة بريسك للتطوير والتدريب</div>
                    <div class="brisk-bcert-org-en" dir="ltr">BRISK Training &amp; Development Company</div>
                  </div>
                </div>
              </div>

              <!-- Bilingual Dual-Column Official Body (Arabic Right | English Left) -->
              <div class="brisk-bcert-body">
                <!-- ARABIC COLUMN (RIGHT) -->
                <div class="brisk-bcert-col-ar">
                  <div class="brisk-bcert-witness">تشهد شركة بريسك للتطوير والتدريب (BRISK)</div>
                  <div class="brisk-bcert-field-line">
                    <span>بأن السيد / ة :</span>
                    <span class="brisk-bcert-underline brisk-bcert-name-val">${escapeHtml(studentName)}</span>
                  </div>
                  <div style="margin-top:4px;">قد أتم / ت دورة تدريبية بعنوان :</div>
                  <div class="brisk-bcert-course-val">${escapeHtml(courseTitle)}</div>
                  <div>وذلك بعد استيفائه/ا كافة متطلبات البرنامج التدريبي المعتمد</div>
                  <div style="font-weight:900;margin:3px 0;">بواقع &quot; <span style="color:${prim};">${escapeHtml(courseHours)}</span> &quot; ساعة تدريبية</div>
                  <div>خلال الفترة من <span class="brisk-bcert-dotted" dir="ltr">${escapeHtml(startFmt)}</span> إلى <span class="brisk-bcert-dotted" dir="ltr">${escapeHtml(endFmt)}</span></div>
                  <div class="brisk-bcert-meta-row">
                    <span>بقيادة المدرب : <span class="brisk-bcert-dotted">${escapeHtml(trainerAr)}</span></span>
                    <span>برقم اعتماد : <span class="brisk-bcert-dotted" dir="ltr">${escapeHtml(certCode)}</span></span>
                  </div>
                  ${tpl.show_date !== false ? `<div style="margin-top:5px;">صدرت بتاريخ : <strong dir="ltr">${escapeHtml(issueDateNum)}</strong>${tpl.show_member_code !== false && memberCode !== "—" ? ` &nbsp;|&nbsp; العضوية: <strong dir="ltr">${escapeHtml(memberCode)}</strong>` : ""}</div>` : ""}
                </div>

                <!-- ENGLISH COLUMN (LEFT) -->
                <div class="brisk-bcert-col-en">
                  <div class="brisk-bcert-witness">BRISK Training &amp; Development Is Witnessing</div>
                  <div class="brisk-bcert-field-line">
                    <span>That Mr/Ms :</span>
                    <span class="brisk-bcert-underline brisk-bcert-name-val">${escapeHtml(studentNameEn)}</span>
                  </div>
                  <div style="margin-top:4px;">has completed a training course entitled :</div>
                  <div class="brisk-bcert-course-val">${escapeHtml(courseTitleEn)}</div>
                  <div>This is after he/she has fulfilled all the requirements of the</div>
                  <div style="font-weight:900;margin:3px 0;">approved training program Totaling &quot; <span style="color:${prim};">${escapeHtml(courseHours)}</span> &quot; training hours</div>
                  <div>From <span class="brisk-bcert-dotted">${escapeHtml(startFmt)}</span> to <span class="brisk-bcert-dotted">${escapeHtml(endFmt)}</span></div>
                  <div class="brisk-bcert-meta-row">
                    <span>Led by trainer : <span class="brisk-bcert-dotted">${escapeHtml(trainerEn)}</span></span>
                    <span>Accreditation No : <span class="brisk-bcert-dotted">${escapeHtml(certCode)}</span></span>
                  </div>
                  ${tpl.show_date !== false ? `<div style="margin-top:5px;">Issued on: <strong>${escapeHtml(issueDateNum)}</strong></div>` : ""}
                </div>
              </div>

              <!-- Footer: Executive Signatory + Circular Stamp + Bottom-Left QR -->
              <div class="brisk-bcert-footer">
                <div></div>
                <div class="brisk-bcert-sign-center">
                  <div class="brisk-bcert-sign-text">
                    <div style="font-weight:900;color:${prim};">شركة بريسك للتطوير والتدريب</div>
                    <div style="font-weight:800;">${escapeHtml(s1Title)}</div>
                    <div style="font-weight:900;color:#1F1A2E;margin-top:2px;">${escapeHtml(s1Name)}</div>
                  </div>
                  <svg width="86" height="32" viewBox="0 0 120 38" fill="none">
                    <path d="M10 29 C24 8, 35 5, 40 20 C45 33, 56 8, 67 14 C76 19, 71 31, 84 24 C95 18, 102 15, 114 19" stroke="${prim}" stroke-width="2.2" stroke-linecap="round"/>
                  </svg>
                  <div class="brisk-bcert-stamp" style="border-color:${prim};">
                    <img src="./brisk-logo.png" alt="BRISK Seal" crossorigin="anonymous" />
                    <span>BRISK OFFICIAL</span>
                  </div>
                </div>

                <div class="brisk-bcert-qr-corner">
                  ${tpl.show_qr !== false ? `
                    <div class="brisk-bcert-qr-frame" style="border-color:${gold};">
                      <img src="${escapeHtml(qrUrl)}" alt="QR ${escapeHtml(certCode)}" crossorigin="anonymous" />
                    </div>
                  ` : ""}
                </div>
              </div>
            </div>
          </div>

          ${options.hideActions ? "" : `
            <div class="no-print" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.downloadElementAsPng('${elId}', '${escapeHtml(certCode)}.png')">📸 تحميل الشهادة (PNG)</button>
              <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة / حفظ PDF</button>
              <a href="${escapeHtml(vUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 التحقق من الشهادة (QR)</a>
            </div>
          `}
        </div>
      `;
    }

    // 3) Classic Single-Language Arabic Official Certificate Mode
    return `
      <div style="margin-bottom:18px;">
        <div id="${elId}" class="brisk-cert-sheet" style="border:6px double ${gold};outline:2px solid ${prim};outline-offset:-10px;">
          <div class="brisk-cert-watermark"></div>
          <div class="brisk-cert-inner" style="border:1.5px solid rgba(76,36,129,0.18);">
            ${tpl.show_logo !== false ? `<img src="./brisk-logo.png" alt="BRISK" style="height:64px;margin:0 auto 10px;display:block;object-fit:contain;" />` : ""}
            <h2 style="color:${prim};font-size:23px;font-weight:900;margin-bottom:2px;">${escapeHtml(titleAr)}</h2>
            ${titleEn ? `<div style="font-size:12.5px;font-weight:800;letter-spacing:1.4px;color:${gold};text-transform:uppercase;margin-bottom:12px;" dir="ltr">${escapeHtml(titleEn)}</div>` : `<div style="height:8px;"></div>`}

            <p style="font-size:15px;color:#453F5E;margin-bottom:4px;">${escapeHtml(introTxt)}</p>
            <div class="brisk-cert-name-line" style="color:${prim};border-bottom-color:${gold};">${escapeHtml(studentName)}</div>
            <p style="font-size:15.5px;color:#1F1A2E;line-height:1.85;max-width:660px;margin:6px auto 0;font-weight:600;">${escapeHtml(bodyTxt)}</p>
            ${extraTxt ? `<p style="font-size:13.5px;color:#524E68;line-height:1.75;max-width:640px;margin:10px auto 0;padding:8px 14px;background:rgba(76,36,129,0.05);border-radius:10px;">${escapeHtml(extraTxt)}</p>` : ""}

            <div class="brisk-cert-sigs">
              <div class="brisk-cert-sig-col">
                <div style="font-weight:900;color:${prim};">${escapeHtml(s1Name)}</div>
                <div class="brisk-cert-sig-line" style="background:${prim};"></div>
                <div style="font-size:11.5px;color:#5F5A72;">${escapeHtml(s1Title)}</div>
              </div>

              <div style="text-align:center;">
                ${tpl.show_qr !== false ? `
                  <div class="cert-qr-box" style="margin:0 auto 4px;border-color:${gold};">
                    <img src="${escapeHtml(qrUrl)}" alt="QR ${escapeHtml(certCode)}" crossorigin="anonymous" />
                  </div>
                ` : ""}
                <div style="font-size:11px;font-weight:800;color:${prim};font-family:monospace;" dir="ltr">${escapeHtml(certCode)}</div>
                ${tpl.show_member_code !== false ? `<div style="font-size:10.5px;color:#5F5A72;">العضوية: <span dir="ltr">${escapeHtml(memberCode)}</span></div>` : ""}
                ${tpl.show_date !== false ? `<div style="font-size:10.5px;color:#5F5A72;">التاريخ: ${escapeHtml(issueDate)}</div>` : ""}
              </div>

              <div class="brisk-cert-sig-col">
                <div style="font-weight:900;color:${prim};">${escapeHtml(s2Name)}</div>
                <div class="brisk-cert-sig-line" style="background:${prim};"></div>
                <div style="font-size:11.5px;color:#5F5A72;">${escapeHtml(s2Title)}</div>
              </div>
            </div>

            <div style="margin-top:12px;font-size:10px;font-weight:800;color:${prim};letter-spacing:0.6px;">BRISK — ابتكر • طوّر • أمّن</div>
          </div>
        </div>
        ${options.hideActions ? "" : `
          <div class="no-print" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="BRISK.downloadElementAsPng('${elId}', '${escapeHtml(certCode)}.png')">📸 تحميل الشهادة (PNG)</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة / حفظ PDF</button>
            <a href="${escapeHtml(vUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 التحقق من الشهادة (QR)</a>
          </div>
        `}
      </div>
    `;
  }

  const CMS_SECTION_META = {
    about:        { ar: "من نحن — الهوية المؤسسية",       en: "About BRISK",                icon: "🏢", bulletsAr: "أبرز مرتكزات BRISK:" },
    "why-brisk":  { ar: "لماذا BRISK؟",                   en: "Why BRISK?",                 icon: "⭐", bulletsAr: "مزايا تميّز BRISK:" },
    vision:       { ar: "رؤيتنا المؤسسية",                en: "Our Vision",                 icon: "👁️", bulletsAr: "ملامح الرؤية:" },
    mission:      { ar: "رسالتنا",                        en: "Our Mission",                icon: "🎯", bulletsAr: "محاور الرسالة:" },
    goals:        { ar: "أهدافنا الاستراتيجية",           en: "Strategic Goals",            icon: "📌", bulletsAr: "الأهداف الرئيسية:" },
    values:       { ar: "قيمنا ومبادئنا",                 en: "Our Values",                 icon: "💎", bulletsAr: "قيمنا المعتمدة:" },
    domains:      { ar: "مجالات عملنا",                   en: "Our Domains",                icon: "💻", bulletsAr: "أبرز المسارات:" },
    services:     { ar: "خدماتنا وحلولنا",                en: "Services & Solutions",       icon: "🛠️", bulletsAr: "مخرجات الخدمة:" },
    academy:      { ar: "الأكاديمية التدريبية",           en: "Training Academy",           icon: "🎓", bulletsAr: "مميزات التدريب:" },
    achievements: { ar: "المشاركات والمشاريع والإنجازات", en: "Projects & Participations",  icon: "🏆", bulletsAr: "أبرز ما تم إنجازه:" },
    initiatives:  { ar: "المبادرات المجتمعية — BRISK",    en: "Community Initiatives",      icon: "🌱", bulletsAr: "أبرز أنشطة ومخرجات المبادرة:" },
    partnerships: { ar: "الشراكات والتعاون المؤسسي",      en: "Institutional Partnerships", icon: "🤝", bulletsAr: "مجالات التعاون المشترك:" },
    articles:     { ar: "المقالات والأخبار الرسمية",      en: "Official Articles & News",   icon: "📰", bulletsAr: "أهم النقاط:" },
    contact:      { ar: "تواصل معنا",                     en: "Contact BRISK",              icon: "📞", bulletsAr: "قنوات التواصل:" }
  };

  function renderMediaGallery(mediaItems, position) {
    if (!Array.isArray(mediaItems) || !mediaItems.length || position === "none") return "";
    const valid = mediaItems.map(m => ({
      src: getPublicUrl(CMS_STORAGE_BUCKET, m.path || m.url),
      caption: m.caption || ""
    })).filter(x => x.src);
    if (!valid.length) return "";
    const cls = valid.length === 1 ? "count-1" : (valid.length === 2 ? "count-2" : "count-many");
    return `
      <div class="brisk-tpl-media ${cls}">
        ${valid.map(m => `
          <figure class="brisk-tpl-fig">
            <img src="${escapeHtml(m.src)}" alt="${escapeHtml(m.caption || "BRISK")}" crossorigin="anonymous" onclick="BRISK.openImageLightbox('${escapeHtml(m.src)}', '${escapeHtml(m.caption || "")}')" />
            ${m.caption ? `<figcaption>${escapeHtml(m.caption)}</figcaption>` : ""}
          </figure>
        `).join("")}
      </div>
    `;
  }

  function renderCmsBlocksHTML(pageMeta, blocks, targetContext = "website", options = {}) {
    const title = currentLang === "en"
      ? (pageMeta?.title_en || pageMeta?.title_ar || pageMeta?.slug || "Page Content")
      : (pageMeta?.title_ar || pageMeta?.slug || "محتوى الصفحة");

    if (!blocks || !blocks.length) {
      return `
        <div class="card">
          <div class="card-header"><span class="card-title">${escapeHtml(title)}</span></div>
          <div class="empty-state" style="padding:24px;">${currentLang === "en" ? "No published content available for this section yet." : "لا يوجد محتوى منشور لهذا القسم حالياً في (" + escapeHtml(targetContext) + ")."}</div>
        </div>
      `;
    }

    const itemsHTML = blocks.map(b => {
      const slug = b.page_slug || pageMeta?.slug || "about";
      const sMeta = CMS_SECTION_META[slug] || { ar: title, en: title, icon: pageMeta?.icon || "🏛️", bulletsAr: "أبرز النقاط والمخرجات:" };
      const bTitle = currentLang === "en" ? (b.title_en || b.title) : b.title;
      const bSubtitle = currentLang === "en" ? (b.subtitle_en || b.subtitle) : b.subtitle;
      const bBody = currentLang === "en" ? (b.body_en || b.body) : b.body;
      const paragraphs = Array.isArray(b.paragraphs) ? b.paragraphs.filter(Boolean) : [];
      const subheadings = Array.isArray(b.subheadings) ? b.subheadings.filter(Boolean) : [];
      const bullets = Array.isArray(b.bullet_items) ? b.bullet_items.filter(Boolean) : [];
      const links = Array.isArray(b.external_links) ? b.external_links.filter(l => l && (l.url || l.href)) : [];
      const mediaHTML = renderMediaGallery(b.media_items, b.image_position || "top");
      const pos = b.image_position || "top";
      const cardElId = "brisk_tpl_" + Math.random().toString(36).slice(2, 9);

      let videoHTML = "";
      if (b.video_url) {
        const yt = getYouTubeEmbed(b.video_url);
        videoHTML = yt
          ? `<div style="margin:12px 0;border-radius:12px;overflow:hidden;border:1px solid var(--border);"><iframe src="${escapeHtml(yt)}" style="width:100%;height:280px;border:0;display:block;" allowfullscreen></iframe></div>`
          : `<div style="margin:10px 0;"><a href="${escapeHtml(b.video_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm">🎬 مشاهدة الفيديو ↗</a></div>`;
      }

      const headerPills = [
        b.category ? `<span class="brisk-tpl-pill-gold">${escapeHtml(b.category)}</span>` : "",
        b.partner_type && slug === "partnerships" ? `<span class="brisk-tpl-pill-gold">${escapeHtml(b.partner_type)}</span>` : "",
        b.event_date ? `<span class="brisk-tpl-pill-glass">📅 ${escapeHtml(formatDate(b.event_date))}</span>` : ""
      ].filter(Boolean).join("");

      const textBodyHTML = `
        <h3 class="brisk-tpl-title">${escapeHtml(bTitle)}</h3>
        ${bSubtitle ? `<div class="brisk-tpl-subtitle">${escapeHtml(bSubtitle)}</div>` : ""}
        <div class="brisk-tpl-accent-line"></div>
        ${bBody ? `<p class="brisk-tpl-text">${escapeHtml(bBody)}</p>` : ""}
        ${b.bio ? `<p class="brisk-tpl-text">${escapeHtml(b.bio)}</p>` : ""}
        ${b.extra_description ? `<p class="course-desc" style="margin-bottom:10px;line-height:1.8;">${escapeHtml(b.extra_description)}</p>` : ""}
        ${paragraphs.map(p => `<p class="brisk-tpl-text">${escapeHtml(typeof p === "string" ? p : (p.text || ""))}</p>`).join("")}
        ${subheadings.map(sh => `<h4 style="color:var(--purple);margin:14px 0 6px;font-weight:800;">${escapeHtml(typeof sh === "string" ? sh : (sh.title || ""))}</h4>`).join("")}
        ${bullets.length ? `
          <div class="brisk-tpl-highlights-box">
            <div class="brisk-tpl-highlights-title">${currentLang === "en" ? "Key Highlights:" : escapeHtml(sMeta.bulletsAr)}</div>
            <ul class="brisk-tpl-bullets">
              ${bullets.map(item => `<li>${escapeHtml(typeof item === "string" ? item : (item.text || ""))}</li>`).join("")}
            </ul>
          </div>
        ` : ""}
        ${videoHTML}
        ${links.length ? `
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
            ${links.map(l => `<a href="${escapeHtml(l.url || l.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">${escapeHtml(l.label || l.title || (currentLang === "en" ? "Open Link" : "فتح الرابط"))} ↗</a>`).join("")}
          </div>
        ` : ""}
      `;

      const bodyOrder = (pos === "bottom") ? `${textBodyHTML}${mediaHTML}` : `${mediaHTML}${textBodyHTML}`;
      const showExportBtn = options.showExport !== false;

      return `
        <div style="margin-bottom:20px;">
          <article id="${cardElId}" class="brisk-tpl-card" style="margin-bottom:8px;">
            <div class="brisk-tpl-watermark"></div>
            <div class="brisk-tpl-header">
              <div class="brisk-tpl-brand">
                <div class="brisk-tpl-logo-pill"><img src="./brisk-logo.png" alt="BRISK" crossorigin="anonymous" /></div>
                <div>
                  <div class="brisk-tpl-section-label">${sMeta.icon} ${escapeHtml(currentLang === "en" ? sMeta.en : sMeta.ar)}</div>
                  <div class="brisk-tpl-section-sub">شركة بريسك للتطوير والتدريب — BRISK Official</div>
                </div>
              </div>
              <div class="brisk-tpl-header-meta">${headerPills}</div>
            </div>
            <div class="brisk-tpl-body">
              ${bodyOrder}
            </div>
            <div class="brisk-tpl-footer">
              <span class="brisk-tpl-footer-brand"><img src="./brisk-logo.png" alt="BRISK" crossorigin="anonymous" /> BRISK — ابتكر • طوّر • أمّن</span>
              <span dir="ltr" style="font-weight:700;">@brisk_2026 &nbsp;|&nbsp; +970 59 369-6413</span>
            </div>
          </article>
          ${showExportBtn ? `
            <div class="no-print" style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-gold btn-sm" onclick="BRISK.downloadElementAsPng('${cardElId}', 'BRISK-${escapeHtml(slug)}.png')">📸 تحميل بطاقة القالب (PNG)</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    return `
      <div class="card">
        <div class="card-header">
          <span class="card-title">${escapeHtml(title)}</span>
          ${pageMeta?.description_ar && currentLang === "ar" ? `<span class="course-desc">${escapeHtml(pageMeta.description_ar)}</span>` : ""}
        </div>
        ${itemsHTML}
      </div>
    `;
  }

  async function loadCmsPage(slug, targetContext = null) {
    const cleanSlug = normalizeSlug(slug);
    const resolvedTarget = targetContext || currentProfile?.role || "website";
    const pages = await getCmsPages();
    const pageMeta = pages.find(p => p.slug === cleanSlug) || { slug: cleanSlug, title_ar: cleanSlug };

    if (cleanSlug === "faq") {
      try {
        const { data, error } = await window.sb.from("faqs").select("*").eq("is_published", true).order("sort_order", { ascending: true });
        if (error) throw error;
        const list = data || [];
        return `
          <div class="card">
            <div class="card-header"><span class="card-title">❓ ${currentLang === "en" ? "Frequently Asked Questions" : "الأسئلة الشائعة"}</span></div>
            ${list.length ? `<div class="faq-list">${list.map((f, i) => `
              <div class="faq-item ${i === 0 ? "open" : ""}">
                <button type="button" class="faq-q" onclick="this.parentElement.classList.toggle('open')">
                  <span>${escapeHtml(currentLang === "en" ? (f.question_en || f.question_ar) : f.question_ar)}</span>
                  <span class="faq-arrow">▼</span>
                </button>
                <div class="faq-a">${escapeHtml(currentLang === "en" ? (f.answer_en || f.answer_ar) : f.answer_ar)}</div>
              </div>
            `).join("")}</div>` : `<div class="empty-state">لا توجد أسئلة شائعة منشورة حالياً.</div>`}
          </div>`;
      } catch (err) {
        return `<div class="card"><div class="empty-state">تعذر تحميل الأسئلة الشائعة: ${escapeHtml(err.message)}</div></div>`;
      }
    }

    if (cleanSlug === "team") {
      try {
        const { data, error } = await window.sb
          .from("team_members")
          .select("*")
          .eq("is_active", true)
          .order("hierarchy_level", { ascending: true })
          .order("sort_order", { ascending: true });
        if (error) throw error;
        const list = data || [];
        if (!list.length) {
          return `
            <div class="card">
              <div class="card-header"><span class="card-title">👥 فريق عمل BRISK</span></div>
              <div class="empty-state" style="padding:28px;">لم يتم إضافة أعضاء فريق العمل بعد. يمكن للإدارة إضافتهم من قسم «فريق العمل والهيكل» في لوحة التحكم.</div>
            </div>
          `;
        }
        return `
          <div class="card">
            <div class="card-header"><span class="card-title">👥 فريق عمل BRISK</span></div>
            <div class="grid-3">
              ${list.map(m => {
                const av = getAvatarUrl(m.avatar_path);
                const init = (m.full_name || "B").trim().charAt(0);
                return `
                  <div class="partner-card" style="text-align:center;margin:0;">
                    <div class="profile-avatar-preview" style="margin:0 auto 10px;cursor:${av ? "pointer" : "default"};" ${av ? `onclick="BRISK.openImageLightbox('${escapeHtml(av)}','${escapeHtml(m.full_name)}')"` : ""}>
                      ${av ? `<img src="${escapeHtml(av)}" alt="${escapeHtml(m.full_name)}" />` : escapeHtml(init)}
                    </div>
                    <h3 style="color:var(--purple);margin-bottom:4px;">${escapeHtml(m.full_name)}</h3>
                    <div style="font-weight:700;font-size:13.5px;margin-bottom:6px;">${escapeHtml(m.job_title)}</div>
                    <span class="badge badge-gold">${escapeHtml(m.department)}</span>
                    ${m.bio ? `<p class="course-desc" style="margin-top:8px;">${escapeHtml(m.bio)}</p>` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      } catch (err) {
        return `<div class="card"><div class="empty-state">تعذر تحميل فريق العمل: ${escapeHtml(err.message)}</div></div>`;
      }
    }

    try {
      let query = window.sb
        .from("cms_blocks")
        .select("*")
        .eq("page_slug", cleanSlug)
        .eq("publish_status", "published")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (resolvedTarget && !["admin", "super_admin"].includes(currentProfile?.role)) {
        query = query.contains("display_targets", [resolvedTarget]);
      }

      const { data, error } = await query;
      if (error) throw error;
      const html = renderCmsBlocksHTML(pageMeta, data || [], resolvedTarget);
      if (cleanSlug === "contact") {
        await getSiteSettings();
        return html + `<div class="card"><div class="card-header"><span class="card-title">📱 قنوات التواصل الاجتماعي الرسمية</span></div>${renderSocialIconsHTML()}</div>`;
      }
      return html;
    } catch (err) {
      return `
        <div class="card">
          <div class="card-header"><span class="card-title">${escapeHtml(pageMeta.title_ar)}</span></div>
          <div class="empty-state" style="padding:20px;">تعذر تحميل محتوى الصفحة حالياً: ${escapeHtml(err.message || "")}</div>
        </div>
      `;
    }
  }

  function refreshHeaderAvatar() {
    const avWrap = document.getElementById("briskHeaderAvatar");
    if (!avWrap || !currentProfile) return;
    const av = getAvatarUrl(currentProfile.avatar_path);
    const initial = (currentProfile.full_name || currentProfile.email || "B").trim().charAt(0);
    avWrap.innerHTML = av ? `<img src="${escapeHtml(av)}" alt="avatar" />` : escapeHtml(initial);
  }

  // =========================================================================
  // FACEBOOK-STYLE MEMBER PROFILE PAGE (Inside Portal Overlay)
  // =========================================================================
  async function renderFacebookProfileOverlay(infoOverlay, backLabel) {
    await getSmartIdSettings();
    if (currentProfile?.role === "student") await fetchStudentProgress(true);
    const p = currentProfile || {};
    const perms = {
      can_edit_avatar: true,
      can_edit_cover: true,
      can_edit_bio: true,
      can_edit_contact: true,
      ...(p.editable_permissions || {})
    };
    const isAdminUser = ["admin", "super_admin"].includes(p.role);
    const allowAvatar = isAdminUser || perms.can_edit_avatar !== false;
    const allowCover = isAdminUser || perms.can_edit_cover !== false;
    const allowBio = isAdminUser || perms.can_edit_bio !== false;
    const allowContact = isAdminUser || perms.can_edit_contact !== false;

    const av = getAvatarUrl(p.avatar_path);
    const cov = getAvatarUrl(p.cover_path);
    const initial = (p.full_name || p.email || "B").trim().charAt(0);
    const avSet = { zoom: 1, posX: 50, posY: 50, fit: "cover", ...(p.avatar_settings || {}) };
    const covSet = { zoom: 1, posX: 50, posY: 50, ...(p.cover_settings || {}) };
    const verifyHref = getVerifyUrl("member", p.membership_code || "");
    const roleLabel = ROLE_LABELS[p.role] || "عضو";
    const deptLabel = p.department || p.university || "BRISK";
    const titleLabel = p.job_title || p.major || roleLabel;

    infoOverlay.innerHTML = `
      <div class="no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm">👁️ معاينة الملف كما يظهر للزوار</a>
          <button class="btn btn-primary btn-sm" onclick="BRISK.showInfoPage('card')">🪪 بطاقة العضوية الذكية</button>
        </div>
      </div>

      <!-- FACEBOOK-STYLE COVER + CIRCULAR AVATAR HEADER -->
      <div class="fb-profile-shell no-print">
        <div class="fb-cover-wrap" id="fbCoverBox" title="${cov ? "اضغط لعرض صورة الغلاف كاملة" : ""}">
          ${cov
            ? `<img id="fbCoverImg" src="${escapeHtml(cov)}" alt="صورة الغلاف" style="${buildImgTransformStyle(covSet.zoom, covSet.posX, covSet.posY, "cover")}" />`
            : `<div class="fb-cover-pattern"></div>`
          }
          <span class="fb-cover-hint">${cov ? "🔍 اضغط لفتح الغلاف بالكامل" : "BRISK — غلاف الملف الشخصي"}</span>
        </div>

        <div class="fb-header-body">
          <div class="fb-top-row">
            <div class="fb-identity-group">
              <div class="fb-avatar-ring" id="fbAvatarBox" title="${av ? "اضغط لعرض الصورة الشخصية كاملة" : ""}">
                ${av
                  ? `<img id="fbAvatarImg" src="${escapeHtml(av)}" alt="${escapeHtml(p.full_name || "")}" style="${buildImgTransformStyle(avSet.zoom, avSet.posX, avSet.posY, avSet.fit)}" />`
                  : escapeHtml(initial)
                }
              </div>
              <div class="fb-name-block">
                <h2 id="fbDisplayName">${escapeHtml(p.full_name || p.email || "")}</h2>
                <div class="fb-sub-role">${escapeHtml(titleLabel)} — ${escapeHtml(deptLabel)}</div>
                <div class="fb-badges-row">
                  <span class="badge badge-purple" dir="ltr" style="font-size:13px;">${escapeHtml(p.membership_code || "قيد الإصدار")}</span>
                  <span class="badge badge-gold">${escapeHtml(roleLabel)}</span>
                  ${statusBadge(p.is_active === false ? "suspended" : "active")}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:10px;">
              <a href="./change-password.html" class="btn btn-outline btn-sm">🔐 تغيير كلمة المرور</a>
            </div>
          </div>
          ${p.bio ? `<div class="fb-bio-box" id="fbBioDisplay">${escapeHtml(p.bio)}</div>` : `<div class="fb-bio-box" id="fbBioDisplay" style="display:none;"></div>`}
        </div>
      </div>

      <div class="grid-2">
        <!-- EDIT PROFILE & MEDIA CONTROLS -->
        <div class="card no-print">
          <div class="card-header">
            <span class="card-title">✏️ تعديل البيانات والصور</span>
            <span class="badge badge-gray">تحديث موحّد مع البطاقة</span>
          </div>

          ${allowAvatar ? `
            <div style="margin-bottom:16px;padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">
              <strong style="color:var(--purple);display:block;margin-bottom:8px;">📸 الصورة الشخصية (من الاستديو)</strong>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <input id="profAvatarInput" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" class="form-control" style="flex:1;min-width:180px;" />
                <button type="button" id="uploadAvatarBtn" class="btn btn-primary btn-sm">رفع وحفظ</button>
                ${av ? `<button type="button" id="deleteAvatarBtn" class="btn btn-danger btn-sm">حذف</button>` : ""}
              </div>
              <div class="img-editor-sliders">
                <label><span>تكبير الصورة الشخصية</span><span id="avZoomLbl">${Math.round(avSet.zoom * 100)}%</span></label>
                <input id="avZoomIn" type="range" min="100" max="240" value="${Math.round(avSet.zoom * 100)}" />
                <label><span>تحريك أفقي (X)</span><span id="avXLbl">${avSet.posX}%</span></label>
                <input id="avXIn" type="range" min="0" max="100" value="${avSet.posX}" />
                <label><span>تحريك عمودي (Y)</span><span id="avYLbl">${avSet.posY}%</span></label>
                <input id="avYIn" type="range" min="0" max="100" value="${avSet.posY}" />
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <select id="avFitIn" class="form-control" style="width:auto;">
                    <option value="cover" ${avSet.fit !== "contain" ? "selected" : ""}>قص وملء الإطار</option>
                    <option value="contain" ${avSet.fit === "contain" ? "selected" : ""}>عرض الصورة كاملة دون قص</option>
                  </select>
                  <button type="button" id="saveAvFramingBtn" class="btn btn-gold btn-sm">💾 حفظ ضبط الصورة</button>
                </div>
              </div>
            </div>
          ` : `<div class="course-desc" style="margin-bottom:12px;">تعديل الصورة الشخصية مضبوط من قِبل الإدارة.</div>`}

          ${allowCover ? `
            <div style="margin-bottom:16px;padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">
              <strong style="color:var(--purple);display:block;margin-bottom:8px;">🖼️ صورة الغلاف المستطيلة (من الاستديو)</strong>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <input id="profCoverInput" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" class="form-control" style="flex:1;min-width:180px;" />
                <button type="button" id="uploadCoverBtn" class="btn btn-primary btn-sm">رفع وحفظ</button>
                ${cov ? `<button type="button" id="deleteCoverBtn" class="btn btn-danger btn-sm">حذف</button>` : ""}
              </div>
              <div class="img-editor-sliders">
                <label><span>تكبير الغلاف</span><span id="covZoomLbl">${Math.round(covSet.zoom * 100)}%</span></label>
                <input id="covZoomIn" type="range" min="100" max="200" value="${Math.round(covSet.zoom * 100)}" />
                <label><span>موضع عمودي للغلاف (Y)</span><span id="covYLbl">${covSet.posY}%</span></label>
                <input id="covYIn" type="range" min="0" max="100" value="${covSet.posY}" />
                <button type="button" id="saveCovFramingBtn" class="btn btn-gold btn-sm">💾 حفظ ضبط الغلاف</button>
              </div>
            </div>
          ` : ""}

          <form id="briskProfileForm">
            <div class="form-row">
              <div class="form-group">
                <label>الاسم الرباعي الكامل</label>
                <input id="profFullName" class="form-control" value="${escapeHtml(p.full_name || "")}" required />
              </div>
              <div class="form-group">
                <label>رقم العضوية (تلقائي)</label>
                <input class="form-control" dir="ltr" value="${escapeHtml(p.membership_code || "—")}" readonly />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>البريد الإلكتروني</label>
                <input class="form-control" dir="ltr" value="${escapeHtml(p.email || currentUser?.email || "")}" readonly />
              </div>
              <div class="form-group">
                <label>رقم الهاتف / الواتساب</label>
                <input id="profWhatsapp" class="form-control" dir="ltr" value="${escapeHtml(p.whatsapp || "")}" ${allowContact ? "" : "readonly"} />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>المنطقة / السكن</label>
                <input id="profRegion" class="form-control" value="${escapeHtml(p.region || "")}" placeholder="مثال: خانيونس / غزة" />
              </div>
              <div class="form-group">
                <label>القسم / الجامعة</label>
                <input id="profUniv" class="form-control" value="${escapeHtml(p.department || p.university || "")}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>الكلية</label>
                <input id="profCollege" class="form-control" value="${escapeHtml(p.college || "")}" placeholder="مثال: كلية الهندسة" />
              </div>
              <div class="form-group">
                <label>المسمى الوظيفي / التخصص</label>
                <input id="profMajor" class="form-control" value="${escapeHtml(p.job_title || p.major || "")}" />
              </div>
              <div class="form-group">
                <label>المستوى / السنة الدراسية</label>
                <input id="profStudyYear" class="form-control" value="${escapeHtml(p.study_year || "")}" placeholder="مثال: سنة ثانية" />
              </div>
            </div>
            <div class="form-group">
              <label>النبذة التعريفية</label>
              <textarea id="profBio" class="form-control" rows="2" placeholder="اكتب نبذة تعريفية تظهر في ملفك الشخصي..." ${allowBio ? "" : "readonly"}>${escapeHtml(p.bio || "")}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">💾 حفظ التغييرات</button>
          </form>
        </div>

        <!-- LIVE SYNCHRONIZED SMART ID CARD -->
        <div class="card">
          <div class="card-header no-print">
            <span class="card-title">🪪 بطاقة العضوية الذكية (Smart ID)</span>
            <span class="badge badge-purple" dir="ltr">${escapeHtml(p.membership_code || "—")}</span>
          </div>
          <div id="profileLiveCardWrap">${renderMembershipCardHTML(p)}</div>
        </div>
      </div>
    `;
    infoOverlay.classList.add("active");

    // Lightbox clicks on Cover and Avatar
    if (cov) {
      document.getElementById("fbCoverBox")?.addEventListener("click", () => openImageLightbox(cov, `صورة غلاف: ${p.full_name || "BRISK"}`));
    }
    if (av) {
      document.getElementById("fbAvatarBox")?.addEventListener("click", (e) => {
        e.stopPropagation();
        openImageLightbox(av, p.full_name || "الصورة الشخصية");
      });
    }

    // Live Avatar framing sliders
    const syncAvPreview = () => {
      const z = Number(document.getElementById("avZoomIn")?.value || 100) / 100;
      const x = Number(document.getElementById("avXIn")?.value || 50);
      const y = Number(document.getElementById("avYIn")?.value || 50);
      const f = document.getElementById("avFitIn")?.value || "cover";
      if (document.getElementById("avZoomLbl")) document.getElementById("avZoomLbl").textContent = Math.round(z * 100) + "%";
      if (document.getElementById("avXLbl")) document.getElementById("avXLbl").textContent = x + "%";
      if (document.getElementById("avYLbl")) document.getElementById("avYLbl").textContent = y + "%";
      const img = document.getElementById("fbAvatarImg");
      if (img) img.setAttribute("style", buildImgTransformStyle(z, x, y, f));
    };
    ["avZoomIn", "avXIn", "avYIn", "avFitIn"].forEach(id => document.getElementById(id)?.addEventListener("input", syncAvPreview));

    document.getElementById("saveAvFramingBtn")?.addEventListener("click", async () => {
      const settings = {
        zoom: Number(document.getElementById("avZoomIn").value || 100) / 100,
        posX: Number(document.getElementById("avXIn").value || 50),
        posY: Number(document.getElementById("avYIn").value || 50),
        fit: document.getElementById("avFitIn").value || "cover"
      };
      const { error } = await window.sb.from("profiles").update({ avatar_settings: settings }).eq("id", currentUser.id);
      if (error) return toast("تعذر الحفظ: " + error.message, "error");
      currentProfile.avatar_settings = settings;
      document.getElementById("profileLiveCardWrap").innerHTML = renderMembershipCardHTML(currentProfile);
      toast("تم حفظ ضبط الصورة الشخصية بنجاح!", "success");
    });

    // Live Cover framing sliders
    const syncCovPreview = () => {
      const z = Number(document.getElementById("covZoomIn")?.value || 100) / 100;
      const y = Number(document.getElementById("covYIn")?.value || 50);
      if (document.getElementById("covZoomLbl")) document.getElementById("covZoomLbl").textContent = Math.round(z * 100) + "%";
      if (document.getElementById("covYLbl")) document.getElementById("covYLbl").textContent = y + "%";
      const img = document.getElementById("fbCoverImg");
      if (img) img.setAttribute("style", buildImgTransformStyle(z, 50, y, "cover"));
    };
    ["covZoomIn", "covYIn"].forEach(id => document.getElementById(id)?.addEventListener("input", syncCovPreview));

    document.getElementById("saveCovFramingBtn")?.addEventListener("click", async () => {
      const settings = {
        zoom: Number(document.getElementById("covZoomIn").value || 100) / 100,
        posX: 50,
        posY: Number(document.getElementById("covYIn").value || 50)
      };
      const { error } = await window.sb.from("profiles").update({ cover_settings: settings }).eq("id", currentUser.id);
      if (error) return toast("تعذر الحفظ: " + error.message, "error");
      currentProfile.cover_settings = settings;
      toast("تم حفظ ضبط صورة الغلاف بنجاح!", "success");
    });

    // Avatar Upload & Delete
    document.getElementById("uploadAvatarBtn")?.addEventListener("click", async () => {
      const f = document.getElementById("profAvatarInput")?.files?.[0];
      const chk = validateFile(f, CMS_IMAGE_EXTS, 5);
      if (!chk.ok) return toast(chk.error, "error");
      const btn = document.getElementById("uploadAvatarBtn");
      btn.disabled = true; btn.textContent = "جاري الرفع...";
      try {
        const path = `${currentUser.id}/avatar_${Date.now()}.${chk.ext}`;
        await uploadFile(AVATAR_BUCKET, path, f);
        const { error } = await window.sb.from("profiles").update({ avatar_path: path }).eq("id", currentUser.id);
        if (error) throw error;
        currentProfile.avatar_path = path;
        refreshHeaderAvatar();
        toast("تم تحديث الصورة الشخصية بنجاح!", "success");
        await renderFacebookProfileOverlay(infoOverlay, backLabel);
      } catch (err) { toast("خطأ الرفع: " + err.message, "error"); }
      finally { btn.disabled = false; btn.textContent = "رفع وحفظ"; }
    });

    document.getElementById("deleteAvatarBtn")?.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف الصورة الشخصية؟")) return;
      const { error } = await window.sb.from("profiles").update({ avatar_path: null }).eq("id", currentUser.id);
      if (error) return toast(error.message, "error");
      currentProfile.avatar_path = null;
      refreshHeaderAvatar();
      toast("تم حذف الصورة الشخصية.", "success");
      await renderFacebookProfileOverlay(infoOverlay, backLabel);
    });

    // Cover Upload & Delete
    document.getElementById("uploadCoverBtn")?.addEventListener("click", async () => {
      const f = document.getElementById("profCoverInput")?.files?.[0];
      const chk = validateFile(f, CMS_IMAGE_EXTS, 8);
      if (!chk.ok) return toast(chk.error, "error");
      const btn = document.getElementById("uploadCoverBtn");
      btn.disabled = true; btn.textContent = "جاري الرفع...";
      try {
        const path = `${currentUser.id}/cover_${Date.now()}.${chk.ext}`;
        await uploadFile(AVATAR_BUCKET, path, f);
        const { error } = await window.sb.from("profiles").update({ cover_path: path }).eq("id", currentUser.id);
        if (error) throw error;
        currentProfile.cover_path = path;
        toast("تم تحديث صورة الغلاف بنجاح!", "success");
        await renderFacebookProfileOverlay(infoOverlay, backLabel);
      } catch (err) { toast("خطأ الرفع: " + err.message, "error"); }
      finally { btn.disabled = false; btn.textContent = "رفع وحفظ"; }
    });

    document.getElementById("deleteCoverBtn")?.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف صورة الغلاف؟")) return;
      const { error } = await window.sb.from("profiles").update({ cover_path: null }).eq("id", currentUser.id);
      if (error) return toast(error.message, "error");
      currentProfile.cover_path = null;
      toast("تم حذف صورة الغلاف.", "success");
      await renderFacebookProfileOverlay(infoOverlay, backLabel);
    });

    // Profile info form save
    document.getElementById("briskProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const updates = {
        full_name: document.getElementById("profFullName").value.trim(),
        region: document.getElementById("profRegion")?.value.trim() || null,
        college: document.getElementById("profCollege")?.value.trim() || null,
        study_year: document.getElementById("profStudyYear")?.value.trim() || null
      };
      if (allowContact) updates.whatsapp = document.getElementById("profWhatsapp").value.trim();
      if (allowBio) updates.bio = document.getElementById("profBio").value.trim() || null;

      if (["employee", "admin", "super_admin", "trainer"].includes(currentProfile.role)) {
        updates.department = document.getElementById("profUniv").value.trim();
        updates.job_title = document.getElementById("profMajor").value.trim();
      } else {
        updates.university = document.getElementById("profUniv").value.trim();
        updates.major = document.getElementById("profMajor").value.trim();
      }

      const { error } = await window.sb.from("profiles").update(updates).eq("id", currentUser.id);
      if (error) return toast("تعذر تحديث الملف الشخصي: " + error.message, "error");
      Object.assign(currentProfile, updates);
      const nameEl = document.getElementById("briskUserNameText");
      if (nameEl) nameEl.textContent = currentProfile.full_name;
      toast("تم تحديث بيانات الملف الشخصي وبطاقة العضوية بنجاح!", "success");
      await renderFacebookProfileOverlay(infoOverlay, backLabel);
    });
  }

  async function showInfoPage(pageKey) {
    closeDrawer();
    currentOverlayPage = pageKey;
    const portalMain = document.getElementById("portalMainContent");
    const infoOverlay = document.getElementById("briskInfoOverlay");
    if (pageKey === "home") {
      if (infoOverlay) infoOverlay.classList.remove("active");
      if (portalMain) portalMain.style.display = "block";
      if (typeof window.switchTab === "function") {
        try { window.switchTab("overview"); } catch (_) {}
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (portalMain) portalMain.style.display = "none";
    if (!infoOverlay) return;

    const backLabel = currentLang === "en" ? "← Back to BRISK" : "← العودة إلى BRISK";

    if (pageKey === "card") {
      await getSmartIdSettings(true);
      const stuProg = currentProfile?.role === "student" ? await fetchStudentProgress(true) : null;
      infoOverlay.innerHTML = `
        <div class="no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
          <button class="btn btn-primary btn-sm" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي وصورة الغلاف</button>
        </div>
        ${stuProg ? renderTierProgressPanelHTML(currentProfile, stuProg, { showActions: false }) : ""}
        <div class="card">
          <div class="card-header no-print">
            <span class="card-title">🪪 بطاقة العضوية الذكية — BRISK Smart ID</span>
            <span class="badge badge-purple" dir="ltr">${escapeHtml(currentProfile?.membership_code || "—")}</span>
          </div>
          ${renderMembershipCardHTML(currentProfile, null, { dual: true })}
        </div>
      `;
      infoOverlay.classList.add("active");
      return;
    }

    if (pageKey === "profile") {
      await renderFacebookProfileOverlay(infoOverlay, backLabel);
      return;
    }

    infoOverlay.innerHTML = `
      <div style="margin-bottom:14px;">
        <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
      </div>
      <div class="card"><div class="empty-state" style="padding:24px;">جاري تحميل المحتوى من قاعدة البيانات...</div></div>
    `;
    infoOverlay.classList.add("active");
    const bodyHTML = await loadCmsPage(pageKey, currentProfile?.role || "website");
    infoOverlay.innerHTML = `
      <div style="margin-bottom:14px;">
        <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
      </div>
      ${bodyHTML}
    `;
  }

  function openDrawer() {
    document.getElementById("briskDrawer")?.classList.add("open");
    document.getElementById("briskDrawerBackdrop")?.classList.add("open");
  }

  function closeDrawer() {
    document.getElementById("briskDrawer")?.classList.remove("open");
    document.getElementById("briskDrawerBackdrop")?.classList.remove("open");
  }

  function toggleNotifications() {
    document.getElementById("briskNotifDropdown")?.classList.toggle("open");
  }

  async function loadNotifications() {
    if (!currentUser) return;
    try {
      const { data } = await window.sb
        .from("notifications")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(25);
      notifications = data || [];
      const unreadCount = notifications.filter(n => !n.is_read).length;
      const badge = document.getElementById("briskNotifBadge");
      if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? "flex" : "none";
      }
      const list = document.getElementById("briskNotifList");
      if (list) {
        if (!notifications.length) {
          list.innerHTML = `<div class="empty-state" style="padding:20px;">لا توجد إشعارات حالياً.</div>`;
        } else {
          list.innerHTML = notifications.map(n => `
            <div class="notif-item ${n.is_read ? "" : "unread"}" onclick="BRISK.markNotifRead('${n.id}')">
              <div class="notif-title">${escapeHtml(n.title)}</div>
              <div class="notif-body">${escapeHtml(n.body)}</div>
              <div class="notif-time">${formatDateTime(n.created_at)}</div>
            </div>
          `).join("");
        }
      }
    } catch (_) {}
    return notifications;
  }

  async function markNotifRead(id) {
    await window.sb.from("notifications").update({ is_read: true }).eq("id", id);
    await loadNotifications();
  }

  async function markAllNotifsRead() {
    if (!currentUser) return;
    await window.sb.from("notifications").update({ is_read: true }).eq("user_id", currentUser.id).eq("is_read", false);
    await loadNotifications();
    toast("تم تعليم جميع الإشعارات كمقروءة", "success");
  }

  let deferredPwaPrompt = null;
  function initPwaSupport() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      document.querySelectorAll(".pwa-install-btn").forEach(b => b.classList.add("ready"));
    });
    window.addEventListener("appinstalled", () => {
      deferredPwaPrompt = null;
      document.querySelectorAll(".pwa-install-btn").forEach(b => b.classList.remove("ready"));
      toast("تم تثبيت تطبيق BRISK على جهازك بنجاح! 📲", "success");
    });
  }

  async function installPwa() {
    if (deferredPwaPrompt) {
      deferredPwaPrompt.prompt();
      const { outcome } = await deferredPwaPrompt.userChoice;
      if (outcome === "accepted") deferredPwaPrompt = null;
    } else {
      toast("لتثبيت التطبيق على جوالك: اضغط زر المشاركة أو القائمة (⋮) في المتصفح ثم اختر «إضافة إلى الشاشة الرئيسية».", "info");
    }
  }

  function openComplaintsModal() {
    closeDrawer();
    let modal = document.getElementById("briskComplaintsModal");
    if (!modal) {
      document.body.insertAdjacentHTML("beforeend", `
        <div id="briskComplaintsModal" class="modal-overlay">
          <div class="modal-box">
            <div class="modal-header">
              <h3>📬 صندوق الشكاوى والمقترحات — BRISK</h3>
              <button type="button" class="drawer-close" onclick="BRISK.closeModal('briskComplaintsModal')">✕</button>
            </div>
            <div class="modal-body">
              <p class="course-desc" style="margin-bottom:12px;">رأيك يهمنا لتطوير منظومة BRISK. تصل رسالتك مباشرة وبسرية إلى الإدارة العليا.</p>
              <form id="briskComplaintForm">
                <div class="form-row">
                  <div class="form-group">
                    <label>نوع الرسالة *</label>
                    <select id="bcType" class="form-control">
                      <option value="complaint">⚠️ شكوى رسمية</option>
                      <option value="suggestion">💡 اقتراح تطويري</option>
                      <option value="technical">🛠️ بلاغ مشكلة تقنية</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>القسم المعني *</label>
                    <select id="bcCategory" class="form-control">
                      <option value="الأكاديمية والدورات">الأكاديمية والدورات</option>
                      <option value="المدربون والتدريب">المدربون والتدريب</option>
                      <option value="الإدارة والمالية">الإدارة والمالية</option>
                      <option value="الموقع والتقنية">الموقع والتقنية</option>
                      <option value="عام / أخرى">عام / أخرى</option>
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <label>عنوان الشكوى أو الاقتراح *</label>
                  <input id="bcSubject" class="form-control" required placeholder="ملخص مختصر للموضوع..." />
                </div>
                <div class="form-group">
                  <label>التفاصيل الكاملة *</label>
                  <textarea id="bcDetails" class="form-control" rows="4" required placeholder="اشرح تفاصيل الشكوى أو الاقتراح بوضوح..."></textarea>
                </div>
                <div class="form-group" style="padding:10px 12px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border);">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0;font-size:13px;">
                    <input type="checkbox" id="bcAnon" />
                    <span>🔒 إرسال بسرية تامة (دون إظهار اسمي أو بريدي الإلكتروني للإدارة)</span>
                  </label>
                </div>
                <button type="submit" id="bcSubmitBtn" class="btn btn-primary" style="width:100%;">📩 إرسال إلى صندوق الشكاوى والمقترحات</button>
              </form>
            </div>
          </div>
        </div>
      `);
      modal = document.getElementById("briskComplaintsModal");
      document.getElementById("briskComplaintForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("bcSubmitBtn");
        btn.disabled = true; btn.textContent = "جاري الإرسال...";
        try {
          const isAnon = document.getElementById("bcAnon").checked;
          const payload = {
            user_id: isAnon ? null : (currentUser?.id || null),
            sender_name: isAnon ? "مجهول (سري)" : (currentProfile?.full_name || currentUser?.email || "مستخدم"),
            sender_email: isAnon ? null : (currentProfile?.email || currentUser?.email || null),
            sender_role: isAnon ? "anonymous" : (currentProfile?.role || "visitor"),
            is_anonymous: isAnon,
            ticket_type: document.getElementById("bcType").value,
            category: document.getElementById("bcCategory").value,
            subject: document.getElementById("bcSubject").value.trim(),
            details: document.getElementById("bcDetails").value.trim(),
            status: "new"
          };
          const { error } = await window.sb.from("complaints_suggestions").insert(payload);
          if (error) throw error;
          e.target.reset();
          closeModal("briskComplaintsModal");
          toast("تم إرسال رسالتك إلى صندوق الشكاوى والمقترحات بنجاح. شكراً لتعاونك!", "success");
        } catch (err) {
          toast("تعذر الإرسال (تأكد من تشغيل كود SQL الخاص بصندوق الشكاوى): " + err.message, "error");
        } finally {
          btn.disabled = false; btn.textContent = "📩 إرسال إلى صندوق الشكاوى والمقترحات";
        }
      });
    }
    openModal("briskComplaintsModal");
  }

  async function logout() {
    await window.sb.auth.signOut();
    window.location.href = "./login.html";
  }

  async function renderShell(portalTitle, isAdminPreview = false) {
    const [pagesList] = await Promise.all([getCmsPages(), getSmartIdSettings(), getSiteSettings(), getCertificateTemplates()]);
    const visPages = pagesList.filter(p => p.is_visible !== false && p.slug !== "hero-slider");
    const drawerLinksHTML = visPages.map(p =>
      `<button class="drawer-item drawer-cms-item" data-slug="${escapeHtml(p.slug)}" onclick="BRISK.showInfoPage('${escapeHtml(p.slug)}')">${escapeHtml(p.icon || "📄")} ${escapeHtml(currentLang === "en" ? (p.title_en || p.title_ar) : p.title_ar)}</button>`
    ).join("\n          ");

    const av = getAvatarUrl(currentProfile.avatar_path);
    const initial = (currentProfile.full_name || currentProfile.email || "B").trim().charAt(0);

    const shellHTML = `
      <header class="brisk-header">
        <div class="header-right">
          <button class="hamburger-btn" onclick="BRISK.openDrawer()" title="القائمة الرئيسية">☰</button>
          <div class="brand-wrap" onclick="BRISK.showInfoPage('home')">
            <img src="./brisk-logo.png" alt="BRISK" />
            <div>
              <div class="brand-title">BRISK</div>
              <div class="brand-sub">${escapeHtml(portalTitle)}</div>
            </div>
          </div>
        </div>
        <div class="header-left">
          <button id="briskLangBtn" class="icon-btn" onclick="BRISK.toggleLang()" title="تبديل اللغة" style="width:auto;padding:0 10px;font-size:13px;font-weight:800;">${currentLang === "en" ? "عربي" : "EN"}</button>
          <button id="briskThemeBtn" class="icon-btn" onclick="BRISK.toggleTheme()" title="الوضع الليلي / النهاري">🌙</button>
          <button class="icon-btn" onclick="BRISK.toggleNotifications()" title="الإشعارات">
            🔔<span id="briskNotifBadge" class="notif-badge">0</span>
          </button>
          <div class="user-pill" onclick="BRISK.showInfoPage('profile')" title="الملف الشخصي وبطاقة العضوية">
            <span id="briskHeaderAvatar" class="user-pill-avatar">${av ? `<img src="${escapeHtml(av)}" alt="avatar" />` : escapeHtml(initial)}</span>
            <span id="briskUserNameText" class="user-name-text">${escapeHtml(currentProfile.full_name || currentProfile.email)}</span>
            <span class="role-tag">${escapeHtml(ROLE_LABELS[currentProfile.role] || "مستخدم")}</span>
          </div>
        </div>
      </header>
      ${isAdminPreview ? `
        <div class="admin-preview-strip no-print">
          <div class="aps-label">👁️ وضع معاينة الإدارة — أنت تتصفح الآن: <strong style="color:#fff;">${escapeHtml(portalTitle)}</strong></div>
          <div class="aps-actions">
            <a href="./admin-dashboard.html" class="aps-link active">🏛️ العودة للوحة المدير</a>
            <a href="./student-portal.html" class="aps-link ${location.pathname.includes('student-portal') ? 'active' : ''}">🎓 الطالب</a>
            <a href="./trainer-portal.html" class="aps-link ${location.pathname.includes('trainer-portal') ? 'active' : ''}">👨‍🏫 المدرب</a>
            <a href="./employee-portal.html" class="aps-link ${location.pathname.includes('employee-portal') ? 'active' : ''}">💼 الموظف</a>
          </div>
        </div>
      ` : ""}

      <div id="briskNotifDropdown" class="notif-dropdown">
        <div class="notif-header">
          <span>الإشعارات</span>
          <button class="btn btn-outline btn-sm" onclick="BRISK.markAllNotifsRead()">قراءة الكل</button>
        </div>
        <div id="briskNotifList" class="notif-list"></div>
      </div>

      <div id="briskDrawerBackdrop" class="drawer-backdrop" onclick="BRISK.closeDrawer()"></div>
      <aside id="briskDrawer" class="brisk-drawer">
        <div class="drawer-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="./brisk-logo.png" alt="BRISK" />
            <div>
              <div style="font-weight:900;">BRISK</div>
              <div style="font-size:11px;opacity:0.9;" dir="ltr">${escapeHtml(currentProfile.membership_code || "")}</div>
            </div>
          </div>
          <button class="drawer-close" onclick="BRISK.closeDrawer()">✕</button>
        </div>
        <nav class="drawer-nav">
          <button class="drawer-item active" onclick="BRISK.showInfoPage('home')">🏛️ BRISK</button>
          ${(currentProfile.role === "student" || (isAdminPreview && location.pathname.includes("student-portal"))) ? `
            <div style="padding:4px 12px;font-size:11.5px;font-weight:800;color:var(--text-muted);">🎓 خدمات الطالب</div>
            <button type="button" class="drawer-item" onclick="BRISK.goStudentTab('overview')">🏠 بوابة الطالب</button>
            <button type="button" class="drawer-item" onclick="BRISK.goStudentTab('courses')">📚 دوراتي</button>
            <button type="button" class="drawer-item" onclick="BRISK.goStudentTab('invoices')">🧾 فواتيري</button>
            <button type="button" class="drawer-item" onclick="BRISK.goStudentTab('certificates')">🏆 شهاداتي</button>
            <div class="drawer-divider"></div>
          ` : ""}
          ${["admin", "super_admin"].includes(currentProfile.role) ? `
            <div style="padding:4px 12px;font-size:11.5px;font-weight:800;color:var(--text-muted);">👁️ التنقل ومعاينة البوابات (للإدارة)</div>
            <a class="drawer-item" href="./admin-dashboard.html">🏛️ لوحة المدير العام</a>
            <a class="drawer-item" href="./student-portal.html">🎓 معاينة بوابة الطالب</a>
            <a class="drawer-item" href="./trainer-portal.html">👨‍🏫 معاينة بوابة المدرب</a>
            <a class="drawer-item" href="./employee-portal.html">💼 معاينة بوابة الموظف</a>
            <div class="drawer-divider"></div>
          ` : ""}
          <button class="drawer-item" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('card')">🪪 بطاقة العضوية الذكية (QR)</button>
          <a class="drawer-item" href="./index.html">🌐 واجهة BRISK العامة</a>
          <a class="drawer-item" href="./verify.html">🔍 التحقق من العضويات والشهادات</a>
          <button type="button" class="drawer-item" onclick="BRISK.openComplaintsModal()">📬 صندوق الشكاوى والمقترحات</button>
          <button type="button" class="drawer-item pwa-install-btn" onclick="BRISK.installPwa()">📲 تثبيت تطبيق BRISK على جهازك</button>
          <div class="drawer-divider"></div>
          ${drawerLinksHTML}
          <div class="drawer-divider"></div>
          <button class="drawer-item danger" onclick="BRISK.logout()">🚪 تسجيل الخروج</button>
        </nav>
      </aside>
      <div id="briskInfoOverlay" class="info-view-overlay"></div>
    `;
    document.body.insertAdjacentHTML("afterbegin", shellHTML);
    applyTheme(localStorage.getItem("brisk_theme") || "light");
    applyLang(currentLang);
  }

  async function initPortal(allowedRoles, portalTitle) {
    const { data: { session } } = await window.sb.auth.getSession();
    if (!session) {
      window.location.href = "./login.html";
      return null;
    }
    currentUser = session.user;

    const { data: profile, error } = await window.sb
      .from("profiles")
      .select("*")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (error || !profile) {
      toast("تعذر تحميل ملف المستخدم، يرجى تسجيل الدخول مجدداً.", "error");
      window.location.href = "./login.html";
      return null;
    }

    if (profile.is_active === false || profile.account_status === "suspended" || profile.account_status === "rejected") {
      await window.sb.auth.signOut();
      window.location.href = "./login.html?suspended=1";
      return null;
    }

    // Auto-sync any missing registration fields from Auth user_metadata / local backup into profiles
    try {
      const meta = currentUser.user_metadata || {};
      let pending = {};
      try {
        const rawP = sessionStorage.getItem("brisk_pending_signup") || localStorage.getItem("brisk_pending_signup") || "{}";
        const parsedP = JSON.parse(rawP) || {};
        if (parsedP.email && currentUser.email && parsedP.email.toLowerCase() === currentUser.email.toLowerCase()) {
          pending = parsedP;
        }
      } catch (_) {}

      const pick = (k) => {
        const v1 = pending[k];
        if (v1 && String(v1).trim()) return String(v1).trim();
        const v2 = meta[k];
        if (v2 && String(v2).trim()) return String(v2).trim();
        return null;
      };

      const syncUpdates = {};
      ["full_name", "whatsapp", "region", "university", "college", "major", "study_year"].forEach(k => {
        if ((!profile[k] || !String(profile[k]).trim()) && pick(k)) {
          syncUpdates[k] = pick(k);
        }
      });

      if (Object.keys(syncUpdates).length > 0) {
        const { error: syncErr } = await window.sb.from("profiles").update(syncUpdates).eq("id", currentUser.id);
        if (!syncErr) {
          Object.assign(profile, syncUpdates);
          try { sessionStorage.removeItem("brisk_pending_signup"); localStorage.removeItem("brisk_pending_signup"); } catch (_) {}
        }
      }
    } catch (_) {}

    // Upload optional profile photo chosen during Sign Up (if saved before OTP verification)
    try {
      const pendingB64 = localStorage.getItem("brisk_pending_avatar_b64");
      if (pendingB64 && !profile.avatar_path && pendingB64.startsWith("data:image/")) {
        const resp = await fetch(pendingB64);
        const blob = await resp.blob();
        const avPath = `${currentUser.id}/avatar_signup_${Date.now()}.jpg`;
        await uploadFile(AVATAR_BUCKET, avPath, blob);
        const { error: avErr } = await window.sb.from("profiles").update({ avatar_path: avPath }).eq("id", currentUser.id);
        if (!avErr) profile.avatar_path = avPath;
        localStorage.removeItem("brisk_pending_avatar_b64");
      }
    } catch (_) {}

    initPwaSupport();

    currentProfile = profile;
    const isAdminUser = ["admin", "super_admin"].includes(profile.role);
    const isAdminPreview = isAdminUser && !allowedRoles.includes(profile.role);
    if (!allowedRoles.includes(profile.role) && !isAdminUser) {
      window.location.href = ROLE_ROUTES[profile.role] || "./login.html";
      return null;
    }

    await renderShell(portalTitle, isAdminPreview);
    await loadNotifications();

    document.addEventListener("click", (e) => {
      const dd = document.getElementById("briskNotifDropdown");
      if (dd && dd.classList.contains("open") && !dd.contains(e.target) && !e.target.closest(".icon-btn")) {
        dd.classList.remove("open");
      }
    });

    return { user: currentUser, profile: currentProfile, notifications };
  }

  return {
    initPortal,
    showInfoPage,
    loadCmsPage,
    renderCmsBlocksHTML,
    renderSmartIdFrontHTML,
    renderSmartIdBackHTML,
    renderMembershipCardHTML,
    getSmartIdSettings,
    getSiteSettings,
    renderSocialIconsHTML,
    getCertificateTemplates,
    resolveCertTemplate,
    renderCertificateHTML,
    transliterateArabicToEnglish,
    translateCourseTitleToEnglish,
    buildAiPromptForTopic,
    buildAiImageUrl,
    buildFallbackArtDataUrl,
    DEFAULT_CERT_TEMPLATE,
    computeStudentTier,
    fetchStudentProgress,
    renderTierProgressPanelHTML,
    renderLockedStudentCardHTML,
    downloadElementAsPng,
    renderElementToBlob,
    getCourseSmartUrl,
    goStudentTab,
    openComplaintsModal,
    installPwa,
    getCmsPages,
    openImageLightbox,
    closeImageLightbox,
    buildImgTransformStyle,
    openDrawer,
    closeDrawer,
    toggleTheme,
    toggleLang,
    toggleNotifications,
    loadNotifications,
    markNotifRead,
    markAllNotifsRead,
    logout,
    toast,
    escapeHtml,
    formatDate,
    formatDateTime,
    statusBadge,
    priorityBadge,
    validateFile,
    uploadFile,
    getSignedUrl,
    getPublicUrl,
    getAvatarUrl,
    getVerifyUrl,
    getQrUrl,
    exportCSV,
    openModal,
    closeModal,
    logAudit,
    DEFAULT_SMART_ID,
    ROLE_LABELS,
    CMS_STORAGE_BUCKET,
    AVATAR_BUCKET,
    CMS_IMAGE_EXTS,
    getLang: () => currentLang,
    getNotifications: () => notifications,
    getProfile: () => currentProfile,
    getUser: () => currentUser
  };
})();
