import { useCallback, useEffect, useRef, useState } from 'react'
import { buildAiReply, type AiContext, type AiMode } from './ai'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode?: AiMode
  createdAt: number
}

let messageSeq = 0
const nextId = () => `msg-${++messageSeq}-${Date.now()}`

export function useAiChat(welcome: string) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: nextId(), role: 'assistant', content: welcome, createdAt: Date.now() },
  ])
  const [streaming, setStreaming] = useState(false)
  const [thinking, setThinking] = useState(false)
  const timer = useRef<number | null>(null)
  const startTimer = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (timer.current) {
      window.clearInterval(timer.current)
      timer.current = null
    }
    if (startTimer.current) {
      window.clearTimeout(startTimer.current)
      startTimer.current = null
    }
  }, [])

  const stop = useCallback(() => {
    clearTimers()
    setStreaming(false)
    setThinking(false)
  }, [clearTimers])

  const send = useCallback(
    (prompt: string, mode: AiMode, ctx: AiContext = {}) => {
      clearTimers()
      const reply = buildAiReply(mode, prompt, ctx)
      const assistantId = nextId()
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'user', content: prompt, mode, createdAt: Date.now() },
      ])
      setStreaming(false)
      setThinking(true)
      startTimer.current = window.setTimeout(() => {
        setThinking(false)
        setMessages((prev) => [
          ...prev,
          { id: assistantId, role: 'assistant', content: '', mode, createdAt: Date.now() },
        ])
        setStreaming(true)
        let cursor = 0
        timer.current = window.setInterval(() => {
          cursor += 2 + Math.floor(Math.random() * 4)
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: reply.slice(0, cursor) } : m)),
          )
          if (cursor >= reply.length) {
            if (timer.current) window.clearInterval(timer.current)
            timer.current = null
            setStreaming(false)
          }
        }, 18)
      }, 560)
    },
    [clearTimers],
  )

  const reset = useCallback((text = welcome) => {
    clearTimers()
    setStreaming(false)
    setThinking(false)
    setMessages([{ id: nextId(), role: 'assistant', content: text, createdAt: Date.now() }])
  }, [clearTimers, welcome])

  const load = useCallback((thread: { role: 'user' | 'assistant'; content: string }[], mode?: AiMode) => {
    clearTimers()
    setStreaming(false)
    setThinking(false)
    setMessages(
      thread.map((message) => ({
        id: nextId(),
        role: message.role,
        content: message.content,
        mode,
        createdAt: Date.now(),
      })),
    )
  }, [clearTimers])

  useEffect(() => {
    return () => clearTimers()
  }, [clearTimers])

  return { messages, streaming, thinking, send, stop, reset, load }
}