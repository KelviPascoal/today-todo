import { useState, type FormEvent } from 'react'
import {
  EDITABLE_STATES,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  PRIORITY_LABELS,
  STATE_LABELS,
  VALID_PRIORITIES,
} from '../../constants/todo'
import type { TaskFormValues } from '../../types/todo'
import { Button } from '../ui/Button'
import { inputClassName, labelClassName } from '../ui/formControls'
import { Modal } from '../ui/Modal'

interface TaskFormProps {
  open: boolean
  title: string
  initialValues: TaskFormValues
  onClose: () => void
  onSubmit: (values: TaskFormValues) => void
}

export function TaskForm({ open, title, initialValues, onClose, onSubmit }: TaskFormProps) {
  const [values, setValues] = useState<TaskFormValues>(initialValues)

  function update<K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (values.title.trim() === '') return
    onSubmit(values)
  }

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClassName} htmlFor="task-title">
            Título
          </label>
          <input
            id="task-title"
            className={inputClassName}
            value={values.title}
            maxLength={MAX_TITLE_LENGTH}
            required
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </div>

        <div>
          <label className={labelClassName} htmlFor="task-description">
            Descrição
          </label>
          <textarea
            id="task-description"
            className={`${inputClassName} min-h-16 resize-y`}
            value={values.description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(event) => update('description', event.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClassName} htmlFor="task-priority">
              Prioridade
            </label>
            <select
              id="task-priority"
              className={inputClassName}
              value={values.priority}
              onChange={(event) => update('priority', event.target.value as TaskFormValues['priority'])}
            >
              {VALID_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClassName} htmlFor="task-state">
              Estado
            </label>
            <select
              id="task-state"
              className={inputClassName}
              value={values.state}
              onChange={(event) => update('state', event.target.value as TaskFormValues['state'])}
            >
              {EDITABLE_STATES.map((state) => (
                <option key={state} value={state}>
                  {STATE_LABELS[state]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClassName} htmlFor="task-tags">
              Tags
            </label>
            <input
              id="task-tags"
              className={inputClassName}
              value={values.tags}
              placeholder="frontend, refactor"
              onChange={(event) => update('tags', event.target.value)}
            />
          </div>

          <div>
            <label className={labelClassName} htmlFor="task-estimated">
              Estimativa (min)
            </label>
            <input
              id="task-estimated"
              type="number"
              min={1}
              step={1}
              className={inputClassName}
              value={values.estimatedMinutes}
              onChange={(event) => update('estimatedMinutes', event.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
