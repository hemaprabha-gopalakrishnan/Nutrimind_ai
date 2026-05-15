'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'
import DoctorDashboardLayout from '@/components/DoctorDashboardLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import VideoCall from '@/components/VideoCall'
import PhoneCall from '@/components/PhoneCall'
import { MessageSquare, Send, Video, Phone, User, Search, Bell, X } from 'lucide-react'
import { userAPI, messagesAPI, ChatMessage } from '@/lib/api'

interface CallHistory {
  id: string
  type: 'video' | 'voice'
  patientName: string
  patientId: string
  duration: number
  timestamp: Date
  status: 'completed' | 'missed' | 'declined'
}

interface Message {
  id: string
  text: string
  sender: 'doctor' | 'patient' | 'system'
  timestamp: Date
  senderName: string
}

interface Patient {
  _id?: string
  id?: string
  name: string
  email: string
  phone?: string
  status?: 'online' | 'offline'
  lastSeen?: Date
}

export default function DoctorMessagesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [newMessage, setNewMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isChatStarted, setIsChatStarted] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sendingMessage, setSendingMessage] = useState(false)
  const [suggestions, setSuggestions] = useState<Array<{
    _id: string
    report: { year: number; month: number }
    suggestions: Array<{
      category: string
      title: string
      description: string
      priority: string
    }>
    createdAt: string
  }>>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [isCalling, setIsCalling] = useState(false)
  const [callType, setCallType] = useState<'video' | 'voice' | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [showVideoCall, setShowVideoCall] = useState(false)
  const [showPhoneCall, setShowPhoneCall] = useState(false)
  const [currentPatient, setCurrentPatient] = useState<Patient | null>(null)
  const [callHistory, setCallHistory] = useState<CallHistory[]>([])
  const [showCallHistory, setShowCallHistory] = useState(false)

  // Mock call history data (UI only)
  // Patients pulled from API (assigned to current doctor)
  const [patients, setPatients] = useState<Patient[]>([])
  const [patientsLoading, setPatientsLoading] = useState(true)

  useEffect(() => {
    const loadPatients = async () => {
      try {
        setPatientsLoading(true)
        const { patients } = await userAPI.getMyPatients()
        // Normalize ids for UI consumption
        const normalized = patients.map(p => ({
          ...p,
          id: (p as any)._id || p.id
        })) as Patient[]
        
        // Deduplicate patients by id/_id
        const uniquePatients: Patient[] = []
        const seenIds = new Set<string>()
        for (const patient of normalized) {
          const patientId = ((patient._id || patient.id) as string).toString()
          if (!seenIds.has(patientId)) {
            seenIds.add(patientId)
            uniquePatients.push(patient)
          }
        }
        
        setPatients(uniquePatients)
      } catch (e) {
        console.error('Failed to load patients', e)
      } finally {
        setPatientsLoading(false)
      }
    }
    if (user) {
      loadPatients()
    }
  }, [user])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
    }
  }, [user, loading, router])

  // Get patient info from URL params or use default
  const urlPatientName = searchParams.get('patient')
  const urlPatientEmail = searchParams.get('email') || ''
  const urlPatientId = searchParams.get('id') || (patients[0]?._id || patients[0]?.id || '')
  
  // Current patient computed from DB list
  const currentPatientData = useMemo(() => {
    if (!patients || patients.length === 0) return null
    const byId = patients.find(p => (p._id || p.id) === urlPatientId)
    return byId || patients[0]
  }, [patients, urlPatientId])

  const patientName = urlPatientName || (currentPatientData?.name || '')
  const patientEmail = urlPatientEmail || (currentPatientData?.email || '')
  const patientId = (currentPatientData?._id || currentPatientData?.id || '')

  const hasPatients = patients.length > 0

  // Fetch messages when patient is selected
  useEffect(() => {
    const loadMessages = async () => {
      if (!patientId || !hasPatients) {
        setMessages([])
        setIsChatStarted(false)
        return
      }

      try {
        setLoadingMessages(true)
        const { messages: fetchedMessages } = await messagesAPI.getConversation(patientId)
        
        // Convert ChatMessage to Message format
        const formattedMessages: Message[] = fetchedMessages.map((msg: ChatMessage) => ({
          id: msg._id || msg.id || '',
          text: msg.message,
          sender: msg.sender.role === 'doctor' ? 'doctor' : 'patient',
          timestamp: new Date(msg.createdAt),
          senderName: msg.sender.name
        }))

        setMessages(formattedMessages)
        setIsChatStarted(formattedMessages.length > 0)
      } catch (error) {
        console.error('Error loading messages:', error)
        setMessages([])
        setIsChatStarted(false)
      } finally {
        setLoadingMessages(false)
      }
    }

    loadMessages()
    
    // Set up polling to refresh messages every 5 seconds
    const interval = setInterval(loadMessages, 5000)
    return () => clearInterval(interval)
  }, [patientId, hasPatients])

  // Fetch suggestions when patient is selected
  useEffect(() => {
    const loadSuggestions = async () => {
      if (!patientId || !hasPatients) {
        setSuggestions([])
        return
      }

      try {
        setLoadingSuggestions(true)
        const { suggestions: fetchedSuggestions } = await messagesAPI.getSuggestions(patientId)
        setSuggestions(fetchedSuggestions || [])
      } catch (error) {
        console.error('Error loading suggestions:', error)
        setSuggestions([])
      } finally {
        setLoadingSuggestions(false)
      }
    }

    loadSuggestions()
  }, [patientId, hasPatients])

  const displayPatientName = hasPatients ? patientName : 'No patient selected'
  const displayPatientEmail = hasPatients ? patientEmail : ''
  const displayPatientId = hasPatients ? (patientId || '—') : '—'

  const computeAppointmentId = (patient: Patient) => {
    const raw = (patient.id || patient._id || '').toString()
    const numeric = parseInt(raw.replace(/\D/g, ''), 10)
    return Number.isNaN(numeric) ? Date.now() : numeric
  }

  // Search functionality
  const handleSearch = (query: string) => {
    setSearchQuery(query)
    if (query.trim().length > 0) {
      const results = patients.filter(patient => 
        patient.name.toLowerCase().includes(query.toLowerCase()) ||
        (patient.id || '').toLowerCase().includes(query.toLowerCase()) ||
        patient.email.toLowerCase().includes(query.toLowerCase())
      )
      setSearchResults(results)
      setShowSearchResults(true)
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }

  const handleSelectPatient = (patient: Patient) => {
    setSearchQuery('')
    setShowSearchResults(false)
    router.push(`/doctor/messages?patient=${encodeURIComponent(patient.name)}&email=${encodeURIComponent(patient.email)}&id=${encodeURIComponent((patient._id || patient.id) as string)}`)
  }

  const clearSearch = () => {
    setSearchQuery('')
    setSearchResults([])
    setShowSearchResults(false)
  }

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('.search-container')) {
        setShowSearchResults(false)
      }
    }

    if (showSearchResults) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSearchResults])

  if (loading || patientsLoading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return null
  }

  const handleStartChat = async () => {
    if (!hasPatients || !currentPatientData || !patientId) {
      alert('No patient selected. Assign a patient before starting a chat.')
      return
    }
    
    try {
      setSendingMessage(true)
      // Send welcome message
      const welcomeText = `Hello! I've reviewed your health report and I'd like to discuss some recommendations with you. How are you feeling today?`
      await messagesAPI.sendMessage(patientId, welcomeText, 'text')
      setIsChatStarted(true)
      // Messages will be refreshed by the useEffect
    } catch (error) {
      console.error('Error starting chat:', error)
      alert('Failed to start chat. Please try again.')
    } finally {
      setSendingMessage(false)
    }
  }

  const handleVideoCall = () => {
    if (!isChatStarted) {
      alert('Please start a chat first before making a call.')
      return
    }
    if (!hasPatients || !currentPatientData) {
      alert('No patient selected. Assign a patient before starting a call.')
      return
    }
    
    const patientIdentifier = (currentPatientData._id || currentPatientData.id || patientId || Date.now().toString()).toString()

    // Create patient object for the call
    const patient: Patient = {
      id: patientIdentifier,
      name: currentPatientData.name,
      email: currentPatientData.email,
      status: 'online'
    }
    setCurrentPatient(patient)
    setIsCalling(true)
    setCallType('video')
    setShowVideoCall(true)
  }

  const handleVoiceCall = () => {
    if (!isChatStarted) {
      alert('Please start a chat first before making a call.')
      return
    }
    if (!hasPatients || !currentPatientData) {
      alert('No patient selected. Assign a patient before starting a call.')
      return
    }
    
    const patientIdentifier = (currentPatientData._id || currentPatientData.id || patientId || Date.now().toString()).toString()

    // Create patient object for the call
    const patient: Patient = {
      id: patientIdentifier,
      name: currentPatientData.name,
      email: currentPatientData.email,
      status: 'online'
    }
    setCurrentPatient(patient)
    setIsCalling(true)
    setCallType('voice')
    setShowPhoneCall(true)
  }

  const handleEndCall = (callType: 'video' | 'voice', duration: number = 0) => {
    setShowVideoCall(false)
    setShowPhoneCall(false)
    setIsCalling(false)
    setCallType(null)
    
    // Add to call history
    if (currentPatient) {
      const newCallHistory: CallHistory = {
        id: Date.now().toString(),
        type: callType,
        patientName: currentPatient.name,
        patientId: (currentPatient.id || currentPatient._id || '').toString(),
        duration: duration,
        timestamp: new Date(),
        status: duration > 0 ? 'completed' : 'missed'
      }
      setCallHistory(prev => [newCallHistory, ...prev])
      
      // Add call message to chat
      const callMessage: Message = {
        id: Date.now().toString(),
        text: `📞 ${callType === 'video' ? 'Video' : 'Voice'} call ${duration > 0 ? `completed (${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')})` : 'missed'}`,
        sender: 'system',
        timestamp: new Date(),
        senderName: 'System'
      }
      setMessages(prev => [...prev, callMessage])
    }
    
    setCurrentPatient(null)
  }

  const handleSendMessage = async () => {
    if (!hasPatients || !isChatStarted || !patientId || !newMessage.trim()) {
      return
    }

    const messageText = newMessage.trim()
    setNewMessage('')
    
    try {
      setSendingMessage(true)
      await messagesAPI.sendMessage(patientId, messageText, 'text')
      // Messages will be refreshed by the useEffect polling
    } catch (error) {
      console.error('Error sending message:', error)
      alert('Failed to send message. Please try again.')
      setNewMessage(messageText) // Restore message on error
    } finally {
      setSendingMessage(false)
    }
  }

  const handleSendSuggestion = async (suggestionId: string) => {
    if (!patientId || !hasPatients) {
      return
    }

    try {
      setSendingMessage(true)
      await messagesAPI.sendSuggestion(patientId, suggestionId)
      // Messages will be refreshed by the useEffect polling
    } catch (error) {
      console.error('Error sending suggestion:', error)
      alert('Failed to send suggestion. Please try again.')
    } finally {
      setSendingMessage(false)
    }
  }

  return (
    <DoctorDashboardLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="relative search-container">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search patients by name, ID, or email..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent w-80"
                  />
                  {searchQuery && (
                    <button
                      onClick={clearSearch}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  
                  {/* Search Results Dropdown */}
                  {showSearchResults && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
                      {searchResults.map((patient) => (
                        <div
                          key={patient.id}
                          className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                          onClick={() => handleSelectPatient(patient)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                                <User className="h-5 w-5 text-primary-600" />
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{patient.name}</p>
                                <p className="text-sm text-gray-600">{patient.id}</p>
                                <p className="text-xs text-gray-500">{patient.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                patient.status === 'online' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {patient.status === 'online' ? 'Online' : 'Offline'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* No Results */}
                  {showSearchResults && searchResults.length === 0 && searchQuery.trim().length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-4">
                      <p className="text-gray-500 text-center">No patients found matching "{searchQuery}"</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <button className="relative p-2 text-gray-400 hover:text-gray-600">
                  <Bell className="h-6 w-6" />
                  {/* Notification dot */}
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"></span>
                </button>
                <div className="flex items-center space-x-2">
                  <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{user?.name}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row h-[calc(100vh-80px)]">
          {/* Left Sidebar */}
          <div className="w-full lg:w-80 bg-white border-b lg:border-b-0 lg:border-r border-gray-200 p-4 lg:p-6">
            {/* Quick Actions */}
            <div className="mb-6 lg:mb-8">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button 
                  onClick={handleStartChat}
                  disabled={!hasPatients || isChatStarted}
                  className={`w-full btn ${isChatStarted ? 'btn-outline' : 'btn-primary'}`}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  {isChatStarted ? 'Chat Started' : 'Start Chat'}
                </button>
                <button 
                  onClick={handleVideoCall}
                  disabled={!hasPatients || isCalling || !isChatStarted}
                  className={`w-full btn ${isCalling && callType === 'video' ? 'btn-primary' : 'btn-outline'} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Video className="h-4 w-4 mr-2" />
                  {isCalling && callType === 'video' ? 'Calling...' : 'Video Call'}
                </button>
                <button 
                  onClick={handleVoiceCall}
                  disabled={!hasPatients || isCalling || !isChatStarted}
                  className={`w-full btn ${isCalling && callType === 'voice' ? 'btn-primary' : 'btn-outline'} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  {isCalling && callType === 'voice' ? 'Calling...' : 'Voice Call'}
                </button>
              </div>
            </div>

            {/* Call History */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Call History</h3>
                <button 
                  onClick={() => setShowCallHistory(!showCallHistory)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {showCallHistory ? 'Hide' : 'Show All'}
                </button>
              </div>
              
              <div className="space-y-2">
                {callHistory.slice(0, showCallHistory ? callHistory.length : 3).map((call) => (
                  <div key={call.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-full ${call.type === 'video' ? 'bg-blue-100' : 'bg-green-100'}`}>
                        {call.type === 'video' ? (
                          <Video className="h-4 w-4 text-blue-600" />
                        ) : (
                          <Phone className="h-4 w-4 text-green-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{call.patientName}</p>
                        <p className="text-xs text-gray-500">
                          {call.timestamp.toLocaleDateString()} • {call.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-medium ${call.status === 'completed' ? 'text-green-600' : 'text-red-600'}`}>
                        {call.status === 'completed' ? 'Completed' : 'Missed'}
                      </p>
                      {call.duration > 0 && (
                        <p className="text-xs text-gray-500">
                          {Math.floor(call.duration / 60)}:{(call.duration % 60).toString().padStart(2, '0')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
                
                {callHistory.length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    <Phone className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No call history yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Doctor Suggestions */}
            {hasPatients && patientId && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4">Doctor Suggestions</h3>
                {loadingSuggestions ? (
                  <p className="text-sm text-gray-500">Loading suggestions...</p>
                ) : suggestions.length === 0 ? (
                  <p className="text-sm text-gray-500">No suggestions available for this patient.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {suggestions.map((suggestion) => (
                      <div
                        key={suggestion._id}
                        className="p-3 bg-blue-50 rounded-lg border border-blue-200"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-medium text-blue-900">
                            {new Date(suggestion.report.year, suggestion.report.month - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                          </p>
                          <button
                            onClick={() => handleSendSuggestion(suggestion._id)}
                            disabled={sendingMessage}
                            className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                          >
                            Send
                          </button>
                        </div>
                        <p className="text-xs text-blue-700 line-clamp-2">
                          {suggestion.suggestions[0]?.title || 'View suggestions'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Recent Contacts */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Recent Contacts</h3>
              <div className="space-y-3">
                {patients.length === 0 ? (
                  <p className="text-sm text-gray-500">No patients assigned yet.</p>
                ) : patients.slice(0, 2).map((patient) => {
                  const isCurrentPatient = patient.name === patientName
                  return (
                    <div 
                      key={(patient._id || patient.id) as string}
                      className={`flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer ${
                        isCurrentPatient 
                          ? 'bg-primary-50 border border-primary-200' 
                          : 'bg-white border border-gray-200'
                      }`}
                      onClick={() => {
                        if (!isCurrentPatient) {
                          router.push(`/doctor/messages?patient=${encodeURIComponent(patient.name)}&email=${encodeURIComponent(patient.email)}&id=${encodeURIComponent((patient._id || patient.id) as string)}`)
                        }
                      }}
                    >
                      <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{patient.name}</p>
                        <p className="text-sm text-gray-600 font-medium">Patient • {(patient._id || patient.id) as string}</p>
                        <p className="text-xs text-gray-500">{patient.email}</p>
                        <div className="flex items-center mt-1">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            Unknown
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col">
            <div className="bg-white border-b border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold">Chat with {displayPatientName}</h3>
                    {/* Status placeholder; real presence can be wired later */}
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      Unknown
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {displayPatientName} • {displayPatientId}
                    {displayPatientEmail ? ` • ${displayPatientEmail}` : ''} • Health Report Discussion
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {currentPatientData?.phone ? (
                    <button
                      onClick={() => window.open(`tel:${currentPatientData.phone}`)}
                      className="flex items-center space-x-1 px-3 py-2 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call {currentPatientData.phone}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {loadingMessages ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">Loading messages...</p>
                </div>
              ) : !hasPatients ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No patients assigned
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Assign patients to your profile to start messaging and calling.
                  </p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Messages Yet
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Start a conversation with your patient to provide personalized guidance.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.sender === 'doctor' 
                          ? 'justify-end' 
                          : message.sender === 'system'
                          ? 'justify-center'
                          : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.sender === 'doctor'
                            ? 'bg-primary-600 text-white'
                            : message.sender === 'system'
                            ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-xs font-medium opacity-75">
                            {message.senderName}
                          </span>
                          <span className="text-xs opacity-75">
                            {message.timestamp.toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 p-4 lg:p-6">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={isChatStarted ? "Type your message..." : "Start a chat to begin messaging..."}
                  className="input flex-1"
                  disabled={!isChatStarted}
                  onKeyDown={(e) => e.key === 'Enter' && isChatStarted && handleSendMessage()}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!isChatStarted || !newMessage.trim() || sendingMessage}
                  className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingMessage ? (
                    <span className="text-sm">Sending...</span>
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Call Component */}
      {showVideoCall && currentPatient && (
        <VideoCall
          isOpen={showVideoCall}
          onClose={(duration) => handleEndCall('video', duration)}
          appointment={{
            id: computeAppointmentId(currentPatient),
            patientName: currentPatient.name,
            patientEmail: currentPatient.email,
            type: 'video'
          }}
        />
      )}

      {/* Phone Call Component */}
      {showPhoneCall && currentPatient && (
        <PhoneCall
          isOpen={showPhoneCall}
          onClose={(duration) => handleEndCall('voice', duration)}
          appointment={{
            id: computeAppointmentId(currentPatient),
            patientName: currentPatient.name,
            patientEmail: currentPatient.email,
            type: 'phone'
          }}
        />
      )}
    </DoctorDashboardLayout>
  )
}