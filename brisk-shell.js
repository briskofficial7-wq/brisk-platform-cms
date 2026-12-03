/* ==========================================================================
   BRISK Platform 1.0 - Shared Portal Shell, Auth Guard, Drawer & Dynamic CMS
   ========================================================================== */
window.BRISK = (function () {
  let currentUser = null;
  let currentProfile = null;
  let notifications = [];
  let cmsPagesCache = null;

  const CMS_STORAGE_BUCKET = "cms-media";
  const CMS_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];

  const ROLE_LABELS = {
    student: "طالب",
    trainer: "مدرب",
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
    { slug: "about", title_ar: "من نحن", title_en: "About Us", icon: "🏢", sort_order: 1 },
    { slug: "mission", title_ar: "رسالتنا", title_en: "Our Mission", icon: "🎯", sort_order: 2 },
    { slug: "vision", title_ar: "رؤيتنا", title_en: "Our Vision", icon: "👁️", sort_order: 3 },
    { slug: "goals", title_ar: "أهدافنا", title_en: "Our Goals", icon: "📌", sort_order: 4 },
    { slug: "achievements", title_ar: "إنجازاتنا", title_en: "Our Achievements", icon: "🏆", sort_order: 5 },
    { slug: "partnerships", title_ar: "التعاون والشراكات", title_en: "Partnerships & Collaboration", icon: "🤝", sort_order: 6 },
    { slug: "why-brisk", title_ar: "لماذا BRISK؟", title_en: "Why BRISK?", icon: "⭐", sort_order: 7 },
    { slug: "domains", title_ar: "مجالات عملنا", title_en: "Our Domains", icon: "💻", sort_order: 8 },
    { slug: "services", title_ar: "خدماتنا", title_en: "Our Services", icon: "🛠️", sort_order: 9 },
    { slug: "team", title_ar: "فريق العمل", title_en: "Our Team", icon: "👥", sort_order: 10 },
    { slug: "contact", title_ar: "تواصل معنا", title_en: "Contact Us", icon: "📞", sort_order: 11 }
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
    in_progress: { label: "قيد التنفيذ", cls: "badge-gold" },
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
    excused: { label: "بعذر", cls: "badge-blue" }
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
      return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
    } catch { return d; }
  }

  function formatDateTime(d) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleString("ar-EG", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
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

  async function getCmsPages() {
    if (cmsPagesCache) return cmsPagesCache;
    try {
      const { data, error } = await window.sb
        .from("cms_pages")
        .select("*")
        .order("sort_order", { ascending: true });
      if (!error && Array.isArray(data) && data.length) {
        const iconMap = Object.fromEntries(DEFAULT_CMS_PAGES.map(p => [p.slug, p.icon]));
        cmsPagesCache = data.map(p => ({ ...p, icon: iconMap[p.slug] || "📄" }));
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
    const title = pageMeta?.title_ar || pageMeta?.slug || "محتوى الصفحة";
    if (!blocks || !blocks.length) {
      return `
        <div class="card">
          <div class="card-header"><span class="card-title">${escapeHtml(title)}</span></div>
          <div class="empty-state" style="padding:24px;">لا يوجد محتوى منشور لهذا القسم حالياً في (${escapeHtml(targetContext)}).</div>
        </div>
      `;
    }

    const itemsHTML = blocks.map(b => {
      const paragraphs = Array.isArray(b.paragraphs) ? b.paragraphs.filter(Boolean) : [];
      const subheadings = Array.isArray(b.subheadings) ? b.subheadings.filter(Boolean) : [];
      const bullets = Array.isArray(b.bullet_items) ? b.bullet_items.filter(Boolean) : [];
      const links = Array.isArray(b.external_links) ? b.external_links.filter(l => l && (l.url || l.href)) : [];
      const mediaHTML = renderMediaGallery(b.media_items, b.image_position || "top");
      const pos = b.image_position || "top";

      const metaBadges = [
        b.category ? `<span class="badge badge-purple">${escapeHtml(b.category)}</span>` : "",
        b.partner_type ? `<span class="badge badge-gold">${escapeHtml(b.partner_type)}</span>` : "",
        b.event_date ? `<span class="badge badge-gray">${escapeHtml(formatDate(b.event_date))}</span>` : "",
        b.job_title ? `<span class="badge badge-blue">${escapeHtml(b.job_title)}${b.department ? " — " + escapeHtml(b.department) : ""}</span>` : ""
      ].filter(Boolean).join(" ");

      const textBodyHTML = `
        ${b.subtitle ? `<div style="font-weight:700;color:var(--purple);margin-bottom:8px;">${escapeHtml(b.subtitle)}</div>` : ""}
        ${b.body ? `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(b.body)}</p>` : ""}
        ${b.bio ? `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(b.bio)}</p>` : ""}
        ${b.extra_description ? `<p class="course-desc" style="margin-bottom:10px;">${escapeHtml(b.extra_description)}</p>` : ""}
        ${paragraphs.map(p => `<p style="line-height:1.85;margin-bottom:10px;">${escapeHtml(typeof p === "string" ? p : (p.text || ""))}</p>`).join("")}
        ${subheadings.map(sh => `<h4 style="color:var(--purple);margin:14px 0 6px;">${escapeHtml(typeof sh === "string" ? sh : (sh.title || ""))}</h4>`).join("")}
        ${bullets.length ? `<ul style="padding-right:20px;margin:10px 0;line-height:1.8;">${bullets.map(item => `<li>${escapeHtml(typeof item === "string" ? item : (item.text || ""))}</li>`).join("")}</ul>` : ""}
        ${links.length ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
            ${links.map(l => `<a href="${escapeHtml(l.url || l.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">${escapeHtml(l.label || l.title || "فتح الرابط")} ↗</a>`).join("")}
          </div>
        ` : ""}
      `;

      const contentBody = (pos === "bottom")
        ? `${textBodyHTML}${mediaHTML}`
        : `${mediaHTML}${textBodyHTML}`;

      return `
        <article class="partner-card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <h3 style="color:var(--purple);margin:0;">${escapeHtml(b.title)}</h3>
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
          ${pageMeta?.description_ar ? `<span class="course-desc">${escapeHtml(pageMeta.description_ar)}</span>` : ""}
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

  async function showInfoPage(pageKey) {
    closeDrawer();
    const portalMain = document.getElementById("portalMainContent");
    const infoOverlay = document.getElementById("briskInfoOverlay");
    if (pageKey === "home") {
      if (infoOverlay) infoOverlay.classList.remove("active");
      if (portalMain) portalMain.style.display = "block";
      return;
    }
    if (portalMain) portalMain.style.display = "none";
    if (!infoOverlay) return;

    if (pageKey === "profile") {
      infoOverlay.innerHTML = `
        <div style="margin-bottom:14px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">← العودة إلى لوحة التحكم</button>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">الملف الشخصي</span></div>
          <form id="briskProfileForm">
            <div class="form-row">
              <div class="form-group">
                <label>الاسم الكامل</label>
                <input id="profFullName" class="form-control" value="${escapeHtml(currentProfile?.full_name || "")}" required />
              </div>
              <div class="form-group">
                <label>البريد الإلكتروني</label>
                <input class="form-control" dir="ltr" value="${escapeHtml(currentProfile?.email || currentUser?.email || "")}" readonly />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>نوع الحساب</label>
                <input class="form-control" value="${escapeHtml(ROLE_LABELS[currentProfile?.role] || "طالب")}" readonly />
              </div>
              <div class="form-group">
                <label>رقم الواتساب</label>
                <input id="profWhatsapp" class="form-control" dir="ltr" value="${escapeHtml(currentProfile?.whatsapp || "")}" />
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
              <button type="submit" class="btn btn-primary">حفظ التغييرات</button>
              <a href="./change-password.html" class="btn btn-outline">تغيير كلمة المرور</a>
            </div>
          </form>
        </div>
      `;
      infoOverlay.classList.add("active");
      const form = document.getElementById("briskProfileForm");
      if (form) {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const updates = {
            full_name: document.getElementById("profFullName").value.trim(),
            whatsapp: document.getElementById("profWhatsapp").value.trim()
          };
          if (currentProfile.role === "employee") {
            updates.department = document.getElementById("profUniv").value.trim();
            updates.job_title = document.getElementById("profMajor").value.trim();
          } else {
            updates.university = document.getElementById("profUniv").value.trim();
            updates.major = document.getElementById("profMajor").value.trim();
          }
          const { error } = await window.sb.from("profiles").update(updates).eq("id", currentUser.id);
          if (error) return toast("تعذر تحديث الملف الشخصي: " + error.message, "error");
          Object.assign(currentProfile, updates);
          toast("تم تحديث بيانات ملفك الشخصي بنجاح", "success");
          const nameEl = document.getElementById("briskUserNameText");
          if (nameEl) nameEl.textContent = currentProfile.full_name;
        });
      }
      return;
    }

    infoOverlay.innerHTML = `
      <div style="margin-bottom:14px;">
        <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">← العودة إلى لوحة التحكم</button>
      </div>
      <div class="card"><div class="empty-state" style="padding:24px;">جاري تحميل المحتوى من قاعدة البيانات...</div></div>
    `;
    infoOverlay.classList.add("active");
    const bodyHTML = await loadCmsPage(pageKey, currentProfile?.role || "website");
    infoOverlay.innerHTML = `
      <div style="margin-bottom:14px;">
        <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">← العودة إلى لوحة التحكم</button>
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

  function renderShell(portalTitle) {
    const drawerLinksHTML = DEFAULT_CMS_PAGES.map(p =>
      `<button class="drawer-item" onclick="BRISK.showInfoPage('${escapeHtml(p.slug)}')">${escapeHtml(p.icon)} ${escapeHtml(p.title_ar)}</button>`
    ).join("\n          ");

    const shellHTML = `
      <header class="brisk-header">
        <div class="header-right">
          <button class="hamburger-btn" onclick="BRISK.openDrawer()" title="القائمة الرئيسية">☰</button>
          <div class="brand-wrap" onclick="BRISK.showInfoPage('home')">
            <img src="./brisk-logo.png" alt="BRISK" />
            <div>
              <div class="brand-title">BRISK 1.0</div>
              <div class="brand-sub">${escapeHtml(portalTitle)}</div>
            </div>
          </div>
        </div>
        <div class="header-left">
          <button id="briskThemeBtn" class="icon-btn" onclick="BRISK.toggleTheme()" title="الوضع الليلي / النهاري">🌙</button>
          <button class="icon-btn" onclick="BRISK.toggleNotifications()" title="الإشعارات">
            🔔<span id="briskNotifBadge" class="notif-badge">0</span>
          </button>
          <div class="user-pill" onclick="BRISK.showInfoPage('profile')" title="الملف الشخصي">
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
            <div style="font-weight:800;">منصة BRISK</div>
          </div>
          <button class="drawer-close" onclick="BRISK.closeDrawer()">✕</button>
        </div>
        <nav class="drawer-nav">
          <button class="drawer-item active" onclick="BRISK.showInfoPage('home')">🏠 الرئيسية (لوحة التحكم)</button>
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

    renderShell(portalTitle);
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
    getCmsPages,
    openDrawer,
    closeDrawer,
    toggleTheme,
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
    exportCSV,
    openModal,
    closeModal,
    logAudit,
    ROLE_LABELS,
    CMS_STORAGE_BUCKET,
    CMS_IMAGE_EXTS,
    getNotifications: () => notifications,
    getProfile: () => currentProfile,
    getUser: () => currentUser
  };
})();
 </div>
          </form>
        </div>`
    };
    return pages[pageKey] || pages.about;
  }

  function showInfoPage(pageKey) {
    closeDrawer();
    const portalMain = document.getElementById("portalMainContent");
    const infoOverlay = document.getElementById("briskInfoOverlay");
    if (pageKey === "home") {
      if (infoOverlay) infoOverlay.classList.remove("active");
      if (portalMain) portalMain.style.display = "block";
      return;
    }
    if (portalMain) portalMain.style.display = "none";
    if (infoOverlay) {
      infoOverlay.innerHTML = `
        <div style="margin-bottom:14px;">
          <button class="btn btn-outline" onclick="BRISK.showInfoPage('home')">← العودة إلى لوحة التحكم</button>
        </div>
        ${getInfoPageHTML(pageKey)}
      `;
      infoOverlay.classList.add("active");
      if (pageKey === "profile") {
        const form = document.getElementById("briskProfileForm");
        if (form) {
          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const updates = {
              full_name: document.getElementById("profFullName").value.trim(),
              whatsapp: document.getElementById("profWhatsapp").value.trim()
            };
            if (currentProfile.role === "employee") {
              updates.department = document.getElementById("profUniv").value.trim();
              updates.job_title = document.getElementById("profMajor").value.trim();
            } else {
              updates.university = document.getElementById("profUniv").value.trim();
              updates.major = document.getElementById("profMajor").value.trim();
            }
            const { error } = await window.sb.from("profiles").update(updates).eq("id", currentUser.id);
            if (error) return toast("تعذر تحديث الملف الشخصي: " + error.message, "error");
            Object.assign(currentProfile, updates);
            toast("تم تحديث بيانات ملفك الشخصي بنجاح", "success");
            const nameEl = document.getElementById("briskUserNameText");
            if (nameEl) nameEl.textContent = currentProfile.full_name;
          });
        }
      }
    }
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

  function renderShell(portalTitle) {
    const shellHTML = `
      <header class="brisk-header">
        <div class="header-right">
          <button class="hamburger-btn" onclick="BRISK.openDrawer()" title="القائمة الرئيسية">☰</button>
          <div class="brand-wrap" onclick="BRISK.showInfoPage('home')">
            <img src="./brisk-logo.png" alt="BRISK" />
            <div>
              <div class="brand-title">BRISK 1.0</div>
              <div class="brand-sub">${escapeHtml(portalTitle)}</div>
            </div>
          </div>
        </div>
        <div class="header-left">
          <button id="briskThemeBtn" class="icon-btn" onclick="BRISK.toggleTheme()" title="الوضع الليلي / النهاري">🌙</button>
          <button class="icon-btn" onclick="BRISK.toggleNotifications()" title="الإشعارات">
            🔔<span id="briskNotifBadge" class="notif-badge">0</span>
          </button>
          <div class="user-pill" onclick="BRISK.showInfoPage('profile')" title="الملف الشخصي">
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
            <div style="font-weight:800;">منصة BRISK</div>
          </div>
          <button class="drawer-close" onclick="BRISK.closeDrawer()">✕</button>
        </div>
        <nav class="drawer-nav">
          <button class="drawer-item active" onclick="BRISK.showInfoPage('home')">🏠 الرئيسية (لوحة التحكم)</button>
          <div class="drawer-divider"></div>
          <button class="drawer-item" onclick="BRISK.showInfoPage('about')">🏢 من نحن</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('mission')">🎯 رسالتنا</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('vision')">👁️ رؤيتنا</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('goals')">📌 أهدافنا</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('why')">⭐ لماذا BRISK؟</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('fields')">💻 مجالات عملنا</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('services')">🛠️ خدماتنا</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('team')">👥 فريق العمل</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('partners')">🤝 شركاؤنا (خطوة & TechNova)</button>
          <button class="drawer-item" onclick="BRISK.showInfoPage('contact')">📞 تواصل معنا</button>
          <div class="drawer-divider"></div>
          <button class="drawer-item" onclick="BRISK.showInfoPage('profile')">👤 الملف الشخصي</button>
          <button class="drawer-item danger" onclick="BRISK.logout()">🚪 تسجيل الخروج</button>
        </nav>
      </aside>
      <div id="briskInfoOverlay" class="info-view-overlay"></div>
    `;
    document.body.insertAdjacentHTML("afterbegin", shellHTML);
    applyTheme(localStorage.getItem("brisk_theme") || "light");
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

    renderShell(portalTitle);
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
    openDrawer,
    closeDrawer,
    toggleTheme,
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
    exportCSV,
    openModal,
    closeModal,
    logAudit,
    ROLE_LABELS,
    getNotifications: () => notifications,
    getProfile: () => currentProfile,
    getUser: () => currentUser
  };
})();
