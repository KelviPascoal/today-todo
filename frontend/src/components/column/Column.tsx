import type { DragEvent } from 'react'
import type { TodoColumn, TodoTask } from '../../types/todo'
import { Card } from '../card/Card'

interface ColumnProps {
  id: TodoColumn
  label: string
  tasks: TodoTask[]
  today: string
  draggedTaskId: string | null
  isDropTarget: boolean
  dropIndex: number | null
  onCardDragStart: (event: DragEvent<HTMLDivElement>, taskId: string) => void
  onCardDragEnd: () => void
  onCardClick: (task: TodoTask) => void
  onCardDelete: (taskId: string) => void
  onDragOverIndex: (column: TodoColumn, index: number) => void
  onDragLeaveColumn: () => void
  onDrop: (column: TodoColumn) => void
}

export function Column({
  id,
  label,
  tasks,
  today,
  draggedTaskId,
  isDropTarget,
  dropIndex,
  onCardDragStart,
  onCardDragEnd,
  onCardClick,
  onCardDelete,
  onDragOverIndex,
  onDragLeaveColumn,
  onDrop,
}: ColumnProps) {
  function handleCardDragOver(event: DragEvent<HTMLDivElement>, index: number) {
    event.preventDefault()
    const bounds = event.currentTarget.getBoundingClientRect()
    const isBelowMiddle = event.clientY - bounds.top > bounds.height / 2
    onDragOverIndex(id, isBelowMiddle ? index + 1 : index)
  }

  return (
    <section
      className="flex min-h-0 flex-1 flex-col rounded-card bg-surface-muted"
      onDragOver={(event) => {
        event.preventDefault()
        if (tasks.length === 0) onDragOverIndex(id, 0)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) onDragLeaveColumn()
      }}
      onDrop={(event) => {
        event.preventDefault()
        onDrop(id)
      }}
    >
      <header className="flex items-center justify-between px-3 pb-2 pt-3">
        <h2 className="text-sm font-semibold text-ink">{label}</h2>
        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-ink-faint">
          {tasks.length}
        </span>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {tasks.length === 0 && (
          <div
            className={`rounded-control border border-dashed px-3 py-6 text-center text-xs text-ink-faint ${
              isDropTarget && dropIndex === 0 ? 'border-accent bg-accent-soft' : 'border-border'
            }`}
          >
            Sem tarefas
          </div>
        )}

        {tasks.map((task, index) => (
          <div key={task.id}>
            {isDropTarget && dropIndex === index && (
              <div className="mb-2 h-0.5 rounded-full bg-accent" />
            )}
            <div onDragOver={(event) => handleCardDragOver(event, index)}>
              <Card
                task={task}
                today={today}
                dragging={draggedTaskId === task.id}
                onDragStart={(event) => onCardDragStart(event, task.id)}
                onDragEnd={onCardDragEnd}
                onClick={() => onCardClick(task)}
                onDelete={() => onCardDelete(task.id)}
              />
            </div>
          </div>
        ))}

        {isDropTarget && dropIndex === tasks.length && tasks.length > 0 && (
          <div className="h-0.5 rounded-full bg-accent" />
        )}
      </div>
    </section>
  )
}
