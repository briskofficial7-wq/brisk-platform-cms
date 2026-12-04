/* ==========================================================================
   BRISK Platform 2.0 - Shared Portal Shell, Auth Guard, Membership Card (QR),
   Avatar Upload, Dynamic 14-Section CMS & Bilingual (AR/EN) Support
   ========================================================================== */
window.BRISK = (function () {
  let currentUser = null;
  let currentProfile = null;
  let notifications = [];
  let cmsPagesCache = null;
  let currentLang = localStorage.getItem("brisk_lang") || "ar";
  let currentOverlayPage = null;

  const CMS_STORAGE_BUCKET = "cms-media";
  const AVATAR_BUCKET = "avatars";
  const CMS_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];

  const ROLE_LABELS = {
    student: "طالب / متدرب",
    trainer: "مدرب معتمد",
    employee: "موظف",
    admin: "مدير المنصة"
  };

  const ROLE_ROUTES = {
    student: "./student-portal.html",
    trainer: "./trainer-portal.html",
    employee: "./employee-portal.html",
    admin: "./admin-dashboard.html"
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

  const SLUG_ALIASES = {
    why: "why-brisk",
    fields: "domains",
    partners: "partnerships"
  };

  const STATUS_MAP = {
    pending: { label: "بانتظار المراجعة", cls: "badge-gold" },
    approved: { label: "مقبول", cls: "badge-green" },
    rejected: { label: "مرفوض", cls: "badge-red" },
    completed: { label: "مكتمل", cls: "badge-purple" },
    new: { label: "جديدة", cls: "badge-blue" },
    planning: { label: "قيد التخطيط", cls: "badge-blue" },
    in_progress: { label: "قيد التنفيذ", cls: "badge-gold" },
    on_hold: { label: "متوقف مؤقتاً", cls: "badge-gray" },
    pending_review: { label: "بانتظار المراجعة", cls: "badge-purple" },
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
    active: { label: "نشطة", cls: "badge-green" },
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

  function renderMediaGallery(mediaItems, position) {
    if (!Array.isArray(mediaItems) || !mediaItems.length || position === "none") return "";
    const cards = mediaItems.map(m => {
      const src = getPublicUrl(CMS_STORAGE_BUCKET, m.path || m.url);
      if (!src) return "";
      const caption = m.caption ? `<div class="course-desc" style="margin-top:6px;font-size:12px;">${escapeHtml(m.caption)}</div>` : "";
      return `
        <figure style="margin:0;border:1px solid var(--border);border-radius:10px;padding:8px;background:var(--surface-alt, var(--surface));">
          <img src="${escapeHtml(src)}" alt="${escapeHtml(m.caption || "BRISK Media")}" style="width:100%;max-height:240px;object-fit:cover;border-radius:8px;display:block;" />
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

      const contentBody = (pos === "bottom")
        ? `${textBodyHTML}${mediaHTML}`
        : `${mediaHTML}${textBodyHTML}`;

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
              <div class="empty-state" style="padding:28px;">لم يتم إضافة أعضاء فريق العمل بعد. يمكن للإدارة إضافتهم من قسم «إدارة فريق العمل» في لوحة المدير.</div>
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
                    <div class="profile-avatar-preview" style="margin:0 auto 10px;">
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

      if (resolvedTarget && currentProfile?.role !== "admin") {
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

  function renderMembershipCardHTML(prof) {
    const p = prof || currentProfile || {};
    const code = p.membership_code || "BRISK_BRK_0000";
    const av = getAvatarUrl(p.avatar_path);
    const initial = (p.full_name || p.email || "B").trim().charAt(0);
    const roleLabel = ROLE_LABELS[p.role] || p.membership_type || "عضو";
    const deptOrUni = p.department || p.university || "منظومة BRISK";
    const titleOrMajor = p.job_title || p.major || roleLabel;
    const isActive = p.is_active !== false && p.membership_status !== "suspended";
    const qrSrc = getQrUrl("member", code, 180);
    const verifyHref = getVerifyUrl("member", code);

    return `
      <div class="member-card-stage">
        <div class="brisk-id-card" id="printableMembershipCard">
          <div class="brisk-id-watermark"></div>
          <div class="brisk-id-top">
            <img src="./brisk-logo.png" alt="BRISK" />
            <div style="text-align:left;">
              <div style="font-size:12px;font-weight:900;color:#FDE6A8;">بطاقة عضوية إلكترونية</div>
              <div style="font-size:10.5px;opacity:0.9;">OFFICIAL MEMBER ID</div>
            </div>
          </div>
          <div class="brisk-id-photo-wrap">
            ${av ? `<img src="${escapeHtml(av)}" alt="${escapeHtml(p.full_name || "BRISK Member")}" />` : escapeHtml(initial)}
          </div>
          <div class="brisk-id-body">
            <div class="brisk-id-name">${escapeHtml(p.full_name || p.email || "عضو BRISK")}</div>
            <div class="brisk-id-role">${escapeHtml(roleLabel)}</div>
            <div><span class="brisk-id-code" dir="ltr">${escapeHtml(code)}</span></div>
            <div class="brisk-id-bottom">
              <div class="brisk-id-meta">
                <div><strong>القسم / الجهة:</strong> ${escapeHtml(deptOrUni)}</div>
                <div><strong>الصفة / التخصص:</strong> ${escapeHtml(titleOrMajor)}</div>
                <div><strong>تاريخ الانضمام:</strong> ${escapeHtml(formatDate(p.joined_at || p.created_at))}</div>
                <div><strong>الحالة:</strong> ${isActive ? '<span style="color:#15803D;font-weight:800;">● سارية ومفعّلة</span>' : '<span style="color:#B91C1C;font-weight:800;">● موقوفة</span>'}</div>
              </div>
              <div class="brisk-id-qr" title="امسح للتحقق من العضوية">
                <img src="${escapeHtml(qrSrc)}" alt="QR ${escapeHtml(code)}" />
              </div>
            </div>
          </div>
          <div class="brisk-id-footer-strip">BRISK — ابتكر • طوّر • أمّن</div>
        </div>
        <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn btn-gold btn-sm" onclick="window.print()">🖨️ طباعة بطاقة العضوية</button>
          <a href="${escapeHtml(verifyHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔍 فتح رابط التحقق (QR)</a>
        </div>
      </div>
    `;
  }

  function refreshHeaderAvatar() {
    const avWrap = document.getElementById("briskHeaderAvatar");
    if (!avWrap || !currentProfile) return;
    const av = getAvatarUrl(currentProfile.avatar_path);
    const initial = (currentProfile.full_name || currentProfile.email || "B").trim().charAt(0);
    avWrap.innerHTML = av ? `<img src="${escapeHtml(av)}" alt="avatar" />` : escapeHtml(initial);
  }

  async function showInfoPage(pageKey) {
    closeDrawer();
    currentOverlayPage = pageKey;
    const portalMain = document.getElementById("portalMainContent");
    const infoOverlay = document.getElementById("briskInfoOverlay");
    if (pageKey === "home") {
      if (infoOverlay) infoOverlay.classList.remove("active");
      if (portalMain) portalMain.style.display = "block";
      return;
    }
    if (portalMain) portalMain.style.display = "none";
    if (!infoOverlay) return;

    const backLabel = currentLang === "en" ? "← Back to Dashboard" : "← العودة إلى لوحة التحكم";

    if (pageKey === "card") {
      infoOverlay.innerHTML = `
        <div class="no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
          <button class="btn btn-primary btn-sm" onclick="BRISK.showInfoPage('profile')">👤 تعديل الملف والصورة الشخصية</button>
        </div>
        <div class="card">
          <div class="card-header no-print">
            <span class="card-title">🪪 بطاقة العضوية الإلكترونية (BRISK 2.0)</span>
            <span class="badge badge-purple" dir="ltr">${escapeHtml(currentProfile?.membership_code || "—")}</span>
          </div>
          ${renderMembershipCardHTML(currentProfile)}
        </div>
      `;
      infoOverlay.classList.add("active");
      return;
    }

    if (pageKey === "profile") {
      const av = getAvatarUrl(currentProfile?.avatar_path);
      const initial = (currentProfile?.full_name || currentProfile?.email || "B").trim().charAt(0);
      infoOverlay.innerHTML = `
        <div class="no-print" style="margin-bottom:14px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">${backLabel}</button>
        </div>
        <div class="grid-2">
          <div class="card no-print">
            <div class="card-header">
              <span class="card-title">👤 الملف الشخصي وبيانات العضوية</span>
              <span class="badge badge-purple" dir="ltr">${escapeHtml(currentProfile?.membership_code || "—")}</span>
            </div>

            <div class="profile-avatar-box">
              <div id="profAvatarPreview" class="profile-avatar-preview">
                ${av ? `<img src="${escapeHtml(av)}" alt="صورة شخصية" />` : escapeHtml(initial)}
              </div>
              <div style="flex:1;min-width:190px;">
                <label style="font-weight:800;font-size:13.5px;display:block;margin-bottom:6px;">تغيير الصورة الشخصية (تظهر في البطاقة)</label>
                <input id="profAvatarInput" type="file" accept=".jpg,.jpeg,.png,.webp,image/*" class="form-control" />
                <button type="button" id="uploadAvatarBtn" class="btn btn-gold btn-sm" style="margin-top:8px;">📸 رفع وحفظ الصورة</button>
              </div>
            </div>

            <form id="briskProfileForm">
              <div class="form-row">
                <div class="form-group">
                  <label>الاسم الرباعي الكامل</label>
                  <input id="profFullName" class="form-control" value="${escapeHtml(currentProfile?.full_name || "")}" required />
                </div>
                <div class="form-group">
                  <label>رقم العضوية (تلقائي وفريد)</label>
                  <input class="form-control" dir="ltr" value="${escapeHtml(currentProfile?.membership_code || "—")}" readonly />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>البريد الإلكتروني</label>
                  <input class="form-control" dir="ltr" value="${escapeHtml(currentProfile?.email || currentUser?.email || "")}" readonly />
                </div>
                <div class="form-group">
                  <label>رقم الهاتف / الواتساب</label>
                  <input id="profWhatsapp" class="form-control" dir="ltr" value="${escapeHtml(currentProfile?.whatsapp || "")}" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>نوع العضوية</label>
                  <input class="form-control" value="${escapeHtml(ROLE_LABELS[currentProfile?.role] || "طالب")}" readonly />
                </div>
                <div class="form-group">
                  <label>تاريخ الانضمام</label>
                  <input class="form-control" value="${escapeHtml(formatDate(currentProfile?.joined_at || currentProfile?.created_at))}" readonly />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>الجامعة / القسم</label>
                  <input id="profUniv" class="form-control" value="${escapeHtml(currentProfile?.university || currentProfile?.department || "")}" />
                </div>
                <div class="form-group">
                  <label>التخصص / المسمى الوظيفي</label>
                  <input id="profMajor" class="form-control" value="${escapeHtml(currentProfile?.major || currentProfile?.job_title || "")}" />
                </div>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
                <button type="submit" class="btn btn-primary">💾 حفظ التغييرات</button>
                <a href="./change-password.html" class="btn btn-outline">🔐 تغيير كلمة المرور</a>
              </div>
            </form>
          </div>

          <div class="card">
            <div class="card-header no-print">
              <span class="card-title">🪪 بطاقة العضوية الإلكترونية (QR)</span>
              ${statusBadge(currentProfile?.is_active === false ? "suspended" : "active")}
            </div>
            <div id="profileLiveCardWrap">${renderMembershipCardHTML(currentProfile)}</div>
          </div>
        </div>
      `;
      infoOverlay.classList.add("active");

      const uploadBtn = document.getElementById("uploadAvatarBtn");
      if (uploadBtn) {
        uploadBtn.addEventListener("click", async () => {
          const f = document.getElementById("profAvatarInput")?.files?.[0];
          const chk = validateFile(f, CMS_IMAGE_EXTS, 5);
          if (!chk.ok) return toast(chk.error, "error");
          uploadBtn.disabled = true;
          uploadBtn.textContent = "جاري الرفع...";
          try {
            const path = `${currentUser.id}/avatar_${Date.now()}.${chk.ext}`;
            await uploadFile(AVATAR_BUCKET, path, f);
            const { error } = await window.sb.from("profiles").update({ avatar_path: path }).eq("id", currentUser.id);
            if (error) throw error;
            currentProfile.avatar_path = path;
            refreshHeaderAvatar();
            const newUrl = getAvatarUrl(path);
            document.getElementById("profAvatarPreview").innerHTML = `<img src="${escapeHtml(newUrl)}" alt="avatar" />`;
            document.getElementById("profileLiveCardWrap").innerHTML = renderMembershipCardHTML(currentProfile);
            toast("تم تحديث صورتك الشخصية وبطاقة العضوية بنجاح!", "success");
          } catch (err) {
            toast("تعذر رفع الصورة: " + err.message, "error");
          } finally {
            uploadBtn.disabled = false;
            uploadBtn.textContent = "📸 رفع وحفظ الصورة";
          }
        });
      }

      const form = document.getElementById("briskProfileForm");
      if (form) {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const updates = {
            full_name: document.getElementById("profFullName").value.trim(),
            whatsapp: document.getElementById("profWhatsapp").value.trim()
          };
          if (currentProfile.role === "employee" || currentProfile.role === "admin" || currentProfile.role === "trainer") {
            updates.department = document.getElementById("profUniv").value.trim();
            updates.job_title = document.getElementById("profMajor").value.trim();
          } else {
            updates.university = document.getElementById("profUniv").value.trim();
            updates.major = document.getElementById("profMajor").value.trim();
          }
          const { error } = await window.sb.from("profiles").update(updates).eq("id", currentUser.id);
          if (error) return toast("تعذر تحديث الملف الشخصي: " + error.message, "error");
          Object.assign(currentProfile, updates);
          toast("تم تحديث بيانات ملفك وبطاقة العضوية بنجاح", "success");
          const nameEl = document.getElementById("briskUserNameText");
          if (nameEl) nameEl.textContent = currentProfile.full_name;
          const cardWrap = document.getElementById("profileLiveCardWrap");
          if (cardWrap) cardWrap.innerHTML = renderMembershipCardHTML(currentProfile);
        });
      }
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
    const pagesList = (await getCmsPages()).filter(p => p.is_visible !== false);
    const drawerLinksHTML = pagesList.map(p =>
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
              <div class="brand-title">BRISK 2.0</div>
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
              <div style="font-weight:900;">منصة BRISK 2.0</div>
              <div style="font-size:11px;opacity:0.9;" dir="ltr">${escapeHtml(currentProfile.membership_code || "")}</div>
            </div>
          </div>
          <button class="drawer-close" onclick="BRISK.closeDrawer()">✕</button>
        </div>
        <nav class="drawer-nav">
          <button class="drawer-item active" onclick="BRISK.showInfoPage('home')">🏠 الرئيسية (لوحة التحكم)</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('card')">🪪 بطاقة العضوية (QR)</button>
          <a class="drawer-item" href="./index.html">🌐 الموقع التعريفي العام</a>
          <a class="drawer-item" href="./verify.html">🔍 التحقق من العضويات والشهادات</a>
          <div class="drawer-divider"></div>
          ${drawerLinksHTML}
          <div class="drawer-divider"></div>
          <button class="drawer-item" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي</button>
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

    if (profile.is_active === false) {
      await window.sb.auth.signOut();
      alert("حسابك غير مفعّل حالياً. يرجى التواصل مع الإدارة.");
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
    renderMembershipCardHTML,
    getCmsPages,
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
