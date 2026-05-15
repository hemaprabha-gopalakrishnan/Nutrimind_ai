'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Heart, 
  Moon, 
  Utensils,
  Target,
  Award
} from 'lucide-react'
import { useLogs } from '@/contexts/LogContext'

interface StatsData {
  mood: {
    current: number
    trend: 'up' | 'down' | 'stable'
    change: number
  }
  sleep: {
    current: number
    trend: 'up' | 'down' | 'stable'
    change: number
  }
  activity: {
    current: number
    trend: 'up' | 'down' | 'stable'
    change: number
  }
  nutrition: {
    current: number
    trend: 'up' | 'down' | 'stable'
    change: number
  }
  streak: number
  points: number
  level: number
}

export default function StatsOverview() {
  const { stats, loading } = useLogs()

  // Remove local state since we're using context
  // const [stats, setStats] = useState<StatsData | null>(null)
  // const [loading, setLoading] = useState(true)


  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/3"></div>
          </div>
        ))}
      </div>
    )
  }

  if (!stats) return null

  const statCards = [
    {
      title: 'Mood Score',
      value: stats.mood.current.toFixed(1),
      unit: '/10',
      trend: stats.mood.trend,
      change: stats.mood.change,
      icon: Heart,
      color: 'text-pink-600',
      bgColor: 'bg-pink-100'
    },
    {
      title: 'Sleep Hours',
      value: stats.sleep.current.toFixed(1),
      unit: 'hrs',
      trend: stats.sleep.trend,
      change: stats.sleep.change,
      icon: Moon,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100'
    },
    {
      title: 'Daily Steps',
      value: stats.activity.current.toLocaleString(),
      unit: '',
      trend: stats.activity.trend,
      change: stats.activity.change,
      icon: Activity,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Nutrition Score',
      value: stats.nutrition.current,
      unit: '%',
      trend: stats.nutrition.trend,
      change: stats.nutrition.change,
      icon: Utensils,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          const isPositive = stat.trend === 'up' || (stat.trend === 'stable' && stat.change >= 0)
          
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="card hover:shadow-soft transition-shadow duration-300"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <div className="flex items-baseline">
                    <p className="text-2xl font-bold text-gray-900">
                      {stat.value}
                    </p>
                    <p className="ml-1 text-sm text-gray-500">{stat.unit}</p>
                  </div>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
              
              <div className="mt-4 flex items-center">
                {stat.trend !== 'stable' && (
                  <>
                    {isPositive ? (
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    )}
                    <span className={`ml-1 text-sm font-medium ${
                      isPositive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {Math.abs(stat.change)}
                      {stat.title === 'Daily Steps' ? '' : stat.title === 'Mood Score' || stat.title === 'Sleep Hours' ? '' : '%'}
                    </span>
                  </>
                )}
                <span className="ml-1 text-sm text-gray-500">vs last week</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Gamification Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100">
              <Target className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Current Streak</p>
              <p className="text-2xl font-bold text-gray-900">{stats.streak} days</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100">
              <Award className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Wellness Points</p>
              <p className="text-2xl font-bold text-gray-900">{stats.points.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Level</p>
              <p className="text-2xl font-bold text-gray-900">{stats.level}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
