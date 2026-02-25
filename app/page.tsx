'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { useRAGKnowledgeBase } from '@/lib/ragKnowledgeBase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  HiOutlineChartBarSquare,
  HiOutlineChatBubbleLeftRight,
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineBookOpen,
  HiOutlineMagnifyingGlass,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineSignal,
  HiOutlinePaperAirplane,
  HiOutlineMicrophone,
  HiOutlinePhoneXMark,
  HiOutlineDocumentArrowUp,
  HiOutlineTrash,
  HiOutlineUser,
  HiOutlineBolt,
  HiOutlineArrowPath,
  HiOutlinePaperClip,
  HiOutlineChevronRight,
  HiOutlineEllipsisVertical,
} from 'react-icons/hi2'
import { FiMic, FiMicOff } from 'react-icons/fi'

// ============================================================================
// Constants
// ============================================================================

const CHAT_AGENT_ID = '699e8959c9b34476ada166e5'
const VOICE_AGENT_ID = '699e89716cb37942e55165a5'
const EMAIL_AGENT_ID = '699e8982d63547f9b7249196'
const RAG_ID = '699e8942e9e49857cb7b431e'

const GLASS = 'backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-2xl shadow-sm hover:shadow-md transition-shadow'

// ============================================================================
// Types
// ============================================================================

interface ChatResponse {
  reply?: string
  confidence?: string
  suggested_actions?: string
  category?: string
}

interface EmailResponse {
  subject?: string
  draft_reply?: string
  category?: string
  priority?: string
  summary?: string
}

interface ChatMessage {
  id: string
  sender: 'user' | 'agent'
  text: string
  time: string
  confidence?: string
  category?: string
  suggestedActions?: string
}

interface ChatConversation {
  id: string
  customer: string
  initials: string
  preview: string
  time: string
  priority: 'high' | 'medium' | 'low'
  status: 'open' | 'pending' | 'resolved'
  unread: number
  waitTime?: string
  gradient: string
}

interface CallLogEntry {
  id: string
  customer: string
  initials: string
  duration: string
  status: 'completed' | 'missed' | 'in-progress'
  summary: string
  time: string
  gradient: string
}

interface EmailTicket {
  id: string
  sender: string
  senderEmail: string
  initial: string
  subject: string
  preview: string
  time: string
  priority: 'high' | 'medium' | 'low'
  status: 'open' | 'pending' | 'resolved'
  gradient: string
}

interface VoiceTranscriptEntry {
  speaker: 'customer' | 'agent'
  text: string
}

// ============================================================================
// Mock Data
// ============================================================================

const AVATAR_GRADIENTS = [
  'from-blue-400 to-indigo-500',
  'from-rose-400 to-pink-500',
  'from-emerald-400 to-teal-500',
  'from-amber-400 to-orange-500',
  'from-violet-400 to-purple-500',
  'from-cyan-400 to-sky-500',
  'from-fuchsia-400 to-pink-500',
]

const MOCK_CHAT_QUEUE: ChatConversation[] = [
  { id: 'c1', customer: 'Sarah Chen', initials: 'SC', preview: 'I need help with my billing statement...', time: '2m ago', priority: 'high', status: 'open', unread: 3, waitTime: '2m', gradient: AVATAR_GRADIENTS[0] },
  { id: 'c2', customer: 'Marcus Johnson', initials: 'MJ', preview: 'How do I reset my password?', time: '5m ago', priority: 'medium', status: 'open', unread: 1, waitTime: '5m', gradient: AVATAR_GRADIENTS[1] },
  { id: 'c3', customer: 'Emily Davis', initials: 'ED', preview: 'The product page is not loading correctly', time: '8m ago', priority: 'high', status: 'pending', unread: 0, waitTime: '8m', gradient: AVATAR_GRADIENTS[2] },
  { id: 'c4', customer: 'Alex Rivera', initials: 'AR', preview: 'I would like to upgrade my plan', time: '12m ago', priority: 'low', status: 'open', unread: 2, waitTime: '12m', gradient: AVATAR_GRADIENTS[3] },
  { id: 'c5', customer: 'Priya Sharma', initials: 'PS', preview: 'Refund request for order #45231', time: '15m ago', priority: 'high', status: 'pending', unread: 0, waitTime: '15m', gradient: AVATAR_GRADIENTS[4] },
  { id: 'c6', customer: 'James Wilson', initials: 'JW', preview: 'Can I get a demo of the enterprise features?', time: '22m ago', priority: 'medium', status: 'resolved', unread: 0, waitTime: '22m', gradient: AVATAR_GRADIENTS[5] },
  { id: 'c7', customer: 'Lisa Park', initials: 'LP', preview: 'Integration with Slack is not working', time: '30m ago', priority: 'medium', status: 'open', unread: 1, waitTime: '30m', gradient: AVATAR_GRADIENTS[6] },
]

const MOCK_CALL_LOG: CallLogEntry[] = [
  { id: 'v1', customer: 'Daniel Thompson', initials: 'DT', duration: '4:32', status: 'completed', summary: 'Billing inquiry - resolved payment issue', time: '10:15 AM', gradient: AVATAR_GRADIENTS[0] },
  { id: 'v2', customer: 'Rachel Kim', initials: 'RK', duration: '7:18', status: 'completed', summary: 'Technical support - guided through setup', time: '9:48 AM', gradient: AVATAR_GRADIENTS[1] },
  { id: 'v3', customer: 'Michael Brown', initials: 'MB', duration: '-', status: 'missed', summary: 'Missed call - callback scheduled', time: '9:30 AM', gradient: AVATAR_GRADIENTS[2] },
  { id: 'v4', customer: 'Sophie Turner', initials: 'ST', duration: '3:05', status: 'completed', summary: 'Account upgrade request processed', time: '9:12 AM', gradient: AVATAR_GRADIENTS[3] },
  { id: 'v5', customer: 'David Lee', initials: 'DL', duration: '12:45', status: 'completed', summary: 'Complex integration issue - escalated to engineering', time: '8:45 AM', gradient: AVATAR_GRADIENTS[4] },
  { id: 'v6', customer: 'Anna Martinez', initials: 'AM', duration: '-', status: 'missed', summary: 'Missed call - left voicemail', time: '8:20 AM', gradient: AVATAR_GRADIENTS[5] },
]

