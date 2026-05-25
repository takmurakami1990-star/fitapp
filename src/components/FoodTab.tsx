'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

type FoodResult = {
  name: string
  calories: number
  protein: number
  fat: number
  carbs: number
  per: number
}

type FoodLog = {
  id: number
  food_name: string
  meal_type: string
  calories: number
  protein: number
  fat: number
  carbs: number
  amount: number
}

const MEAL_TYPES = ['朝食', '昼食', '夕食', '間食']

export default function FoodTab({ userId }: { userId: string }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<FoodResult[]>([])
  const [selected, setSelected] = useState<FoodResult | null>(null)
  const [amount, setAmount] = useState('100')
  const [mealType, setMealType] = useState('朝食')
  const [logs, setLogs] = useState<FoodLog[]>([])
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadTodayLogs()
  }, [])

  const loadTodayLogs = async () => {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .order('created_at')
    if (data) setLogs(data)
  }

  const searchFood = async () => {
    if (!query.trim()) return
    setSearching(true)
    setResults([])
    setSelected(null)

    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&lc=ja&page_size=5`
      )
      const data = await res.json()
      const foods: FoodResult[] = (data.products || [])
        .filter((p: Record<string, unknown>) => p.product_name && p.nutriments)
        .slice(0, 5)
        .map((p: Record<string, unknown>) => {
          const n = p.nutriments as Record<string, number>
          return {
            name: (p.product_name_ja || p.product_name) as string,
            calories: n['energy-kcal_100g'] || n['energy-kcal'] || 0,
            protein: n['proteins_100g'] || 0,
            fat: n['fat_100g'] || 0,
            carbs: n['carbohydrates_100g'] || 0,
            per: 100,
          }
        })
      setResults(foods)
    } catch {
      alert('検索に失敗しました。別のキーワードをお試しください。')
    }
    setSearching(false)
  }

  const calcNutrition = (food: FoodResult, g: number) => ({
    calories: Math.round((food.calories * g) / 100),
    protein: Math.round((food.protein * g) / 100 * 10) / 10,
    fat: Math.round((food.fat * g) / 100 * 10) / 10,
    carbs: Math.round((food.carbs * g) / 100 * 10) / 10,
  })

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    const today = new Date().toISOString().split('T')[0]
    const g = parseFloat(amount) || 100
    const nutrition = calcNutrition(selected, g)

    await supabase.from('food_logs').insert({
      user_id: userId,
      date: today,
      meal_type: mealType,
      food_name: selected.name,
      amount: g,
      ...nutrition,
    })

    setSelected(null)
    setQuery('')
    setResults([])
    setAmount('100')
    await loadTodayLogs()
    setSaving(false)
  }

  const handleDelete = async (id: number) => {
    await supabase.from('food_logs').delete().eq('id', id)
    await loadTodayLogs()
  }

  const totals = logs.reduce(
    (acc, log) => ({
      calories: acc.calories + (log.calories || 0),
      protein: acc.protein + (log.protein || 0),
      fat: acc.fat + (log.fat || 0),
      carbs: acc.carbs + (log.carbs || 0),
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0 }
  )

  return (
    <div className="space-y-6">
      {/* 今日の合計 */}
      {logs.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">今日の合計</h3>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'カロリー', value: `${totals.calories}`, unit: 'kcal' },
              { label: 'タンパク質', value: `${Math.round(totals.protein * 10) / 10}`, unit: 'g' },
              { label: '脂質', value: `${Math.round(totals.fat * 10) / 10}`, unit: 'g' },
              { label: '炭水化物', value: `${Math.round(totals.carbs * 10) / 10}`, unit: 'g' },
            ].map(item => (
              <div key={item.label}>
                <p className="text-lg font-bold text-white">{item.value}</p>
                <p className="text-xs text-gray-500">{item.unit}</p>
                <p className="text-xs text-gray-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 食品検索 */}
      <div className="bg-gray-900 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-400">食品を検索</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && searchFood()}
            placeholder="例: チキンブレスト、白米..."
            className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
          />
          <button
            onClick={searchFood}
            disabled={searching}
            className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-lg px-4 text-sm font-medium transition-colors"
          >
            {searching ? '...' : '検索'}
          </button>
        </div>

        {results.length > 0 && !selected && (
          <div className="space-y-2">
            {results.map((food, i) => (
              <button
                key={i}
                onClick={() => setSelected(food)}
                className="w-full text-left bg-gray-800 hover:bg-gray-700 rounded-lg px-3 py-2 transition-colors"
              >
                <p className="text-white text-sm font-medium">{food.name}</p>
                <p className="text-gray-400 text-xs">
                  {food.calories}kcal・P{food.protein}g・F{food.fat}g・C{food.carbs}g（100gあたり）
                </p>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="space-y-3">
            <div className="bg-gray-800 rounded-lg p-3">
              <p className="text-white text-sm font-medium">{selected.name}</p>
              {(() => {
                const g = parseFloat(amount) || 100
                const n = calcNutrition(selected, g)
                return (
                  <p className="text-gray-400 text-xs mt-1">
                    {n.calories}kcal・P{n.protein}g・F{n.fat}g・C{n.carbs}g
                  </p>
                )
              })()}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-gray-400 text-xs block mb-1">食事タイプ</label>
                <select
                  value={mealType}
                  onChange={e => setMealType(e.target.value)}
                  className="w-full bg-gray-800 text-white rounded-lg px-2 py-2 text-sm outline-none"
                >
                  {MEAL_TYPES.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">量 (g)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full bg-gray-800 text-white rounded-lg px-2 py-2 text-sm text-center outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => { setSelected(null); setResults([]) }}
                className="flex-1 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg py-2 text-sm transition-colors"
              >
                戻る
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-semibold rounded-lg py-2 text-sm transition-colors"
              >
                {saving ? '保存中...' : '追加する'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 今日の食事ログ */}
      {logs.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">今日の食事</h3>
          {logs.map(log => (
            <div key={log.id} className="flex items-center justify-between">
              <div>
                <p className="text-white text-sm">{log.food_name}</p>
                <p className="text-gray-500 text-xs">
                  {log.meal_type}・{log.amount}g・{log.calories}kcal
                </p>
              </div>
              <button
                onClick={() => handleDelete(log.id)}
                className="text-gray-600 hover:text-red-400 text-xs transition-colors ml-2"
              >
                削除
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
