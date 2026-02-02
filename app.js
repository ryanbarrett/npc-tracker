// Constants
const STORAGE_KEY = 'npcs';
const STATUS_OPTIONS = [
    { value: 'alive', label: 'Alive' },
    { value: 'unconscious', label: 'Unconscious' },
    { value: 'dead', label: 'Dead' }
];

const SEED_NPCS = [
    {
        id: crypto.randomUUID(),
        name: 'Grimwald the Merchant',
        status: 'alive',
        health: 100,
        wounds: 0,
        location: 'Market Square',
        notes: '',
        description: ''
    },
    {
        id: crypto.randomUUID(),
        name: 'Elena Brightwood',
        status: 'alive',
        health: 100,
        wounds: 0,
        location: 'Temple District',
        notes: '',
        description: ''
    },
    {
        id: crypto.randomUUID(),
        name: 'Rognar',
        status: 'alive',
        health: 80,
        wounds: 0,
        location: 'Docks',
        notes: '',
        description: ''
    }
];

// State
let npcs = [];
let selectedNpcId = null;

// DOM Elements
const npcNameInput = document.getElementById('npc-name-input');
const addNpcBtn = document.getElementById('add-npc-btn');
const errorMessage = document.getElementById('error-message');
const npcList = document.getElementById('npc-list');
const npcDetail = document.getElementById('npc-detail');
const npcSearchInput = document.getElementById('npc-search-input');
const npcFlagFilter = document.getElementById('npc-flag-filter');
const npcSortSelect = document.getElementById('npc-sort-select');

const listFilters = {
    search: '',
    flag: 'all',
    sort: 'name'
};

// Storage functions
function getSeedNpcs() {
    return SEED_NPCS.map(npc => ({ ...npc }));
}

function loadNpcs() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
        npcs = getSeedNpcs();
        saveNpcs();
        return;
    }

    try {
        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
            throw new Error('Stored NPCs are not an array');
        }
        npcs = parsed.map(normalizeNpc);
        saveNpcs();
    } catch (err) {
        npcs = getSeedNpcs();
        saveNpcs();
        showError('Stored NPC data was corrupted and has been reset.');
    }
}

function saveNpcs() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(npcs));
    } catch (err) {
        showError('Storage quota exceeded. Changes may not be saved.');
    }
}

// NPC functions
function createNpc(name) {
    return {
        id: crypto.randomUUID(),
        name: name,
        status: 'alive',
        health: 100,
        wounds: 0,
        location: '',
        notes: '',
        description: '',
        stats: {},
        flags: {}
    };
}

function duplicateNpcData(npc) {
    const duplicateName = getDuplicateName(npc.name);
    return {
        ...npc,
        id: crypto.randomUUID(),
        name: duplicateName,
        stats: npc.stats && typeof npc.stats === 'object' ? { ...npc.stats } : {},
        flags: npc.flags && typeof npc.flags === 'object' ? { ...npc.flags } : {}
    };
}

function getDuplicateName(name) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    const baseName = trimmed.replace(/\s*\(copy(?:\s\d+)?\)\s*$/i, '').trim() || 'NPC';
    const escapedBase = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const copyRegex = new RegExp(`^${escapedBase}\\s*\\(Copy(?:\\s(\\d+))?\\)$`, 'i');
    let highestCopy = 0;

    npcs.forEach(entry => {
        const entryName = typeof entry.name === 'string' ? entry.name.trim() : '';
        const match = entryName.match(copyRegex);
        if (match) {
            const number = Number.parseInt(match[1] || '1', 10);
            if (Number.isFinite(number)) {
                highestCopy = Math.max(highestCopy, number);
            }
        }
    });

    if (highestCopy === 0) {
        return `${baseName} (Copy)`;
    }
    return `${baseName} (Copy ${highestCopy + 1})`;
}

function addNpc(name) {
    const trimmedName = name.trim();

    if (!trimmedName) {
        showError('Name is required');
        return false;
    }

    clearError();
    const npc = createNpc(trimmedName);
    npcs.push(npc);
    saveNpcs();
    renderList();
    return true;
}

function duplicateNpc(id) {
    const npc = npcs.find(entry => entry.id === id);
    if (!npc) {
        return;
    }
    const duplicatedNpc = duplicateNpcData(npc);
    npcs.push(duplicatedNpc);
    saveNpcs();
    selectNpc(duplicatedNpc.id);
    requestAnimationFrame(() => {
        const nameInput = document.getElementById('npc-detail-name');
        if (nameInput) {
            nameInput.focus();
            nameInput.select();
        }
    });
}

