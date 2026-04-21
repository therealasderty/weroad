import { useState, useEffect, useRef } from 'react'
import {
  Phone, Mail, Copy, Check, ChevronDown, ChevronUp,
  Plus, Trash2, Edit2, X, FileText, Upload, ExternalLink,
  FolderOpen, Loader2,
} from 'lucide-react'

const STORAGE_KEY      = 'weroad_info_sections'
const DOCUMENTS_KEY    = 'weroad_documents'

function useCopy() {
  const [copied, setCopied] = useState(null)
  function copy(text, id) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id)
      setTimeout(() => setCopied(null), 2000)
    })
  }
  return { copied, copy }
}

let _sid = Date.now()
function sid() { return ++_sid }

// ── Cloudinary upload ─────────────────────────────────────────────────────────
async function uploadToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
  const preset    = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
  if (!cloudName || !preset) return null
  const fd = new FormData()
  fd.append('file', file)
  fd.append('upload_preset', preset)
  const res  = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, { method: 'POST', body: fd })
  const data = await res.json()
  return data.secure_url ?? null
}

function isCloudinaryConfigured() {
  return !!(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME && import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
}

// ── Single info section ───────────────────────────────────────────────────────
function InfoSection({ section, onEdit, onDelete }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center">
        <button
          className="flex-1 flex items-center gap-3 p-4 text-left"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="flex-1 font-semibold text-sm text-gray-900">{section.title}</span>
          {open ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
        </button>
        <div className="flex items-center gap-1 pr-3">
          <button
            onClick={() => onEdit(section)}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Edit2 size={14} className="text-gray-400" />
          </button>
          <button
            onClick={() => onDelete(section.id)}
            className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash2 size={14} className="text-gray-400 hover:text-red-400" />
          </button>
        </div>
      </div>
      {open && section.body && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3">
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{section.body}</p>
        </div>
      )}
    </div>
  )
}