const MOCK_EMAILS: EmailTicket[] = [
  { id: 'e1', sender: 'Robert Garcia', senderEmail: 'robert.garcia@company.com', initial: 'RG', subject: 'Unable to access my dashboard', preview: 'Hi, I have been trying to log into my dashboard since yesterday but keep getting a 403 error...', time: '9:30 AM', priority: 'high', status: 'open', gradient: AVATAR_GRADIENTS[0] },
  { id: 'e2', sender: 'Jennifer Lopez', senderEmail: 'jennifer.l@business.org', initial: 'JL', subject: 'Feature request: bulk export', preview: 'Our team needs the ability to export all records in CSV format. Could you add this feature...', time: '8:45 AM', priority: 'medium', status: 'open', gradient: AVATAR_GRADIENTS[1] },
  { id: 'e3', sender: 'Thomas Anderson', senderEmail: 'tanderson@matrix.io', initial: 'TA', subject: 'API rate limiting questions', preview: 'We are integrating your API and want to understand the rate limits for our enterprise plan...', time: '8:15 AM', priority: 'low', status: 'pending', gradient: AVATAR_GRADIENTS[2] },
  { id: 'e4', sender: 'Maria Santos', senderEmail: 'maria.s@startup.co', initial: 'MS', subject: 'Urgent: Data not syncing', preview: 'Our production data has stopped syncing with the backup service since last night. This is critical...', time: '7:50 AM', priority: 'high', status: 'open', gradient: AVATAR_GRADIENTS[3] },
  { id: 'e5', sender: 'Kevin O\'Brien', senderEmail: 'kobrien@tech.net', initial: 'KO', subject: 'Subscription renewal inquiry', preview: 'Our annual subscription is coming up for renewal next month and I wanted to discuss pricing...', time: '7:30 AM', priority: 'medium', status: 'resolved', gradient: AVATAR_GRADIENTS[4] },
  { id: 'e6', sender: 'Linda Wu', senderEmail: 'lwu@enterprise.com', initial: 'LW', subject: 'Training session scheduling', preview: 'We would like to schedule onboarding training for our new team members joining next week...', time: 'Yesterday', priority: 'low', status: 'pending', gradient: AVATAR_GRADIENTS[5] },
]

const MOCK_DASHBOARD_TICKETS = {
  chat: [
    { customer: 'Sarah Chen', issue: 'Billing statement query', status: 'open' as const, time: '2m ago' },
    { customer: 'Marcus Johnson', issue: 'Password reset', status: 'open' as const, time: '5m ago' },
    { customer: 'Emily Davis', issue: 'Page loading error', status: 'pending' as const, time: '8m ago' },
    { customer: 'Alex Rivera', issue: 'Plan upgrade request', status: 'open' as const, time: '12m ago' },
    { customer: 'Priya Sharma', issue: 'Refund request', status: 'pending' as const, time: '15m ago' },
  ],
  voice: [
    { customer: 'Daniel Thompson', issue: 'Payment issue', status: 'resolved' as const, time: '10:15 AM' },
    { customer: 'Rachel Kim', issue: 'Setup guidance', status: 'resolved' as const, time: '9:48 AM' },
    { customer: 'Michael Brown', issue: 'Callback needed', status: 'open' as const, time: '9:30 AM' },
    { customer: 'Sophie Turner', issue: 'Account upgrade', status: 'resolved' as const, time: '9:12 AM' },
    { customer: 'David Lee', issue: 'Integration issue', status: 'pending' as const, time: '8:45 AM' },
  ],
  email: [
    { customer: 'Robert Garcia', issue: 'Dashboard access error', status: 'open' as const, time: '9:30 AM' },
    { customer: 'Jennifer Lopez', issue: 'Feature request', status: 'open' as const, time: '8:45 AM' },
    { customer: 'Thomas Anderson', issue: 'API questions', status: 'pending' as const, time: '8:15 AM' },
    { customer: 'Maria Santos', issue: 'Data sync failure', status: 'open' as const, time: '7:50 AM' },
    { customer: 'Kevin O\'Brien', issue: 'Subscription renewal', status: 'resolved' as const, time: '7:30 AM' },
  ],
}

// ============================================================================
// Helpers
// ============================================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-[15px] leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-[15px] leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-[15px] leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function getTimeString(): string {
  const now = new Date()
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case 'high': return 'bg-red-50 text-red-600 border border-red-200'
    case 'medium': return 'bg-amber-50 text-amber-600 border border-amber-200'
    case 'low': return 'bg-slate-50 text-slate-500 border border-slate-200'
    default: return 'bg-slate-50 text-slate-500 border border-slate-200'
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'open': return 'bg-blue-50 text-blue-600 border border-blue-200'
    case 'pending': return 'bg-amber-50 text-amber-600 border border-amber-200'
    case 'resolved': return 'bg-emerald-50 text-emerald-600 border border-emerald-200'
    case 'completed': return 'bg-emerald-50 text-emerald-600 border border-emerald-200'
    case 'missed': return 'bg-red-50 text-red-600 border border-red-200'
    case 'in-progress': return 'bg-blue-50 text-blue-600 border border-blue-200'
    case 'processing': return 'bg-amber-50 text-amber-600 border border-amber-200'
    case 'active': return 'bg-emerald-50 text-emerald-600 border border-emerald-200'
    case 'failed': return 'bg-red-50 text-red-600 border border-red-200'
    default: return 'bg-slate-50 text-slate-500 border border-slate-200'
  }
}

// ============================================================================
// Avatar Component
// ============================================================================

