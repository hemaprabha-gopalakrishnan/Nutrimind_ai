'use client'

import { useState } from 'react'
import PDFReportGenerator from '@/components/PDFReportGenerator'
import { motion } from 'framer-motion'
import { BarChart3, Download, Calendar, TrendingUp, FileText, RefreshCw, Eye } from 'lucide-react'

interface ReportsContentProps {
  user: any
}

export default function ReportsContent({ user }: ReportsContentProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasReport, setHasReport] = useState(false)
  const [reportData, setReportData] = useState(null)

  const handleGenerateReport = async () => {
    setIsGenerating(true)
    
    // Simulate API call to generate report
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Mock report data - replace with actual API call
    const mockReportData = {
      period: 'December 2024',
      totalLogs: 24,
      streak: 31,
      avgScore: 7.8,
      moodTrend: '+15%',
      sleepQuality: '+8%',
      activityLevel: '+3%',
      nutritionScore: 'A+',
      insights: [
        'Your mood has improved significantly this month',
        'Sleep quality is consistently good',
        'Consider increasing physical activity',
        'Nutrition choices are excellent'
      ],
      recommendations: [
        'Maintain your current sleep schedule',
        'Try to increase daily steps by 1000',
        'Continue with your balanced diet',
        'Consider meditation for stress management'
      ]
    }
    
    setReportData(mockReportData)
    setHasReport(true)
    setIsGenerating(false)
  }

  return (
    <div className="space-y-6">
      {/* PDF Report Generator */}
      <div className="card">
        <PDFReportGenerator user={user} reportData={reportData} />
      </div>

      {/* Health Trends Section - Centered */}
      <div className="flex justify-center">
        <div className="card max-w-md w-full">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Health Trends</h3>
            <TrendingUp className="h-5 w-5 text-green-500" />
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Mood Trend</span>
              <span className="text-green-600 font-medium">+15%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Sleep Quality</span>
              <span className="text-green-600 font-medium">+8%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Activity Level</span>
              <span className="text-yellow-600 font-medium">+3%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Nutrition Score</span>
              <span className="text-green-600 font-medium">A+</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-full bg-blue-100">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Logs</p>
              <p className="text-2xl font-bold text-gray-900">{reportData?.totalLogs || 24}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-full bg-green-100">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Streak</p>
              <p className="text-2xl font-bold text-gray-900">{reportData?.streak || 31} days</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-full bg-purple-100">
              <BarChart3 className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Score</p>
              <p className="text-2xl font-bold text-gray-900">{reportData?.avgScore || 7.8}/10</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
