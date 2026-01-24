# NPC Tracker: Seed List + Add NPC Design

## Overview

Render a seed NPC list and allow adding new NPCs by name with default fields.

## Data Model

```javascript
{
  id: string,        // crypto.randomUUID()
  name: string,      // user-provided, trimmed
  status: string,    // default: "alive"
  health: number,    // default: 100
  location: string,  // default: ""
  notes: string      // default: ""
}
```

## Storage

- localStorage with key `npcs`
- On first load: populate with seed NPCs
- All changes persist immediately

## Seed NPCs

1. "Grimwald the Merchant" - alive, 100hp, "Market Square"
2. "Elena Brightwood" - alive, 100hp, "Temple District"
3. "Rognar" - alive, 80hp, "Docks"

## Files

- `index.html` - Page structure
- `styles.css` - Basic styling
- `app.js` - Application logic

## UI

```
┌─────────────────────────────────────┐
│  NPC Tracker                        │
├─────────────────────────────────────┤
│  [Name input___________] [Add NPC]  │
│  (error message appears here)       │
├─────────────────────────────────────┤
│  ┌─────────────────────────────────┐│
│  │ Grimwald the Merchant           ││
│  │ Status: alive | HP: 100         ││
│  │ Location: Market Square         ││
│  └─────────────────────────────────┘│
└─────────────────────────────────────┘
```

## Add NPC Behavior

- Trim whitespace before validation
- Blank name: show "Name is required", block add
- Valid name: create with defaults, clear input, add to list
- Duplicate names allowed

## Acceptance Criteria

- [x] Given app loads, then seed list renders
- [x] When name entered and Add clicked, then new NPC appears
- [x] When name blank, then add is blocked with simple message
