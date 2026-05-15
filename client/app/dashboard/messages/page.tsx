'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/DashboardLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import VideoCall from '@/components/VideoCall'
import PhoneCall from '@/components/PhoneCall'
import { MessageSquare, Send, Video, Phone, User, Bell } from 'lucide-react'
import { userAPI, messagesAPI, ChatMessage } from '@/lib/api'

interface CallHistory {
  id: string
  type: 'video' | 'voice'
  doctorName: string
  doctorId: string
  duration: number
  timestamp: Date
  status: 'completed' | 'missed' | 'declined'
}

interface Message {
  id: string
  text: string
  sender: 'user' | 'doctor' | 'system'
  timestamp: Date
  senderName: string
}

export default function MessagesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [newMessage, setNewMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isChatStarted, setIsChatStarted] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sendingMessage, setSendingMessage] = useState(false)
  const [isCalling, setIsCalling] = useState(false)
  const [callType, setCallType] = useState<'video' | 'voice' | null>(null)
  const [showVideoCall, setShowVideoCall] = useState(false)
  const [showPhoneCall, setShowPhoneCall] = useState(false)
  const [callHistory, setCallHistory] = useState<CallHistory[]>([])
  const [showCallHistory, setShowCallHistory] = useState(false)

  // Resolve assigned doctor from DB via profile.doctorId
  const [doctor, setDoctor] = useState<{ id: string; name: string; email: string; phone?: string } | null>(null)
  const [doctorLoading, setDoctorLoading] = useState(true)

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        setDoctorLoading(true)
        const profile = await userAPI.getProfile()
        const doctorId = (profile as any).profile?.doctorId
        if (!doctorId) {
          setDoctor(null)
          return
        }
        // Fetch available doctors and match by id
        const { doctors } = await userAPI.getDoctors()
        const match = doctors.find(d => (d._id || d.id) === doctorId)
        if (match) {
          setDoctor({
            id: (match as any)._id || (match as any).id,
            name: match.name,
            email: match.email,
            phone: (match as any).phone
          })
        } else {
          setDoctor(null)
        }
      } catch (e) {
        console.error('Failed to load assigned doctor', e)
        setDoctor(null)
      } finally {
        setDoctorLoading(false)
      }
    }
    loadDoctor()
  }, [])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
    }
  }, [user, loading, router])

  // Fetch messages when doctor is available
  useEffect(() => {
    const loadMessages = async () => {
      if (!doctor || !doctor.id) {
        setMessages([])
        setIsChatStarted(false)
        return
      }

      try {
        setLoadingMessages(true)
        const { messages: fetchedMessages } = await messagesAPI.getConversation(doctor.id)
        
        // Convert ChatMessage to Message format
        const formattedMessages: Message[] = fetchedMessages.map((msg: ChatMessage) => ({
          id: msg._id || msg.id || '',
          text: msg.message,
          sender: msg.sender.role === 'doctor' ? 'doctor' : 'user',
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
  }, [doctor])

  if (loading || doctorLoading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return null
  }

  const hasDoctor = Boolean(doctor)

  const handleStartChat = async () => {
    if (!hasDoctor || !doctor) {
      alert('You have no assigned doctor yet. Please connect with a doctor to start messaging.')
      return
    }
    
    // Chat is automatically started when messages exist, so we just need to send a message
    // The doctor should initiate, but if user wants to start, we can send a greeting
    try {
      setSendingMessage(true)
      const greetingText = `Hello! I'd like to start a conversation about my health.`
      await messagesAPI.sendMessage(doctor.id, greetingText, 'text')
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
    if (!hasDoctor) {
      alert('You have no assigned doctor yet.')
      return
    }
    if (!isChatStarted) {
      alert('Please start a chat first before making a call.')
      return
    }
    
    setIsCalling(true)
    setCallType('video')
    setShowVideoCall(true)
  }

  const handleVoiceCall = () => {
    if (!hasDoctor) {
      alert('You have no assigned doctor yet.')
      return
    }
    if (!isChatStarted) {
      alert('Please start a chat first before making a call.')
      return
    }
    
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
    if (doctor) {
      const newCallHistory: CallHistory = {
        id: Date.now().toString(),
        type: callType,
        doctorName: doctor.name,
        doctorId: doctor.id,
        duration: duration,
        timestamp: new Date(),
        status: duration > 0 ? 'completed' : 'missed'
      }
      setCallHistory(prev => [newCallHistory, ...prev])
    }
    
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

  const handleSendMessage = async () => {
    if (!hasDoctor || !isChatStarted || !doctor || !newMessage.trim()) {
      return
    }

    const messageText = newMessage.trim()
    setNewMessage('')
    
    try {
      setSendingMessage(true)
      await messagesAPI.sendMessage(doctor.id, messageText, 'text')
      // Messages will be refreshed by the useEffect polling
    } catch (error) {
      console.error('Error sending message:', error)
      alert('Failed to send message. Please try again.')
      setNewMessage(messageText) // Restore message on error
    } finally {
      setSendingMessage(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-xl p-4 lg:p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold mb-1 lg:mb-2">
                Messages 💬
              </h1>
              <p className="text-primary-100 text-sm lg:text-base">
                Communicate with your healthcare provider.
              </p>
            </div>
            <button className="relative rounded-md p-2 hover:bg-white/10 transition">
              <Bell className="h-5 w-5 lg:h-6 lg:w-6" />
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white/80"></span>
            </button>
          </div>
        </div>

        {/* Messages Content */}
        <div className="grid lg:grid-cols-3 gap-4 lg:gap-6">
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                {!hasDoctor && (
                  <p className="text-sm text-gray-500">
                    No doctor assigned yet. Quick actions will be available once you connect with a doctor.
                  </p>
                )}
                <button 
                  onClick={handleStartChat}
                  disabled={!hasDoctor || isChatStarted}
                  className={`w-full btn ${isChatStarted ? 'btn-outline' : 'btn-primary'}`}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  {isChatStarted ? 'Chat Started' : 'Start Chat'}
                </button>
                <button 
                  onClick={handleVideoCall}
                  disabled={!hasDoctor || isCalling || !isChatStarted}
                  className={`w-full btn ${isCalling && callType === 'video' ? 'btn-primary' : 'btn-outline'} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Video className="h-4 w-4 mr-2" />
                  {isCalling && callType === 'video' ? 'Calling...' : 'Video Call'}
                </button>
                <button 
                  onClick={handleVoiceCall}
                  disabled={!hasDoctor || isCalling || !isChatStarted}
                  className={`w-full btn ${isCalling && callType === 'voice' ? 'btn-primary' : 'btn-outline'} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  {isCalling && callType === 'voice' ? 'Calling...' : 'Voice Call'}
                </button>
              </div>
            </div>

            {/* Call History */}
            <div className="card mt-6">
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
                        <p className="text-sm font-medium text-gray-900">{call.doctorName}</p>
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

            <div className="card mt-6">
              <h3 className="text-lg font-semibold mb-4">Recent Contacts</h3>
              <div className="space-y-3">
                {doctor ? (
                  <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                      <User className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{doctor.name}</p>
                      <p className="text-xs text-gray-500">{doctor.email}</p>
                      {doctor.phone && <p className="text-xs text-gray-500">📞 {doctor.phone}</p>}
                      <div className="flex items-center mt-1">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Available
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No doctor assigned yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="card">
              <div className="border-b border-gray-200 pb-4 mb-4">
                <h3 className="text-lg font-semibold">Chat with {doctor?.name || 'No doctor assigned'}</h3>
                <p className="text-sm text-gray-500">{doctor?.email || 'Assign a doctor to start messaging.'}</p>
              </div>

              {/* Messages Area */}
              <div className="h-96 overflow-y-auto space-y-4 mb-4">
                {loadingMessages ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading messages...</p>
                  </div>
                ) : !hasDoctor ? (
                  <div className="text-center py-8">
                    <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No doctor assigned
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Connect with a doctor to start messaging and calling.
                    </p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No Messages Yet
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Start a conversation with your healthcare provider to get personalized guidance.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.sender === 'user' 
                          ? 'justify-end' 
                          : message.sender === 'system'
                          ? 'justify-center'
                          : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.sender === 'user'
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
                  ))
                )}
              </div>

              {/* Message Input */}
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={
                    !hasDoctor
                      ? 'Connect with a doctor to enable messaging.'
                      : isChatStarted
                        ? 'Type your message...'
                        : 'Start a chat to begin messaging...'
                  }
                  className="input flex-1"
                  disabled={!hasDoctor || !isChatStarted}
                  onKeyDown={(e) => e.key === 'Enter' && isChatStarted && handleSendMessage()}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!hasDoctor || !isChatStarted || !newMessage.trim() || sendingMessage}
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
      {showVideoCall && (
        <VideoCall
          isOpen={showVideoCall}
          onClose={(duration) => handleEndCall('video', duration)}
          appointment={{
            id: Date.now(),
            patientName: doctor?.name || '',
            patientEmail: doctor?.email || '',
            type: 'video'
          }}
        />
      )}

      {/* Phone Call Component */}
      {showPhoneCall && (
        <PhoneCall
          isOpen={showPhoneCall}
          onClose={(duration) => handleEndCall('voice', duration)}
          appointment={{
            id: Date.now(),
            patientName: doctor?.name || '',
            patientEmail: doctor?.email || '',
            type: 'phone'
          }}
        />
      )}
    </DashboardLayout>
  )
}
