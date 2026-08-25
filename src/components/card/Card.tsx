import type { DragEvent } from 'react'
import { PRIORITY_LABELS, STATE_LABELS } from '../../constants/todo'
import type { TodoTask } from '../../types/todo'
import { formatDateShort } from '../../utils/date'
import { isTaskOverdue } from '../../utils/rollover'
import { Badge } from '../ui/Badge'

/** Contextual states worth calling out on the card; ready/in_progress/completed/overdue are already implied by column + the overdue badge. */
const NOTEWORTHY_STATES = new Set([
  'blocked',
  'waiting_response',
  'waiting_definition',
  'waiting_dependency',
  'paused',
])

interface CardProps {
  task: TodoTask
  today: string
  dragging: boolean
  onDragStart: (event: DragEvent<HTMLDivElement>) => void
  onDragEnd: () => void
  onClick: () => void
  onDelete: () => void
}

export function Card({ task, today, dragging, onDragStart, onDragEnd, onClick, onDelete }: CardProps) {
  const overdue = isTaskOverdue(task, today)
  const showStateBadge = NOTEWORTHY_STATES.has(task.state)

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onClick()
      }}
      className={`group cursor-grab rounded-card border border-border bg-surface p-3 shadow-card transition-shadow active:cursor-grabbing hover:shadow-card-drag ${
        dragging ? 'opacity-40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium leading-snug text-ink">{task.title}</h3>
        <button
          type="button"
          aria-label="Excluir tarefa"
          onClick={(event) => {
            event.stopPropagation()
            onDelete()
          }}
          className="shrink-0 rounded-control p-0.5 text-ink-faint opacity-0 transition-opacity hover:bg-danger-soft hover:text-danger group-hover:opacity-100"
        >
          ✕
        </button>
      </div>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{task.description}</p>
      )}

      {(task.priority || showStateBadge || overdue || task.estimatedMinutes) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {task.priority && (
            <Badge tone={task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'neutral'}>
              {PRIORITY_LABELS[task.priority]}
            </Badge>
          )}
          {showStateBadge && <Badge tone="accent">{STATE_LABELS[task.state]}</Badge>}
          {task.estimatedMinutes && <Badge>{task.estimatedMinutes} min</Badge>}
          {overdue && (
            <Badge tone="danger">
              🔴 Atrasada — venceu em {formatDateShort(task.overdueSince ?? task.dueDate)}
            </Badge>
          )}
        </div>
      )}

      {task.tags && task.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {task.tags.map((tag) => (
            <span key={tag} className="text-xs text-ink-faint">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