// ── Edit / Add section modal ──────────────────────────────────────────────────
function SectionForm({ initial, onSave, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [body, setBody]   = useState(initial?.body  ?? '')

  function submit() {
    if (!title.trim()) return
    onSave({ id: initial?.id ?? sid(), title: title.trim(), body: body.trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onCancel} />
      <div className="relative w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl p-5 space-y-3 shadow-xl">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-gray-900">{initial ? 'Modifica sezione' : 'Nuova sezione'}</h3>
          <button onClick={onCancel} className="p-1 rounded-full hover:bg-gray-100">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo sezione"
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-white font-semibold"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Contenuto (opzionale)..."
          rows={5}
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-white resize-none"
        />

        <div className="flex gap-2 pt-1">
          <button onClick={submit} className="btn-primary flex-1 py-2.5">Salva</button>
          <button onClick={onCancel} className="btn-ghost flex-1 py-2.5">Annulla</button>
        </div>
      </div>
    </div>
  )
}

// ── Document row ──────────────────────────────────────────────────────────────
function DocumentRow({ doc, onDelete }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
      <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
        <FileText size={15} className="text-red-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{doc.name}</p>
        {doc.size && <p className="text-xs text-gray-400">{doc.size}</p>}
      </div>
      <a
        href={doc.url}
        target="_blank"
        rel="noopener noreferrer"
        className="p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
        title="Apri documento"
      >
        <ExternalLink size={15} className="text-blue-500" />
      </a>
      <button
        onClick={() => onDelete(doc.id)}
        className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
        title="Elimina"
      >
        <Trash2 size={15} className="text-gray-300 hover:text-red-400" />
      </button>
    </div>
  )
}

// ── Add document via URL (fallback) ──────────────────────────────────────────
function UrlDocForm({ onAdd, onCancel }) {
  const [name, setName] = useState('')
  const [url, setUrl]   = useState('')

  function submit() {
    if (!url.trim() || !name.trim()) return
    onAdd({ name: name.trim(), url: url.trim() })
  }

  return (
    <div className="space-y-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
      <p className="text-xs text-gray-500 font-semibold">Aggiungi tramite URL</p>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nome documento"
        className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
      />
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="URL del documento"
        className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
      />
      <div className="flex gap-2">
        <button onClick={submit} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
          <Check size={12} />
          Aggiungi
        </button>
        <button onClick={onCancel} className="btn-ghost text-xs py-1.5 px-3">Annulla</button>
      </div>
    </div>
  )
}

// ── Tab button ────────────────────────────────────────────────────────────────
function TabButton({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors
        ${active ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
    >
      {label}
    </button>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function InfoPage({ settings }) {
  const { copied, copy } = useCopy()
  const fileInputRef = useRef(null)

  const dmc      = settings.dmc_name      ?? ''
  const ref      = settings.dmc_referente ?? ''
  const phone    = settings.dmc_phone     ?? ''
  const email    = settings.dmc_email     ?? ''
  const tourName = settings.tour_name     ?? ''

  const [activeTab, setActiveTab] = useState('contatti')

  // Custom sections — persisted in localStorage
  const [sections, setSections] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') }
    catch { return [] }
  })
  const [editing, setEditing] = useState(null)
  const [adding, setAdding]   = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sections))
  }, [sections])

  function saveSection(section) {
    setSections((prev) => {
      const exists = prev.find((s) => s.id === section.id)
      return exists
        ? prev.map((s) => s.id === section.id ? section : s)
        : [...prev, section]
    })
    setEditing(null)
    setAdding(false)
  }

  function deleteSection(id) {
    setSections((prev) => prev.filter((s) => s.id !== id))
  }

  // Documents — persisted in localStorage
  const [documents, setDocuments] = useState(() => {
    try { return JSON.parse(localStorage.getItem(DOCUMENTS_KEY) ?? '[]') }
    catch { return [] }
  })
  const [uploading, setUploading]       = useState(false)
  const [showUrlForm, setShowUrlForm]   = useState(false)

  useEffect(() => {
    localStorage.setItem(DOCUMENTS_KEY, JSON.stringify(documents))
  }, [documents])

  function addDocument(doc) {
    setDocuments((prev) => [...prev, { id: Date.now(), ...doc }])
  }

  function removeDocument(id) {
    setDocuments((prev) => prev.filter((d) => d.id !== id))
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    if (isCloudinaryConfigured()) {
      setUploading(true)
      try {
        const url = await uploadToCloudinary(file)
        if (url) {
          const kb = Math.round(file.size / 1024)
          addDocument({ name: file.name, url, size: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB` })
        }
      } catch {
        // fallback
        setShowUrlForm(true)
      } finally {
        setUploading(false)
      }
    } else {
      setShowUrlForm(true)
    }
  }

  function openAll() {
    documents.forEach((doc) => window.open(doc.url, '_blank'))
  }

  const hasDmc = phone || email || dmc

  return (
    <div className="flex flex-col h-full overflow-y-auto no-scrollbar">
      <div className="px-4 pt-4 pb-24 space-y-4 max-w-lg md:mx-auto w-full">

        {/* ── Header ── */}
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Hub Operativo</p>
          <h2 className="text-lg font-bold text-gray-900">{tourName || 'Info'}</h2>
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          <TabButton label="Contatti"  active={activeTab === 'contatti'}  onClick={() => setActiveTab('contatti')} />
          <TabButton label="Documenti" active={activeTab === 'documenti'} onClick={() => setActiveTab('documenti')} />
        </div>

        {/* ── Contatti tab ── */}
        {activeTab === 'contatti' && (
          <>
            {/* DMC Contact */}
            {hasDmc && (
              <div className="card overflow-hidden">
                <div className="flex items-center gap-3 p-4 border-b border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Phone size={15} className="text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-gray-900">Contatto DMC</p>
                    {(dmc || ref) && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {dmc}{dmc && ref && ' · '}{ref}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="flex items-center gap-3 bg-blue-50 rounded-xl p-3 active:bg-blue-100 transition-colors"
                    >
                      <Phone size={15} className="text-blue-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-400">Telefono / WhatsApp</p>
                        <p className="font-semibold text-blue-700 text-sm">{phone}</p>
                      </div>
                      <button
                        onClick={(e) => { e.preventDefault(); copy(phone, 'phone') }}
                        className="p-1.5 rounded-lg bg-white shadow-sm active:bg-gray-50"
                      >
                        {copied === 'phone'
                          ? <Check size={14} className="text-emerald-500" />
                          : <Copy size={14} className="text-gray-400" />}
                      </button>
                    </a>
                  )}

                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 active:bg-gray-100 transition-colors"
                    >
                      <Mail size={15} className="text-gray-500 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-gray-400">Email</p>
                        <p className="font-semibold text-gray-700 text-sm">{email}</p>
                      </div>
                      <button
                        onClick={(e) => { e.preventDefault(); copy(email, 'email') }}
                        className="p-1.5 rounded-lg bg-white shadow-sm active:bg-gray-50"
                      >
                        {copied === 'email'
                          ? <Check size={14} className="text-emerald-500" />
                          : <Copy size={14} className="text-gray-400" />}
                      </button>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Custom sections */}
            {sections.map((section) => (
              <InfoSection
                key={section.id}
                section={section}
                onEdit={setEditing}
                onDelete={deleteSection}
              />
            ))}

            <button
              onClick={() => setAdding(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-gray-200 text-sm text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors"
            >
              <Plus size={16} />
              Aggiungi sezione
            </button>
          </>
        )}

        {/* ── Documenti tab ── */}
        {activeTab === 'documenti' && (
          <>
            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold active:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {uploading
                  ? <><Loader2 size={16} className="animate-spin" /> Caricamento...</>
                  : <><Upload size={16} /> Carica PDF</>}
              </button>
              {!isCloudinaryConfigured() && (
                <button
                  onClick={() => setShowUrlForm((v) => !v)}
                  className="px-4 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold active:bg-gray-200 transition-colors"
                >
                  URL
                </button>
              )}
              {documents.length > 1 && (
                <button
                  onClick={openAll}
                  className="flex items-center gap-1.5 px-4 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold active:bg-gray-200 transition-colors"
                  title="Apri tutti i documenti"
                >
                  <FolderOpen size={16} />
                  Tutti
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />

            {!isCloudinaryConfigured() && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
                <p className="text-xs text-amber-700 leading-relaxed">
                  Configura <strong>VITE_CLOUDINARY_CLOUD_NAME</strong> e <strong>VITE_CLOUDINARY_UPLOAD_PRESET</strong> nel file <code>.env</code> per abilitare l'upload diretto. Puoi comunque aggiungere documenti tramite URL.
                </p>
              </div>
            )}

            {showUrlForm && (
              <UrlDocForm
                onAdd={(doc) => { addDocument(doc); setShowUrlForm(false) }}
                onCancel={() => setShowUrlForm(false)}
              />
            )}

            {/* Documents list */}
            {documents.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileText size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Nessun documento caricato</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <DocumentRow key={doc.id} doc={doc} onDelete={removeDocument} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Modal form ── */}
      {(adding || editing) && (
        <SectionForm
          initial={editing ?? undefined}
          onSave={saveSection}
          onCancel={() => { setEditing(null); setAdding(false) }}
        />
      )}
    </div>
  )
}