function deleteNpc(id) {
    const index = npcs.findIndex(entry => entry.id === id);
    if (index < 0) {
        return false;
    }

    npcs.splice(index, 1);
    saveNpcs();

    // Keep UI state sane: select next available NPC (or none).
    if (selectedNpcId === id) {
        const nextNpc = npcs[index] || npcs[index - 1] || null;
        selectedNpcId = nextNpc ? nextNpc.id : null;
    }

    updateFlagFilterOptions();
    renderList();
    renderDetails();
    return true;
}

function getAllFlagNames() {
    const names = new Set();
    npcs.forEach(npc => {
        Object.keys(npc.flags || {}).forEach(key => {
            if (key.trim()) {
                names.add(key);
            }
        });
    });
    return Array.from(names);
}

function updateFlagFilterOptions() {
    if (!npcFlagFilter) {
        return false;
    }
    const names = getAllFlagNames().sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: 'base' })
    );
    const currentValue = npcFlagFilter.value || listFilters.flag;
    const previousValue = listFilters.flag;
    npcFlagFilter.innerHTML = '';

    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = 'All flags';
    npcFlagFilter.appendChild(allOption);

    names.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        npcFlagFilter.appendChild(option);
    });

    if (names.includes(currentValue)) {
        npcFlagFilter.value = currentValue;
    } else {
        npcFlagFilter.value = 'all';
    }
    listFilters.flag = npcFlagFilter.value;
    return previousValue !== listFilters.flag;
}

function getVisibleNpcs() {
    const orderMap = new Map(npcs.map((npc, index) => [npc.id, index]));
    let list = [...npcs];
    const query = listFilters.search.trim().toLowerCase();
    if (query) {
        list = list.filter(npc =>
            (npc.name || '').toLowerCase().includes(query)
        );
    }
    if (listFilters.flag && listFilters.flag !== 'all') {
        list = list.filter(npc => npc.flags && npc.flags[listFilters.flag]);
    }

    return list.sort((a, b) => {
        if (listFilters.sort === 'hp') {
            const aHp = Number.isFinite(a.health) ? a.health : Number.POSITIVE_INFINITY;
            const bHp = Number.isFinite(b.health) ? b.health : Number.POSITIVE_INFINITY;
            if (aHp !== bHp) {
                return aHp - bHp;
            }
        } else {
            const aName = (a.name || '').toLowerCase();
            const bName = (b.name || '').toLowerCase();
            if (aName < bName) {
                return -1;
            }
            if (aName > bName) {
                return 1;
            }
        }
        return (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0);
    });
}

// UI functions
function renderList() {
    npcList.innerHTML = '';

    const visibleNpcs = getVisibleNpcs();
    if (visibleNpcs.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'npc-list-empty';
        empty.textContent = 'No NPCs match your filters.';
        npcList.appendChild(empty);
        return;
    }

    visibleNpcs.forEach(npc => {
        const card = document.createElement('div');
        card.className = 'npc-card';
        if (npc.id === selectedNpcId) {
            card.classList.add('selected');
        }
        card.setAttribute('role', 'button');
        card.tabIndex = 0;

        const locationText = npc.location ? npc.location : 'Unknown';
        const statusText = npc.status ? formatStatus(npc.status) : 'Unknown';
        const healthText = Number.isFinite(npc.health) ? npc.health : 'Unknown';

        card.innerHTML = `
            <div class="npc-card-header">
                <h2>${escapeHtml(npc.name)}</h2>
            </div>
            <div class="npc-details">
                <span>Status: ${escapeHtml(statusText)}</span>
                <span>HP: ${healthText}</span>
                <span>Location: ${escapeHtml(locationText)}</span>
            </div>
        `;

        card.addEventListener('click', () => {
            selectNpc(npc.id);
        });

        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectNpc(npc.id);
            }
        });

        npcList.appendChild(card);
    });
}

