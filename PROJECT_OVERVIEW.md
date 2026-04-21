# WeRoad HQ — Project Overview

App mobile-first per la gestione operativa di tour di gruppo. Usata dal coordinatore WeRoad durante il viaggio per gestire itinerario, cassa comune, contatti e documenti.

---

## Stack tecnico

| Layer | Tecnologia |
|-------|------------|
| Framework | React 18 + Vite 5 |
| Styling | Tailwind CSS 3 |
| Icone | lucide-react |
| Backend dati | Airtable (API REST) |
| Storage media | Cloudinary (upload foto e PDF) |
| Persistenza locale | localStorage (cache, impostazioni, documenti) |
| Deploy target | PWA mobile (iOS/Android) |

Nessun routing, nessun state manager esterno (solo useState/useMemo), nessun backend proprietario.

---

## Struttura file

```
src/
├── App.jsx                        # Shell principale: header, routing tab, stato globale condiviso
├── main.jsx                       # Entry point React
├── index.css                      # Tailwind + classi custom (.card, .btn-primary, .badge-*)
│
├── components/
│   ├── BottomNav.jsx              # Navigazione bottom (3 tab: Itinerario, Cassa, Contatti)
│   ├── ItineraryCard.jsx          # Card giorno (mobile) + form attività + card attività
│   └── ActivityRow.jsx            # Riga attività per la pagina Cassa
│
├── pages/
│   ├── ItineraryPage.jsx          # Vista itinerario (timeline mobile + Kanban desktop)
│   ├── FinancePage.jsx            # Cassa comune + partecipanti + rimborsi
│   └── InfoPage.jsx               # Contatti DMC + sezioni custom + documenti PDF
│
├── services/
│   └── airtableService.js         # Fetch Airtable, cache 30min, fallback mock
│
└── data/
    └── mockData.js                # Dati demo (tour Uzbekistan 9 giorni)
```

---

## Variabili d'ambiente (.env)

```
VITE_AIRTABLE_API_KEY=pat...
VITE_AIRTABLE_BASE_ID=app...
VITE_CLOUDINARY_CLOUD_NAME=...
VITE_CLOUDINARY_UPLOAD_PRESET=...   # Preset unsigned
```

Se Airtable non è configurato l'app funziona con i dati mock. Se Cloudinary non è configurato l'upload è disabilitato (fallback: inserimento URL manuale per i documenti).

---

## Struttura Airtable

### Tabella `Itinerary`
| Campo | Tipo | Note |
|-------|------|-------|
| Day | Number | Numero giorno (1, 2, 3...) |
| Location | Text | Città/luogo del giorno |
| Activities | Long text | Descrizione attività della giornata |
| Overnight | Text | Struttura di pernottamento |
| IsCritical | Checkbox | Evidenzia il giorno in rosso |
| Notes | Long text | Note operative del coordinatore |

### Tabella `Extra_Activities`
| Campo | Tipo | Note |
|-------|------|-------|
| Name | Text | Nome attività |
| Price | Number | Prezzo in euro |
| TLF_Condition | Text | Es. "Incluso con 10+ pax" |
| Category | Text | Cultura, Arte, Gastronomia... |
| Location | Text | Città |
| Duration | Text | Es. "~2h" |
| Description | Long text | Descrizione |

### Tabella `Settings` (chiave-valore)
| Key | Esempio | Uso |
|-----|---------|-----|
| `tour_name` | "Uzbekistan — Via della Seta" | Nome visualizzato nell'header |
| `start_date` | "2026-05-10" | Data inizio viaggio (formato YYYY-MM-DD) |
| `money_pot_budget` | "200" | Budget cassa comune per pax (€) |
| `dmc_name` | "People & Travel" | Nome azienda DMC |
| `dmc_referente` | "Mek" | Nome referente DMC |
| `dmc_phone` | "+998933438514" | Telefono/WhatsApp DMC |
| `dmc_email` | "info@dmc.uz" | Email DMC |
| `tip_guida` | "5" | Tip consigliato guida (€/giorno) |
| `tip_autista` | "3" | Tip consigliato autista (€/giorno) |
| `tip_hotel_pp_night` | "1" | Tip hotel per persona a notte (€) |
| `tour_days` | "9" | Durata totale tour |

---

## localStorage keys

| Chiave | Contenuto |
|--------|-----------|
| `weroad_profile_settings` | Impostazioni profilo (nome app, iniziali, avatar URL, descrizione) |
| `weroad_info_sections` | Sezioni custom nella tab Contatti |
| `weroad_documents` | Documenti PDF caricati (array con id, name, url, size) |
| `airtable_cache_Itinerary` | Cache Airtable con TTL 30min |
| `airtable_cache_Extra_Activities` | Cache Airtable con TTL 30min |
| `airtable_cache_Settings` | Cache Airtable con TTL 30min |

---

## Navigazione

Tre tab principali nella bottom nav:

### 1. Itinerario (`ItineraryPage`)
- **Mobile**: timeline verticale, un nodo per giorno, espandibile
- **Desktop**: colonne Kanban con drag-to-scroll orizzontale
- Datepicker per impostare la data di inizio (sincronizzato con `Settings.start_date` da Airtable)
- Aggiunta/rimozione giorni (locale, non sincronizzata con Airtable)
- Filtro "giorni critici"

Per ogni giorno si possono aggiungere **card attività** con questi campi:

**Tipo attività** (selettore):
- `attivita` — Attività generica
- `transfer` — Trasferimento via terra
- `volo` — Volo
- `pernotto` — Struttura ricettiva

**Campi per tipo**:
- Transfer/Volo: Da, A, Ora partenza, Ora arrivo
- Attività/Pernotto: Titolo, Città

**Metadata** (chip selezionabili, tutti opzionali):

| Categoria | Valori |
|-----------|--------|
| Partecipazione | `mandatory`, `highly_suggested`, `suggested` |
| Prenotazione | `pre_booked`, `to_be_booked`, `no_booking` |
| Pagamento | `prepaid_weroad`, `money_pot` |

**Campi extra**:
- Nota (textarea auto-resize, box azzurro nella card)
- Avviso importante (textarea auto-resize, box arancione nella card)

Le card con `payment: money_pot` appaiono automaticamente nella tab Cassa.

### 2. Cassa (`FinancePage`)
- Importo per pax configurabile
- Gestione lista partecipanti (nome + cognome)
- **Sezione "Da itinerario · Money Pot"**: card dell'itinerario con pagamento `money_pot`, gestite dall'itinerario, read-only in cassa per edit/delete ma con toggle fatto e tracciamento presenze
- **Extra attività** (da Airtable o aggiunte manualmente): nome, luogo, prezzo, CRUD completo
- Tracciamento presenze per attività (chi ha partecipato)
- Calcolo automatico rimborsi per chi non ha partecipato a tutte le attività segnate come fatte

### 3. Contatti (`InfoPage`)
Due tab interne:

**Tab Contatti**:
- Card contatto DMC (da Airtable Settings): telefono cliccabile, email cliccabile, copia negli appunti
- Sezioni custom aggiuntive (titolo + testo, collapsibili, CRUD con modale)

**Tab Documenti**:
- Upload PDF tramite Cloudinary (pulsante "Carica PDF")
- Fallback: inserimento manuale tramite URL se Cloudinary non configurato
- Lista documenti: icona, nome, dimensione, apertura esterna, eliminazione
- Pulsante "Tutti" (visibile con 2+ documenti): apre tutti i PDF in nuove tab
- Persistenza in localStorage

---

## Header app

- **Avatar**: foto (Cloudinary) o cerchio con iniziali — cliccabile per aprire impostazioni
- **Nome app** + **nome viaggio** (read-only, si modificano dalla modale impostazioni)
- **Badge Live/Demo**: verde se Airtable configurato, grigio se usa mock
- **Bottone impostazioni** (gear icon): apre modale profilo
- **Bottone refresh**: forza il reload da Airtable (svuota cache)

### Modale impostazioni profilo
Campi: foto avatar (upload Cloudinary), iniziali (fallback), nome app, nome viaggio (override su Airtable), descrizione. Persistito in localStorage.

---

## Stato globale (App.jsx)

Lo stato condiviso tra pagine vive in `App.jsx`:

| State | Tipo | Condiviso con |
|-------|------|---------------|
| `itinerary` | array | ItineraryPage |
| `activities` | array | FinancePage |
| `settings` | object | ItineraryPage, FinancePage, InfoPage |
| `dayEdits` | object | ItineraryPage (props), FinancePage (derivato) |
| `moneyPotCards` | array (derivato) | FinancePage |
| `profile` | object | header |

`dayEdits` è un oggetto `{ [dayId]: { extra: ActivityCard[] } }` che tiene le card aggiunte a ogni giorno dell'itinerario. È a livello App per permettere a FinancePage di leggere le card con `payment: money_pot`.

---

## Design system

Colori principali:
- Blu primario: `blue-600` (#2563EB) — azioni, avatar, navigazione attiva
- Sfondo: `gray-50`
- Card: bianco con border `gray-100`, `rounded-2xl`, `shadow-sm`

Classi custom in `index.css`:
- `.card` — card bianca standard
- `.btn-primary` — bottone blu pieno
- `.btn-ghost` — bottone trasparente
- `.badge-red`, `.badge-green`, `.badge-yellow`, `.badge-blue`, `.badge-gray` — chip colorati
- `.no-scrollbar` — nasconde la scrollbar mantenendo lo scroll

Breakpoint responsive: `md:` (768px) — sotto è mobile (timeline), sopra è desktop (Kanban).

---

## Cose non ancora implementate / possibili evoluzioni

- Sincronizzazione scrittura su Airtable (oggi è solo lettura)
- Persistenza dei dayEdits (le card dell'itinerario si perdono al refresh)
- Campo prezzo sulle card dell'itinerario (per calcolo rimborsi delle money pot)
- Autenticazione utenti / multi-coordinatore
- Notifiche push
- Esportazione PDF dell'itinerario
- Multi-tour (oggi è configurato per un tour alla volta)
