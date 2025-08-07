'use client'

import { useState, useCallback } from 'react'
import ReactFlow, {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  Connection,
  ConnectionMode,
  useNodesState,
  useEdgesState
} from 'reactflow'
import 'reactflow/dist/style.css'
import type { Question, NetworkConfig } from '@/lib/types'

interface NetworkDiagramQuestionProps {
  question: Question
  answer?: { nodes: Node[]; edges: Edge[] }
  onAnswerChange: (diagram: { nodes: Node[]; edges: Edge[] }) => void
  showExplanation?: boolean
  disabled?: boolean
}

const nodeTypes = {
  device: ({ data }: { data: any }) => (
    <div className="px-4 py-2 bg-blue-100 border-2 border-blue-300 rounded-lg">
      <div className="font-semibold text-blue-900">{data.label}</div>
      {data.type && (
        <div className="text-xs text-blue-700">{data.type}</div>
      )}
    </div>
  ),
  network: ({ data }: { data: any }) => (
    <div className="px-4 py-2 bg-green-100 border-2 border-green-300 rounded-lg">
      <div className="font-semibold text-green-900">{data.label}</div>
      {data.subnet && (
        <div className="text-xs text-green-700">{data.subnet}</div>
      )}
    </div>
  ),
  cloud: ({ data }: { data: any }) => (
    <div className="px-4 py-2 bg-purple-100 border-2 border-purple-300 rounded-full">
      <div className="font-semibold text-purple-900">{data.label}</div>
    </div>
  )
}

const edgeTypes = {
  ethernet: {
    style: { stroke: '#1f2937', strokeWidth: 2 },
    markerEnd: { type: 'arrowclosed', color: '#1f2937' }
  },
  wifi: {
    style: { stroke: '#3b82f6', strokeWidth: 2, strokeDasharray: '5,5' },
    markerEnd: { type: 'arrowclosed', color: '#3b82f6' }
  },
  vpn: {
    style: { stroke: '#10b981', strokeWidth: 3 },
    markerEnd: { type: 'arrowclosed', color: '#10b981' }
  },
  firewall: {
    style: { stroke: '#ef4444', strokeWidth: 2 },
    markerEnd: { type: 'arrowclosed', color: '#ef4444' }
  }
}

