'use client'

import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import WorkoutTab from './WorkoutTab'
import FoodTab from './FoodTab'

type Tab = 'workout' | 'food'

export default function Dashboard({ user }: { user: User }) {
  const [tab, setTab] = useState<Tab>('workout')

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* ヘッダー */}
      <header className="bg-gray-900 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold">FitApp</h1>
        <button
          onClick={handleSignOut}
          className="text-gray-400 text-sm hover:text-white transition-colors"
        >
          ログアウト
        </button>
      </header>

      {/* タブ */}
      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setTab('workout')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            tab === 'workout'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          筋トレ記録
        </button>
        <button
          onClick={() => setTab('food')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            tab === 'food'
              ? 'text-green-400 border-b-2 border-green-400'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          食事記録
        </button>
      </div>

      {/* コンテンツ */}
      <main className="max-w-lg mx-auto px-4 py-6">
        {tab === 'workout' ? (
          <WorkoutTab userId={user.id} />
        ) : (
          <FoodTab userId={user.id} />
        )}
      </main>
    </div>
  )
}
