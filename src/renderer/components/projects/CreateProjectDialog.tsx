import { useState, useEffect } from 'react'
import { useProjectStore, ProjectTemplate } from '../../stores/project-store'

interface CreateProjectDialogProps {
  onClose: () => void
}

export default function CreateProjectDialog({ onClose }: CreateProjectDialogProps) {
  const { templates, loadTemplates, createProject, setActiveProject } = useProjectStore()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [course, setCourse] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [researchFocus, setResearchFocus] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  const handleCreate = async () => {
    if (!name.trim()) return
    setIsCreating(true)
    try {
      const project = await createProject({
        name: name.trim(),
        description: description.trim() || undefined,
        course: course.trim() || undefined,
        due_date: dueDate || undefined,
        template_name: selectedTemplate || undefined,
        research_focus: researchFocus.trim() || undefined
      })
      setActiveProject(project.id)
      onClose()
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="scholar-card w-full max-w-lg p-6 mx-4">
        <h2 className="text-xl font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light mb-4">
          New Project
        </h2>

        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Thesis Chapter 3 — Literature Review"
              className="scholar-input w-full"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the project scope..."
              className="scholar-input w-full h-20 resize-none"
            />
          </div>

          {/* Research Focus */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Research Focus / Question
            </label>
            <textarea
              value={researchFocus}
              onChange={(e) => setResearchFocus(e.target.value)}
              placeholder="e.g., How does mindfulness-based intervention affect anxiety in college students?"
              className="scholar-input w-full h-16 resize-none"
            />
          </div>

          {/* Course + Due Date row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Course
              </label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g., PSY 401"
                className="scholar-input w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="scholar-input w-full"
              />
            </div>
          </div>

          {/* Template Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Template
            </label>
            <div className="grid grid-cols-2 gap-2">
              {templates.map((tpl: ProjectTemplate) => (
                <button
                  key={tpl.id}
                  onClick={() => setSelectedTemplate(
                    selectedTemplate === tpl.name ? '' : tpl.name
                  )}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    selectedTemplate === tpl.name
                      ? 'border-scholar-gold bg-scholar-gold/10 dark:bg-scholar-gold/5'
                      : 'border-scholar-border dark:border-scholar-dark-border hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {tpl.name}
                  </p>
                  {tpl.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{tpl.description}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="scholar-btn-secondary">
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!name.trim() || isCreating}
            className="scholar-btn-primary disabled:opacity-50"
          >
            {isCreating ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}
