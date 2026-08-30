import { useState } from 'react'
import type { ImportMode, TodayTodo } from '../../types/todo'
import { buildAiImportPrompt } from '../../utils/aiPrompt'
import { parseTodoJson } from '../../utils/json'
import { Button } from '../ui/Button'
import { CopyButton } from '../ui/CopyButton'
import { Modal } from '../ui/Modal'

interface JsonImportProps {
  open: boolean
  today: string
  hasExistingTasks: boolean
  onClose: () => void
  onImport: (data: TodayTodo, mode: ImportMode) => void
}

const PLACEHOLDER = `{
  "date": "2026-08-25",
  "tasks": [
    {
      "id": "task-001",
      "title": "Finalizar refactor",
      "column": "todo",
      "state": "ready",
      "priority": "high",
      "tags": ["refactor"],
      "estimatedMinutes": 120,
      "dueDate": "2026-08-25"
    }
  ]
}`

export function JsonImport({ open, today, hasExistingTasks, onClose, onImport }: JsonImportProps) {
  const [text, setText] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [pending, setPending] = useState<TodayTodo | null>(null)

  function reset() {
    setText('')
    setErrors([])
    setPending(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  function handleValidate() {
    const result = parseTodoJson(text)
    if (!result.ok) {
      setErrors(result.errors)
      setPending(null)
      return
    }
    setErrors([])
    if (hasExistingTasks) {
      setPending(result.data)
    } else {
      onImport(result.data, 'replace')
      handleClose()
    }
  }

  function resolve(mode: ImportMode) {
    if (mode !== 'add' && mode !== 'replace') return
    if (!pending) return
    onImport(pending, mode)
    handleClose()
  }

  return (
    <Modal open={open} title="Importar JSON" onClose={handleClose} widthClassName="max-w-xl">
      {!pending ? (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3 rounded-control bg-surface-muted p-3">
            <p className="text-xs text-ink-muted">
              Sem tempo de montar o JSON? Copie o prompt, cole numa IA junto com o que você
              precisa fazer hoje, e cole a resposta aqui embaixo.
            </p>
            <CopyButton
              getText={() => buildAiImportPrompt(today)}
              label="Copiar prompt"
              copiedLabel="Copiado"
              className="shrink-0"
            />
          </div>
          <p className="text-xs text-ink-muted">
            Ou cole o JSON diretamente. Se uma tarefa não tiver{' '}
            <code className="rounded bg-surface px-1 py-0.5">dueDate</code>, será usada a data do
            documento.
          </p>
          <textarea
            className="h-64 w-full resize-y rounded-control border border-border bg-surface p-3 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            value={text}
            placeholder={PLACEHOLDER}
            onChange={(event) => setText(event.target.value)}
          />
          {errors.length > 0 && (
            <ul className="space-y-1 rounded-control bg-danger-soft p-3 text-xs text-danger">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={handleClose}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleValidate}>
              Importar
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Já existem tarefas para hoje. O que você quer fazer com{' '}
            {pending.tasks.length === 1
              ? 'a 1 tarefa importada'
              : `as ${pending.tasks.length} tarefas importadas`}
            ?
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancelar
            </Button>
            <Button variant="secondary" onClick={() => resolve('add')}>
              Adicionar
            </Button>
            <Button variant="primary" onClick={() => resolve('replace')}>
              Substituir
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
