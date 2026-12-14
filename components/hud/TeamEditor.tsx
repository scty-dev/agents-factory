'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { HoloPanel } from '@/components/holo'
import { AgentAvatar } from '@/components/hud/AgentAvatar'
import { compressAvatar } from '@/lib/avatar'
import { useJarvisStore } from '@/lib/store'
import type { AgentDiscipline, RosterMember } from '@/lib/types'
import {
  DEFAULT_ROSTER,
  DISCIPLINE_OPTIONS,
  exportRosterJson,
  importRosterJson,
  normalizeMember,
} from '@/lib/roster'

function exampleText(member: RosterMember) {
  if (Array.isArray(member.exampleLines)) return member.exampleLines.join('\n')
  return member.exampleLines || ''
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1 text-[10px] uppercase tracking-[0.16em] text-cyan-400/55">{children}</p>
}

function AgentCard({
  member,
  expanded,
  onToggle,
  onUpdate,
  onPhoto,
  onRemove,
  onDuplicate,
  canRemove,
}: {
  member: RosterMember
  expanded: boolean
  onToggle: () => void
  onUpdate: (patch: Partial<RosterMember>) => void
  onPhoto: (file?: File | null) => void
  onRemove: () => void
  onDuplicate: () => void
  canRemove: boolean
}) {
  return (
    <div
      className="space-y-2 rounded border border-cyan-400/15 bg-slate-950/40 p-3"
      style={{ boxShadow: `inset 3px 0 0 ${member.color}` }}
    >
      <div className="flex items-center gap-3">
        <label className="cursor-pointer" title="Upload photo">
          <AgentAvatar member={member} size={52} ring />
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
        </label>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex gap-2">
            <input
              className="min-w-0 flex-1 rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              value={member.name}
              placeholder="Name"
              onChange={(e) => onUpdate({ name: e.target.value })}
            />
            <input
              type="color"
              className="h-9 w-10 rounded bg-transparent"
              value={member.color}
              onChange={(e) => onUpdate({ color: e.target.value })}
              title="Color"
            />
          </div>
                    <input
                      className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
                      value={member.role}
                      placeholder="Role (e.g. Frontend Engineer)"
                      onChange={(e) => onUpdate({ role: e.target.value })}
                    />
                    <p className="text-[10px] text-cyan-400/50">
                      {member.origin === 'team' ? 'Your teammate' : 'Hosting agent (stock)'}
                    </p>
                  </div>
                </div>

      <button
        type="button"
        className="text-[10px] uppercase tracking-wider text-cyan-300/70 hover:text-cyan-100"
        onClick={onToggle}
      >
        {expanded ? 'Hide details ▴' : 'Customize personality ▾'}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-cyan-400/10 pt-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel>Title</FieldLabel>
              <input
                className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
                value={member.title || ''}
                placeholder="e.g. Senior PM"
                onChange={(e) => onUpdate({ title: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel>Discipline</FieldLabel>
              <select
                className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
                value={member.discipline || 'other'}
                onChange={(e) =>
                  onUpdate({ discipline: e.target.value as AgentDiscipline })
                }
              >
                {DISCIPLINE_OPTIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel>Focus / ownership</FieldLabel>
            <input
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              value={member.focus || ''}
              placeholder="What they own on the team"
              onChange={(e) => onUpdate({ focus: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Personality</FieldLabel>
            <textarea
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              rows={3}
              value={member.personality}
              placeholder="How they think, decide, collaborate…"
              onChange={(e) => onUpdate({ personality: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Speaking style</FieldLabel>
            <textarea
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              rows={2}
              value={member.speakingStyle || ''}
              placeholder="Tone, length, humor, language quirks…"
              onChange={(e) => onUpdate({ speakingStyle: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Example lines (one per line)</FieldLabel>
            <textarea
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              rows={3}
              value={exampleText(member)}
              placeholder={'e.g.\nHai să tăiem scope-ul.\nBuild-ul e verde — mergem.'}
              onChange={(e) => onUpdate({ exampleLines: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Avoid saying / doing</FieldLabel>
            <input
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              value={member.avoid || ''}
              placeholder="Things this person would never say"
              onChange={(e) => onUpdate({ avoid: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Language</FieldLabel>
            <input
              className="w-full rounded border border-cyan-400/20 bg-slate-950/70 px-2 py-1.5 text-sm"
              value={member.language || ''}
              placeholder="en / ro / …"
              onChange={(e) => onUpdate({ language: e.target.value })}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        {member.avatar && (
          <button
            type="button"
            className="text-[10px] uppercase tracking-wider text-cyan-300/70"
            onClick={() => onUpdate({ avatar: undefined })}
          >
            Remove photo
          </button>
        )}
        <button
          type="button"
          className="text-[10px] uppercase tracking-wider text-cyan-300/70"
          onClick={onDuplicate}
        >
          Duplicate
        </button>
        {canRemove && (
          <button
            type="button"
            className="ml-auto text-[10px] uppercase tracking-wider text-rose-300/70"
            onClick={onRemove}
          >
            Remove
          </button>
        )}
      </div>
    </div>
  )
}

export function TeamEditor() {
  const open = useJarvisStore((s) => s.teamEditorOpen)
  const setOpen = useJarvisStore((s) => s.setTeamEditorOpen)
  const roster = useJarvisStore((s) => s.roster)
  const setRoster = useJarvisStore((s) => s.setRoster)
  const [expandedId, setExpandedId] = useState<string | null>('jarvis')
  const [status, setStatus] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const tip = useMemo(
    () =>
      'Photos stay on this device. Personality, style, and example lines shape how agents talk in Live.',
    [],
  )

  if (!open) return null

  const update = (id: string, patch: Partial<RosterMember>) => {
    setRoster(roster.map((m) => (m.id === id ? normalizeMember({ ...m, ...patch }) : m)))
  }

  const onPhoto = async (id: string, file?: File | null) => {
    if (!file) return
    try {
      const avatar = await compressAvatar(file)
      update(id, { avatar })
      setStatus('Photo updated')
    } catch {
      setStatus('Could not read photo')
    }
  }

  const addMember = () => {
    const id = `agent-${Date.now()}`
    const next = normalizeMember(
      {
        id,
        name: 'New teammate',
        role: 'Specialist',
        title: '',
        personality: 'Helpful, concise, collaborative. Sounds like a real teammate.',
        speakingStyle: 'Short, clear, human.',
        exampleLines: 'Got it — I will take this.\nQuick question before we lock it.',
        focus: '',
        discipline: 'other',
        language: 'en',
        color: '#94a3b8',
        origin: 'team',
      },
      id,
      { asTeam: true },
    )
    setRoster([...roster, next])
    setExpandedId(id)
  }

  const duplicate = (member: RosterMember) => {
    const id = `agent-${Date.now()}`
    const copy = normalizeMember({
      ...member,
      id,
      name: `${member.name} copy`,
      avatar: member.avatar,
    })
    setRoster([...roster, copy])
    setExpandedId(id)
  }

  const downloadJson = () => {
    const blob = new Blob([exportRosterJson(roster)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'jarvis-team.json'
    a.click()
    URL.revokeObjectURL(url)
    setStatus('Exported jarvis-team.json')
  }

  const onImportFile = async (file?: File | null) => {
    if (!file) return
    try {
      const text = await file.text()
      const next = importRosterJson(text)
      setRoster(next)
      setExpandedId(next[0]?.id || null)
      setStatus(`Imported ${next.length} agents`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Import failed')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm">
      <aside className="h-full w-full max-w-lg overflow-y-auto p-4">
        <HoloPanel className="min-h-full p-4" title="Team roster">
          <div className="mb-4 flex items-start justify-between gap-3">
            <p className="text-xs leading-relaxed text-cyan-200/60">{tip}</p>
            <button className="shrink-0 text-xs text-cyan-300" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>

          <div className="space-y-4">
            {roster.map((member) => (
              <AgentCard
                key={member.id}
                member={member}
                expanded={expandedId === member.id}
                onToggle={() =>
                  setExpandedId((cur) => (cur === member.id ? null : member.id))
                }
                onUpdate={(patch) => update(member.id, patch)}
                onPhoto={(file) => void onPhoto(member.id, file)}
                onRemove={() => setRoster(roster.filter((m) => m.id !== member.id))}
                onDuplicate={() => duplicate(member)}
                canRemove={member.id !== 'jarvis' && member.discipline !== 'orchestrator'}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="cut-corner border border-cyan-400/30 px-3 py-2 text-xs uppercase tracking-wider"
              onClick={addMember}
            >
              Add agent
            </button>
            <button
              type="button"
              className="cut-corner border border-cyan-400/30 px-3 py-2 text-xs uppercase tracking-wider"
              onClick={downloadJson}
            >
              Export JSON
            </button>
            <button
              type="button"
              className="cut-corner border border-cyan-400/30 px-3 py-2 text-xs uppercase tracking-wider"
              onClick={() => fileRef.current?.click()}
            >
              Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void onImportFile(e.target.files?.[0])}
            />
            <button
              type="button"
              className="cut-corner border border-cyan-400/30 px-3 py-2 text-xs uppercase tracking-wider"
              onClick={() => {
                setRoster(DEFAULT_ROSTER)
                setExpandedId('jarvis')
                setStatus('Reset to defaults')
              }}
            >
              Reset default
            </button>
          </div>
          {status && <p className="mt-3 text-[11px] text-cyan-300/70">{status}</p>}
        </HoloPanel>
      </aside>
    </div>
  )
}