function CustomerAvatar({ initials, gradient, size = 'md' }: { initials: string; gradient: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-[10px]' : size === 'lg' ? 'w-14 h-14 text-lg' : 'w-10 h-10 text-xs'
  return (
    <div className={`${sizeClasses} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-semibold shrink-0 shadow-sm`}>
      {initials}
    </div>
  )
}

// ============================================================================
// Typing Indicator
// ============================================================================

function TypingIndicator() {
  return (
    <div className="flex justify-start animate-fadeInUp">
      <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// ErrorBoundary
// ============================================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// Dashboard View
// ============================================================================

function DashboardView({ onNavigate, showSample }: { onNavigate: (view: string) => void; showSample: boolean }) {
  const stats = showSample ? [
    { label: 'Open Tickets', value: '24', icon: HiOutlineBolt, change: '+3 today', color: 'text-blue-600' },
    { label: 'Avg Response', value: '1.8m', icon: HiOutlineClock, change: '-12% this week', color: 'text-emerald-600' },
    { label: 'Resolution Rate', value: '94.2%', icon: HiOutlineCheckCircle, change: '+2.1% this month', color: 'text-emerald-600' },
    { label: 'Active Channels', value: '3/3', icon: HiOutlineSignal, change: 'All online', color: 'text-emerald-600' },
  ] : [
    { label: 'Open Tickets', value: '0', icon: HiOutlineBolt, change: 'No data yet', color: 'text-muted-foreground' },
    { label: 'Avg Response', value: '--', icon: HiOutlineClock, change: 'No data yet', color: 'text-muted-foreground' },
    { label: 'Resolution Rate', value: '--', icon: HiOutlineCheckCircle, change: 'No data yet', color: 'text-muted-foreground' },
    { label: 'Active Channels', value: '3/3', icon: HiOutlineSignal, change: 'All online', color: 'text-emerald-600' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Overview of all support channels and performance metrics</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <div key={idx} className={`${GLASS} p-5`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.06em]">{stat.label}</span>
                <div className="w-9 h-9 rounded-xl bg-primary/5 flex items-center justify-center">
                  <Icon className="h-[18px] w-[18px] text-muted-foreground" />
                </div>
              </div>
              <div className="text-3xl font-semibold text-foreground tracking-tight">{stat.value}</div>
              <p className={`text-[11px] mt-1.5 font-medium ${stat.color}`}>{stat.change}</p>
            </div>
          )
        })}
      </div>

      {/* Channel Performance + Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${GLASS} p-6`}>
          <h3 className="text-[15px] font-semibold mb-1 text-foreground">Channel Performance</h3>
          <p className="text-[11px] text-muted-foreground mb-5 tracking-wide">Response times across channels</p>
          {showSample ? (
            <div className="space-y-5">
              {[
                { label: 'Live Chat', value: 78, time: '1.2m avg', color: 'text-blue-600' },
                { label: 'Voice', value: 92, time: '0.5m avg', color: 'text-emerald-600' },
                { label: 'Email', value: 65, time: '4.5m avg', color: 'text-amber-600' },
              ].map((ch, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-foreground">{ch.label}</span>
                    <span className={`text-[11px] font-medium ${ch.color}`}>{ch.time}</span>
                  </div>
                  <Progress value={ch.value} className="h-2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">Enable sample data to see channel metrics</div>
          )}
        </div>

        <div className={`${GLASS} p-6`}>
          <h3 className="text-[15px] font-semibold mb-1 text-foreground">Quick Navigation</h3>
          <p className="text-[11px] text-muted-foreground mb-5 tracking-wide">Jump to any support channel</p>
          <div className="space-y-2">
            {[
              { label: 'Live Chat', desc: showSample ? '7 active conversations' : 'No active conversations', icon: HiOutlineChatBubbleLeftRight, view: 'chat' },
              { label: 'Voice Support', desc: showSample ? '1 ongoing call' : 'No active calls', icon: HiOutlinePhone, view: 'voice' },
              { label: 'Email Tickets', desc: showSample ? '6 pending emails' : 'No pending emails', icon: HiOutlineEnvelope, view: 'email' },
              { label: 'Knowledge Base', desc: 'Manage support documents', icon: HiOutlineBookOpen, view: 'kb' },
            ].map((nav) => {
              const Icon = nav.icon
              return (
                <button key={nav.view} onClick={() => onNavigate(nav.view)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-accent/60 transition-all duration-200 text-left group">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center group-hover:bg-primary/10 transition-colors duration-200">
                    <Icon className="h-[18px] w-[18px] text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{nav.label}</p>
                    <p className="text-[11px] text-muted-foreground">{nav.desc}</p>
                  </div>
                  <HiOutlineChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all duration-200" />
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Recent Tickets Grid */}
      {showSample && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            { title: 'Chat Tickets', icon: HiOutlineChatBubbleLeftRight, tickets: MOCK_DASHBOARD_TICKETS.chat, view: 'chat' },
            { title: 'Voice Tickets', icon: HiOutlinePhone, tickets: MOCK_DASHBOARD_TICKETS.voice, view: 'voice' },
            { title: 'Email Tickets', icon: HiOutlineEnvelope, tickets: MOCK_DASHBOARD_TICKETS.email, view: 'email' },
          ].map((col) => {
            const Icon = col.icon
            return (
              <div key={col.title} className={`${GLASS} p-5`}>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
                </div>
                <div className="space-y-1.5">
                  {Array.isArray(col.tickets) && col.tickets.map((t, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-accent/40 transition-colors duration-200">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{t.customer}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{t.issue}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-3 shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getStatusColor(t.status)}`}>{t.status}</span>
                        <span className="text-[10px] text-muted-foreground">{t.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="ghost" size="sm" className="w-full mt-3 text-[11px] text-muted-foreground hover:text-foreground" onClick={() => onNavigate(col.view)}>
                  View all <HiOutlineChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Chat View
// ============================================================================

function ChatView({ showSample, setActiveAgentId }: { showSample: boolean; setActiveAgentId: (id: string | null) => void }) {
  const [selectedChat, setSelectedChat] = useState<string | null>(showSample ? 'c1' : null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || loading) return
    const userMsg: ChatMessage = {
      id: generateId(),
      sender: 'user',
      text: inputValue.trim(),
      time: getTimeString(),
    }
    setMessages(prev => [...prev, userMsg])
    const msgText = inputValue.trim()
    setInputValue('')
    setLoading(true)
    setActiveAgentId(CHAT_AGENT_ID)

    try {
      const result = await callAIAgent(msgText, CHAT_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result as ChatResponse | undefined
        let replyText = ''
        let confidence = ''
        let category = ''
        let suggestedActions = ''

        if (data && typeof data === 'object') {
          replyText = data?.reply ?? ''
          confidence = data?.confidence ?? ''
          category = data?.category ?? ''
          suggestedActions = data?.suggested_actions ?? ''
        }
        if (!replyText) {
          replyText = extractText(result.response) || 'I received your message but could not generate a specific response.'
        }

        const agentMsg: ChatMessage = {
          id: generateId(),
          sender: 'agent',
          text: replyText,
          time: getTimeString(),
          confidence,
          category,
          suggestedActions,
        }
        setMessages(prev => [...prev, agentMsg])
      } else {
        const errorMsg: ChatMessage = {
          id: generateId(),
          sender: 'agent',
          text: result?.error || 'Sorry, I encountered an error. Please try again.',
          time: getTimeString(),
        }
        setMessages(prev => [...prev, errorMsg])
      }
    } catch {
      const errorMsg: ChatMessage = {
        id: generateId(),
        sender: 'agent',
        text: 'Connection error. Please try again.',
        time: getTimeString(),
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [inputValue, loading, setActiveAgentId])

  const displayQueue = showSample ? MOCK_CHAT_QUEUE : []
  const selectedConversation = displayQueue.find(c => c.id === selectedChat)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Live Chat</h2>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Real-time text conversations powered by AI</p>
      </div>

      <div className="flex gap-5 h-[calc(100vh-13rem)]">
        {/* Chat Queue Panel */}
        <div className={`w-[320px] shrink-0 ${GLASS} flex flex-col overflow-hidden`}>
          <div className="p-4 border-b border-white/[0.12]">
            <h3 className="text-sm font-semibold text-foreground mb-3">Chat Queue</h3>
            <div className="relative">
              <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search conversations..." className="pl-9 h-9 text-sm bg-white/50 border-white/20 rounded-xl" />
            </div>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-0.5">
              {displayQueue.length === 0 && (
                <div className="text-center py-12 text-sm text-muted-foreground">
                  <HiOutlineChatBubbleLeftRight className="h-10 w-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No active conversations</p>
                  <p className="text-[11px] mt-1">Start typing below to begin</p>
                </div>
              )}
              {displayQueue.map(conv => (
                <button key={conv.id} onClick={() => setSelectedChat(conv.id)} className={`w-full text-left p-3 rounded-xl transition-all duration-200 ${selectedChat === conv.id ? 'bg-primary text-primary-foreground shadow-sm' : 'hover:bg-accent/60'}`}>
                  <div className="flex items-start gap-3">
                    <CustomerAvatar initials={conv.initials} gradient={selectedChat === conv.id ? 'from-white/30 to-white/10' : conv.gradient} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className={`text-sm font-medium truncate ${selectedChat === conv.id ? '' : 'text-foreground'}`}>{conv.customer}</span>
                        <span className={`text-[10px] shrink-0 ml-2 ${selectedChat === conv.id ? 'opacity-70' : 'text-muted-foreground'}`}>{conv.time}</span>
                      </div>
                      <p className={`text-[12px] truncate mb-1.5 ${selectedChat === conv.id ? 'opacity-80' : 'text-muted-foreground'}`}>{conv.preview}</p>
                      <div className="flex items-center gap-1.5">
                        {selectedChat !== conv.id && (
                          <>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getPriorityColor(conv.priority)}`}>{conv.priority}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getStatusColor(conv.status)}`}>{conv.status}</span>
                          </>
                        )}
                        {conv.unread > 0 && (
                          <span className={`ml-auto text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-semibold ${selectedChat === conv.id ? 'bg-white/20 text-white' : 'bg-primary text-primary-foreground'}`}>{conv.unread}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Chat Window */}
        <div className={`flex-1 ${GLASS} flex flex-col overflow-hidden`}>
          {selectedConversation || messages.length > 0 ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-white/[0.12] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {selectedConversation && (
                    <CustomerAvatar initials={selectedConversation.initials} gradient={selectedConversation.gradient} />
                  )}
                  {!selectedConversation && (
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <HiOutlineUser className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  <div>
                    <p className="text-[15px] font-semibold text-foreground">{selectedConversation?.customer ?? 'New Conversation'}</p>
                    {selectedConversation && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getPriorityColor(selectedConversation.priority)}`}>{selectedConversation.priority}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getStatusColor(selectedConversation.status)}`}>{selectedConversation.status}</span>
                        {selectedConversation.waitTime && (
                          <span className="text-[10px] text-muted-foreground ml-1 flex items-center gap-0.5">
                            <HiOutlineClock className="h-3 w-3" /> {selectedConversation.waitTime}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg"><HiOutlineEllipsisVertical className="h-4 w-4" /></Button>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 px-6 py-4">
                <div className="space-y-6">
                  {showSample && selectedConversation && messages.length === 0 && (
                    <div className="flex justify-start animate-fadeInUp">
                      <div className="max-w-[75%] bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                        <p className="text-[15px] leading-relaxed text-foreground">{selectedConversation.preview}</p>
                        <span className="text-[11px] text-muted-foreground/60 mt-1.5 block">{selectedConversation.time}</span>
                      </div>
                    </div>
                  )}
                  {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fadeInUp`}>
                      <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${msg.sender === 'user' ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-card border border-border rounded-bl-sm shadow-sm'}`}>
                        <div className="text-[15px] leading-relaxed">{renderMarkdown(msg.text)}</div>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className={`text-[11px] ${msg.sender === 'user' ? 'opacity-60' : 'text-muted-foreground/60'}`}>{msg.time}</span>
                        </div>
                        {msg.sender === 'agent' && (msg.confidence || msg.category) && (
                          <div className="flex items-center gap-1.5 mt-2">
                            {msg.confidence && <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-600 border border-emerald-200">{msg.confidence}</span>}
                            {msg.category && <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-50 text-slate-500 border border-slate-200">{msg.category}</span>}
                          </div>
                        )}
                        {msg.suggestedActions && (
                          <div className="mt-2.5 pt-2.5 border-t border-border/30">
                            <p className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider mb-1">Suggested Actions</p>
                            <p className="text-[12px] text-muted-foreground">{msg.suggestedActions}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {loading && <TypingIndicator />}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Chat Input */}
              <div className="px-6 py-4 border-t border-white/[0.12]">
                <div className="relative">
                  <Input
                    placeholder="Type your message..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage() } }}
                    className="pr-12 h-12 rounded-full bg-white/60 border-white/20 text-[15px] pl-5"
                    disabled={loading}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={loading || !inputValue.trim()}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-gradient-to-r from-primary to-primary/80 text-primary-foreground flex items-center justify-center hover:shadow-md transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {loading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin" /> : <HiOutlinePaperAirplane className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground/50 text-center mt-2">Press Enter to send</p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mb-4">
                <HiOutlineChatBubbleLeftRight className="h-8 w-8 text-primary/30" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Start a Conversation</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-sm">Select a conversation from the queue or type a message below to begin chatting with the AI assistant</p>
              <div className="w-full max-w-md relative">
                <Input
                  placeholder="Type your message..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage() } }}
                  className="pr-12 h-12 rounded-full bg-white/60 border-white/20 text-[15px] pl-5"
                  disabled={loading}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !inputValue.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-gradient-to-r from-primary to-primary/80 text-primary-foreground flex items-center justify-center hover:shadow-md transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {loading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin" /> : <HiOutlinePaperAirplane className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Voice View
// ============================================================================

function VoiceView({ showSample, setActiveAgentId }: { showSample: boolean; setActiveAgentId: (id: string | null) => void }) {
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'active' | 'ended'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>([])
  const [thinkingState, setThinkingState] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const playbackCtxRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcript])

  useEffect(() => {
    return () => { cleanupCall() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cleanupCall = () => {
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null }
    if (processorRef.current) { processorRef.current.disconnect(); processorRef.current = null }
    if (audioContextRef.current) { audioContextRef.current.close().catch(() => {}); audioContextRef.current = null }
    if (playbackCtxRef.current) { playbackCtxRef.current.close().catch(() => {}); playbackCtxRef.current = null }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    if (durationIntervalRef.current) { clearInterval(durationIntervalRef.current); durationIntervalRef.current = null }
    nextPlayTimeRef.current = 0
  }

  const endCall = useCallback(() => {
    cleanupCall()
    setCallStatus('ended')
    setThinkingState(false)
    setActiveAgentId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setActiveAgentId])

  const startCall = async () => {
    setCallStatus('connecting')
    setErrorMessage('')
    setTranscript([])
    setCallDuration(0)
    nextPlayTimeRef.current = 0
    setActiveAgentId(VOICE_AGENT_ID)

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })
      const sessionData = await res.json()
      if (!sessionData?.wsUrl) {
        setErrorMessage('Failed to start voice session. Please try again.')
        setCallStatus('idle')
        setActiveAgentId(null)
        return
      }

      const sampleRate = sessionData?.audioConfig?.sampleRate ?? 24000

      const stream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate, channelCount: 1 } })
      streamRef.current = stream

      const audioCtx = new AudioContext({ sampleRate })
      audioContextRef.current = audioCtx

      const playbackCtx = new AudioContext({ sampleRate })
      playbackCtxRef.current = playbackCtx

      const source = audioCtx.createMediaStreamSource(stream)
      const silentGain = audioCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioCtx.destination)

      const processor = audioCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor
      source.connect(processor)
      processor.connect(silentGain)

      const ws = new WebSocket(sessionData.wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallStatus('active')
        durationIntervalRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1)
        }, 1000)
      }

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        if (!ws || ws.readyState !== WebSocket.OPEN) return
        const float32 = e.inputBuffer.getChannelData(0)
        const int16 = new Int16Array(float32.length)
        for (let i = 0; i < float32.length; i++) {
          int16[i] = Math.max(-32768, Math.min(32767, Math.round(float32[i] * 32767)))
        }
        const uint8 = new Uint8Array(int16.buffer)
        let binary = ''
        for (let i = 0; i < uint8.length; i++) { binary += String.fromCharCode(uint8[i]) }
        ws.send(JSON.stringify({ type: 'audio', audio: btoa(binary), sampleRate }))
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
            const int16Data = new Int16Array(bytes.buffer)
            const float32Data = new Float32Array(int16Data.length)
            for (let i = 0; i < int16Data.length; i++) float32Data[i] = int16Data[i] / 32768

            const buffer = playbackCtx.createBuffer(1, float32Data.length, sampleRate)
            buffer.copyToChannel(float32Data, 0)
            const sourceNode = playbackCtx.createBufferSource()
            sourceNode.buffer = buffer
            sourceNode.connect(playbackCtx.destination)

            const now = playbackCtx.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + buffer.duration
          } else if (msg.type === 'transcript') {
            const speaker = msg.role === 'agent' ? 'agent' as const : 'customer' as const
            const text = msg.text || msg.transcript || ''
            if (text) {
              setTranscript(prev => [...prev, { speaker, text }])
              setThinkingState(false)
            }
          } else if (msg.type === 'thinking') {
            setThinkingState(true)
          } else if (msg.type === 'clear') {
            setThinkingState(false)
          } else if (msg.type === 'error') {
            setErrorMessage(msg.message || 'Voice error occurred')
          }
        } catch { /* ignore parse errors */ }
      }

      ws.onerror = () => {
        setErrorMessage('WebSocket connection error')
        endCall()
      }

      ws.onclose = () => { endCall() }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to start call. Please check microphone permissions.')
      setCallStatus('idle')
      setActiveAgentId(null)
    }
  }

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const callLog = showSample ? MOCK_CALL_LOG : []

  const [visualizerHeights, setVisualizerHeights] = useState<number[]>(Array.from({ length: 16 }, () => 20))

  useEffect(() => {
    if (callStatus !== 'active') {
      setVisualizerHeights(Array.from({ length: 16 }, () => 20))
      return
    }
    const interval = setInterval(() => {
      setVisualizerHeights(Array.from({ length: 16 }, () => 12 + Math.random() * 75))
    }, 120)
    return () => clearInterval(interval)
  }, [callStatus])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Voice Support</h2>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Handle customer calls with AI-powered voice assistance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Call Interface - Takes 3 columns */}
        <div className={`lg:col-span-3 ${GLASS} flex flex-col`}>
          <div className="p-8 flex flex-col items-center justify-center min-h-[420px]">
            {/* Caller Identity */}
            {callStatus === 'active' && (
              <div className="mb-6 text-center animate-fadeInUp">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xl font-semibold mx-auto mb-3 shadow-lg shadow-emerald-500/20">
                  <HiOutlineUser className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-foreground">Customer Call</p>
                <p className="text-[11px] text-muted-foreground">Voice Support Agent Active</p>
              </div>
            )}

            {/* Waveform Visualizer */}
            <div className="flex items-end justify-center gap-[3px] h-24 mb-8 w-full max-w-xs">
              {visualizerHeights.map((h, i) => (
                <div
                  key={i}
                  className={`w-[6px] rounded-full transition-all duration-150 ease-out ${callStatus === 'active' ? 'bg-gradient-to-t from-emerald-500/60 to-emerald-400' : 'bg-muted-foreground/15'}`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>

            {/* Call Duration & Status */}
            <div className="text-center mb-8">
              {callStatus === 'idle' && (
                <p className="text-lg font-medium text-muted-foreground">Ready to start a call</p>
              )}
              {callStatus === 'connecting' && (
                <div className="flex items-center gap-2.5 justify-center">
                  <HiOutlineArrowPath className="h-5 w-5 animate-spin text-primary" />
                  <p className="text-lg font-medium text-foreground">Connecting...</p>
                </div>
              )}
              {callStatus === 'active' && (
                <div className="animate-fadeInUp">
                  <div className="flex items-center gap-2 justify-center mb-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">Call Active</p>
                  </div>
                  <p className="text-5xl font-semibold text-foreground tracking-tight font-mono">{formatDuration(callDuration)}</p>
                  {isMuted && <p className="text-[11px] text-amber-600 mt-2 font-medium">Microphone muted</p>}
                </div>
              )}
              {callStatus === 'ended' && (
                <div>
                  <p className="text-lg font-medium text-muted-foreground">Call Ended</p>
                  <p className="text-sm text-muted-foreground mt-1">Duration: {formatDuration(callDuration)}</p>
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="w-full max-w-sm mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-center">{errorMessage}</div>
            )}

            {/* Controls */}
            <div className="flex items-center gap-4">
              {callStatus === 'idle' || callStatus === 'ended' ? (
                <Button onClick={startCall} size="lg" className="rounded-full px-10 h-14 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all duration-300 text-[15px] font-medium">
                  <HiOutlinePhone className="h-5 w-5 mr-2.5" /> Start Call
                </Button>
              ) : callStatus === 'connecting' ? (
                <Button onClick={endCall} variant="destructive" size="lg" className="rounded-full px-10 h-14 shadow-lg text-[15px]">
                  <HiOutlinePhoneXMark className="h-5 w-5 mr-2.5" /> Cancel
                </Button>
              ) : (
                <>
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${isMuted ? 'bg-red-100 text-red-600 border-2 border-red-200' : 'bg-white/80 text-foreground border-2 border-border hover:bg-accent'}`}
                  >
                    {isMuted ? <FiMicOff className="h-5 w-5" /> : <FiMic className="h-5 w-5" />}
                  </button>
                  <Button onClick={endCall} variant="destructive" size="lg" className="rounded-full px-10 h-14 shadow-lg shadow-red-600/20 text-[15px]">
                    <HiOutlinePhoneXMark className="h-5 w-5 mr-2.5" /> End Call
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Live Transcript - Takes 2 columns */}
        <div className={`lg:col-span-2 ${GLASS} flex flex-col h-[480px]`}>
          <div className="px-5 py-4 border-b border-white/[0.12]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Live Transcript</h3>
              {transcript.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setTranscript([])} className="text-[11px] h-7 rounded-lg">Clear</Button>
              )}
            </div>
            {thinkingState && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-[11px] text-muted-foreground">Agent is thinking...</span>
              </div>
            )}
          </div>
          <ScrollArea className="flex-1 px-5 py-4">
            {transcript.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center mb-3">
                  <HiOutlineMicrophone className="h-7 w-7 text-primary/20" />
                </div>
                <p className="text-sm text-muted-foreground font-medium">
                  {callStatus === 'active' ? 'Listening for speech...' : 'Start a call to see the live transcript'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {transcript.map((entry, i) => (
                  <div key={i} className={`flex ${entry.speaker === 'customer' ? 'justify-end' : 'justify-start'} animate-fadeInUp`}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${entry.speaker === 'customer' ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-card border border-border rounded-bl-sm shadow-sm'}`}>
                      <p className={`text-[10px] font-semibold mb-0.5 uppercase tracking-wider ${entry.speaker === 'customer' ? 'opacity-60' : 'text-muted-foreground/60'}`}>{entry.speaker === 'customer' ? 'You' : 'Agent'}</p>
                      <p className="text-[13px] leading-relaxed">{entry.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={transcriptEndRef} />
              </div>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* Recent Call Log */}
      <div className={GLASS}>
        <div className="px-5 py-4 border-b border-white/[0.12]">
          <h3 className="text-sm font-semibold text-foreground">Recent Calls</h3>
        </div>
        {callLog.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            <HiOutlinePhone className="h-10 w-10 mx-auto mb-3 opacity-15" />
            <p className="font-medium">{showSample ? 'No call history' : 'Enable sample data to see call history'}</p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {callLog.map(call => (
              <div key={call.id} className="px-5 py-4 flex items-center justify-between hover:bg-accent/30 transition-colors duration-200">
                <div className="flex items-center gap-3.5">
                  <CustomerAvatar initials={call.initials} gradient={call.gradient} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{call.customer}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{call.summary}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right shrink-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{call.duration}</p>
                    <p className="text-[11px] text-muted-foreground">{call.time}</p>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${getStatusColor(call.status)}`}>{call.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Email View
// ============================================================================

function EmailView({ showSample, setActiveAgentId }: { showSample: boolean; setActiveAgentId: (id: string | null) => void }) {
  const [emails] = useState<EmailTicket[]>(showSample ? MOCK_EMAILS : [])
  const [selectedEmail, setSelectedEmail] = useState<string | null>(showSample ? 'e1' : null)
  const [emailTab, setEmailTab] = useState<string>('inbox')
  const [draftReply, setDraftReply] = useState('')
  const [draftLoading, setDraftLoading] = useState(false)
  const [draftMeta, setDraftMeta] = useState<{ category?: string; priority?: string; summary?: string }>({})
  const [composeForm, setComposeForm] = useState({ to: '', subject: '', body: '' })
  const [sendLoading, setSendLoading] = useState(false)
  const [sendResult, setSendResult] = useState('')
  const [fetchLoading, setFetchLoading] = useState(false)
  const [fetchedEmails, setFetchedEmails] = useState('')
  const [replyLoading, setReplyLoading] = useState(false)
  const [replyResult, setReplyResult] = useState('')

  const selected = emails.find(e => e.id === selectedEmail)

  const handleDraftReply = async () => {
    if (!selected) return
    setDraftLoading(true)
    setActiveAgentId(EMAIL_AGENT_ID)
    setDraftReply('')
    setDraftMeta({})

    try {
      const message = `Draft a reply to this customer email. From: ${selected.sender} (${selected.senderEmail}). Subject: ${selected.subject}. Content: ${selected.preview}`
      const result = await callAIAgent(message, EMAIL_AGENT_ID)

      if (result.success) {
        const data = result?.response?.result as EmailResponse | undefined
        if (data && typeof data === 'object') {
          setDraftReply(data?.draft_reply ?? '')
          setDraftMeta({
            category: data?.category ?? '',
            priority: data?.priority ?? '',
            summary: data?.summary ?? '',
          })
          if (!data?.draft_reply) {
            setDraftReply(extractText(result.response) || 'Could not generate draft.')
          }
        } else {
          setDraftReply(extractText(result.response) || 'Could not generate draft.')
        }
      } else {
        setDraftReply('Error generating draft. Please try again.')
      }
    } catch {
      setDraftReply('Connection error. Please try again.')
    } finally {
      setDraftLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleSendReply = async () => {
    if (!selected || !draftReply.trim()) return
    setReplyLoading(true)
    setReplyResult('')
    setActiveAgentId(EMAIL_AGENT_ID)

    try {
      const msg = `Reply to the email thread from ${selected.senderEmail} with subject "${selected.subject}". Reply body: ${draftReply}`
      const result = await callAIAgent(msg, EMAIL_AGENT_ID)
      if (result.success) {
        setReplyResult('Reply sent successfully!')
        setDraftReply('')
        setDraftMeta({})
      } else {
        setReplyResult(result?.error || 'Failed to send reply.')
      }
    } catch {
      setReplyResult('Connection error.')
    } finally {
      setReplyLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleSendEmail = async () => {
    if (!composeForm.to || !composeForm.subject || !composeForm.body) return
    setSendLoading(true)
    setSendResult('')
    setActiveAgentId(EMAIL_AGENT_ID)

    try {
      const message = `Send an email to ${composeForm.to} with subject "${composeForm.subject}" and body: ${composeForm.body}`
      const result = await callAIAgent(message, EMAIL_AGENT_ID)

      if (result.success) {
        setSendResult('Email sent successfully!')
        setComposeForm({ to: '', subject: '', body: '' })
      } else {
        setSendResult(result?.error || 'Failed to send email.')
      }
    } catch {
      setSendResult('Connection error.')
    } finally {
      setSendLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleFetchEmails = async () => {
    setFetchLoading(true)
    setFetchedEmails('')
    setActiveAgentId(EMAIL_AGENT_ID)

    try {
      const result = await callAIAgent('Fetch my recent emails from Gmail inbox', EMAIL_AGENT_ID)
      if (result.success) {
        const text = extractText(result.response)
        setFetchedEmails(text || 'No new emails found.')
      } else {
        setFetchedEmails(result?.error || 'Failed to fetch emails.')
      }
    } catch {
      setFetchedEmails('Connection error.')
    } finally {
      setFetchLoading(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Email Support</h2>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Manage email tickets with AI-assisted drafting via Gmail</p>
      </div>

      <Tabs value={emailTab} onValueChange={setEmailTab}>
        <TabsList className="bg-white/50 backdrop-blur-sm border border-white/20 rounded-xl p-1">
          <TabsTrigger value="inbox" className="rounded-lg text-sm data-[state=active]:shadow-sm">
            <HiOutlineEnvelope className="h-4 w-4 mr-1.5" /> Inbox
          </TabsTrigger>
          <TabsTrigger value="compose" className="rounded-lg text-sm data-[state=active]:shadow-sm">
            <HiOutlinePaperAirplane className="h-4 w-4 mr-1.5" /> Compose
          </TabsTrigger>
          <TabsTrigger value="fetch" className="rounded-lg text-sm data-[state=active]:shadow-sm">
            <HiOutlineArrowPath className="h-4 w-4 mr-1.5" /> Fetch Emails
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="mt-4">
          <div className="flex gap-5 h-[calc(100vh-16rem)]">
            {/* Email List */}
            <div className={`w-[340px] shrink-0 ${GLASS} flex flex-col overflow-hidden`}>
              <div className="px-5 py-4 border-b border-white/[0.12]">
                <h3 className="text-sm font-semibold text-foreground">Inbox ({emails.length})</h3>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-2 space-y-0.5">
                  {emails.length === 0 && (
                    <div className="text-center py-12 text-sm text-muted-foreground">
                      <HiOutlineEnvelope className="h-10 w-10 mx-auto mb-3 opacity-15" />
                      <p className="font-medium">{showSample ? 'No emails' : 'Enable sample data to see emails'}</p>
                    </div>
                  )}
                  {emails.map(email => (
                    <button key={email.id} onClick={() => { setSelectedEmail(email.id); setDraftReply(''); setDraftMeta({}); setReplyResult('') }} className={`w-full text-left p-3.5 rounded-xl transition-all duration-200 ${selectedEmail === email.id ? 'bg-primary text-primary-foreground shadow-sm' : 'hover:bg-accent/60'}`}>
                      <div className="flex items-start gap-3">
                        <CustomerAvatar initials={email.initial} gradient={selectedEmail === email.id ? 'from-white/30 to-white/10' : email.gradient} size="sm" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className={`text-sm font-medium truncate ${selectedEmail === email.id ? '' : 'text-foreground'}`}>{email.sender}</span>
                            <span className={`text-[10px] shrink-0 ml-2 ${selectedEmail === email.id ? 'opacity-70' : 'text-muted-foreground'}`}>{email.time}</span>
                          </div>
                          <p className={`text-[12px] font-medium truncate mb-0.5 ${selectedEmail === email.id ? 'opacity-90' : 'text-foreground'}`}>{email.subject}</p>
                          <p className={`text-[11px] truncate mb-1.5 ${selectedEmail === email.id ? 'opacity-70' : 'text-muted-foreground'}`}>{email.preview}</p>
                          {selectedEmail !== email.id && (
                            <div className="flex items-center gap-1.5">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getPriorityColor(email.priority)}`}>{email.priority}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getStatusColor(email.status)}`}>{email.status}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Email Detail / Draft */}
            <div className={`flex-1 ${GLASS} flex flex-col overflow-hidden`}>
              {selected ? (
                <ScrollArea className="flex-1">
                  <div className="p-6 space-y-5">
                    {/* Email Header */}
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-3 tracking-tight">{selected.subject}</h3>
                      <div className="flex items-center gap-3 mb-3">
                        <CustomerAvatar initials={selected.initial} gradient={selected.gradient} size="sm" />
                        <div>
                          <span className="text-sm font-medium text-foreground">{selected.sender}</span>
                          <span className="text-[11px] text-muted-foreground ml-2">&lt;{selected.senderEmail}&gt;</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${getPriorityColor(selected.priority)}`}>{selected.priority} priority</span>
                        <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${getStatusColor(selected.status)}`}>{selected.status}</span>
                        <span className="text-[11px] text-muted-foreground ml-auto">{selected.time}</span>
                      </div>
                    </div>

                    <Separator className="bg-border/30" />

                    {/* Email Body */}
                    <div className="p-5 bg-white/40 border border-white/20 rounded-xl">
                      <p className="text-[15px] text-foreground leading-relaxed">{selected.preview}</p>
                    </div>

                    <Separator className="bg-border/30" />

                    {/* Draft Section */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-[15px] font-semibold text-foreground">AI-Drafted Reply</h4>
                        <Button onClick={handleDraftReply} disabled={draftLoading} size="sm" variant="outline" className="rounded-xl h-9">
                          {draftLoading ? <HiOutlineArrowPath className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <HiOutlineBolt className="h-3.5 w-3.5 mr-1.5" />}
                          {draftLoading ? 'Drafting...' : 'Generate Draft'}
                        </Button>
                      </div>

                      {(draftMeta?.category || draftMeta?.priority || draftMeta?.summary) && (
                        <div className="mb-4 p-4 bg-accent/30 rounded-xl border border-border/30">
                          <div className="flex flex-wrap gap-2 mb-2">
                            {draftMeta.category && <Badge variant="outline" className="text-[11px] rounded-full">{draftMeta.category}</Badge>}
                            {draftMeta.priority && <Badge variant="outline" className={`text-[11px] rounded-full ${getPriorityColor(draftMeta.priority)}`}>{draftMeta.priority}</Badge>}
                          </div>
                          {draftMeta.summary && <p className="text-[12px] text-muted-foreground">{draftMeta.summary}</p>}
                        </div>
                      )}

                      <Textarea value={draftReply} onChange={(e) => setDraftReply(e.target.value)} placeholder="Click 'Generate Draft' to create an AI-powered reply..." rows={8} className="mb-4 rounded-xl bg-white/50 border-white/20 text-[15px]" />

                      {replyResult && (
                        <div className={`mb-4 p-3.5 rounded-xl text-sm ${replyResult.includes('success') ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                          {replyResult}
                        </div>
                      )}

                      <div className="flex gap-3">
                        <Button disabled={!draftReply.trim() || replyLoading} onClick={handleSendReply} className="rounded-xl">
                          {replyLoading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin mr-1.5" /> : <HiOutlinePaperAirplane className="h-4 w-4 mr-1.5" />}
                          {replyLoading ? 'Sending...' : 'Send Reply'}
                        </Button>
                        <Button variant="outline" onClick={() => { setDraftReply(''); setDraftMeta({}); setReplyResult('') }} className="rounded-xl">Clear</Button>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center p-8">
                  <div>
                    <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto mb-4">
                      <HiOutlineEnvelope className="h-8 w-8 text-primary/25" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">No Email Selected</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">Select an email from the inbox to view details and draft replies</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="compose" className="mt-4">
          <div className={`${GLASS} p-6 max-w-2xl`}>
            <h3 className="text-[15px] font-semibold text-foreground mb-5">Compose New Email</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="compose-to" className="text-sm font-medium mb-1.5 block">Recipient Email *</Label>
                <Input id="compose-to" type="email" placeholder="recipient@example.com" value={composeForm.to} onChange={(e) => setComposeForm(prev => ({ ...prev, to: e.target.value }))} className="rounded-xl bg-white/50 border-white/20" />
              </div>
              <div>
                <Label htmlFor="compose-subject" className="text-sm font-medium mb-1.5 block">Subject *</Label>
                <Input id="compose-subject" placeholder="Email subject" value={composeForm.subject} onChange={(e) => setComposeForm(prev => ({ ...prev, subject: e.target.value }))} className="rounded-xl bg-white/50 border-white/20" />
              </div>
              <div>
                <Label htmlFor="compose-body" className="text-sm font-medium mb-1.5 block">Message *</Label>
                <Textarea id="compose-body" placeholder="Type your email message here..." value={composeForm.body} onChange={(e) => setComposeForm(prev => ({ ...prev, body: e.target.value }))} rows={8} className="rounded-xl bg-white/50 border-white/20 text-[15px]" />
              </div>
              {sendResult && (
                <div className={`p-3.5 rounded-xl text-sm ${sendResult.includes('success') ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                  {sendResult}
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <Button onClick={handleSendEmail} disabled={sendLoading || !composeForm.to || !composeForm.subject || !composeForm.body} className="rounded-xl">
                  {sendLoading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin mr-1.5" /> : <HiOutlinePaperAirplane className="h-4 w-4 mr-1.5" />}
                  {sendLoading ? 'Sending...' : 'Send Email'}
                </Button>
                <Button variant="outline" onClick={() => { setComposeForm({ to: '', subject: '', body: '' }); setSendResult('') }} className="rounded-xl">Clear</Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="fetch" className="mt-4">
          <div className={`${GLASS} p-6`}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-[15px] font-semibold text-foreground">Fetch Gmail Inbox</h3>
                <p className="text-[11px] text-muted-foreground mt-1">Retrieve recent emails from your connected Gmail account</p>
              </div>
              <Button onClick={handleFetchEmails} disabled={fetchLoading} className="rounded-xl">
                {fetchLoading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin mr-1.5" /> : <HiOutlineArrowPath className="h-4 w-4 mr-1.5" />}
                {fetchLoading ? 'Fetching...' : 'Fetch Emails'}
              </Button>
            </div>
            {fetchLoading && (
              <div className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
                <HiOutlineArrowPath className="h-4 w-4 animate-spin" />
                Retrieving emails from Gmail...
              </div>
            )}
            {fetchedEmails && (
              <div className="mt-4 p-5 rounded-xl bg-white/40 border border-white/20">
                {renderMarkdown(fetchedEmails)}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ============================================================================
// Knowledge Base View
// ============================================================================

function KnowledgeBaseView() {
  const { documents, loading, error, fetchDocuments, uploadDocument, removeDocuments } = useRAGKnowledgeBase()
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  useEffect(() => {
    fetchDocuments(RAG_ID)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUploadFile = async (file: File) => {
    setUploading(true)
    setUploadError('')
    setUploadSuccess('')

    const result = await uploadDocument(RAG_ID, file)
    if (result.success) {
      setUploadSuccess(`"${file.name}" uploaded and training started.`)
    } else {
      setUploadError(result.error || 'Upload failed.')
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await handleUploadFile(file)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    await handleUploadFile(file)
  }

  const handleDelete = async (fileName: string) => {
    await removeDocuments(RAG_ID, [fileName])
  }

  const docs = Array.isArray(documents) ? documents : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Knowledge Base</h2>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Manage documents that power all support agents</p>
      </div>

      {/* Upload Section */}
      <div className={GLASS}>
        <div className="p-6">
          <h3 className="text-[15px] font-semibold text-foreground mb-1">Upload Document</h3>
          <p className="text-[11px] text-muted-foreground mb-5">Supported formats: PDF, DOCX, TXT. Documents are shared across all agents.</p>

          <div
            className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-200 ${isDragOver ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-border'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center mx-auto mb-4">
              <HiOutlineDocumentArrowUp className="h-7 w-7 text-primary/40" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">Drag and drop a file here</p>
            <p className="text-[11px] text-muted-foreground mb-4">or click the button below to browse</p>
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleUpload} className="hidden" id="kb-upload" />
            <div className="flex items-center justify-center gap-3">
              <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="outline" className="rounded-xl">
                {uploading ? <HiOutlineArrowPath className="h-4 w-4 animate-spin mr-1.5" /> : <HiOutlineDocumentArrowUp className="h-4 w-4 mr-1.5" />}
                {uploading ? 'Uploading...' : 'Choose File'}
              </Button>
              <Button onClick={() => fetchDocuments(RAG_ID)} disabled={loading} variant="ghost" size="sm" className="rounded-xl">
                <HiOutlineArrowPath className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {uploadError && <p className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">{uploadError}</p>}
          {uploadSuccess && <p className="mt-4 text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">{uploadSuccess}</p>}
        </div>
      </div>

      {/* Document List */}
      <div className={GLASS}>
        <div className="px-5 py-4 border-b border-white/[0.12] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Documents ({docs.length})</h3>
        </div>
        {error && <p className="p-4 text-sm text-red-600">{error}</p>}
        {loading && docs.length === 0 ? (
          <div className="p-10 text-center">
            <HiOutlineArrowPath className="h-6 w-6 animate-spin mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading documents...</p>
          </div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            <HiOutlineBookOpen className="h-10 w-10 mx-auto mb-3 opacity-15" />
            <p className="font-medium">No documents uploaded yet</p>
            <p className="text-[11px] mt-1">Upload files to train the support agents</p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {docs.map((doc, idx) => (
              <div key={doc.id || idx} className="px-5 py-4 flex items-center justify-between hover:bg-accent/30 transition-colors duration-200">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center">
                    <HiOutlinePaperClip className="h-[18px] w-[18px] text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{doc.fileName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium tracking-wider">{doc.fileType}</span>
                      {doc.status && <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getStatusColor(doc.status)}`}>{doc.status}</span>}
                      {doc.fileSize && <span className="text-[10px] text-muted-foreground">{(doc.fileSize / 1024).toFixed(1)} KB</span>}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.fileName)} className="text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl h-8 w-8 p-0">
                  <HiOutlineTrash className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Agent Status Panel (Sidebar Footer)
// ============================================================================

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CHAT_AGENT_ID, name: 'Chat Agent', purpose: 'Text support via KB', icon: HiOutlineChatBubbleLeftRight },
    { id: VOICE_AGENT_ID, name: 'Voice Agent', purpose: 'Spoken Q&A', icon: HiOutlinePhone },
    { id: EMAIL_AGENT_ID, name: 'Email Agent', purpose: 'Gmail drafting', icon: HiOutlineEnvelope },
  ]

  return (
    <div className="space-y-1.5">
      <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.08em] px-3 mb-2">Agent Status</h3>
      {agents.map(agent => {
        const Icon = agent.icon
        const isActive = activeAgentId === agent.id
        return (
          <div key={agent.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 ${isActive ? 'bg-primary/5' : ''}`}>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${isActive ? 'bg-primary/10' : 'bg-muted/60'}`}>
              <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium text-foreground truncate leading-tight">{agent.name}</p>
              <p className="text-[9px] text-muted-foreground truncate">{agent.purpose}</p>
            </div>
            <div className={`w-2 h-2 rounded-full shrink-0 transition-colors ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/20'}`} />
          </div>
        )
      })}
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export default function Page() {
  const [activeView, setActiveView] = useState('dashboard')
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: HiOutlineChartBarSquare, badge: 0 },
    { id: 'chat', label: 'Chat Assistant', icon: HiOutlineChatBubbleLeftRight, badge: showSample ? 7 : 0 },
    { id: 'voice', label: 'Voice Support', icon: HiOutlinePhone, badge: showSample ? 1 : 0 },
    { id: 'email', label: 'Mail Tickets', icon: HiOutlineEnvelope, badge: showSample ? 4 : 0 },
    { id: 'kb', label: 'Knowledge Base', icon: HiOutlineBookOpen, badge: 0 },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 text-foreground flex">
        {/* ─── Sidebar ──────────────────────────────────────────── */}
        <aside className="w-[260px] shrink-0 bg-white/70 backdrop-blur-xl border-r border-border/40 flex flex-col fixed inset-y-0 left-0 z-30">
          {/* Sidebar Header */}
          <div className="px-5 py-5 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm">
                <HiOutlineSignal className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-[15px] font-semibold text-foreground tracking-tight leading-tight">OmniDesk</h1>
                <p className="text-[11px] text-muted-foreground tracking-wide">Support Hub</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon
              const isActive = activeView === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground font-medium shadow-sm' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge > 0 && (
                    <span className={`text-[10px] rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 font-semibold ${isActive ? 'bg-white/20 text-white' : 'bg-primary text-primary-foreground'}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Sidebar Footer - Agent Status */}
          <div className="px-3 py-4 border-t border-border/30">
            <AgentStatusPanel activeAgentId={activeAgentId} />
          </div>
        </aside>

        {/* ─── Main Content ─────────────────────────────────────── */}
        <div className="flex-1 ml-[260px] flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-[60px] border-b border-border/30 bg-white/60 backdrop-blur-xl flex items-center justify-between px-7 shrink-0 sticky top-0 z-20">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <div className="relative flex-1">
                <HiOutlineMagnifyingGlass className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
                <Input
                  placeholder="Search tickets, conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-10 text-sm bg-white/50 border-white/30 rounded-xl focus:bg-white focus:border-border"
                />
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2.5">
                <Label htmlFor="sample-toggle" className="text-[11px] text-muted-foreground cursor-pointer select-none font-medium tracking-wide">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
              </div>
              <Separator orientation="vertical" className="h-6 bg-border/30" />
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center border border-border/30">
                <HiOutlineUser className="h-4 w-4 text-primary" />
              </div>
            </div>
          </header>

          {/* Content Area */}
          <main className="flex-1 overflow-y-auto p-7">
            {activeView === 'dashboard' && <DashboardView onNavigate={setActiveView} showSample={showSample} />}
            {activeView === 'chat' && <ChatView showSample={showSample} setActiveAgentId={setActiveAgentId} />}
            {activeView === 'voice' && <VoiceView showSample={showSample} setActiveAgentId={setActiveAgentId} />}
            {activeView === 'email' && <EmailView showSample={showSample} setActiveAgentId={setActiveAgentId} />}
            {activeView === 'kb' && <KnowledgeBaseView />}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