function renderDetails() {
    const npc = npcs.find(entry => entry.id === selectedNpcId);

    if (!npc) {
        npcDetail.innerHTML = `
            <div class="npc-detail-placeholder">
                Select an NPC to view their details.
            </div>
        `;
        return;
    }

    const locationValue = npc.location ?? '';
    const healthValue = Number.isFinite(npc.health) ? npc.health : '';
    const woundsValue = Number.isFinite(npc.wounds) ? npc.wounds : '';
    const notesValue = npc.notes ?? '';
    const descriptionValue = npc.description ?? '';

    npcDetail.innerHTML = `
        <div class="npc-detail-header">
            <p class="npc-detail-label">NPC</p>
            <div class="npc-detail-title-row">
                <input
                    id="npc-detail-name"
                    class="npc-detail-input npc-detail-title"
                    type="text"
                    value="${escapeHtml(npc.name)}"
                    data-field="name"
                >
                <button type="button" id="npc-duplicate-btn" class="npc-detail-action">
                    Duplicate
                </button>
                <button type="button" id="npc-delete-btn" class="npc-detail-action npc-detail-action--danger">
                    Delete
                </button>
            </div>
        </div>
        <div class="npc-detail-grid">
            <div class="npc-detail-field">
                <label class="npc-detail-label" for="npc-detail-hp">HP</label>
                <input
                    id="npc-detail-hp"
                    class="npc-detail-input"
                    type="number"
                    step="1"
                    inputmode="numeric"
                    value="${healthValue}"
                    data-field="health"
                >
            </div>
            <div class="npc-detail-field">
                <label class="npc-detail-label" for="npc-detail-wounds">Wounds</label>
                <input
                    id="npc-detail-wounds"
                    class="npc-detail-input"
                    type="number"
                    step="1"
                    inputmode="numeric"
                    value="${woundsValue}"
                    data-field="wounds"
                >
            </div>
            <div>
                <label class="npc-detail-label" for="npc-detail-status">Status</label>
                <select
                    id="npc-detail-status"
                    class="npc-detail-input"
                    data-field="status"
                >
                    ${renderStatusOptions(npc.status)}
                </select>
            </div>
            <div>
                <label class="npc-detail-label" for="npc-detail-location">Location</label>
                <input
                    id="npc-detail-location"
                    class="npc-detail-input"
                    type="text"
                    value="${escapeHtml(locationValue)}"
                    data-field="location"
                >
            </div>
        </div>
        <div class="npc-detail-section">
            <div class="stats-header">
                <label class="npc-detail-label">Stats</label>
            </div>
            <table class="stats-table">
                <tbody id="stats-tbody">
                    ${renderStatsRows(npc.stats)}
                </tbody>
            </table>
            <div class="stats-add-row">
                <input type="text" id="stat-new-key" class="stat-input" placeholder="Key">
                <input type="text" id="stat-new-value" class="stat-input" placeholder="Value">
                <button type="button" id="stat-add-btn" class="stat-btn stat-btn-add">Add</button>
            </div>
            <div id="stat-error" class="stat-error"></div>
        </div>
        <div class="npc-detail-section">
            <div class="flags-header">
                <label class="npc-detail-label">Flags</label>
            </div>
            <table class="flags-table">
                <tbody id="flags-tbody">
                    ${renderFlagsRows(npc.flags)}
                </tbody>
            </table>
            <div class="flags-add-row">
                <input type="text" id="flag-new-key" class="flag-input" placeholder="Flag name">
                <button type="button" id="flag-add-btn" class="flag-btn flag-btn-add">Add</button>
            </div>
            <div id="flag-error" class="flag-error"></div>
        </div>
        <div class="npc-detail-section">
            <label class="npc-detail-label" for="npc-detail-description">Description</label>
            <textarea
                id="npc-detail-description"
                class="npc-detail-textarea"
                rows="3"
                data-field="description"
            >${escapeHtml(descriptionValue)}</textarea>
        </div>
        <div class="npc-detail-section">
            <label class="npc-detail-label" for="npc-detail-notes">Notes</label>
            <textarea
                id="npc-detail-notes"
                class="npc-detail-textarea"
                rows="4"
                data-field="notes"
            >${escapeHtml(notesValue)}</textarea>
        </div>
    `;

    npcDetail.querySelectorAll('[data-field]').forEach(input => {
        if (input.tagName === 'INPUT' && input.type === 'number') {
            input.addEventListener('input', handleNumericInput);
        } else {
            input.addEventListener('input', handleTextInput);
        }
    });

    // Stats event listeners
    const addBtn = document.getElementById('stat-add-btn');
    if (addBtn) {
        addBtn.addEventListener('click', handleAddStat);
    }

    npcDetail.querySelectorAll('.stat-value-input').forEach(input => {
        input.addEventListener('input', handleStatValueChange);
    });

    npcDetail.querySelectorAll('.stat-btn-remove').forEach(btn => {
        btn.addEventListener('click', handleRemoveStat);
    });

    // Flags event listeners
    const addFlagBtn = document.getElementById('flag-add-btn');
    if (addFlagBtn) {
        addFlagBtn.addEventListener('click', handleAddFlag);
    }

    npcDetail.querySelectorAll('.flag-checkbox').forEach(input => {
        input.addEventListener('change', handleToggleFlag);
    });

    npcDetail.querySelectorAll('.flag-btn-remove').forEach(btn => {
        btn.addEventListener('click', handleRemoveFlag);
    });

    const duplicateBtn = document.getElementById('npc-duplicate-btn');
    if (duplicateBtn) {
        duplicateBtn.addEventListener('click', () => {
            if (selectedNpcId) {
                duplicateNpc(selectedNpcId);
            }
        });
    }

    const deleteBtn = document.getElementById('npc-delete-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            const npcToDelete = npcs.find(entry => entry.id === selectedNpcId);
            if (!npcToDelete) {
                return;
            }

            const confirmed = window.confirm(
                `Delete NPC "${npcToDelete.name}"?\n\nThis cannot be undone.`
            );
            if (!confirmed) {
                return;
            }

            deleteNpc(npcToDelete.id);
        });
    }
}

