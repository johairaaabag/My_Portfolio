    const BLOCKED_EXTENSIONS = ['exe', 'bat', 'cmd', 'msi', 'com', 'scr', 'vbs', 'ps1'];
    function createDefaultWebApps() {
      return [
        { index: 0, code: 'WEB APP 01', isDefault: true, title: '', description: '', tag: '', url: '', githubUrl: '', thumbnailPath: null, surfaceBg: '#FAF6F0', attachments: [] },
        { index: 1, code: 'WEB APP 02', isDefault: true, title: '', description: '', tag: '', url: '', githubUrl: '', thumbnailPath: null, surfaceBg: '#EDE3D8', attachments: [] },
        { index: 2, code: 'WEB APP 03', isDefault: true, title: '', description: '', tag: '', url: '', githubUrl: '', thumbnailPath: null, surfaceBg: '#D9C8B9', attachments: [] },
        { index: 3, code: 'WEB APP 04', isDefault: true, title: '', description: '', tag: '', url: '', githubUrl: '', thumbnailPath: null, surfaceBg: '#FAF6F0', attachments: [] },
        { index: 4, code: 'WEB APP 05', isDefault: true, title: '', description: '', tag: '', url: '', githubUrl: '', thumbnailPath: null, surfaceBg: '#EDE3D8', attachments: [] }
      ];
    }

    let webAppsData = createDefaultWebApps();

    const weeklyActivities = Array.from({ length: 18 }, (_, idx) => ({
      week: idx + 1,
      title: '',
      summary: '',
      tag: '',
      date: '',
      attachments: []
    }));

    let additionalActivities = [];
    let nextAdditionalId = 1;

    function applyPortraitImage(src) {
      const imgEl = document.getElementById('home-portrait-img');
      const placeholderEl = document.getElementById('home-portrait-placeholder');
      const removeBtn = document.getElementById('btn-remove-portrait');

      if (src) {
        if (imgEl) {
          imgEl.src = src;
          imgEl.classList.remove('hidden');
        }
        if (placeholderEl) {
          placeholderEl.classList.add('hidden');
        }
        if (removeBtn) {
          removeBtn.classList.remove('hidden');
        }
      } else {
        if (imgEl) {
          imgEl.removeAttribute('src');
          imgEl.classList.add('hidden');
        }
        if (placeholderEl) {
          placeholderEl.classList.remove('hidden');
        }
        if (removeBtn) {
          removeBtn.classList.add('hidden');
        }
      }
    }

    const socialAccounts = [
      { id: 'facebook', name: 'Facebook', handle: 'Johaira Abag', url: 'https://www.facebook.com/johairaaaabag' },
      { id: 'github', name: 'GitHub', handle: 'johairaaabag', url: 'https://github.com/johairaaabag' },
      { id: 'email', name: 'Email', handle: 'johairaabag@gmail.com', url: 'mailto:johairaabag@gmail.com' }
    ];

    let pendingModalThumbnailFile = null;
    let pendingModalThumbnailPreviewUrl = '';
    let shouldRemoveExistingThumbnail = false;
    let currentQuarter = 'all';
    const expandedWeekAttachments = new Set();
    let draftWeekAttachments = [];
    let pendingReplaceAttachmentId = null;
    let draftAdditionalAttachments = [];
    let pendingReplaceAdditionalAttachmentId = null;
    let toastTimer = null;

    function showToast(msg) {
      const banner = document.getElementById('toast-banner');
      const text = document.getElementById('toast-message');
      if (!banner || !text) return;
      text.textContent = msg;
      banner.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => banner.classList.add('hidden'), 2600);
    }

    function openModal(id) { document.getElementById(id)?.classList.add('open'); }
    function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

    function switchProjectsTab(tabName) {
      const activeTab = ['apps', 'weeks', 'additional'].includes(tabName) ? tabName : 'apps';
      try { localStorage.setItem(STORAGE_KEYS.activeTab, activeTab); } catch (_) {}

      const addWebAppBtn = document.getElementById('btn-add-webapp');
      if (addWebAppBtn) {
        addWebAppBtn.classList.toggle('hidden', activeTab !== 'apps');
      }

      const tabs = [
        { key: 'apps', btn: document.getElementById('btn-tab-apps'), panel: document.getElementById('tab-panel-apps') },
        { key: 'weeks', btn: document.getElementById('btn-tab-weeks'), panel: document.getElementById('tab-panel-weeks') },
        { key: 'additional', btn: document.getElementById('btn-tab-additional'), panel: document.getElementById('tab-panel-additional') }
      ];

      tabs.forEach(({ key, btn, panel }) => {
        const isActive = key === activeTab;
        panel?.classList.toggle('hidden', !isActive);
        if (btn) {
          btn.setAttribute('aria-selected', String(isActive));
          btn.style.backgroundColor = isActive ? '#A77D70' : 'transparent';
          btn.style.color = isActive ? '#FFFFFF' : '#343B3A';
          btn.style.border = isActive ? '1px solid #8E675B' : '1px solid transparent';
        }
      });
    }

    function normalizeProjectUrl(url) {
      const trimmed = String(url || '').trim();
      if (!trimmed) return '';
      return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    }

    function isValidHttpUrl(url) {
      const trimmed = String(url || '').trim();
      if (!trimmed) return true;
      const normalized = normalizeProjectUrl(trimmed);
      try {
        const parsed = new URL(normalized);
        return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
      } catch (err) {
        return false;
      }
    }

    function isAllowedAttachmentFile(fileName) {
      const ext = String(fileName || '').split('.').pop().toLowerCase();
      return Boolean(ext) && !BLOCKED_EXTENSIONS.includes(ext);
    }

    function formatFileSize(bytes) {
      const n = Number(bytes) || 0;
      if (n <= 0) return '0 KB';
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / (1024 * 1024)).toFixed(2)} MB`;
    }

    function getSettingsGearIconSvg() {
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;
    }

    function renderWebApps() {
      const grid = document.getElementById('tab-panel-apps');
      if (!grid) return;

      grid.innerHTML = webAppsData.map((app, index) => {
        const rawLiveDemoUrl = String(app.url || '').trim();
        const rawGithubUrl = String(app.githubUrl || '').trim();
        const hasValidLiveDemo = Boolean(rawLiveDemoUrl) && isValidHttpUrl(rawLiveDemoUrl);
        const hasValidGithub = Boolean(rawGithubUrl) && isValidHttpUrl(rawGithubUrl);
        const thumbnailSrc = app.thumbnailPath ? String(app.thumbnailPath) : '';

        return `
          <article class="studio-card webapp-card" style="background-color: ${escapeAttr(app.surfaceBg || '#FAF6F0')}; border-color: #B9A99B;">
            <div class="webapp-card-top">
              <div class="webapp-meta-row">
                <span class="webapp-code">${escapeHtml(app.code || `WEB APP ${String(index + 1).padStart(2, '0')}`)}</span>
                ${app.tag ? `<span class="webapp-tag accent-badge">${escapeHtml(app.tag)}</span>` : ''}
              </div>
              ${thumbnailSrc ? `
                <div class="webapp-thumbnail-box">
                  <img src="${escapeAttr(thumbnailSrc)}" alt="${escapeAttr(app.title || 'Project Thumbnail')}" class="webapp-thumbnail-img" />
                </div>
              ` : ''}
              ${app.title ? `<h3 class="webapp-title">${escapeHtml(app.title)}</h3>` : ''}
              ${app.description ? `<p class="webapp-desc">${escapeHtml(app.description)}</p>` : ''}
            </div>

            <div class="webapp-bottom">
              <div class="webapp-actions">
                <button type="button" onclick="handleViewProject(${index})" ${hasValidLiveDemo ? '' : 'aria-disabled="true"'} class="webapp-view-btn project-teal-btn">
                  View Project
                </button>
                ${hasValidGithub ? `
                  <button type="button" onclick="handleOpenSourceCode(${index})" class="webapp-cust-btn project-teal-btn-subtle">
                    Source Code
                  </button>
                ` : ''}
                <button type="button" onclick="openWebAppModal(${index})" aria-label="Customize ${escapeAttr(app.title || app.code || 'Web Application')}" title="Customize" class="webapp-cust-btn project-teal-btn-subtle">
                  ${getSettingsGearIconSvg()}
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    function closeLivePreview() {
      const frame = document.getElementById('live-preview-frame');
      const imgWrap = document.getElementById('live-preview-image-wrap');
      const imgEl = document.getElementById('live-preview-image');
      if (frame) {
        frame.src = 'about:blank';
        frame.classList.remove('hidden');
      }
      if (imgEl) imgEl.removeAttribute('src');
      if (imgWrap) imgWrap.classList.add('hidden');
      closeModal('live-preview-modal');
    }

    function handleViewProject(index) {
      const app = webAppsData[index];
      if (!app) return;

      const liveDemoUrl = String(app.url || '').trim();
      if (!liveDemoUrl) {
        showToast('No Live Demo URL has been set for this project yet.');
        return;
      }

      if (!isValidHttpUrl(liveDemoUrl)) {
        showToast('Please set a valid Live Demo URL for this project.');
        return;
      }

      const targetUrl = normalizeProjectUrl(liveDemoUrl);
      const newTab = window.open(targetUrl, '_blank', 'noopener,noreferrer');
      if (newTab) {
        newTab.opener = null;
      }
    }

    function handleOpenSourceCode(index) {
      const app = webAppsData[index];
      if (!app) return;

      const githubUrl = String(app.githubUrl || '').trim();
      if (!githubUrl || !isValidHttpUrl(githubUrl)) {
        showToast('No valid GitHub Source Code URL provided for this project.');
        return;
      }

      const targetUrl = normalizeProjectUrl(githubUrl);
      const newTab = window.open(targetUrl, '_blank', 'noopener,noreferrer');
      if (newTab) {
        newTab.opener = null;
      }
    }

    function handleModalThumbnailSelection(event) {
      const file = (event.target.files || [])[0];
      if (!file) return;
      if (!/^image\//i.test(file.type || '')) {
        showToast('Please choose a valid image file for the thumbnail.');
        event.target.value = '';
        return;
      }

      pendingModalThumbnailFile = file;
      shouldRemoveExistingThumbnail = false;
      pendingModalThumbnailPreviewUrl = URL.createObjectURL(file);
      updateModalThumbnailUI({
        src: pendingModalThumbnailPreviewUrl,
        name: file.name,
        size: file.size
      });

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && pendingModalThumbnailFile === file) {
          pendingModalThumbnailPreviewUrl = reader.result;
          updateModalThumbnailUI({
            src: pendingModalThumbnailPreviewUrl,
            name: file.name,
            size: file.size
          });
        }
      };
      reader.readAsDataURL(file);
    }

    function clearModalThumbnail() {
      pendingModalThumbnailFile = null;
      pendingModalThumbnailPreviewUrl = '';
      shouldRemoveExistingThumbnail = true;
      const fileInput = document.getElementById('input-app-thumbnail');
      if (fileInput) fileInput.value = '';
      updateModalThumbnailUI(null);
    }

    function updateModalThumbnailUI(thumbnail) {
      const statusEl = document.getElementById('modal-thumbnail-status');
      const removeBtn = document.getElementById('modal-remove-thumbnail-btn');
      const hasThumbnail = Boolean(thumbnail && thumbnail.src);

      if (removeBtn) {
        removeBtn.classList.toggle('hidden', !hasThumbnail);
      }

      if (!statusEl) return;

      if (!hasThumbnail) {
        statusEl.innerHTML = 'No thumbnail selected.';
        return;
      }

      const fileName = thumbnail.name || 'Project Thumbnail';
      const fileSize = thumbnail.size ? ` (${formatFileSize(thumbnail.size)})` : '';
      statusEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <img src="${escapeAttr(thumbnail.src)}" alt="${escapeAttr(fileName)}" style="width:3.5rem;height:2.5rem;object-fit:cover;border-radius:0.5rem;border:1px solid #B9A99B;flex-shrink:0;" />
          <div class="truncate-text" style="font-weight:600;color:#343B3A;">${escapeHtml(fileName)}${escapeHtml(fileSize)}</div>
        </div>
      `;
    }

    function openAddWebAppModal() {
      pendingModalThumbnailFile = null;
      pendingModalThumbnailPreviewUrl = '';
      shouldRemoveExistingThumbnail = false;

      document.getElementById('webapp-modal-mode').value = 'create';
      document.getElementById('edit-app-index').value = '-1';
      document.getElementById('webapp-modal-title').textContent = 'Add Web Application';
      document.getElementById('input-app-title').value = '';
      document.getElementById('input-app-desc').value = '';
      document.getElementById('input-app-url').value = '';
      document.getElementById('input-app-github').value = '';
      document.getElementById('input-app-tag').value = '';
      document.getElementById('input-app-thumbnail').value = '';
      document.getElementById('btn-delete-custom-webapp')?.classList.add('hidden');

      updateModalThumbnailUI(null);
      openModal('webapp-modal');
    }

    function openWebAppModal(index) {
      const app = webAppsData[index];
      if (!app) return;

      pendingModalThumbnailFile = null;
      pendingModalThumbnailPreviewUrl = '';
      shouldRemoveExistingThumbnail = false;

      document.getElementById('webapp-modal-mode').value = 'edit';
      document.getElementById('edit-app-index').value = String(app.index);
      document.getElementById('webapp-modal-title').textContent = `Customize ${app.code || `WEB APP ${String(index + 1).padStart(2, '0')}`}`;
      document.getElementById('input-app-title').value = app.title || '';
      document.getElementById('input-app-desc').value = app.description || '';
      document.getElementById('input-app-url').value = app.url || '';
      document.getElementById('input-app-github').value = app.githubUrl || '';
      document.getElementById('input-app-tag').value = app.tag || '';
      document.getElementById('input-app-thumbnail').value = '';

      const deleteBtn = document.getElementById('btn-delete-custom-webapp');
      if (deleteBtn) {
        deleteBtn.classList.toggle('hidden', Number(app.index) < 5);
      }

      updateModalThumbnailUI(app.thumbnailPath ? { src: app.thumbnailPath, name: app.thumbnailName } : null);
      openModal('webapp-modal');
    }



    function setWeekQuarter(quarter) {
      currentQuarter = quarter;
      document.querySelectorAll('.quarter-btn').forEach((btn) => {
        const isMatch = btn.getAttribute('data-quarter') === quarter;
        btn.classList.toggle('btn-accent', isMatch);
        btn.classList.toggle('btn-ghost', !isMatch);
      });
      renderWeeks();
    }

    function toggleWeekAttachmentsExpand(weekNum) {
      const num = Number(weekNum);
      if (expandedWeekAttachments.has(num)) {
        expandedWeekAttachments.delete(num);
      } else {
        expandedWeekAttachments.add(num);
      }
      renderWeeks();
    }

    function toggleAdditionalAttachmentsExpand(activityId) {
      const key = `additional-${Number(activityId)}`;
      if (expandedWeekAttachments.has(key)) {
        expandedWeekAttachments.delete(key);
      } else {
        expandedWeekAttachments.add(key);
      }
      renderAdditionalActivities();
    }

    function renderWeeks() {
      const grid = document.getElementById('weeks-archive-grid');
      const query = (document.getElementById('week-search-input')?.value || '').trim().toLowerCase();

      const filtered = weeklyActivities.filter((item) => {
        if (currentQuarter === '1-6' && (item.week < 1 || item.week > 6)) return false;
        if (currentQuarter === '7-12' && (item.week < 7 || item.week > 12)) return false;
        if (currentQuarter === '13-18' && (item.week < 13 || item.week > 18)) return false;
        if (!query) return true;
        const haystack = `week ${item.week} ${item.title} ${item.summary} ${item.tag} ${(item.attachments || []).map((a) => `${a.name} ${a.description}`).join(' ')}`.toLowerCase();
        return haystack.includes(query);
      });

      grid.innerHTML = filtered.map((item) => {
        const attachments = Array.isArray(item.attachments) ? item.attachments : [];
        const isExpanded = expandedWeekAttachments.has(Number(item.week));
        const baseAttachments = attachments.slice(0, 2);
        const extraAttachments = attachments.slice(2);
        const hiddenCount = extraAttachments.length;

        const attachmentsHtml = attachments.length === 0
          ? `<div style="font-size:11px;font-style:italic;color:#343B3A;">No files attached yet.</div>`
          : `<div style="display:flex;flex-direction:column;gap:0.375rem;">
              <div style="display:flex;flex-direction:column;gap:0.375rem;">
                ${baseAttachments.map((att) => {
                  const attUrl = resolveAttachmentUrl(att);
                  return `
                  <div class="week-attachment-row">
                    <div class="week-attachment-info">
                      <div class="truncate-text" style="font-weight:600;color:#343B3A;" title="${escapeAttr(att.name)}">${escapeHtml(att.name)}</div>
                    </div>
                    <div class="week-attachment-actions">
                      <button type="button" class="week-attachment-open-btn" onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')">
                        Open
                      </button>
                      <button type="button" class="week-attachment-download-btn" onclick="triggerSingleFileDownload('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}')">
                        Download
                      </button>
                    </div>
                  </div>
                `;
                }).join('')}
              </div>
              ${attachments.length > 2 ? `
                <div class="week-more-popover-wrap" style="position:static;">
                  <button type="button" onclick="toggleWeekAttachmentsExpand(${item.week})"
                          style="font-size:11px;font-weight:700;color:#A77D70;background:none;border:none;padding:0;cursor:pointer;">
                    ${isExpanded ? 'Hide Extra' : `More (+${hiddenCount})`}
                  </button>
                  ${isExpanded ? `
                    <div class="week-attachments-expanded" style="display:flex;flex-direction:column;gap:0.375rem;">
                      ${extraAttachments.map((att) => {
                        const attUrl = resolveAttachmentUrl(att);
                        return `
                        <div class="week-attachment-row">
                          <div class="week-attachment-info">
                            <div class="truncate-text" style="font-weight:600;color:#343B3A;" title="${escapeAttr(att.name)}">${escapeHtml(att.name)}</div>
                          </div>
                          <div class="week-attachment-actions">
                            <button type="button" class="week-attachment-open-btn" onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')">
                              Open
                            </button>
                            <button type="button" class="week-attachment-download-btn" onclick="triggerSingleFileDownload('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}')">
                              Download
                            </button>
                          </div>
                        </div>
                      `;
                      }).join('')}
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>`;

        return `
          <article class="studio-card week-card">
            <button type="button" onclick="promptDeleteWeekActivity(${item.week})" aria-label="Delete Week ${item.week} Activity" title="Delete Activity"
                    class="week-card-delete-btn">
              ×
            </button>
            <div style="display:flex;flex-direction:column;gap:0.5rem;">
              <div class="week-card-header-row">
                <span style="font-size:0.75rem;font-family:var(--font-mono);font-weight:700;color:#A77D70;line-height:1;">
                  WEEK ${String(item.week).padStart(2, '0')}
                </span>
                <div style="display:flex;align-items:center;gap:0.5rem;">
                  ${item.date ? `<span style="font-size:11px;font-family:var(--font-mono);font-weight:600;color:#586160;">${escapeHtml(item.date)}</span>` : ''}
                  ${item.tag ? `<span class="webapp-tag accent-badge">${escapeHtml(item.tag)}</span>` : ''}
                </div>
              </div>
              ${item.title ? `<h3 style="font-size:1rem;font-weight:700;color:#343B3A;">${escapeHtml(item.title)}</h3>` : ''}
              ${item.summary ? `<p style="font-size:0.75rem;line-height:1.625;color:#343B3A;">${escapeHtml(item.summary)}</p>` : ''}
            </div>

            <div style="display:flex;flex-direction:column;gap:0.75rem;padding-top:0.5rem;border-top:1px solid #D9C8B9;">
              ${attachmentsHtml}
              <div style="display:flex;align-items:center;justify-content:flex-end;gap:0.5rem;">
                <button type="button" onclick="openWeekModal(${item.week})"
                        class="project-teal-btn-subtle" style="padding:0.5rem 0.875rem;border-radius:0.75rem;font-size:0.75rem;font-weight:600;">
                  Customize
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    function openAdditionalActivityModal(activityId = 0) {
      const existing = activityId > 0 ? additionalActivities.find((a) => Number(a.id) === Number(activityId)) : null;

      document.getElementById('edit-additional-id').value = existing ? String(existing.id) : '0';
      document.getElementById('additional-modal-title').textContent = existing ? 'Edit Additional Activity' : 'Add New Activity';
      document.getElementById('input-additional-title').value = existing ? existing.title : '';
      document.getElementById('input-additional-category').value = existing ? existing.category : '';
      document.getElementById('input-additional-date').value = existing ? (existing.date || '') : new Date().toISOString().slice(0, 10);
      document.getElementById('input-additional-description').value = existing ? existing.description : '';
      document.getElementById('input-additional-add-files').value = '';
      document.getElementById('input-additional-replace-file').value = '';

      draftAdditionalAttachments = existing && Array.isArray(existing.attachments)
        ? existing.attachments.map((att) => ({ ...att, url: resolveAttachmentUrl(att) }))
        : [];

      renderAdditionalModalAttachments();
      openModal('additional-activity-modal');
    }

    function closeAdditionalActivityModal() {
      draftAdditionalAttachments = [];
      pendingReplaceAdditionalAttachmentId = null;
      closeModal('additional-activity-modal');
    }


    function handleAdditionalAddFiles(event) {
      const files = Array.from(event.target.files || []);
      files.forEach((f) => {
        if (!isAllowedAttachmentFile(f.name)) {
          showToast(`File "${f.name}" is not supported.`);
          return;
        }
        attachFileWithPreview(draftAdditionalAttachments, f, 'extra_att');
      });
      event.target.value = '';
      renderAdditionalModalAttachments();
    }

    function triggerReplaceAdditionalAttachment(attId) {
      pendingReplaceAdditionalAttachmentId = attId;
      document.getElementById('input-additional-replace-file').click();
    }

    function handleAdditionalReplaceFile(event) {
      const file = (event.target.files || [])[0];
      const target = draftAdditionalAttachments.find((a) => a.id === pendingReplaceAdditionalAttachmentId);
      if (file && target && isAllowedAttachmentFile(file.name)) {
        target.name = file.name;
        target.type = file.type || 'application/octet-stream';
        target.size = file.size;
        target.url = registerFilePreviewSource(target.id, file);
        target.isNew = true;
        target.fileObj = file;
      }
      pendingReplaceAdditionalAttachmentId = null;
      event.target.value = '';
      renderAdditionalModalAttachments();
    }

    function removeDraftAdditionalAttachment(attId) {
      draftAdditionalAttachments = draftAdditionalAttachments.filter((a) => a.id !== attId);
      renderAdditionalModalAttachments();
    }


    function promptDeleteAdditionalActivity(activityId) {
      const item = additionalActivities.find((a) => Number(a.id) === Number(activityId));
      if (!item) return;
      document.getElementById('delete-activity-type').value = 'additional';
      document.getElementById('delete-additional-id').value = String(item.id);
      document.getElementById('delete-activity-modal-title').textContent = 'Delete Additional Activity';
      document.getElementById('delete-additional-text').textContent =
        `Are you sure you want to delete "${item.title}" and all of its attached files?`;
      openModal('delete-additional-modal');
    }

    function triggerSingleFileDownload(url, fileName) {
      if (!url) {
        showToast('No file available to download.');
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'attachment';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    function promptDeleteWeekActivity(weekNum) {
      const item = weeklyActivities.find((w) => Number(w.week) === Number(weekNum));
      if (!item) return;
      document.getElementById('delete-activity-type').value = 'week';
      document.getElementById('delete-additional-id').value = String(item.week);
      document.getElementById('delete-activity-modal-title').textContent = `Delete Week ${item.week} Activity`;
      document.getElementById('delete-additional-text').textContent =
        `Are you sure you want to delete "Week ${item.week}${item.title ? `: ${item.title}` : ''}" and its attached files?`;
      openModal('delete-additional-modal');
    }

    function openAdditionalFilePreview(url, fileName, mimeType, fileDescription = '') {
      if (!url) {
        showToast('Attachment preview is unavailable.');
        return;
      }
      const descriptionEl = document.getElementById('live-preview-description');
      if (descriptionEl) {
        descriptionEl.textContent = fileDescription || '';
        descriptionEl.classList.toggle('hidden', !fileDescription);
      }
      const titleEl = document.getElementById('live-preview-title');
      const downloadBtn = document.getElementById('live-preview-download-btn');
      const isImage = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(fileName)
        || /^image\//i.test(mimeType || '')
        || /^data:image\//i.test(url);

      if (isImage) {
        const frame = document.getElementById('live-preview-frame');
        const imgWrap = document.getElementById('live-preview-image-wrap');
        const imgEl = document.getElementById('live-preview-image');
        if (frame) {
          frame.src = 'about:blank';
          frame.classList.add('hidden');
        }
        if (imgEl) {
          imgEl.src = url;
          imgEl.alt = fileName || 'Attached Image Preview';
        }
        if (imgWrap) imgWrap.classList.remove('hidden');

        if (titleEl) titleEl.textContent = fileName;
        if (downloadBtn) {
          downloadBtn.onclick = () => {
            triggerSingleFileDownload(url, fileName);
          };
        }
        openModal('live-preview-modal');
        return;
      }

      const isPreviewable = /\.(html?|pdf|txt|css|js|json|xml)$/i.test(fileName)
        || /^(application\/pdf|text\/)/i.test(mimeType || '');

      if (isPreviewable) {
        const frame = document.getElementById('live-preview-frame');
        const imgWrap = document.getElementById('live-preview-image-wrap');
        const imgEl = document.getElementById('live-preview-image');
        if (imgEl) imgEl.removeAttribute('src');
        if (imgWrap) imgWrap.classList.add('hidden');
        if (frame) {
          frame.classList.remove('hidden');
          frame.src = url;
        }
        if (titleEl) titleEl.textContent = fileName;
        if (downloadBtn) {
          downloadBtn.onclick = () => {
            triggerSingleFileDownload(url, fileName);
          };
        }
        openModal('live-preview-modal');
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    }

    function renderAdditionalActivities() {
      const grid = document.getElementById('additional-activities-grid');
      if (!grid) return;

      if (additionalActivities.length === 0) {
        grid.innerHTML = `
          <div class="studio-card" style="grid-column:1/-1;border-radius:1rem;padding:1.75rem;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.5rem;">
            <p style="font-size:0.95rem;font-weight:700;color:#343B3A;">No Additional Activities Added Yet</p>
            <p style="font-size:0.8rem;color:#586160;max-width:34rem;">
              Click <strong>+ Add New Activity</strong> above to record extra school activities, special assignments, reports, or other coursework requirements.
            </p>
          </div>
        `;
        return;
      }

      grid.innerHTML = additionalActivities.map((item) => {
        const attachments = Array.isArray(item.attachments) ? item.attachments : [];
        const expandedKey = `additional-${Number(item.id)}`;
        const isExpanded = expandedWeekAttachments.has(expandedKey);
        const baseAttachments = attachments.slice(0, 2);
        const extraAttachments = attachments.slice(2);
        const hiddenCount = extraAttachments.length;
        const attachmentsHtml = attachments.length === 0
          ? `<div style="font-size:11px;font-style:italic;color:#343B3A;">No files attached yet.</div>`
          : `<div style="display:flex;flex-direction:column;gap:0.375rem;">
              ${baseAttachments.map((att) => {
                const attUrl = resolveAttachmentUrl(att);
                return `
                <div class="week-attachment-row">
                  <div class="week-attachment-info">
                    <div class="truncate-text" style="font-weight:600;color:#343B3A;" title="${escapeAttr(att.name)}">
                      ${escapeHtml(att.name)}
                    </div>
                  </div>
                  <div class="week-attachment-actions">
                    ${attUrl ? `
                      <button type="button"
                        class="week-attachment-open-btn"
                        onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')">
                        Open
                      </button>
                      <button type="button"
                        class="week-attachment-download-btn"
                        onclick="triggerSingleFileDownload('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}')">
                        Download
                      </button>
                    ` : ''}
                  </div>
                </div>
              `;
              }).join('')}
              ${attachments.length > 2 ? `
                <div style="position:static;">
                  <button type="button" onclick="toggleAdditionalAttachmentsExpand(${Number(item.id)})" style="align-self:flex-start;font-size:11px;font-weight:700;color:#A77D70;background:none;border:none;padding:0;cursor:pointer;">
                    ${isExpanded ? 'Hide Extra' : `More (+${hiddenCount})`}
                  </button>
                  ${isExpanded ? `
                    <div class="week-attachments-expanded" style="display:flex;flex-direction:column;gap:0.375rem;">
                      ${extraAttachments.map((att) => {
                        const attUrl = resolveAttachmentUrl(att);
                        return `
                        <div class="week-attachment-row">
                          <div class="week-attachment-info">
                            <div class="truncate-text" style="font-weight:600;color:#343B3A;" title="${escapeAttr(att.name)}">
                              ${escapeHtml(att.name)}
                            </div>
                          </div>
                          <div class="week-attachment-actions">
                            ${attUrl ? `
                              <button type="button"
                                class="week-attachment-open-btn"
                                onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')">
                                Open
                              </button>
                              <button type="button"
                                class="week-attachment-download-btn"
                                onclick="triggerSingleFileDownload('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}')">
                                Download
                              </button>
                            ` : ''}
                          </div>
                        </div>
                      `;
                      }).join('')}
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>`;

        return `
          <article class="studio-card week-card">
            <button type="button"
              class="week-card-delete-btn"
              onclick="promptDeleteAdditionalActivity(${Number(item.id)})"
              aria-label="Delete activity">
              ×
            </button>

            <div style="display:flex;flex-direction:column;gap:0.5rem;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding-top:1.25rem;">
                <span class="webapp-tag accent-badge">
                  ${escapeHtml(item.category || 'Additional Activity')}
                </span>
                ${item.date ? `
                  <span style="font-size:11px;font-family:var(--font-mono);font-weight:600;color:#586160;">
                    ${escapeHtml(item.date)}
                  </span>
                ` : ''}
              </div>

              <h4 style="font-size:1rem;font-weight:700;color:#343B3A;">
                ${escapeHtml(item.title)}
              </h4>

              <p style="font-size:0.75rem;line-height:1.625;color:#343B3A;">
                ${escapeHtml(item.description || '')}
              </p>
            </div>

            <div style="display:flex;flex-direction:column;gap:0.75rem;padding-top:0.5rem;border-top:1px solid #D9C8B9;">
              ${attachmentsHtml}
              <div style="display:flex;justify-content:flex-end;">
                <button type="button"
                  onclick="openAdditionalActivityModal(${Number(item.id)})"
                  class="project-teal-btn-subtle"
                  style="padding:0.5rem 0.875rem;border-radius:0.75rem;font-size:0.75rem;font-weight:600;">
                  Customize
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    function updateDraftAttachmentDescription(scope, attId, value) {
      const collection = scope === 'week' ? draftWeekAttachments : draftAdditionalAttachments;
      const target = collection.find((a) => String(a.id) === String(attId));
      if (target) {
        target.description = value;
      }
    }

    function openWeekModal(weekNumber) {
      const item = weeklyActivities.find((w) => Number(w.week) === Number(weekNumber));
      if (!item) return;

      document.getElementById('edit-week-number').value = String(item.week);
      document.getElementById('week-modal-title').textContent = `Customize Week ${String(item.week).padStart(2, '0')}`;
      document.getElementById('input-week-title').value = item.title;
      document.getElementById('input-week-tag').value = item.tag;
      document.getElementById('input-week-summary').value = item.summary;
      document.getElementById('input-week-add-files').value = '';
      document.getElementById('input-week-replace-file').value = '';

      draftWeekAttachments = Array.isArray(item.attachments)
        ? item.attachments.map((att) => ({ ...att, url: resolveAttachmentUrl(att) }))
        : [];

      renderWeekModalAttachments();
      openModal('week-modal');
    }

    function closeWeekModal() {
      draftWeekAttachments = [];
      pendingReplaceAttachmentId = null;
      closeModal('week-modal');
    }

    function renderWeekModalAttachments() {
      const list = document.getElementById('week-modal-attachments-list');
      if (!list) return;

      if (draftWeekAttachments.length === 0) {
        list.innerHTML = `<div style="font-size:0.75rem;font-style:italic;padding:0.5rem 0;color:#586160;">No files attached yet. Click "+ Add Files" above to upload one or more files.</div>`;
        return;
      }

      list.innerHTML = draftWeekAttachments.map((att) => {
        const attUrl = resolveAttachmentUrl(att);
        return `
        <div style="padding:0.75rem;border-radius:0.75rem;border:1px solid #B9A99B;background-color:#FAF6F0;display:flex;flex-direction:column;gap:0.5rem;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
            <div style="min-width:0;flex:1;">
              <div class="truncate-text" style="font-size:0.75rem;font-weight:700;color:#343B3A;">${escapeHtml(att.name)}</div>
              <div style="font-size:11px;color:#343B3A;">${formatFileSize(att.size)}</div>
            </div>
            <div style="display:flex;gap:0.375rem;flex-shrink:0;">
              ${attUrl ? `<button type="button" onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Open</button>` : ''}
              <button type="button" onclick="triggerReplaceWeekAttachment('${escapeJsSingle(att.id)}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Replace</button>
              <button type="button" onclick="removeDraftWeekAttachment('${escapeJsSingle(att.id)}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Remove</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">File Description</label>
            <input type="text" value="${escapeAttr(att.description || '')}"
                   oninput="updateDraftAttachmentDescription('week', '${escapeJsSingle(att.id)}', this.value)"
                   placeholder="Enter description for this file..."
                   class="form-input" style="background-color:#F5F0E8;font-size:0.75rem;" />
          </div>
        </div>
      `;
      }).join('');
    }

    function handleWeekAddFiles(event) {
      const files = Array.from(event.target.files || []);
      files.forEach((f) => {
        if (!isAllowedAttachmentFile(f.name)) {
          showToast(`File "${f.name}" is not supported.`);
          return;
        }
        attachFileWithPreview(draftWeekAttachments, f, 'week_att');
      });
      event.target.value = '';
      renderWeekModalAttachments();
    }

    function triggerReplaceWeekAttachment(attId) {
      pendingReplaceAttachmentId = attId;
      document.getElementById('input-week-replace-file').click();
    }

    function handleWeekReplaceFile(event) {
      const file = (event.target.files || [])[0];
      const target = draftWeekAttachments.find((a) => a.id === pendingReplaceAttachmentId);
      if (file && target && isAllowedAttachmentFile(file.name)) {
        target.name = file.name;
        target.type = file.type || 'application/octet-stream';
        target.size = file.size;
        target.url = registerFilePreviewSource(target.id, file);
        target.isNew = true;
        target.fileObj = file;
      }
      pendingReplaceAttachmentId = null;
      event.target.value = '';
      renderWeekModalAttachments();
    }

    function removeDraftWeekAttachment(attId) {
      draftWeekAttachments = draftWeekAttachments.filter((a) => a.id !== attId);
      renderWeekModalAttachments();
    }


    function renderSocials() {
      const grid = document.getElementById('social-links-grid');
      if (!grid) return;

      const icons = {
        facebook: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>`,
        github: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/></svg>`,
        email: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`
      };

      grid.innerHTML = socialAccounts.map((acc) => {
        const isEmail = acc.id === 'email';
        const actionHtml = isEmail
          ? `<button type="button" onclick="copyEmailAddress('${escapeJsSingle(acc.handle)}')" class="social-action-link">Copy Email</button>`
          : `<a href="${escapeAttr(acc.url)}" target="_blank" rel="noopener noreferrer" class="social-action-link">Open Profile</a>`;

        return `
          <div class="social-card">
            <div class="social-card-top">
              <div class="social-icon-box accent-badge">
                ${icons[acc.id] || ''}
              </div>
              <div style="min-width:0;flex:1;">
                <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#586160;">${escapeHtml(acc.name)}</div>
                <div class="truncate-text" style="font-size:0.875rem;font-weight:700;color:#343B3A;margin-top:0.125rem;" title="${escapeAttr(acc.handle)}">${escapeHtml(acc.handle)}</div>
              </div>
            </div>
            <div>
              ${actionHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    function copyEmailAddress(email) {
      const temp = document.createElement('textarea');
      temp.value = email;
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        showToast(`Copied ${email} to clipboard`);
      } catch (e) {
        showToast('Unable to copy email');
      }
      document.body.removeChild(temp);
    }

    function renderAdditionalModalAttachments() {
      const list = document.getElementById('additional-modal-attachments-list');
      if (!list) return;

      if (draftAdditionalAttachments.length === 0) {
        list.innerHTML = `<div style="font-size:0.75rem;font-style:italic;padding:0.5rem 0;color:#586160;">No files attached yet. Click "+ Add Files" above to upload one or more files.</div>`;
        return;
      }

      list.innerHTML = draftAdditionalAttachments.map((att) => {
        const attUrl = resolveAttachmentUrl(att);
        return `
        <div style="padding:0.75rem;border-radius:0.75rem;border:1px solid #B9A99B;background-color:#FAF6F0;display:flex;flex-direction:column;gap:0.5rem;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
            <div style="min-width:0;flex:1;">
              <div class="truncate-text" style="font-size:0.75rem;font-weight:700;color:#343B3A;">${escapeHtml(att.name)}</div>
              <div style="font-size:11px;color:#343B3A;">${formatFileSize(att.size)}</div>
            </div>
            <div style="display:flex;gap:0.375rem;flex-shrink:0;">
              ${attUrl ? `<button type="button" onclick="openAdditionalFilePreview('${escapeJsSingle(attUrl)}', '${escapeJsSingle(att.name)}', '${escapeJsSingle(att.type || '')}', '${escapeJsSingle(att.description || '')}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Open</button>` : ''}
              <button type="button" onclick="triggerReplaceAdditionalAttachment('${escapeJsSingle(att.id)}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Replace</button>
              <button type="button" onclick="removeDraftAdditionalAttachment('${escapeJsSingle(att.id)}')" class="btn-ghost" style="padding:0.25rem 0.625rem;font-size:11px;">Remove</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">File Description</label>
            <input type="text" value="${escapeAttr(att.description || '')}"
                   oninput="updateDraftAttachmentDescription('additional', '${escapeJsSingle(att.id)}', this.value)"
                   placeholder="Enter description for this file..."
                   class="form-input" style="background-color:#F5F0E8;font-size:0.75rem;" />
          </div>
        </div>
      `;
      }).join('');
    }


    function initScrollSpy() {
      const sectionIds = ['home', 'about', 'skills', 'projects', 'contact'];
      const links = document.querySelectorAll('.nav-item-link');
      const sectionTriggers = document.querySelectorAll('.nav-item-link, [data-target-section]');

      function showOnlySection(targetId) {
        const validId = sectionIds.includes(targetId) ? targetId : 'home';
        try { localStorage.setItem(STORAGE_KEYS.activeSection, validId); } catch (_) {}
        sectionIds.forEach((id) => {
          document.getElementById(id)?.classList.toggle('hidden', id !== validId);
        });
        links.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('data-nav') === validId);
        });
        window.scrollTo(0, 0);
      }

      sectionTriggers.forEach((trigger) => {
        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          const targetId = trigger.getAttribute('data-target-section') || trigger.getAttribute('data-nav') || 'home';
          showOnlySection(targetId);
        });
      });

      const initialHash = window.location.hash.replace('#', '').toLowerCase();
      let savedSection = '';
      try { savedSection = localStorage.getItem(STORAGE_KEYS.activeSection) || ''; } catch (_) {}
      const startSection = sectionIds.includes(initialHash)
        ? initialHash
        : (sectionIds.includes(savedSection) ? savedSection : 'home');
      showOnlySection(startSection);
    }

    function escapeHtml(str) {
      return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escapeAttr(str) { return escapeHtml(str).replace(/'/g, '&#39;'); }
    function escapeJsSingle(str) { return escapeAttr(String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')); }

    const API_URL = 'api.php';

    // Only remembers which section/tab is open. No portfolio data is kept in the browser.
    const STORAGE_KEYS = { activeSection: 'portfolio_active_section_v1', activeTab: 'portfolio_active_tab_v1' };

    const resolveAttachmentUrl = (att) => (att && att.url) || '';
    const registerFilePreviewSource = (id, file) => URL.createObjectURL(file);
    let isSaving = false;

    async function loadFromDatabase() {
      try {
        const res = await fetch(API_URL, { cache: 'no-store' });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error);
        const palette = ['#FAF6F0', '#EDE3D8', '#D9C8B9'];
        webAppsData = data.apps.map((a, i) => ({
          id: a.id, index: i, code: `WEB APP ${String(i + 1).padStart(2, '0')}`,
          title: a.title, description: a.description, tag: a.tag, url: a.live_url, githubUrl: a.github_url,
          thumbnailPath: a.thumbnail ? a.thumbnail.url : null,
          thumbnailName: a.thumbnail ? a.thumbnail.name : '',
          surfaceBg: palette[i % 3]
        }));
        data.weeks.forEach((w) => Object.assign(weeklyActivities[w.id - 1], {
          title: w.title, summary: w.summary, tag: w.tag, date: w.activity_date, attachments: w.attachments
        }));
        additionalActivities = data.additional.map((a) => ({ ...a, date: a.activity_date }));
        applyPortraitImage(data.portrait);
        renderWebApps();
        renderWeeks();
        renderAdditionalActivities();
      } catch (err) {
        showToast('Could not load data. Start Apache and MySQL, then open the site through http://localhost.');
        console.error(err);
      }
    }

    // Returns true only when PHP confirms that MySQL saved the change
    async function sendToDatabase(action, fields, successMessage, onSuccess) {
      if (isSaving) return false;
      isSaving = true;
      const body = fields instanceof FormData ? fields : new FormData();
      if (!(fields instanceof FormData)) Object.entries(fields).forEach(([k, v]) => body.append(k, v));
      body.append('action', action);
      try {
        const res = await fetch(API_URL, { method: 'POST', headers: { 'X-Requested-With': 'portfolio' }, body });
        const data = await res.json().catch(() => ({ ok: false, error: 'The server sent an invalid response.' }));
        if (!data.ok) throw new Error(data.error);
        if (onSuccess) onSuccess();
        await loadFromDatabase();
        showToast(successMessage);
        return true;
      } catch (err) {
        showToast(`Not saved: ${err.message}`);
        return false;
      } finally {
        isSaving = false;
      }
    }

    function handleHomePortraitChange(event) {
      const file = (event.target.files || [])[0];
      event.target.value = '';
      if (file) sendToDatabase('save_portrait', { portrait: file }, 'Home portrait saved');
    }

    function removeHomePortrait() {
      sendToDatabase('remove_portrait', {}, 'Removed home portrait');
    }

    function deleteCustomWebApp() {
      const app = webAppsData[Number(document.getElementById('edit-app-index').value)];
      if (app) sendToDatabase('delete_app', { id: app.id }, 'Removed added Web Application', () => closeModal('webapp-modal'));
    }

    function saveWebApp() {
      const value = (id) => document.getElementById(id).value.trim();
      const isNew = value('webapp-modal-mode') === 'create';
      const title = value('input-app-title');
      const url = value('input-app-url');
      const githubUrl = value('input-app-github');

      if (isNew && !title) return showToast('Please enter a Web App Title.');
      if (url && !isValidHttpUrl(url)) return showToast('Please enter a valid Live Demo URL.');
      if (githubUrl && !isValidHttpUrl(githubUrl)) return showToast('Please enter a valid GitHub Source Code URL.');

      const fields = {
        id: isNew ? 0 : webAppsData[Number(value('edit-app-index'))].id,
        title, description: value('input-app-desc'), tag: value('input-app-tag'),
        url: normalizeProjectUrl(url), githubUrl: normalizeProjectUrl(githubUrl),
        removeThumbnail: shouldRemoveExistingThumbnail ? '1' : '0'
      };
      if (pendingModalThumbnailFile) fields.thumbnail = pendingModalThumbnailFile;
      sendToDatabase('save_app', fields, isNew ? 'Added Web Application' : 'Saved Web Application', () => closeModal('webapp-modal'));
    }

    function attachFileWithPreview(targetList, file, prefix) {
      const id = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      targetList.push({
        id, name: file.name, url: URL.createObjectURL(file), type: file.type || 'application/octet-stream',
        size: file.size, description: '', fileObj: file
      });
    }

    function appendAttachments(formData, drafts) {
      const meta = drafts.map((att, i) => {
        if (att.fileObj) formData.append(`file_${i}`, att.fileObj, att.name);
        return {
          id: /^\d+$/.test(att.id) ? att.id : 0,
          file: att.fileObj ? `file_${i}` : '',
          description: att.description || ''
        };
      });
      formData.append('attachments', JSON.stringify(meta));
    }

    function saveWeekActivity() {
      const value = (id) => document.getElementById(id).value.trim();
      const week = Number(value('edit-week-number'));
      const body = new FormData();
      body.append('id', week);
      body.append('title', value('input-week-title'));
      body.append('tag', value('input-week-tag'));
      body.append('summary', value('input-week-summary'));
      appendAttachments(body, draftWeekAttachments);
      sendToDatabase('save_week', body, `Saved Week ${String(week).padStart(2, '0')}`, closeWeekModal);
    }

    function saveAdditionalActivity() {
      const value = (id) => document.getElementById(id).value.trim();
      const id = Number(value('edit-additional-id'));
      if (!value('input-additional-title')) return showToast('Please enter an Activity Title.');
      const body = new FormData();
      body.append('id', id);
      body.append('title', value('input-additional-title'));
      body.append('category', value('input-additional-category') || 'Special Assignment');
      body.append('date', value('input-additional-date'));
      body.append('description', value('input-additional-description'));
      appendAttachments(body, draftAdditionalAttachments);
      sendToDatabase('save_additional', body, id ? 'Updated activity' : 'Added activity', closeAdditionalActivityModal);
    }

    function confirmDeleteActivity() {
      const isWeek = document.getElementById('delete-activity-type').value === 'week';
      const id = Number(document.getElementById('delete-additional-id').value);
      if (id <= 0) return;
      sendToDatabase(isWeek ? 'clear_week' : 'delete_additional', { id },
        isWeek ? `Cleared Week ${String(id).padStart(2, '0')} activity` : 'Deleted additional activity',
        () => closeModal('delete-additional-modal'));
    }

    window.addEventListener('DOMContentLoaded', () => {
      renderWebApps();
      renderWeeks();
      renderAdditionalActivities();
      renderSocials();
      initScrollSpy();

      let savedTab = 'apps';
      try { savedTab = localStorage.getItem(STORAGE_KEYS.activeTab) || 'apps'; } catch (_) {}
      switchProjectsTab(savedTab);

      loadFromDatabase();
    });
