import { useState } from 'react'
import { Board } from './components/board/Board'
import { JsonImport } from './components/json-import/JsonImport'
import { TaskForm } from './components/task-form/TaskForm'
import { Button } from './components/ui/Button'
import { useTodayTodo } from './hooks/useTodayTodo'
import type { TaskFormValues, TodoTask } from './types/todo'
import { formatDateLong } from './utils/date'

const EMPTY_FORM_VALUES: TaskFormValues = {
  title: '',
  description: '',
  priority: 'medium',
  state: 'ready',
  tags: '',
  estimatedMinutes: '',
}

/** "overdue" isn't a state the user picks by hand — it's derived from column + due date — so the form shows the task as "ready" and the badge keeps carrying the overdue signal. */
function taskToFormValues(task: TodoTask): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? '',
    priority: task.priority ?? 'medium',
    state: task.state === 'overdue' ? 'ready' : task.state,
    tags: (task.tags ?? []).join(', '),
    estimatedMinutes: task.estimatedMinutes ? String(task.estimatedMinutes) : '',
  }
}

function App() {
  const { todo, importTasks, addTask, updateTask, deleteTask, moveTask } = useTodayTodo()
  const [importOpen, setImportOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editingTask, setEditingTask] = useState<TodoTask | null>(null)

  const isEmpty = todo.tasks.length === 0

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 px-4 py-6 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Today Todo</h1>
          <p className="text-sm text-ink-muted">{formatDateLong(todo.date)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            Importar JSON
          </Button>
          <Button variant="primary" onClick={() => setCreating(true)}>
            + Adicionar tarefa
          </Button>
        </div>
      </header>

      {isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
          <p className="text-base font-medium text-ink">Seu dia está vazio.</p>
          <p className="text-sm text-ink-muted">Cole seu JSON para começar.</p>
          <Button variant="primary" className="mt-3" onClick={() => setImportOpen(true)}>
            Importar JSON
          </Button>
        </div>
      ) : (
        <Board
          tasks={todo.tasks}
          today={todo.date}
          onMoveTask={moveTask}
          onCardClick={setEditingTask}
          onCardDelete={deleteTask}
        />
      )}

      <JsonImport
        open={importOpen}
        today={todo.date}
        hasExistingTasks={todo.tasks.length > 0}
        onClose={() => setImportOpen(false)}
        onImport={importTasks}
      />

      <TaskForm
        key="create"
        open={creating}
        title="Adicionar tarefa"
        initialValues={EMPTY_FORM_VALUES}
        onClose={() => setCreating(false)}
        onSubmit={(values) => {
          addTask(values)
          setCreating(false)
        }}
      />

      <TaskForm
        key={editingTask?.id ?? 'edit'}
        open={editingTask !== null}
        title="Editar tarefa"
        initialValues={editingTask ? taskToFormValues(editingTask) : EMPTY_FORM_VALUES}
        onClose={() => setEditingTask(null)}
        onSubmit={(values) => {
          if (editingTask) updateTask(editingTask.id, values)
          setEditingTask(null)
        }}
      />
    </div>
  )
}

export default App
