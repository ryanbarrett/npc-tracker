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

// DOM Elements
const npcNameInput = document.getElementById('npc-name-input');
const addNpcBtn = document.getElementById('add-npc-btn');
const errorMessage = document.getElementById('error-message');
const npcList = document.getElementById('npc-list');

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

        const locationText = npc.location ? npc.location : 'Unknown';

        card.innerHTML = `
            <h2>${escapeHtml(npc.name)}</h2>
            <div class="npc-details">
                <span>Status: ${escapeHtml(npc.status)}</span>
                <span>HP: ${npc.health}</span>
                <span>Location: ${escapeHtml(locationText)}</span>
            </div>
        `;

        npcList.appendChild(card);
    });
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

    addNpcBtn.addEventListener('click', handleAddClick);
    npcNameInput.addEventListener('keypress', handleKeypress);
}

init();
