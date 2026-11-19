'use client';
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai"
import { useEffect, useState } from "react"

export default function useChatbot(){
    const [input, setInput] = useState<string>('')

  const { messages, setMessages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  })

  useEffect(() => {
    const abortController = new AbortController()
    const fetchMessages = async () => {
      const res = await fetch('/api/chat',
        { signal: abortController.signal }
      )
      if(!res.ok){
        throw new Error('Failed to fetch messages')
      }
      const data = await res.json()
      setMessages([...data])
    }
   void fetchMessages()
   return ()=> abortController.abort()
  }, [setMessages])

  const handleSubmit = async () => {
    if (!input.trim()) return;

    sendMessage({ text: input })
    setInput('')
  }
  return {
    input,
    setInput,
    messages,
    handleSubmit,
    status
  }
}