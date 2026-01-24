// Constants
const STORAGE_KEY = 'npcs';

const SEED_NPCS = [
    {
        id: crypto.randomUUID(),
        name: 'Grimwald the Merchant',
        status: 'alive',
        health: 100,
        location: 'Market Square',
        notes: ''
    },
    {
        id: crypto.randomUUID(),
        name: 'Elena Brightwood',
        status: 'alive',
        health: 100,
        location: 'Temple District',
        notes: ''
    },
    {
        id: crypto.randomUUID(),
        name: 'Rognar',
        status: 'alive',
        health: 80,
        location: 'Docks',
        notes: ''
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

// Storage functions
function loadNpcs() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        npcs = JSON.parse(stored);
    } else {
        npcs = SEED_NPCS;
        saveNpcs();
    }
}

function saveNpcs() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(npcs));
}

// NPC functions
function createNpc(name) {
    return {
        id: crypto.randomUUID(),
        name: name,
        status: 'alive',
        health: 100,
        location: '',
        notes: ''
    };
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

// UI functions
function renderList() {
    npcList.innerHTML = '';

    npcs.forEach(npc => {
        const card = document.createElement('div');
        card.className = 'npc-card';
        if (npc.id === selectedNpcId) {
            card.classList.add('selected');
        }
        card.setAttribute('role', 'button');
        card.tabIndex = 0;

        const locationText = npc.location ? npc.location : 'Unknown';
        const statusText = npc.status ? npc.status : 'Unknown';
        const healthText = Number.isFinite(npc.health) ? npc.health : 'Unknown';

        card.innerHTML = `
            <h2>${escapeHtml(npc.name)}</h2>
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

    const locationText = npc.location ? npc.location : 'Unknown';
    const statusText = npc.status ? npc.status : 'Unknown';
    const notesText = npc.notes ? npc.notes : 'No notes yet.';
    const healthText = Number.isFinite(npc.health) ? npc.health : 'Unknown';

    npcDetail.innerHTML = `
        <div class="npc-detail-header">
            <p class="npc-detail-label">NPC</p>
            <h2>${escapeHtml(npc.name)}</h2>
        </div>
        <div class="npc-detail-grid">
            <div>
                <p class="npc-detail-label">Status</p>
                <p>${escapeHtml(statusText)}</p>
            </div>
            <div>
                <p class="npc-detail-label">Health</p>
                <p>${healthText}</p>
            </div>
            <div>
                <p class="npc-detail-label">Location</p>
                <p>${escapeHtml(locationText)}</p>
            </div>
        </div>
        <div class="npc-detail-notes">
            <p class="npc-detail-label">Notes</p>
            <p>${escapeHtml(notesText)}</p>
        </div>
    `;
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

// Init
function init() {
    loadNpcs();
    renderList();
    renderDetails();

    addNpcBtn.addEventListener('click', handleAddClick);
    npcNameInput.addEventListener('keypress', handleKeypress);
}

init();