function selectNpc(id) {
    selectedNpcId = id;
    renderList();
    renderDetails();
}

function showError(msg) {
    errorMessage.textContent = msg;
}

function clearError() {
    errorMessage.textContent = '';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function normalizeStatus(status) {
    if (typeof status !== 'string') {
        return 'alive';
    }
    const normalized = status.toLowerCase();
    return STATUS_OPTIONS.some(option => option.value === normalized)
        ? normalized
        : 'alive';
}

function formatStatus(status) {
    const normalized = normalizeStatus(status);
    const match = STATUS_OPTIONS.find(option => option.value === normalized);
    return match ? match.label : 'Unknown';
}

function renderStatusOptions(status) {
    const normalized = normalizeStatus(status);
    return STATUS_OPTIONS.map(option => `
        <option value="${option.value}" ${option.value === normalized ? 'selected' : ''}>
            ${option.label}
        </option>
    `).join('');
}

function renderStatsRows(stats) {
    const entries = Object.entries(stats);
    if (entries.length === 0) {
        return '<tr class="stats-empty-row"><td colspan="3">No stats yet</td></tr>';
    }
    return entries.map(([key, value]) => `
        <tr data-stat-key="${escapeHtml(key)}">
            <td class="stat-key-cell">${escapeHtml(key)}</td>
            <td class="stat-value-cell">
                <input type="text" class="stat-input stat-value-input" value="${escapeHtml(value)}" data-key="${escapeHtml(key)}">
            </td>
            <td class="stat-action-cell">
                <button type="button" class="stat-btn stat-btn-remove" data-key="${escapeHtml(key)}">Remove</button>
            </td>
        </tr>
    `).join('');
}

function renderFlagsRows(flags) {
    const entries = Object.entries(flags);
    if (entries.length === 0) {
        return '<tr class="flags-empty-row"><td colspan="2">No flags yet</td></tr>';
    }
    return entries.map(([key, value]) => `
        <tr data-flag-key="${escapeHtml(key)}">
            <td class="flag-toggle-cell">
                <label class="flag-toggle">
                    <input type="checkbox" class="flag-checkbox" data-key="${escapeHtml(key)}" ${value ? 'checked' : ''}>
                    <span>${escapeHtml(key)}</span>
                </label>
            </td>
            <td class="flag-action-cell">
                <button type="button" class="flag-btn flag-btn-remove" data-key="${escapeHtml(key)}">Remove</button>
            </td>
        </tr>
    `).join('');
}

function parseStoredNumber(value, fallback) {
    if (value === undefined || value === null) {
        return fallback;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }
    if (typeof value === 'string' && value.trim() === '') {
        return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function parseInputNumber(value) {
    if (value === undefined || value === null || value === '') {
        return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function normalizeNpc(npc) {
    const normalized = {
        id: npc.id ?? crypto.randomUUID(),
        name: npc.name ?? 'Unknown',
        status: normalizeStatus(npc.status),
        health: parseStoredNumber(npc.health, 100),
        wounds: parseStoredNumber(npc.wounds, 0),
        location: npc.location ?? '',
        notes: npc.notes ?? '',
        description: npc.description ?? '',
        stats: npc.stats && typeof npc.stats === 'object' ? npc.stats : {},
        flags: normalizeFlags(npc.flags)
    };

    return normalized;
}

function normalizeFlags(flags) {
    if (!flags || typeof flags !== 'object') {
        return {};
    }
    const normalized = {};
    Object.entries(flags).forEach(([key, value]) => {
        if (typeof key === 'string' && key.trim() !== '') {
            normalized[key] = Boolean(value);
        }
    });
    return normalized;
}

function updateNpcField(id, field, value) {
    const npc = npcs.find(entry => entry.id === id);
    if (!npc) {
        return;
    }
    npc[field] = value;
    saveNpcs();
}

// Event handlers
function handleAddClick() {
    const name = npcNameInput.value;
    if (addNpc(name)) {
        npcNameInput.value = '';
        npcNameInput.focus();
    }
}

function handleKeypress(event) {
    if (event.key === 'Enter') {
        handleAddClick();
    }
}

function handleTextInput(event) {
    if (!selectedNpcId) {
        return;
    }
    const field = event.target.dataset.field;
    if (!field) {
        return;
    }
    updateNpcField(selectedNpcId, field, event.target.value);
    if (field === 'name') {
        renderList();
    }
}

function handleNumericInput(event) {
    if (!selectedNpcId) {
        return;
    }
    const field = event.target.dataset.field;
    if (!field) {
        return;
    }
    const parsed = parseInputNumber(event.target.value);
    updateNpcField(selectedNpcId, field, parsed);
    if (field === 'health') {
        renderList();
    }
}

function handleSearchInput(event) {
    listFilters.search = event.target.value;
    renderList();
}

function handleFlagFilterChange(event) {
    listFilters.flag = event.target.value;
    renderList();
}

function handleSortChange(event) {
    listFilters.sort = event.target.value;
    renderList();
}

function showStatError(msg) {
    const errorEl = document.getElementById('stat-error');
    if (errorEl) {
        errorEl.textContent = msg;
    }
}

function clearStatError() {
    const errorEl = document.getElementById('stat-error');
    if (errorEl) {
        errorEl.textContent = '';
    }
}

function handleAddStat() {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const keyInput = document.getElementById('stat-new-key');
    const valueInput = document.getElementById('stat-new-value');
    const key = keyInput.value.trim();
    const value = valueInput.value;

    if (!key) {
        showStatError('Key is required');
        return;
    }

    if (npc.stats.hasOwnProperty(key)) {
        showStatError('Key already exists');
        return;
    }

    clearStatError();
    npc.stats[key] = value;
    saveNpcs();
    keyInput.value = '';
    valueInput.value = '';
    renderDetails();
}

function handleStatValueChange(event) {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const key = event.target.dataset.key;
    if (!key || !npc.stats.hasOwnProperty(key)) {
        return;
    }

    npc.stats[key] = event.target.value;
    saveNpcs();
}

function handleRemoveStat(event) {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const key = event.target.dataset.key;
    if (!key || !npc.stats.hasOwnProperty(key)) {
        return;
    }

    delete npc.stats[key];
    saveNpcs();
    renderDetails();
}

function showFlagError(msg) {
    const errorEl = document.getElementById('flag-error');
    if (errorEl) {
        errorEl.textContent = msg;
    }
}

function clearFlagError() {
    const errorEl = document.getElementById('flag-error');
    if (errorEl) {
        errorEl.textContent = '';
    }
}

function handleAddFlag() {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const keyInput = document.getElementById('flag-new-key');
    const key = keyInput.value.trim();

    if (!key) {
        showFlagError('Flag name is required');
        return;
    }

    if (npc.flags.hasOwnProperty(key)) {
        showFlagError('Flag already exists');
        return;
    }

    clearFlagError();
    npc.flags[key] = false;
    saveNpcs();
    keyInput.value = '';
    if (updateFlagFilterOptions()) {
        renderList();
    }
    renderDetails();
}

function handleToggleFlag(event) {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const key = event.target.dataset.key;
    if (!key || !npc.flags.hasOwnProperty(key)) {
        return;
    }

    npc.flags[key] = event.target.checked;
    saveNpcs();
    if (listFilters.flag === key) {
        renderList();
    }
}

function handleRemoveFlag(event) {
    if (!selectedNpcId) {
        return;
    }
    const npc = npcs.find(entry => entry.id === selectedNpcId);
    if (!npc) {
        return;
    }

    const key = event.target.dataset.key;
    if (!key || !npc.flags.hasOwnProperty(key)) {
        return;
    }

    delete npc.flags[key];
    saveNpcs();
    if (updateFlagFilterOptions()) {
        renderList();
    }
    renderDetails();
}

// Init
function init() {
    loadNpcs();
    updateFlagFilterOptions();
    renderList();
    renderDetails();

    addNpcBtn.addEventListener('click', handleAddClick);
    npcNameInput.addEventListener('keypress', handleKeypress);
    npcSearchInput.addEventListener('input', handleSearchInput);
    npcFlagFilter.addEventListener('change', handleFlagFilterChange);
    npcSortSelect.addEventListener('change', handleSortChange);
}

init();
