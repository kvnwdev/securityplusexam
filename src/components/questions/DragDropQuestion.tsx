'use client'

import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Question, DragDropConfig } from '@/lib/types'

interface DragDropQuestionProps {
  question: Question
  answer?: Record<string, string[]>
  onAnswerChange: (answer: Record<string, string[]>) => void
  showExplanation?: boolean
  disabled?: boolean
}

interface DraggableItemProps {
  id: string
  text: string
  disabled?: boolean
}

interface DroppableZoneProps {
  id: string
  label: string
  items: string[]
  disabled?: boolean
  isCorrect?: boolean
  showCorrection?: boolean
}

function DraggableItem({ id, text, disabled }: DraggableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id,
    disabled
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`p-3 bg-white border border-gray-300 rounded-lg shadow-sm cursor-grab active:cursor-grabbing ${
        disabled ? 'cursor-not-allowed opacity-50' : 'hover:shadow-md'
      }`}
    >
      {text}
    </div>
  )
}

function DroppableZone({ id, label, items, disabled, isCorrect, showCorrection }: DroppableZoneProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition
  } = useSortable({
    id,
    disabled: true
  })

  let zoneClass = "min-h-[100px] p-4 border-2 border-dashed rounded-lg "
  
  if (showCorrection) {
    if (isCorrect) {
      zoneClass += "border-green-300 bg-green-50"
    } else {
      zoneClass += "border-red-300 bg-red-50"
    }
  } else {
    zoneClass += "border-gray-300 bg-gray-50 hover:bg-gray-100"
  }

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-gray-900">{label}</h4>
      <div ref={setNodeRef} className={zoneClass}>
        <div className="space-y-2">
          {items.map(itemId => (
            <div key={itemId} className="p-2 bg-blue-100 border border-blue-300 rounded">
              {itemId}
            </div>
          ))}
          {items.length === 0 && (
            <div className="text-gray-500 text-center py-4">
              Drop items here
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function DragDropQuestion({
  question,
  answer = {},
  onAnswerChange,
  showExplanation = false,
  disabled = false
}: DragDropQuestionProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const config = question.pbqConfig?.config as DragDropConfig
  
  if (!config) {
    return <div>Invalid drag-drop configuration</div>
  }

  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor)
  )

  const availableItems = config.items.filter(item => {
    return !Object.values(answer).some(zoneItems => zoneItems.includes(item.id))
  })

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || disabled) return

    const activeItemId = active.id as string
    const overZoneId = over.id as string

    // Find which zone the item is currently in
    let sourceZoneId: string | null = null
    for (const [zoneId, items] of Object.entries(answer)) {
      if (items.includes(activeItemId)) {
        sourceZoneId = zoneId
        break
      }
    }

    // If dropping on the same zone, do nothing
    if (sourceZoneId === overZoneId) return

    const newAnswer = { ...answer }

    // Remove from source zone
    if (sourceZoneId) {
      newAnswer[sourceZoneId] = newAnswer[sourceZoneId].filter(id => id !== activeItemId)
    }

    // Add to target zone
    if (!newAnswer[overZoneId]) {
      newAnswer[overZoneId] = []
    }
    newAnswer[overZoneId] = [...newAnswer[overZoneId], activeItemId]

    onAnswerChange(newAnswer)
  }

  const checkZoneCorrectness = (zoneId: string) => {
    const zone = config.zones.find(z => z.id === zoneId)
    const userItems = answer[zoneId] || []
    return zone?.correctItems.every(item => userItems.includes(item)) &&
           userItems.every(item => zone?.correctItems.includes(item))
  }

  return (
    <div className="space-y-6">
      <div className="prose max-w-none">
        <h3 className="text-lg font-semibold text-gray-900">
          {question.content}
        </h3>
        <p className="text-sm text-gray-600 mt-2">
          {config.instructions}
        </p>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Available Items */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Available Items</h4>
            <div className="space-y-2">
              <SortableContext
                items={availableItems.map(item => item.id)}
                strategy={verticalListSortingStrategy}
              >
                {availableItems.map(item => (
                  <DraggableItem
                    key={item.id}
                    id={item.id}
                    text={item.text}
                    disabled={disabled}
                  />
                ))}
              </SortableContext>
            </div>
          </div>

          {/* Drop Zones */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Categories</h4>
            <div className="space-y-4">
              {config.zones.map(zone => (
                <DroppableZone
                  key={zone.id}
                  id={zone.id}
                  label={zone.label}
                  items={answer[zone.id] || []}
                  disabled={disabled}
                  isCorrect={showExplanation ? checkZoneCorrectness(zone.id) : undefined}
                  showCorrection={showExplanation}
                />
              ))}
            </div>
          </div>
        </div>

        <DragOverlay>
          {activeId ? (
            <div className="p-3 bg-white border border-gray-300 rounded-lg shadow-lg">
              {config.items.find(item => item.id === activeId)?.text}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {showExplanation && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">Explanation:</h4>
          <p className="text-blue-800">{question.explanation}</p>
          
          <div className="mt-4 space-y-2">
            <h5 className="font-medium text-blue-900">Correct Groupings:</h5>
            {config.zones.map(zone => (
              <div key={zone.id} className="text-sm text-blue-800">
                <strong>{zone.label}:</strong> {zone.correctItems.join(', ')}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}