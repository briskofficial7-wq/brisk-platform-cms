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
    { slug: "team",         title_ar: "فريق العمل",           title_en: "Our Team",                    icon: "👥", sort_order: 13, is_visible: true },
    { slug: "contact",      title_ar: "تواصل معنا",           title_en: "Contact Us",                  icon: "📞", sort_order: 14, is_visible: true }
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
  // BRISK SMART ID RENDERER (Integrated with BRISK Smart ID System design)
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

  function getShapeCss(shape, w, h) {
    const sw = Math.max(60, Math.min(220, Number(w || 118)));
    const sh = Math.max(60, Math.min(220, Number(h || 118)));
    if (shape === "square") return `width:${sw}px;height:${sh}px;border-radius:4px;`;
    if (shape === "rounded") return `width:${sw}px;height:${sh}px;border-radius:18px;`;
    if (shape === "rectangle") return `width:${sw}px;height:${Math.round(sh * 1.18)}px;border-radius:12px;`;
    if (shape === "oval") return `width:${Math.round(sw * 0.92)}px;height:${Math.round(sh * 1.15)}px;border-radius:50%;`;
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

  function renderSmartIdFrontHTML(prof, cfgOverride = null) {
    const p = prof || currentProfile || {};
    const cfg = { ...DEFAULT_SMART_ID, ...(smartIdCache || {}), ...(cfgOverride || {}) };
    const prim = cfg.primary_color || "#4C2481";
    const gold = cfg.accent_color || "#e6b036";
    const code = p.membership_code || p.temp_application_code || "BRISK-PENDING";
    const av = getAvatarUrl(p.avatar_path);
    const initial = (p.full_name || p.email || "B").trim().charAt(0);
    const roleLabel = ROLE_LABELS[p.role] || p.membership_type || "عضو";
    const deptOrUni = p.department || p.university || "BRISK";
    const titleOrMajor = p.job_title || p.major || roleLabel;
    const isActive = p.is_active !== false && p.membership_status !== "suspended" && (!p.account_status || p.account_status === "approved");
    const customLogoUrl = cfg.custom_logo_path ? getPublicUrl(CMS_STORAGE_BUCKET, cfg.custom_logo_path) : null;

    // Combine card-level framing with member-level framing cleanly
    const avSet = p.avatar_settings || {};
    const effZoom = Number(cfg.photo_zoom ?? avSet.zoom ?? 1);
    const effX = Number(cfg.photo_offset_x ?? avSet.posX ?? 50);
    const effY = Number(cfg.photo_offset_y ?? avSet.posY ?? 50);
    const effFit = cfg.photo_fit || avSet.fit || "cover";

    const shapeCss = getShapeCss(cfg.photo_shape, cfg.photo_width, cfg.photo_height);
    const imgCss = buildImgTransformStyle(effZoom, effX, effY, effFit);

    const posAlign = cfg.photo_position === "top-right" ? "flex-start"
      : cfg.photo_position === "top-left" ? "flex-end"
      : "center";
    const isCenterLayout = cfg.photo_position === "center";

    const logoHTML = customLogoUrl
      ? `<img src="${escapeHtml(customLogoUrl)}" alt="BRISK" style="height:34px;max-width:120px;object-fit:contain;display:block;" />`
      : `<div style="display:inline-flex;align-items:center;gap:7px;direction:ltr;">
           ${buildBriskEmblemSvg(prim, gold, 32)}
           <div style="text-align:left;line-height:1;">
             <div style="font-size:17px;font-weight:900;color:${prim};letter-spacing:1.2px;">BRISK</div>
             <div style="font-size:6.5px;font-weight:800;color:${gold};letter-spacing:1.4px;">OFFICIAL ID</div>
           </div>
         </div>`;

    const photoHTML = `
      <div style="display:flex;justify-content:${posAlign};width:100%;">
        <div class="smart-id-photo-box" style="${shapeCss}border:3px solid ${gold};box-shadow:0 10px 24px -8px rgba(76,36,129,0.28);background:#F6F4FA;">
          ${av ? `<img src="${escapeHtml(av)}" alt="${escapeHtml(p.full_name || "BRISK")}" style="${imgCss}" />` : escapeHtml(initial)}
        </div>
      </div>
    `;

    const infoBlock = `
      <div style="text-align:center;width:100%;">
        <div style="font-size:19px;font-weight:900;color:${prim};line-height:1.25;">${escapeHtml(p.full_name || p.email || "عضو BRISK")}</div>
        <div style="font-size:12.5px;font-weight:700;color:#3F3A56;margin-top:3px;">${escapeHtml(titleOrMajor)}</div>
        <div style="width:42px;height:3px;background:${gold};border-radius:99px;margin:8px auto;"></div>
        <div style="display:inline-block;padding:4px 12px;border-radius:9px;background:#F4F0FA;border:1px dashed ${prim};color:${prim};font-family:monospace,'Tajawal',sans-serif;font-size:13px;font-weight:900;letter-spacing:0.6px;" dir="ltr">
          ${escapeHtml(code)}
        </div>
      </div>
    `;

    const metaRows = `
      <div style="width:100%;font-size:11.5px;color:#4B4662;display:flex;flex-direction:column;gap:4px;padding:6px 4px 0;">
        <div style="display:flex;justify-content:space-between;border-bottom:1px solid #F0ECF7;padding-bottom:3px;">
          <strong style="color:${prim};">الصفة:</strong><span>${escapeHtml(roleLabel)}</span>
        </div>
        ${cfg.show_department !== false ? `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #F0ECF7;padding-bottom:3px;"><strong style="color:${prim};">القسم / الجهة:</strong><span>${escapeHtml(deptOrUni)}</span></div>` : ""}
        ${cfg.show_join_date !== false ? `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #F0ECF7;padding-bottom:3px;"><strong style="color:${prim};">تاريخ العضوية:</strong><span>${escapeHtml(formatDate(p.joined_at || p.created_at))}</span></div>` : ""}
        ${cfg.show_status !== false ? `<div style="display:flex;justify-content:space-between;"><strong style="color:${prim};">الحالة:</strong><span style="font-weight:800;color:${isActive ? "#15803D" : "#B91C1C"};">${isActive ? "● سارية ومعتمدة" : "● غير سارية"}</span></div>` : ""}
      </div>
    `;

    return `
      <div style="width:310px;height:480px;position:relative;background:#fff;color:#1F1A2E;font-family:'Tajawal',Arial,sans-serif;overflow:hidden;">
        <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 310 480" preserveAspectRatio="none">
          <polygon points="0,0 56,0 0,56" fill="${prim}" />
          <polygon points="56,0 65,0 0,65 0,56" fill="${gold}" />
          <polygon points="310,404 310,480 234,480" fill="${prim}" />
          <polygon points="310,390 310,397 227,480 220,480" fill="${gold}" />
        </svg>
        <div style="position:relative;z-index:2;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:16px 20px 14px;">
          <div style="display:flex;justify-content:flex-start;align-items:center;">${logoHTML}</div>
          ${isCenterLayout ? `${infoBlock}${photoHTML}` : `${photoHTML}${infoBlock}`}
          ${metaRows}
          <div style="text-align:left;font-size:8.5px;font-weight:800;color:#7C7696;letter-spacing:0.8px;" dir="ltr">BRISK • INNOVATE • DEVELOP • SECURE</div>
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
    const qrSrc = getQrUrl("member", code, 190);
    const customLogoUrl = cfg.custom_logo_path ? getPublicUrl(CMS_STORAGE_BUCKET, cfg.custom_logo_path) : null;

    return `
      <div style="width:310px;height:480px;position:relative;background:#fff;color:#1F1A2E;font-family:'Tajawal',Arial,sans-serif;overflow:hidden;">
        <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 310 480" preserveAspectRatio="none">
          <polygon points="310,0 260,0 310,50" fill="${prim}" />
          <polygon points="260,0 252,0 310,58 310,50" fill="${gold}" />
          <polygon points="0,414 0,480 66,480" fill="${prim}" />
          <polygon points="0,400 0,407 73,480 80,480" fill="${gold}" />
        </svg>
        <div style="position:relative;z-index:2;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:26px 22px 18px;text-align:center;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
            ${customLogoUrl
              ? `<img src="${escapeHtml(customLogoUrl)}" alt="BRISK" style="height:64px;max-width:170px;object-fit:contain;" />`
              : `${buildBriskEmblemSvg(prim, gold, 64)}<div style="font-size:21px;font-weight:900;color:${prim};letter-spacing:2px;">BRISK</div>`
            }
            <div style="font-size:10.5px;font-weight:700;color:#64607A;">بطاقة عضوية ذكية رسمية معتمدة</div>
            <div style="width:40px;height:2.5px;background:${gold};border-radius:99px;"></div>
          </div>

          ${cfg.show_qr !== false ? `
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="padding:8px;background:#fff;border-radius:12px;border:2px solid ${gold};box-shadow:0 8px 20px -8px rgba(76,36,129,0.2);">
                <img src="${escapeHtml(qrSrc)}" alt="QR ${escapeHtml(code)}" style="width:108px;height:108px;display:block;" />
              </div>
              <div style="font-size:10px;font-weight:800;color:${prim};max-width:230px;line-height:1.5;">
                امسح الرمز للتحقق الفوري من العضوية وفتح الملف الرقمي للعضو
              </div>
            </div>
          ` : `<div style="font-size:12px;color:#64607A;">رمز العضوية: <strong dir="ltr">${escapeHtml(code)}</strong></div>`}

          <div style="width:100%;border-top:1px solid #ECE7F6;padding-top:10px;display:flex;flex-direction:column;align-items:center;gap:3px;">
            <div style="font-size:10px;font-weight:700;color:#524E68;" dir="ltr">briskofficial7@gmail.com | +970 59 369-6413</div>
            <div style="font-size:9.5px;font-weight:800;color:${prim};margin-top:4px;">الإدارة التنفيذية — BRISK</div>
            <div style="font-size:8.5px;color:#7C7696;">ابتكر • طوّر • أمّن</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMembershipCardHTML(prof, cfgOverride = null, options = {}) {
    const p = prof || currentProfile || {};
    const code = p.membership_code || p.temp_application_code || "";
    const verifyHref = getVerifyUrl("member", code);
    const uid = "sid_" + Math.random().toString(36).slice(2, 8);
    const frontHtml = renderSmartIdFrontHTML(p, cfgOverride);
    const backHtml = renderSmartIdBackHTML(p, cfgOverride);

    if (options.dual) {
      return `
        <div class="smart-id-wrapper">
          <div class="smart-id-dual">
            <div style="text-align:center;">
              <div class="course-desc no-print" style="margin-bottom:6px;font-weight:700;">الوجه الأمامي</div>
              <div class="smart-id-static">${frontHtml}</div>
            </div>
            <div style="text-align:center;">
              <div class="course-desc no-print" style="margin-bottom:6px;font-weight:700;">الوجه الخلفي (QR)</div>
              <div class="smart-id-static">${backHtml}</div>
            </div>
          </div>
          ${options.hideActions ? "" : `
            <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة البطاقة (الوجهين)</button>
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
            <div class="smart-id-face front">${frontHtml}</div>
            <div class="smart-id-face back">${backHtml}</div>
          </div>
        </div>
        ${options.hideActions ? "" : `
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('${uid}').classList.toggle('flipped')">🔄 قلب البطاقة (أمام / خلف)</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة البطاقة</button>
            <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">🔍 معاينة صفحة العضو (QR)</a>
          </div>
        `}
      </div>
    `;
  }

  function renderMediaGallery(mediaItems, position) {
    if (!Array.isArray(mediaItems) || !mediaItems.length || position === "none") return "";
    const cards = mediaItems.map(m => {
      const src = getPublicUrl(CMS_STORAGE_BUCKET, m.path || m.url);
      if (!src) return "";
      const caption = m.caption ? `<div class="course-desc" style="margin-top:6px;font-size:12px;">${escapeHtml(m.caption)}</div>` : "";
      return `
        <figure style="margin:0;border:1px solid var(--border);border-radius:10px;padding:8px;background:var(--surface-alt, var(--surface));">
          <img src="${escapeHtml(src)}" alt="${escapeHtml(m.caption || "BRISK Media")}" style="width:100%;max-height:240px;object-fit:cover;border-radius:8px;display:block;cursor:pointer;" onclick="BRISK.openImageLightbox('${escapeHtml(src)}', '${escapeHtml(m.caption || "")}')" />
          ${caption}
        </figure>
      `;
    }).filter(Boolean).join("");
    if (!cards) return "";
    return `<div class="grid-2" style="margin:12px 0;">${cards}</div>`;
  }

  function renderCmsBlocksHTML(pageMeta, blocks, targetContext = "website") {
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
      const bTitle = currentLang === "en" ? (b.title_en || b.title) : b.title;
      const bSubtitle = currentLang === "en" ? (b.subtitle_en || b.subtitle) : b.subtitle;
      const bBody = currentLang === "en" ? (b.body_en || b.body) : b.body;
      const paragraphs = Array.isArray(b.paragraphs) ? b.paragraphs.filter(Boolean) : [];
      const subheadings = Array.isArray(b.subheadings) ? b.subheadings.filter(Boolean) : [];
      const bullets = Array.isArray(b.bullet_items) ? b.bullet_items.filter(Boolean) : [];
      const links = Array.isArray(b.external_links) ? b.external_links.filter(l => l && (l.url || l.href)) : [];
      const mediaHTML = renderMediaGallery(b.media_items, b.image_position || "top");
      const pos = b.image_position || "top";

      let videoHTML = "";
      if (b.video_url) {
        const yt = getYouTubeEmbed(b.video_url);
        videoHTML = yt
          ? `<div style="margin:12px 0;border-radius:12px;overflow:hidden;border:1px solid var(--border);"><iframe src="${escapeHtml(yt)}" style="width:100%;height:280px;border:0;display:block;" allowfullscreen></iframe></div>`
          : `<div style="margin:10px 0;"><a href="${escapeHtml(b.video_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm">🎬 مشاهدة الفيديو ↗</a></div>`;
      }

      const metaBadges = [
        b.category ? `<span class="badge badge-purple">${escapeHtml(b.category)}</span>` : "",
        b.partner_type && b.page_slug === "partnerships" ? `<span class="badge badge-gold">${escapeHtml(b.partner_type)}</span>` : "",
        b.partner_status && b.page_slug === "partnerships" ? statusBadge(b.partner_status) : "",
        b.event_date ? `<span class="badge badge-gray">${escapeHtml(formatDate(b.event_date))}</span>` : "",
        b.job_title ? `<span class="badge badge-blue">${escapeHtml(b.job_title)}${b.department ? " — " + escapeHtml(b.department) : ""}</span>` : ""
      ].filter(Boolean).join(" ");

      const textBodyHTML = `
        ${bSubtitle ? `<div style="font-weight:700;color:var(--purple);margin-bottom:8px;">${escapeHtml(bSubtitle)}</div>` : ""}
        ${bBody ? `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(bBody)}</p>` : ""}
        ${b.bio ? `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(b.bio)}</p>` : ""}
        ${b.extra_description ? `<p class="course-desc" style="margin-bottom:10px;">${escapeHtml(b.extra_description)}</p>` : ""}
        ${paragraphs.map(p => `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(typeof p === "string" ? p : (p.text || ""))}</p>`).join("")}
        ${subheadings.map(sh => `<h4 style="color:var(--purple);margin:14px 0 6px;">${escapeHtml(typeof sh === "string" ? sh : (sh.title || ""))}</h4>`).join("")}
        ${bullets.length ? `<ul style="padding-inline-start:20px;margin:10px 0;line-height:1.8;">${bullets.map(item => `<li>${escapeHtml(typeof item === "string" ? item : (item.text || ""))}</li>`).join("")}</ul>` : ""}
        ${videoHTML}
        ${links.length ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
            ${links.map(l => `<a href="${escapeHtml(l.url || l.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">${escapeHtml(l.label || l.title || (currentLang === "en" ? "Open Link" : "فتح الرابط"))} ↗</a>`).join("")}
          </div>
        ` : ""}
      `;

      const contentBody = (pos === "bottom") ? `${textBodyHTML}${mediaHTML}` : `${mediaHTML}${textBodyHTML}`;
      return `
        <article class="partner-card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <h3 style="color:var(--purple);margin:0;">${escapeHtml(bTitle)}</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">${metaBadges}</div>
          </div>
          ${contentBody}
        </article>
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
      return renderCmsBlocksHTML(pageMeta, data || [], resolvedTarget);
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
                <label>القسم / الجامعة</label>
                <input id="profUniv" class="form-control" value="${escapeHtml(p.department || p.university || "")}" />
              </div>
              <div class="form-group">
                <label>المسمى الوظيفي / التخصص</label>
                <input id="profMajor" class="form-control" value="${escapeHtml(p.job_title || p.major || "")}" />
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
        full_name: document.getElementById("profFullName").value.trim()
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
      infoOverlay.innerHTML = `
        <div class="no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
          <button class="btn btn-primary btn-sm" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي وصورة الغلاف</button>
        </div>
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

  async function logout() {
    await window.sb.auth.signOut();
    window.location.href = "./login.html";
  }

  async function renderShell(portalTitle) {
    const [pagesList] = await Promise.all([getCmsPages(), getSmartIdSettings()]);
    const visPages = pagesList.filter(p => p.is_visible !== false);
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
          <button class="drawer-item" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('card')">🪪 بطاقة العضوية الذكية (QR)</button>
          <a class="drawer-item" href="./index.html">🌐 واجهة BRISK العامة</a>
          <a class="drawer-item" href="./verify.html">🔍 التحقق من العضويات والشهادات</a>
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

    if (profile.is_active === false || (profile.account_status && profile.account_status !== "approved")) {
      await window.sb.auth.signOut();
      alert("حسابك غير مفعّل أو بانتظار اعتماد الإدارة حالياً.");
      window.location.href = "./login.html";
      return null;
    }

    currentProfile = profile;
    if (!allowedRoles.includes(profile.role)) {
      window.location.href = ROLE_ROUTES[profile.role] || "./login.html";
      return null;
    }

    await renderShell(portalTitle);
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