export default function NetworkDiagramQuestion({
  question,
  answer,
  onAnswerChange,
  showExplanation = false,
  disabled = false
}: NetworkDiagramQuestionProps) {
  const config = question.pbqConfig?.config as NetworkConfig
  
  if (!config) {
    return <div>Invalid network diagram configuration</div>
  }

  const initialNodes = answer?.nodes || config.nodes.map(node => ({
    id: node.id,
    type: node.type,
    position: node.position,
    data: { label: node.label, ...node.properties }
  }))

  const initialEdges = answer?.edges || config.connections.map(conn => ({
    id: conn.id,
    source: conn.source,
    target: conn.target,
    type: 'smoothstep',
    style: edgeTypes[conn.type as keyof typeof edgeTypes]?.style || edgeTypes.ethernet.style,
    markerEnd: edgeTypes[conn.type as keyof typeof edgeTypes]?.markerEnd || edgeTypes.ethernet.markerEnd,
    data: { type: conn.type, ...conn.properties }
  }))

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [connectionType, setConnectionType] = useState<string>('ethernet')

  const onConnect = useCallback(
    (params: Connection) => {
      if (disabled) return
      
      const newEdge = {
        ...params,
        id: `${params.source}-${params.target}-${Date.now()}`,
        type: 'smoothstep',
        style: edgeTypes[connectionType as keyof typeof edgeTypes]?.style || edgeTypes.ethernet.style,
        markerEnd: edgeTypes[connectionType as keyof typeof edgeTypes]?.markerEnd || edgeTypes.ethernet.markerEnd,
        data: { type: connectionType }
      }
      
      const updatedEdges = addEdge(newEdge, edges)
      setEdges(updatedEdges)
      onAnswerChange({ nodes, edges: updatedEdges })
    },
    [edges, nodes, connectionType, disabled, onAnswerChange]
  )

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (disabled) return
      
      const updatedNodes = applyNodeChanges(changes, nodes)
      setNodes(updatedNodes)
      onAnswerChange({ nodes: updatedNodes, edges })
    },
    [nodes, edges, disabled, onAnswerChange]
  )

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      if (disabled) return
      
      const updatedEdges = applyEdgeChanges(changes, edges)
      setEdges(updatedEdges)
      onAnswerChange({ nodes, edges: updatedEdges })
    },
    [nodes, edges, disabled, onAnswerChange]
  )

  const resetDiagram = () => {
    const resetNodes = config.nodes.map(node => ({
      id: node.id,
      type: node.type,
      position: node.position,
      data: { label: node.label, ...node.properties }
    }))
    const resetEdges = config.connections.map(conn => ({
      id: conn.id,
      source: conn.source,
      target: conn.target,
      type: 'smoothstep',
      style: edgeTypes[conn.type as keyof typeof edgeTypes]?.style || edgeTypes.ethernet.style,
      markerEnd: edgeTypes[conn.type as keyof typeof edgeTypes]?.markerEnd || edgeTypes.ethernet.markerEnd,
      data: { type: conn.type, ...conn.properties }
    }))
    
    setNodes(resetNodes)
    setEdges(resetEdges)
    onAnswerChange({ nodes: resetNodes, edges: resetEdges })
  }

  return (
    <div className="space-y-4">
      <div className="prose max-w-none">
        <h3 className="text-lg font-semibold text-gray-900">
          {question.content}
        </h3>
        <p className="text-sm text-gray-600 mt-2">
          {config.instructions}
        </p>
      </div>

      {!disabled && (
        <div className="flex flex-wrap gap-4 items-center p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Connection Type:</label>
            <select
              value={connectionType}
              onChange={(e) => setConnectionType(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded text-sm"
            >
              <option value="ethernet">Ethernet</option>
              <option value="wifi">WiFi</option>
              <option value="vpn">VPN</option>
              <option value="firewall">Firewall</option>
            </select>
          </div>
          
          <button
            onClick={resetDiagram}
            className="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Reset Diagram
          </button>
        </div>
      )}

      <div className="h-96 border border-gray-300 rounded-lg bg-white">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          connectionMode={ConnectionMode.Loose}
          fitView
          attributionPosition="bottom-left"
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="text-center">
          <div className="w-8 h-4 bg-gray-800 mx-auto mb-1"></div>
          <span className="text-xs text-gray-600">Ethernet</span>
        </div>
        <div className="text-center">
          <div className="w-8 h-4 border-t-2 border-dashed border-blue-500 mx-auto mb-1"></div>
          <span className="text-xs text-gray-600">WiFi</span>
        </div>
        <div className="text-center">
          <div className="w-8 h-4 border-t-4 border-green-500 mx-auto mb-1"></div>
          <span className="text-xs text-gray-600">VPN</span>
        </div>
        <div className="text-center">
          <div className="w-8 h-4 border-t-2 border-red-500 mx-auto mb-1"></div>
          <span className="text-xs text-gray-600">Firewall</span>
        </div>
      </div>

      {showExplanation && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">Explanation:</h4>
          <p className="text-blue-800">{question.explanation}</p>
          
          <div className="mt-4">
            <h5 className="font-medium text-blue-900 mb-2">Expected Connections:</h5>
            <div className="space-y-1 text-sm text-blue-800">
              {config.connections.map(conn => {
                const sourceNode = config.nodes.find(n => n.id === conn.source)
                const targetNode = config.nodes.find(n => n.id === conn.target)
                return (
                  <div key={conn.id}>
                    {sourceNode?.label} → {targetNode?.label} ({conn.type})
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}