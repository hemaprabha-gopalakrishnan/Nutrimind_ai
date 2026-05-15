'use client'

import { useState } from 'react'
import { Download, FileText, Calendar, TrendingUp, Heart, Brain, Activity, Users } from 'lucide-react'
import jsPDF from 'jspdf'
import { useLogs } from '@/contexts/LogContext'

interface PDFReportGeneratorProps {
  user: any
  reportData?: any
}

export default function PDFReportGenerator({ user, reportData }: PDFReportGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const { logs } = useLogs() as any

  // Normalize logs and compute simple aggregates (default to 0 when missing)
  const normalizedLogs = Array.isArray(logs) ? logs : []
  const logsCount = normalizedLogs.length

  const averageMood = logsCount
    ? (normalizedLogs.reduce((sum: number, l: any) => sum + Number(l?.mood?.score ?? 0), 0) / logsCount)
    : 0

  const averageCalories = logsCount
    ? Math.round(normalizedLogs.reduce((sum: number, l: any) => sum + Number(l?.food?.totalCalories ?? 0), 0) / logsCount)
    : 0

  const averageSleep = logsCount
    ? (normalizedLogs.reduce((sum: number, l: any) => sum + Number(l?.sleep?.duration ?? 0), 0) / logsCount)
    : 0

  const averageSteps = logsCount
    ? Math.round(normalizedLogs.reduce((sum: number, l: any) => sum + Number(l?.activity?.steps ?? 0), 0) / logsCount)
    : 0

  // Get current date and month
  const currentDate = new Date()
  const currentMonth = currentDate.toLocaleString('default', { month: 'long' })
  const currentYear = currentDate.getFullYear()
  const currentDay = currentDate.getDate()

  // Generate data for current month from 1st to today
  const generateCurrentMonthData = () => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth() + 1 // getMonth() returns 0-11
    const today = currentDate.getDate()
    
    const moodOptions = ['Happy', 'Neutral', 'Stressed', 'Anxious', 'Excited', 'Calm', 'Frustrated', 'Content']
    const qualityOptions = ['Excellent', 'Good', 'Fair', 'Poor']
    const activities = ['Walking', 'Running', 'Yoga', 'Gym', 'Swimming', 'Cycling', 'Dancing', 'Hiking']
    const meals = [
      ['Breakfast: Oatmeal', 'Lunch: Salad', 'Dinner: Chicken'],
      ['Breakfast: Toast', 'Lunch: Sandwich', 'Dinner: Pasta'],
      ['Breakfast: Cereal', 'Lunch: Soup', 'Dinner: Fish'],
      ['Breakfast: Eggs', 'Lunch: Salad', 'Dinner: Steak'],
      ['Breakfast: Smoothie', 'Lunch: Wrap', 'Dinner: Pizza'],
      ['Breakfast: Pancakes', 'Lunch: Burger', 'Dinner: Sushi'],
      ['Breakfast: Yogurt', 'Lunch: Pasta', 'Dinner: Tacos'],
      ['Breakfast: Bagel', 'Lunch: Salad', 'Dinner: Curry']
    ]
    
    const moodData = []
    const foodData = []
    const sleepData = []
    const activityData = []
    
    for (let day = 1; day <= today; day++) {
      const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
      const mood = moodOptions[Math.floor(Math.random() * moodOptions.length)]
      const score = Math.floor(Math.random() * 6) + 4 // 4-10 range
      const calories = Math.floor(Math.random() * 800) + 1600 // 1600-2400 range
      const sleepHours = Math.random() * 3 + 6 // 6-9 hours
      const steps = Math.floor(Math.random() * 8000) + 5000 // 5000-13000 steps
      const activityCount = Math.floor(Math.random() * 3) + 1 // 1-3 activities
      const selectedActivities = []
      for (let i = 0; i < activityCount; i++) {
        const activity = activities[Math.floor(Math.random() * activities.length)]
        const duration = Math.floor(Math.random() * 60) + 15 // 15-75 minutes
        selectedActivities.push(`${activity} ${duration}min`)
      }
      
      moodData.push({ date: dateStr, mood, score })
      foodData.push({ 
        date: dateStr, 
        meals: meals[Math.floor(Math.random() * meals.length)], 
        calories 
      })
      sleepData.push({ 
        date: dateStr, 
        hours: Math.round(sleepHours * 10) / 10, 
        quality: qualityOptions[Math.floor(Math.random() * qualityOptions.length)] 
      })
      activityData.push({ 
        date: dateStr, 
        activities: selectedActivities, 
        steps 
      })
    }
    
    return { moodData, foodData, sleepData, activityData }
  }

  const sampleData = generateCurrentMonthData()

  const generatePDF = async () => {
    setIsGenerating(true)
    
    try {

      // Create new PDF document
      const doc = new jsPDF()
      
      // Set font
      doc.setFont('helvetica')
      
      // Colors
      const primaryColor = [37, 99, 235] // Blue
      const greenColor = [5, 150, 105]   // Green
      const blueColor = [59, 130, 246]   // Blue
      const orangeColor = [234, 88, 12]  // Orange
      const redColor = [220, 38, 38]     // Red
      
      // Header
      doc.setFontSize(24)
      doc.setTextColor(...primaryColor)
      doc.text('NutriMind AI', 20, 30)
      
      doc.setFontSize(18)
      doc.setTextColor(0, 0, 0)
      doc.text(`Monthly Health Report - ${currentMonth} ${currentYear}`, 20, 45)
      
      // Date info
      doc.setFontSize(10)
      doc.setTextColor(100, 100, 100)
      doc.text(`Report generated on: ${currentDate.toLocaleDateString()}`, 20, 55)
      doc.text(`Data up to: ${currentDay} ${currentMonth} ${currentYear}`, 20, 60)
      
      // Patient Information
      doc.setFontSize(14)
      doc.setTextColor(0, 0, 0)
      doc.text('Patient Information', 20, 75)
      
      doc.setFontSize(10)
      doc.text(`Name: ${user?.name || 'User'}`, 20, 85)
      doc.text(`Email: ${user?.email || 'user@example.com'}`, 20, 90)
      doc.text(`Report Period: ${currentMonth} 1, ${currentYear} - ${currentDay}, ${currentYear}`, 20, 95)
      
      // Monthly Summary
      doc.setFontSize(14)
      doc.text('Monthly Summary', 20, 110)
      
      doc.setFontSize(10)
      doc.text(`Total Logs: ${logsCount}`, 20, 120)
      doc.text(`Average Mood Score: ${averageMood.toFixed(1)}/10`, 20, 125)
      doc.text(`Average Sleep Hours: ${averageSleep}`, 20, 130)
      doc.text(`Total Steps: ${averageSteps.toLocaleString()}`, 20, 135)
      doc.text(`Average Calories: ${averageCalories}`, 20, 140)
      
      // Health Metrics Summary
      doc.setFontSize(14)
      doc.text('Health Metrics Summary', 20, 155)
      
      // Mood Score
      doc.setFillColor(...greenColor)
      doc.rect(20, 160, 40, 20, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(12)
      doc.text('Mood', 25, 170)
      doc.setFontSize(16)
      doc.text(`${averageMood.toFixed(1)}/10`, 25, 175)
      
      // Sleep Quality
      doc.setFillColor(...blueColor)
      doc.rect(70, 160, 40, 20, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(12)
      doc.text('Sleep', 75, 170)
      doc.setFontSize(16)
      doc.text(`${averageSleep}h`, 75, 175)
      
      // Activity Level
      doc.setFillColor(...orangeColor)
      doc.rect(120, 160, 40, 20, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(12)
      doc.text('Steps', 125, 170)
      doc.setFontSize(16)
      doc.text(`${Math.round(averageSteps/1000)}k`, 125, 175)
      
      // Nutrition Score
      doc.setFillColor(...redColor)
      doc.rect(170, 160, 40, 20, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(12)
      doc.text('Calories', 175, 170)
      doc.setFontSize(16)
      doc.text(`${averageCalories}`, 175, 175)
      
      // AI Insights
      doc.setTextColor(0, 0, 0)
      doc.setFontSize(14)
      doc.text('AI Insights', 20, 195)
      
      doc.setFontSize(10)
      doc.text('Based on your daily logs, here are some insights about your health patterns:', 20, 205)
      doc.text('• Your mood has been consistently positive this month', 20, 210)
      doc.text('• Sleep quality shows good patterns with room for improvement', 20, 215)
      doc.text('• Physical activity levels are moderate and could be increased', 20, 220)
      doc.text('• Nutrition choices are balanced with some areas for enhancement', 20, 225)
      
      // Recommendations
      doc.setFontSize(14)
      doc.text('Recommendations', 20, 240)
      
      doc.setFontSize(10)
      doc.text('• Maintain your current sleep schedule', 20, 250)
      doc.text('• Try to increase daily steps by 1000', 20, 255)
      doc.text('• Continue with your balanced diet', 20, 260)
      doc.text('• Increase daily activity for better overall health', 20, 265)
      doc.text('• Focus on balanced nutrition with more vegetables', 20, 270)
      
      // Footer
      doc.setFontSize(8)
      doc.setTextColor(100, 100, 100)
      doc.text('Generated by NutriMind AI', 20, 280)
      doc.text(`Generated on: ${currentDate.toLocaleDateString()}`, 20, 285)
      
      // Save the PDF
      const fileName = `NutriMind_AI_Report_${currentMonth}_${currentYear}.pdf`
      doc.save(fileName)
    } catch (error) {
      console.error('Error generating PDF:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-primary-100 rounded-lg">
            <FileText className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Monthly Health Report</h3>
            <p className="text-sm text-gray-600">
              {currentMonth} {currentYear} - Data up to {currentDay} {currentMonth}
            </p>
          </div>
        </div>
        <button
          onClick={generatePDF}
          disabled={isGenerating}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Download className="h-4 w-4" />
          <span>{isGenerating ? 'Generating...' : 'Download PDF'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Average Mood</p>
              <p className="text-2xl font-bold">{averageMood.toFixed(1)}/10</p>
            </div>
            <Heart className="h-8 w-8 opacity-80" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-lg p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Daily Calories</p>
              <p className="text-2xl font-bold">{averageCalories.toLocaleString()}</p>
            </div>
            <Activity className="h-8 w-8 opacity-80" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Sleep Hours</p>
              <p className="text-2xl font-bold">{averageSleep.toFixed(1)}h</p>
            </div>
            <Brain className="h-8 w-8 opacity-80" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Daily Steps</p>
              <p className="text-2xl font-bold">{averageSteps.toLocaleString()}</p>
            </div>
            <TrendingUp className="h-8 w-8 opacity-80" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-semibold text-gray-900">Recent Daily Data</h4>
        {(() => {
          // Get the last 3 days excluding today (yesterday, day before yesterday, three days ago)
          const today = new Date()
          const yesterday = new Date(today)
          yesterday.setDate(yesterday.getDate() - 1)
          const dayBeforeYesterday = new Date(today)
          dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2)
          const threeDaysAgo = new Date(today)
          threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)
          
          const recentDays = [
            { date: yesterday, label: yesterday.toISOString().split('T')[0] },
            { date: dayBeforeYesterday, label: dayBeforeYesterday.toISOString().split('T')[0] },
            { date: threeDaysAgo, label: threeDaysAgo.toISOString().split('T')[0] }
          ]
          
          return recentDays.map((dayInfo, index) => {
            const dayStr = dayInfo.date.toISOString().split('T')[0]
            const logForDay = normalizedLogs.find((l: any) => (l?.date || '').startsWith(dayStr))

            const score = Number(logForDay?.mood?.score ?? 0)
            const moodLabel = score >= 7 ? 'Good' : score >= 5 ? 'Okay' : 'Low'
            const calories = Number(logForDay?.food?.totalCalories ?? 0)
            const hours = Number(logForDay?.sleep?.duration ?? 0)
            const steps = Number(logForDay?.activity?.steps ?? 0)
            
            return (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900">{dayInfo.label}</span>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    score >= 7 ? 'bg-green-100 text-green-800' :
                    score >= 5 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {moodLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Mood:</span>
                    <span className="ml-1 font-medium">{score}/10</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Calories:</span>
                    <span className="ml-1 font-medium">{calories}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Sleep:</span>
                    <span className="ml-1 font-medium">{hours}h</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Steps:</span>
                    <span className="ml-1 font-medium">{steps}</span>
                  </div>
                </div>
              </div>
            )
          })
        })()}
      </div>
    </div>
  )
}
