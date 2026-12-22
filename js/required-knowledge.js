// required-knowledge.js
// Bank field requiredKnowledge (所需知識) + vocab labels from the private
// side-file shared/data/required-knowledge-vocab.json.
//
// Annotations store vocab ids. Display and filters use vocab labels; if a
// label is missing, the id is shown. Vocab load is read-path only
// (fetchSharedJsonDirectOrProxy) — same pattern as AI解釋 index load.
//
// Dependencies: shared-assets.js (fetchSharedJsonDirectOrProxy).
// Load after shared-assets.js; before filters.js / render.js consumers call it.

(function (global) {
    'use strict';

    var VOCAB_PATH = 'data/required-knowledge-vocab.json';
    var ROLE_KEYS = ['required', 'supporting', 'distractor'];

    var store = {
        loaded: false,
        loading: false,
        loadError: '',
        loadPromise: null,
        vocabVersion: 0,
        byId: {}
    };

    function emptyVocab() {
        return { schemaVersion: 1, vocabVersion: 0, items: [] };
    }

    function applyVocabPayload(payload) {
        var next = emptyVocab();
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            if (typeof payload.vocabVersion === 'number') next.vocabVersion = payload.vocabVersion;
            if (Array.isArray(payload.items)) next.items = payload.items;
        }
        var byId = {};
        next.items.forEach(function (item) {
            if (!item || typeof item !== 'object') return;
            var id = String(item.id || '').trim();
            if (!id) return;
            byId[id] = item;
        });
        store.byId = byId;
        store.vocabVersion = next.vocabVersion;
        store.loaded = true;
        store.loadError = '';
        return store;
    }

    async function loadVocab(force) {
        if (store.loading && store.loadPromise) return store.loadPromise;
        if (store.loaded && !force) return store;

        store.loading = true;
        store.loadError = '';
        store.loadPromise = (async function () {
            try {
                if (typeof fetchSharedJsonDirectOrProxy === 'function') {
                    var direct = await fetchSharedJsonDirectOrProxy(VOCAB_PATH, 60000);
                    if (direct && direct.data) {
                        applyVocabPayload(direct.data);
                        return store;
                    }
                }
                applyVocabPayload(emptyVocab());
                return store;
            } catch (err) {
                var code = err && (err.code || err.message) ? String(err.code || err.message) : 'github_error';
                if (code === 'github_not_found' || code.indexOf('not_found') !== -1) {
                    applyVocabPayload(emptyVocab());
                    return store;
                }
                store.loadError = code;
                store.loaded = true;
                if (!store.byId) store.byId = {};
                return store;
            } finally {
                store.loading = false;
            }
        })();
        return store.loadPromise;
    }

    function labelFor(id) {
        var key = String(id || '').trim();
        if (!key) return '';
        var item = store.byId[key];
        if (item && item.label) return String(item.label).trim() || key;
        return key;
    }

    function pushIds(target, raw) {
        if (!Array.isArray(raw)) return;
        raw.forEach(function (id) {
            var text = String(id || '').trim();
            if (text) target.push(text);
        });
    }

    function idsOf(question) {
        var rk = question && question.requiredKnowledge;
        if (!rk || typeof rk !== 'object') return [];
        var ids = [];
        if (rk.scope === 'parts' && Array.isArray(rk.parts)) {
            rk.parts.forEach(function (part) {
                if (!part || typeof part !== 'object') return;
                ROLE_KEYS.forEach(function (role) { pushIds(ids, part[role]); });
            });
        } else {
            ROLE_KEYS.forEach(function (role) { pushIds(ids, rk[role]); });
        }
        var seen = {};
        var out = [];
        ids.forEach(function (id) {
            if (seen[id]) return;
            seen[id] = true;
            out.push(id);
        });
        return out;
    }

    function labelsOf(question) {
        var seen = {};
        var out = [];
        idsOf(question).forEach(function (id) {
            var label = labelFor(id);
            if (!label || seen[label]) return;
            seen[label] = true;
            out.push(label);
        });
        return out;
    }

    function isEmpty(question) {
        return idsOf(question).length === 0;
    }

    function hasField(question) {
        return !!(question && question.requiredKnowledge && typeof question.requiredKnowledge === 'object');
    }

    /** Display rows for the question card: [{ heading, items: [{ id, label, role }] }] */
    function displayGroups(question) {
        var rk = question && question.requiredKnowledge;
        if (!rk || typeof rk !== 'object') return [];
        var roleLabel = { required: '必要', supporting: '輔助', distractor: '干擾' };

        function roleItems(block) {
            var items = [];
            ROLE_KEYS.forEach(function (role) {
                var list = block && Array.isArray(block[role]) ? block[role] : [];
                list.forEach(function (id) {
                    var text = String(id || '').trim();
                    if (!text) return;
                    items.push({ id: text, label: labelFor(text), role: role, roleLabel: roleLabel[role] || role });
                });
            });
            return items;
        }

        if (rk.scope === 'parts' && Array.isArray(rk.parts)) {
            return rk.parts.map(function (part) {
                var label = String(part && part.label != null ? part.label : '').trim();
                return {
                    heading: label ? ('分題 ' + label) : '分題',
                    items: roleItems(part)
                };
            }).filter(function (g) { return g.items.length > 0; });
        }

        var items = roleItems(rk);
        if (!items.length) return [];
        return [{ heading: '', items: items }];
    }

    global.RequiredKnowledge = {
        VOCAB_PATH: VOCAB_PATH,
        load: loadVocab,
        labelFor: labelFor,
        idsOf: idsOf,
        labelsOf: labelsOf,
        isEmpty: isEmpty,
        hasField: hasField,
        displayGroups: displayGroups,
        isLoaded: function () { return !!store.loaded; },
        vocabVersion: function () { return store.vocabVersion; }
    };
})(window);
