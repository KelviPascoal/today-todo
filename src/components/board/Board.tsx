import { useState, type DragEvent } from 'react'
import { COLUMNS } from '../../constants/todo'
import type { TodoColumn, TodoTask } from '../../types/todo'
import { Column } from '../column/Column'

interface BoardProps {
  tasks: TodoTask[]
  today: string
  onMoveTask: (id: string, toColumn: TodoColumn, toIndex?: number) => void
  onCardClick: (task: TodoTask) => void
  onCardDelete: (taskId: string) => void
}

export function Board({ tasks, today, onMoveTask, onCardClick, onCardDelete }: BoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<TodoColumn | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  function resetDragState() {
    setDraggedTaskId(null)
    setDragOverColumn(null)
    setDropIndex(null)
  }

  function handleCardDragStart(event: DragEvent<HTMLDivElement>, taskId: string) {
    event.dataTransfer.setData('text/plain', taskId)
    event.dataTransfer.effectAllowed = 'move'
    setDraggedTaskId(taskId)
  }

  function handleDragOverIndex(column: TodoColumn, index: number) {
    setDragOverColumn(column)
    setDropIndex(index)
  }

  function handleDrop(column: TodoColumn) {
    if (draggedTaskId) {
      onMoveTask(draggedTaskId, column, dropIndex ?? undefined)
    }
    resetDragState()
  }

  return (
    <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-3">
      {COLUMNS.map(({ id, label }) => (
        <Column
          key={id}
          id={id}
          label={label}
          tasks={tasks.filter((task) => task.column === id)}
          today={today}
          draggedTaskId={draggedTaskId}
          isDropTarget={dragOverColumn === id}
          dropIndex={dropIndex}
          onCardDragStart={handleCardDragStart}
          onCardDragEnd={resetDragState}
          onCardClick={onCardClick}
          onCardDelete={onCardDelete}
          onDragOverIndex={handleDragOverIndex}
          onDragLeaveColumn={() => setDragOverColumn(null)}
          onDrop={handleDrop}
        />
      ))}
    </div>
  )
}
