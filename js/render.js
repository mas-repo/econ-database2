// Render questions
// Dependencies: storage-core.js (storage), storage-filters.js (applyFilters),
// globals.js (paginationState, triStateFilters, window.percentageFilter,
// window.marksFilter, window.questionNumberFilter), pagination.js (updatePaginationInfo,
// generatePagination), admin.js (isAdminMode), utils.js (escapeHTML,
// copyToClipboard, toggleQuestionText), sort.js, constants.js
// (CURRICULUM_ORDER, CURRICULUM_DISPLAY, SECTION_DISPLAY_NAMES)
//
// SECURITY: Sheet-sourced fields interpolated into attributes and labels go
// through escapeHTML(). Question body text goes through renderBankMarkdown(),
// which escapes text and only emits a fixed tag set (paragraphs, lists,
// tables, emphasis, and the bank's own sup/sub/u). URL fields
// (imageChi / imageEng) are restricted to http(s) schemes.

// ==========================================
// Tag Visibility
// ==========================================
if (typeof window.showQuestionTags === 'undefined') {
    window.showQuestionTags = true;
}

window.toggleTags = function(checkbox) {
    window.showQuestionTags = checkbox.checked;
    renderQuestions(); // Re-render immediately
};
// ==========================================

// Only allow http/https URLs from the Sheet (blocks javascript: etc.)
function renderOriginalBadge(paths, label, extraClass) {
    if (!paths || paths === '-' || typeof paths !== 'string') return '';
    const list = paths.split(',').map(p => p.trim()).filter(p => p && !/^[a-z]+:/i.test(p) && !p.includes('..'));
    if (!list.length) return '';
    const encoded = encodeURIComponent(list.join(','));
    const cls = extraClass ? ' ' + extraClass : '';
    return `<button type="button" class="ai-btn${cls}" data-action="original" data-images="${encoded}" title="開啟${label}原卷圖片" style="text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 30px; padding: 0 8px; border-radius: 15px; background-color: #eff6ff; border: 1px solid #93c5fd; margin-left: 8px; font-size: 0.85em; cursor: pointer; color: #2563eb; font-weight: bold;">${label}</button>`;
}

// Turn bank text (stems, answers, markers' comments) into HTML.
// Pipe tables, lists, and **bold** render. The bank's own <sup>, <sub>,
// and <u> tags are kept; every other tag is escaped.
function renderBankMarkdown(raw) {
    const source = raw == null ? '' : String(raw);
    if (!source) return '';
    const markdown = (typeof window !== 'undefined' && window.PoeMarkdown && typeof window.PoeMarkdown.renderToHtml === 'function')
        ? window.PoeMarkdown
        : null;
    if (!markdown) return escapeHTML(source);

    const notes = [];
    let text = source.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<(sup|sub|u)>([^<]*)<\/\1>/gi, function (_m, tag, inner) {
        notes.push({ tag: String(tag).toLowerCase(), inner: inner });
        return '\uE000' + (notes.length - 1) + '\uE001';
    });
    let html = markdown.renderToHtml(text);
    html = html.replace(/\uE000(\d+)\uE001/g, function (_m, index) {
        const note = notes[Number(index)];
        if (!note) return '';
        return '<' + note.tag + '>' + escapeHTML(note.inner) + '</' + note.tag + '>';
    });
    return html;
}

function openOriginalImages(encoded) {
    const list = decodeURIComponent(encoded).split(',').map(item => item.trim()).filter(Boolean);
    let overlay = document.getElementById('original-image-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'original-image-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:3000;overflow:auto;padding:24px;';
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay && shouldCloseOnBackdropClick()) overlay.remove();
        });
        document.body.appendChild(overlay);
    }
    const shell = (body) => `<div style="max-width:920px;margin:0 auto;background:#fff;border-radius:12px;padding:16px;">
        <div style="text-align:right;margin-bottom:8px;"><button type="button" id="original-image-close" class="btn btn-cancel">關閉</button></div>
        ${body}
    </div>`;
    const bindClose = () => {
        const close = document.getElementById('original-image-close');
        if (close) close.onclick = () => overlay.remove();
    };
    overlay.innerHTML = shell('<p style="text-align:center;color:#7f8c8d;">載入圖片中...</p>');
    bindClose();
    Promise.all(list.map(async (src) => {
        if (typeof sharedAssetPathOk === 'function' && sharedAssetPathOk(src) && typeof sharedAssetObjectUrl === 'function') {
            try {
                return await sharedAssetObjectUrl(src);
            } catch (error) {
                return '';
            }
        }
        return '';
    })).then((urls) => {
        if (!overlay.isConnected) return;
        const pictures = urls.filter(Boolean);
        const body = pictures.length
            ? pictures.map(url => `<img src="${escapeHTML(url)}" alt="" style="width:100%;margin-bottom:12px;border:1px solid #e5e7eb;">`).join('')
            : '<p style="text-align:center;color:#7f8c8d;">圖片未能載入</p>';
        overlay.innerHTML = shell(body);
        bindClose();
    });
}

function safeHttpUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

async function renderQuestions() {
    const gridEarly = document.getElementById('question-grid');
    const loadStateEarly = window.questionsLoadState || { status: 'idle', message: '' };
    if (gridEarly && (loadStateEarly.status === 'loading' || loadStateEarly.status === 'error' || loadStateEarly.status === 'empty')) {
        const countEarly = document.getElementById('question-count');
        if (countEarly) countEarly.textContent = '總題目數: 0';
        if (typeof updatePaginationInfo === 'function') {
            try { updatePaginationInfo(1, 0, (window.paginationState && paginationState.questions && paginationState.questions.itemsPerPage) || 20); } catch (e) {}
        }
        if (loadStateEarly.status === 'loading') {
            gridEarly.innerHTML = '<div class="list-state list-state-loading" role="status"><p>正在載入題目…</p></div>';
            return;
        }
        if (loadStateEarly.status === 'error') {
            const reason = escapeHTML(loadStateEarly.message || '題庫載入失敗');
            gridEarly.innerHTML = '<div class="list-state list-state-error" role="alert">'
                + '<p class="list-state-title">無法載入題目</p>'
                + '<p class="list-state-reason">原因：' + reason + '</p>'
                + '<p class="list-state-hint">這不是空的題庫。請檢查網絡或稍後再試。</p>'
                + '<button type="button" class="btn btn-primary" onclick="retryQuestionsLoad()">重新載入</button>'
                + '</div>';
            return;
        }
        const reasonEmpty = escapeHTML(loadStateEarly.message || '題庫沒有有效題目資料');
        gridEarly.innerHTML = '<div class="list-state list-state-empty-bank" role="status">'
            + '<p class="list-state-title">題庫目前沒有題目</p>'
            + '<p class="list-state-reason">' + reasonEmpty + '</p>'
            + '<button type="button" class="btn btn-primary" onclick="retryQuestionsLoad()">重新載入</button>'
            + '</div>';
        return;
    }

    const filters = gatherFilterState();

    if (!window.storage || typeof storage.getQuestions !== 'function') {
        if (gridEarly) {
            gridEarly.innerHTML = '<div class="list-state list-state-error" role="alert">'
                + '<p class="list-state-title">無法載入題目</p>'
                + '<p class="list-state-reason">原因：資料庫尚未就緒</p>'
                + '<button type="button" class="btn btn-primary" onclick="retryQuestionsLoad()">重新載入</button>'
                + '</div>';
        }
        return;
    }

    let questions = await storage.getQuestions(filters);

    // Get sort order and apply sorting
    const sortSelect = document.getElementById('sort-order');
    const sortBy = sortSelect ? sortSelect.value : 'default';
    questions = sortQuestions(questions, sortBy);

    const currentPage = paginationState.questions.page;
    const itemsPerPage = paginationState.questions.itemsPerPage;

    const totalPages = itemsPerPage === -1 ? 1 : Math.max(1, Math.ceil(questions.length / itemsPerPage));
    const paginatedQuestions = itemsPerPage === -1 ? questions : questions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    updatePaginationInfo(currentPage, questions.length, itemsPerPage);
    generatePagination(currentPage, totalPages);

    const renderImageButtons = (urls, lang) => {
        if (!urls || urls === '-' || typeof urls !== 'string') return '';

        // Split by comma, trim, drop empties AND drop non-http(s) URLs
        const urlArray = urls.split(',').map(u => u.trim()).map(safeHttpUrl).filter(u => u);
        if (urlArray.length === 0) return '';

        const label = lang === 'chi' ? 'ZH' : 'EN';
        const titlePrefix = lang === 'chi' ? '原題圖片 (中文)' : '原題圖片 (英文)';

        return urlArray.map((url, index) => {
            const displayLabel = urlArray.length > 1 ? `${label}${index + 1}` : label;
            const displayTitle = urlArray.length > 1 ? `${titlePrefix} - P.${index + 1}` : titlePrefix;

            const langClass = lang === 'chi' ? 'q-lang-zh' : 'q-lang-en';
            return `
                <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="ai-btn q-reveal-stem ${langClass}" title="${escapeHTML(displayTitle)}" style="text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 30px; padding: 0 6px; border-radius: 15px; background-color: #eff6ff; border: 1px solid #93c5fd; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.1); margin-left: 8px; font-size: 0.85em; transition: all 0.2s; cursor: pointer; color: #2563eb; font-weight: bold;">
                    ${displayLabel}
                </a>
            `;
        }).join('');
    };

    const countEl = document.getElementById('question-count');
    if (countEl) countEl.textContent = `總題目數: ${questions.length}`;

    const grid = document.getElementById('question-grid');
    if (!grid) return;

    if (questions.length === 0) {
        const searchVal = (document.getElementById('search') && document.getElementById('search').value) || '';
        const filteredHint = searchVal.trim()
            || (window.advancedFilter && window.advancedFilter.active)
            || (window.idSetFilter && window.idSetFilter.active)
            ? '目前篩選條件下沒有符合的題目。可調整快速搜尋、基本篩選或進階篩選後再試。'
            : '未找到題目。若剛載入完成，可嘗試重置篩選條件。';
        grid.innerHTML = '<div class="list-state list-state-filtered-empty" role="status">'
            + '<p class="list-state-title">未找到題目</p>'
            + '<p class="list-state-hint">' + escapeHTML(filteredHint) + '</p>'
            + '</div>';
        return;
    }

    // Helper function to determine tag style based on filter state
    const getTagStyle = (category, value) => {
        const isChecked = triStateFilters[category] && triStateFilters[category][value] === 'checked';
        return isChecked
            ? 'cursor:pointer; background-color: #e3f2fd; border: 1px solid #2196f3; color: #1565c0; font-weight: 600;'
            : 'cursor:pointer; color:var(--secondary-color);';
    };

    // Helper function to render collapsible text sections (Answers/Reports)
    const diagramSrcs = (q) => (q.inlineDiagrams || '')
        .split(',')
        .map(s => s.trim())
        .filter(s => s && !s.includes('..') && !/^[a-z]+:/i.test(s));

    // English crops live beside the Chinese file as diagrams/<name>-en.png.
    // Only attach them when the English stem has [圖：] markers, so a stem
    // without markers does not get every figure dumped at the top.
    const englishDiagramSrcs = (q) => {
        const stem = q.questionTextEng || '';
        if (!/\[圖：/.test(stem)) return null;
        return diagramSrcs(q).map(src => src.replace(/(\.[a-z0-9]+)$/i, '-en$1'));
    };

    const markerAlt = (mark) => String(mark || '').replace(/^\[圖：/, '').replace(/\]$/, '').trim();

    const inlineFigure = (src, alt) => {
        const label = (alt || '圖').trim();
        const fallback = label && label !== '圖'
            ? `<p class="inline-diagram-fallback">圖片未能載入。${escapeHTML(label)}</p>`
            : `<p class="inline-diagram-fallback">圖片未能載入。</p>`;
        return `<figure class="inline-diagram-figure"><img class="inline-diagram" src="${SHARED_IMG_PLACEHOLDER}" data-shared-src="${escapeHTML(src)}" alt="${escapeHTML(label)}" title="點擊放大">${fallback}</figure>`;
    };

    const renderInlineText = (content, images) => {
        let parts = content.split(/\[圖：[^\]]*\]/);
        let marks = content.match(/\[圖：[^\]]*\]/g) || [];
        if (!marks.length && images.length) {
            const lines = content.split('\n');
            const at = lines.findIndex(line => /圖/.test(line));
            const cut = at === -1 ? 0 : at + 1;
            const before = lines.slice(0, cut).join('\n');
            const after = lines.slice(cut).join('\n');
            return renderBankMarkdown(before)
                + images.map(src => inlineFigure(src, '圖')).join('')
                + renderBankMarkdown(after);
        }
        let html = '';
        let used = 0;
        parts.forEach((part, i) => {
            html += renderBankMarkdown(part);
            if (i < marks.length) {
                const src = images[used];
                if (src) {
                    const alt = markerAlt(marks[i]);
                    html += inlineFigure(src, alt);
                    used += 1;
                } else {
                    html += escapeHTML(marks[i]);
                }
            }
        });
        while (used < images.length) {
            html += inlineFigure(images[used], '圖');
            used += 1;
        }
        return html;
    };

    const renderCollapsibleSection = (label, content, images, langClass) => {
        if (!content || content.trim() === '' || content === '-') return '';

        const pics = images || [];
        const trimmed = content.trim();
        const escapedContent = escapeHTML(trimmed);
        const useMarkdown = typeof window.PoeMarkdown !== 'undefined'
            && window.PoeMarkdown
            && typeof window.PoeMarkdown.renderToHtml === 'function';
        const body = pics.length ? renderInlineText(trimmed, pics) : (useMarkdown ? renderBankMarkdown(trimmed) : escapedContent);
        // 展開／收合 from 檢視 overrides the automatic open rules.
        // Otherwise: user default, or open when the section has a diagram or a table.
        let expandedByDefault = false;
        let sectionPref = '';
        try {
            if (window.UserSettings && typeof window.UserSettings.get === 'function') {
                const disp = window.UserSettings.get().display || {};
                expandedByDefault = !!disp.questionsExpandedByDefault;
                sectionPref = disp.sections === 'expanded' || disp.sections === 'collapsed' ? disp.sections : '';
            }
        } catch (e) { /* settings not ready */ }
        const open = sectionPref === 'expanded'
            ? true
            : sectionPref === 'collapsed'
                ? false
                : (pics.length > 0 || expandedByDefault || body.indexOf('<table') !== -1);

        const langAttr = langClass ? ` ${langClass}` : '';
        return `
            <div class="question-text${langAttr}">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 5px;">
                    <button class="expand-btn" title="${open ? '收起' : '展開/收起'}">${open ? '▼' : '▶'}</button>
                    <strong style="flex: 1;">${label}</strong>
                    <button class="copy-btn" data-action="copy" title="複製" data-content="${escapedContent}">📋</button>
                </div>
                <div class="question-text-content ${open ? 'expanded' : 'collapsed'}${useMarkdown ? ' q-md' : ''}">${body}</div>
            </div>
        `;
    };

    grid.innerHTML = paginatedQuestions.map(q => {

        // Sort curriculum classifications by CURRICULUM_ORDER
        const sortedCurriculum = q.curriculumClassification ?
            [...q.curriculumClassification].sort((a, b) => {
                const indexA = CURRICULUM_ORDER.findIndex(code => CURRICULUM_DISPLAY[code] === a);
                const indexB = CURRICULUM_ORDER.findIndex(code => CURRICULUM_DISPLAY[code] === b);
                const valA = indexA === -1 ? 999 : indexA;
                const valB = indexB === -1 ? 999 : indexB;
                return valA - valB;
            }) : [];

        // Sort chapter classifications numerically
        const sortedChapters = q.AristochapterClassification ?
            [...q.AristochapterClassification].sort((a, b) => {
                const getNum = (str) => {
                    const match = str.match(/(\d+)/);
                    return match ? parseInt(match[0], 10) : 9999;
                };
                return getNum(a) - getNum(b);
            }) : [];

        // --- PRE-GENERATE HTML FOR CLASSIFICATIONS TO GROUP THEM ---

        let classificationHtml = '';
        const rkGroups = (typeof RequiredKnowledge !== 'undefined' && RequiredKnowledge && typeof RequiredKnowledge.displayGroups === 'function')
            ? RequiredKnowledge.displayGroups(q)
            : [];
        const hasClassifications = window.showQuestionTags && (
            sortedCurriculum.length > 0 ||
            sortedChapters.length > 0 ||
            (q.concepts && q.concepts.length > 0) ||
            (q.patterns && q.patterns.length > 0) ||
            (q.stemPatterns && q.stemPatterns.length > 0) ||
            rkGroups.length > 0
        );

        if (hasClassifications) {
            classificationHtml += `<div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #e0e0e0; display: flex; flex-wrap: wrap; gap: 15px; row-gap: 8px; align-items: baseline;">`;

            // 1. Curriculum
            if (sortedCurriculum.length > 0) {
                classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">課程:</strong>
                        ${sortedCurriculum.map(c => `
                            <span class="tag clickable-tag" data-action="filter" data-type="curriculum" data-value="${escapeHTML(c)}" style="${getTagStyle('curriculum', c)}">
                                ${escapeHTML(c)}
                            </span>
                        `).join('')}
                    </div>
                `;
            }

            // 2. Chapters
            if (sortedChapters.length > 0) {
                classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">Chapter:</strong>
                        ${sortedChapters.map(c => {
                            const match = c.match(/(\d+)/);
                            const val = match ? match[0] : c;
                            const displayLabel = c.replace(/^(Ch|Chapter)\s*/i, '');
                            return `
                            <span class="tag clickable-tag" data-action="filter" data-type="chapter" data-value="${escapeHTML(val)}" style="${getTagStyle('chapter', val)}">
                                ${escapeHTML(displayLabel)}
                            </span>
                            `;
                        }).join('')}
                    </div>
                `;
            }

            // 3. Concepts
            if (q.concepts && q.concepts.length > 0) {
                classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">概念:</strong>
                        ${q.concepts.map(c => `
                            <span class="tag clickable-tag" data-action="filter" data-type="concepts" data-value="${escapeHTML(c)}" style="${getTagStyle('concepts', c)}">
                                ${escapeHTML(c)}
                            </span>
                        `).join('')}
                    </div>
                `;
            }

            // 4. Patterns
            if (q.patterns && q.patterns.length > 0) {
                classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">題型:</strong>
                        ${q.patterns.map(p => `
                            <span class="tag clickable-tag" data-action="filter" data-type="patterns" data-value="${escapeHTML(p)}" style="${getTagStyle('patterns', p)}">
                                ${escapeHTML(p)}
                            </span>
                        `).join('')}
                    </div>
                `;
            }

            // 5. Stem patterns
            if (q.stemPatterns && q.stemPatterns.length > 0) {
                classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">題幹模式:</strong>
                        ${q.stemPatterns.map(p => `
                            <span class="tag clickable-tag" data-action="filter" data-type="stemPatterns" data-value="${escapeHTML(p)}" style="${getTagStyle('stemPatterns', p)}">
                                ${escapeHTML(p)}
                            </span>
                        `).join('')}
                    </div>
                `;
            }

            // 6. Required knowledge (vocab labels; filter by label)
            if (rkGroups.length > 0) {
                rkGroups.forEach(group => {
                    const heading = group.heading
                        ? `所需知識（${escapeHTML(group.heading)}）:`
                        : '所需知識:';
                    classificationHtml += `
                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <strong style="white-space: nowrap; font-size: 0.9em; color: #555;">${heading}</strong>
                        ${group.items.map(item => `
                            <span class="tag clickable-tag" data-action="filter" data-type="requiredKnowledge" data-value="${escapeHTML(item.label)}" title="${escapeHTML(item.roleLabel || '')}" style="${getTagStyle('requiredKnowledge', item.label)}">
                                ${escapeHTML(item.label)}
                            </span>
                        `).join('')}
                    </div>
                `;
                });
            }

            classificationHtml += `</div>`;
        }

        const sectionDisplay = typeof SECTION_DISPLAY_NAMES !== 'undefined' && SECTION_DISPLAY_NAMES[q.section]
            ? SECTION_DISPLAY_NAMES[q.section]
            : q.section;

        const pairSection = (kind, zhHtml, enHtml) => {
            if (!zhHtml && !enHtml) return '';
            return `<div class="q-pair q-pair-${kind}">${zhHtml || ''}${enHtml || ''}</div>`;
        };

        return `
        <div class="question-card" data-question-id="${escapeHTML(q.id)}">
            <div class="question-header">
                <div class="question-title">
                    ${escapeHTML(q.id)}
                    ${renderImageButtons(q.imageChi, 'chi')}
                    ${renderImageButtons(q.imageEng, 'eng')}
                    ${renderOriginalBadge(q.originalQuestionImage, '原題', 'q-lang-zh q-reveal-stem')}
                    ${renderOriginalBadge(q.originalQuestionImageEng, '英題', 'q-lang-en q-reveal-stem')}
                    ${renderOriginalBadge(q.originalAnswerImage, '答案', 'q-lang-zh q-reveal-answer')}
                    ${renderOriginalBadge(q.originalAnswerImageEng, '英答案', 'q-lang-en q-reveal-answer')}
                    ${renderOriginalBadge(q.originalReportImage, '報告', 'q-lang-zh q-reveal-report')}
                    ${renderOriginalBadge(q.originalReportImageEng, '英報告', 'q-lang-en q-reveal-report')}
                </div>
                <div class="question-badges">
                    ${q.reviewedByAI === 'Y' ? `<span class="badge" title="上次覆核 ${escapeHTML(q.lastReviewDate || '')}">AI已覆核</span>` : `<span class="badge" title="尚未人工覆核">未覆核</span>`}
                    ${q.publisher && q.publisher !== '-' ? `<span class="badge" style="cursor: pointer;" data-action="filter" data-type="publisher" data-value="${escapeHTML(q.publisher)}" title="點擊以篩選此出版商">${escapeHTML(q.publisher)}</span>` : ''}
                    ${q.year && q.year !== '-' ? (() => {
                        const yearKey = typeof normalizeYearFilterKey === 'function'
                            ? normalizeYearFilterKey(q.year)
                            : String(q.year).trim();
                        const yearLabel = typeof yearFilterLabel === 'function'
                            ? yearFilterLabel(yearKey || q.year)
                            : (/^\d{1,3}$/.test(String(yearKey || q.year).trim())
                                ? `MT${String(yearKey || q.year).trim()}`
                                : String(q.year));
                        const yearValue = yearKey || String(q.year).trim();
                        return `<span class="badge badge-year" style="cursor: pointer;" data-action="filter" data-type="year" data-value="${escapeHTML(yearValue)}" title="點擊以篩選此年份">${escapeHTML(yearLabel)}</span>`;
                    })() : ''}
                    ${q.questionType && q.questionType !== '-' ? `<span class="badge badge-type" style="cursor: pointer;" data-action="filter" data-type="qtype" data-value="${escapeHTML(q.questionType)}" title="點擊以篩選此題型">${escapeHTML(q.questionType)}</span>` : ''}
                    ${q.marks > 0 ? `<span class="badge badge-marks" style="cursor: pointer;" data-action="filter-marks" data-value="${q.marks}" title="點擊以篩選此分數">${q.marks}分</span>` : ''}
                    ${q.section && q.section !== '-' ? `<span class="badge badge-section" style="cursor: pointer;" data-action="filter" data-type="section" data-value="${escapeHTML(q.section)}" title="點擊以篩選此部分">${escapeHTML(sectionDisplay)}</span>` : ''}
                </div>
            </div>
            
            <div class="question-content">
                ${(q.topic && q.topic !== '-') ? `
                    <div class="info-item" style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <strong>課題：</strong>
                        <span class="tag">${escapeHTML(q.topic)}</span>
                    </div>
                ` : ''}
                ${pairSection('stem',
                    renderCollapsibleSection('題目：', q.plainText || q.questionTextChi, diagramSrcs(q), 'q-lang-zh'),
                    renderCollapsibleSection('Question:', q.questionTextEng, englishDiagramSrcs(q), 'q-lang-en'))}

                ${(q.answerMC && q.answerMC !== '-') ? `
                    <div class="info-item q-reveal-answer" style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                        <strong>答案：</strong> 
                        <span style="font-weight: bold; color: #2c3e50;">${escapeHTML(q.answerMC)}</span>
                    </div>
                ` : ''}

                ${pairSection('answer',
                    renderCollapsibleSection('答案：', q.answerChi, null, 'q-lang-zh'),
                    renderCollapsibleSection('Answer:', q.answerEng, null, 'q-lang-en'))}

                ${pairSection('report',
                    renderCollapsibleSection('評卷報告：', q.markersReportChi, null, 'q-lang-zh'),
                    renderCollapsibleSection('Markers Report:', q.markersReportEng, null, 'q-lang-en'))}

                ${(() => {
                    // MC never has sub-parts; do not show the 分題 row.
                    if (String(q.questionType || '').trim() === 'MC') return '';
                    const status = (typeof resolvePartsStatus === 'function')
                        ? resolvePartsStatus(q)
                        : (q.questionParts && q.questionParts.length
                            ? 'filled'
                            : (q.partsStatus === 'none' ? 'none' : 'pending'));
                    if (status === 'none') {
                        return `
                        <div class="info-item q-reveal-answer" style="margin-top:8px;">
                            <strong>分題：</strong>
                            <span style="color:var(--text-light);">沒有分題</span>
                        </div>`;
                    }
                    const parts = (typeof normalizeQuestionParts === 'function')
                        ? normalizeQuestionParts(q.questionParts)
                        : (Array.isArray(q.questionParts) ? q.questionParts : []);
                    if (!parts.length) return '';
                    const rows = parts.map(part => {
                        const bits = [];
                        if (part.label) bits.push(escapeHTML(part.label));
                        if (part.marks !== null && part.marks !== undefined) bits.push(`${escapeHTML(String(part.marks))}分`);
                        if (part.performance) bits.push(escapeHTML(part.performance));
                        return `<li>${bits.join(' · ') || '（空分題）'}</li>`;
                    }).join('');
                    const sum = typeof sumPartMarks === 'function' ? sumPartMarks(q) : null;
                    const sumNote = sum !== null
                        ? `<div class="info-item" style="margin-top:4px;color:var(--text-light);font-size:12px;">分題合計 ${escapeHTML(String(sum))} 分（總分仍以題目分數為準）</div>`
                        : '';
                    return `
                        <div class="info-item q-reveal-answer" style="margin-top:8px;">
                            <strong>分題：</strong>
                            <ul style="margin:6px 0 0;padding-left:1.2em;">${rows}</ul>
                            ${sumNote}
                        </div>
                    `;
                })()}

                <div class="question-info">             
                    ${q.correctPercentage !== null && q.correctPercentage !== undefined ? `<div class="info-item"><strong>答對率：</strong> ${escapeHTML(q.correctPercentage)}%</div>` : ''}

                    ${(window.showQuestionTags && q.graphType && q.graphType !== '-') ? `
                        <div class="info-item">
                            <strong>圖表：</strong> 
                            <span class="tag clickable-tag" data-action="filter" data-type="graph" data-value="${escapeHTML(q.graphType)}" style="${getTagStyle('graph', q.graphType)}">
                                ${escapeHTML(q.graphType)}
                            </span>
                        </div>
                    ` : ''}
                    
                    ${(window.showQuestionTags && q.tableType && q.tableType !== '-') ? `
                        <div class="info-item">
                            <strong>表格：</strong> 
                            <span class="tag clickable-tag" data-action="filter" data-type="table" data-value="${escapeHTML(q.tableType)}" style="${getTagStyle('table', q.tableType)}">
                                ${escapeHTML(q.tableType)}
                            </span>
                        </div>
                    ` : ''}
                    
                    ${(window.showQuestionTags && q.calculationType && q.calculationType !== '-') ? `
                        <div class="info-item">
                            <strong>計算：</strong> 
                            <span class="tag clickable-tag" data-action="filter" data-type="calculation" data-value="${escapeHTML(q.calculationType)}" style="${getTagStyle('calculation', q.calculationType)}">
                                ${escapeHTML(q.calculationType)}
                            </span>
                        </div>
                    ` : ''}

                    ${(window.showQuestionTags && q.multipleSelectionType && q.multipleSelectionType !== '-') ? `
                        <div class="info-item">
                            <strong>複選：</strong> 
                            <span class="tag clickable-tag" data-action="filter" data-type="multipleSelection" data-value="${escapeHTML(q.multipleSelectionType)}" style="${getTagStyle('multipleSelection', q.multipleSelectionType)}">
                                ${escapeHTML(q.multipleSelectionType)}
                            </span>
                        </div>
                    ` : ''}                    
                </div>
                
                ${classificationHtml}
                
            </div>
            
            ${(typeof ReportIssue !== 'undefined' && ReportIssue.stagingActionsHtml
                ? ReportIssue.stagingActionsHtml(q.id) : '')}
            <div class="question-card-actions" style="margin-top: 15px; display: flex; gap: 10px; flex-wrap: wrap;">
                <button type="button" class="btn btn-outline-primary question-report-issue" data-action="report-issue" data-id="${escapeHTML(q.id)}" title="回報問題">回報問題</button>
                <button type="button" class="btn btn-outline-primary question-ai-explain" data-action="ai-explain" data-id="${escapeHTML(q.id)}" title="AI解釋">AI解釋</button>
                <button type="button" class="btn btn-outline-primary question-ai-generate" data-action="ai-generate" data-id="${escapeHTML(q.id)}" title="根據這一題的題幹與答案出題">AI出題</button>
                ${isAdminMode ? `
                    <button class="btn btn-warning" data-action="edit" data-id="${escapeHTML(q.id)}">編輯</button>
                    <button class="btn btn-danger" data-action="delete" data-id="${escapeHTML(q.id)}">刪除</button>
                ` : ''}
            </div>
        </div>
    `;
    }).join('');
    if (typeof hydrateSharedImages === 'function') hydrateSharedImages(grid);
    if (!grid.dataset.diagramZoom) {
        grid.dataset.diagramZoom = '1';
        grid.addEventListener('click', (ev) => {
            const img = ev.target.closest && ev.target.closest('img.inline-diagram');
            if (!img || !grid.contains(img)) return;
            ev.preventDefault();
            const dlg = document.createElement('dialog');
            dlg.className = 'inline-diagram-zoom';
            const big = document.createElement('img');
            big.className = 'inline-diagram-zoom-img';
            big.alt = img.alt || '圖';
            big.src = img.currentSrc || img.src;
            dlg.appendChild(big);
            const close = () => { if (dlg.open) dlg.close(); };
            dlg.addEventListener('click', close);
            dlg.addEventListener('close', () => dlg.remove());
            document.body.appendChild(dlg);
            if (typeof dlg.showModal === 'function') dlg.showModal();
        });
    }
}

// Copy every question that matches the current filters, in the current sort
// order. Pagination is ignored. A large set asks for confirmation first
// because the clipboard text includes full stems and answers.
const COPY_CONFIRM_THRESHOLD = 50;

function answerTextForCopy(q) {
    const letter = q.answerMC && q.answerMC !== '-' ? String(q.answerMC).trim() : '';
    const written = q.answerChi && q.answerChi !== '-' ? String(q.answerChi).trim() : '';
    if (letter && written) {
        return written.includes(letter) ? written : `${letter}\n${written}`;
    }
    return letter || written || '（沒有答案）';
}

async function copyFilteredQuestions() {
    const filters = gatherFilterState();

    let questions = await storage.getQuestions(filters);
    const sortSelect = document.getElementById('sort-order');
    const sortBy = sortSelect ? sortSelect.value : 'default';
    questions = sortQuestions(questions, sortBy);

    const button = document.getElementById('copy-filtered-btn');
    if (questions.length === 0) {
        alert('沒有符合篩選條件的題目可複製。');
        return;
    }
    if (questions.length > COPY_CONFIRM_THRESHOLD) {
        const ok = confirm(`現時篩選有 ${questions.length} 題。複製後剪貼簿會包含每題的全文和答案，內容可能很長。確定要複製嗎？`);
        if (!ok) return;
    }

    let includeQuestionId = false;
    try {
        if (window.UserSettings && typeof window.UserSettings.get === 'function') {
            const filt = window.UserSettings.get().filters;
            includeQuestionId = !!(filt && filt.copyIncludeQuestionId);
        }
    } catch (e) { /* settings not ready */ }

    const text = questions.map(q => {
        const question = (q.plainText || q.questionTextChi || '').trim();
        // Label answers so AI出題 paste parsing can split stem vs answer.
        const body = `${question}\n答案：\n${answerTextForCopy(q)}`;
        if (!includeQuestionId) return body;
        const id = (q && q.id != null) ? String(q.id).trim() : '';
        return id ? `${id}\n${body}` : body;
    }).join('\n\n');

    copyToClipboard(text, button);
}