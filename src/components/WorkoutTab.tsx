'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

const EXERCISES = [
  { name: 'ベンチプレス', category: '胸', description: 'バーベルを胸の前で上下させる基本的な胸筋トレーニング。肩幅より少し広めにグリップし、胸に触れる直前まで下ろして押し上げる。' },
  { name: 'スクワット', category: '脚', description: '足を肩幅に開き、膝がつま先より前に出ないように注意しながら腰を落とす下半身の王道種目。' },
  { name: 'デッドリフト', category: '背中', description: '床のバーベルを腰を曲げて持ち上げる全身種目。背中を丸めずに体幹を固めて行うことが重要。' },
  { name: 'ラットプルダウン', category: '背中', description: 'ケーブルマシンで広背筋を鍛える種目。肩甲骨を寄せながら胸元に引き下げる。' },
  { name: 'ショルダープレス', category: '肩', description: 'バーベルまたはダンベルを頭上に押し上げる肩のトレーニング。体幹を安定させて行う。' },
  { name: 'アームカール', category: '腕', description: 'ダンベルを持ち肘を固定して上腕二頭筋を鍛える。反動を使わず丁寧に行うことが大切。' },
  { name: 'トライセプスプレスダウン', category: '腕', description: 'ケーブルで肘を固定し腕を伸ばす上腕三頭筋種目。脇を締めて行う。' },
  { name: 'レッグプレス', category: '脚', description: 'マシンで脚を使って重りを押し出す種目。スクワットより膝への負担が少ない。' },
  { name: 'インクラインベンチプレス', category: '胸', description: '斜め上向きのベンチで行うベンチプレス。上部胸筋を重点的に鍛える。' },
  { name: 'チンニング（懸垂）', category: '背中', description: '自分の体重を使って広背筋を鍛える。順手・逆手で効き方が変わる。' },
]

type SetLog = { set_number: number; weight: string; reps: string }

export default function WorkoutTab({ userId }: { userId: string }) {
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0])
  const [sets, setSets] = useState<SetLog[]>([{ set_number: 1, weight: '', reps: '' }])
  const [saving, setSaving] = useState(false)
  const [savedLogs, setSavedLogs] = useState<{ exercise: string; sets: number; date: string }[]>([])
  const [showDesc, setShowDesc] = useState(false)

  useEffect(() => {
    loadTodayLogs()
  }, [])

  const loadTodayLogs = async () => {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('workout_logs')
      .select('id, notes, workout_sets(count)')
      .eq('user_id', userId)
      .eq('date', today)
    if (data) {
      setSavedLogs(data.map(d => ({
        exercise: d.notes || '',
        sets: (d.workout_sets as unknown as { count: number }[])[0]?.count ?? 0,
        date: today,
      })))
    }
  }

  const addSet = () => {
    setSets(prev => [...prev, { set_number: prev.length + 1, weight: '', reps: '' }])
  }

  const updateSet = (index: number, field: 'weight' | 'reps', value: string) => {
    setSets(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s))
  }

  const removeSet = (index: number) => {
    setSets(prev => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, set_number: i + 1 })))
  }

  const handleSave = async () => {
    setSaving(true)
    const today = new Date().toISOString().split('T')[0]

    const { data: log, error: logError } = await supabase
      .from('workout_logs')
      .insert({ user_id: userId, date: today, notes: selectedExercise.name })
      .select()
      .single()

    if (logError || !log) {
      alert('保存に失敗しました')
      setSaving(false)
      return
    }

    const setsToInsert = sets
      .filter(s => s.weight || s.reps)
      .map(s => ({
        workout_log_id: log.id,
        exercise_id: null,
        set_number: s.set_number,
        weight: s.weight ? parseFloat(s.weight) : null,
        reps: s.reps ? parseInt(s.reps) : null,
      }))

    await supabase.from('workout_sets').insert(setsToInsert)

    setSets([{ set_number: 1, weight: '', reps: '' }])
    await loadTodayLogs()
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      {/* 今日の記録サマリー */}
      {savedLogs.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">今日の記録</h3>
          <div className="space-y-2">
            {savedLogs.map((log, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-white">{log.exercise}</span>
                <span className="text-gray-400">{log.sets}セット</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 種目選択 */}
      <div className="bg-gray-900 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-400">種目を選ぶ</h3>
        <select
          value={selectedExercise.name}
          onChange={e => {
            const ex = EXERCISES.find(ex => ex.name === e.target.value)
            if (ex) setSelectedExercise(ex)
            setShowDesc(false)
          }}
          className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
        >
          {EXERCISES.map(ex => (
            <option key={ex.name} value={ex.name}>{ex.name}（{ex.category}）</option>
          ))}
        </select>

        <button
          onClick={() => setShowDesc(!showDesc)}
          className="text-blue-400 text-xs hover:text-blue-300"
        >
          {showDesc ? '解説を閉じる' : 'やり方を見る'}
        </button>

        {showDesc && (
          <p className="text-gray-300 text-xs leading-relaxed bg-gray-800 rounded-lg p-3">
            {selectedExercise.description}
          </p>
        )}
      </div>

      {/* セット入力 */}
      <div className="bg-gray-900 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-400">セットを記録する</h3>

        <div className="grid grid-cols-4 gap-2 text-xs text-gray-500 px-1">
          <span>セット</span>
          <span>重量 (kg)</span>
          <span>回数</span>
          <span></span>
        </div>

        {sets.map((set, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 items-center">
            <span className="text-white text-sm text-center">{set.set_number}</span>
            <input
              type="number"
              value={set.weight}
              onChange={e => updateSet(i, 'weight', e.target.value)}
              placeholder="60"
              className="bg-gray-800 text-white rounded-lg px-2 py-2 text-sm text-center outline-none"
            />
            <input
              type="number"
              value={set.reps}
              onChange={e => updateSet(i, 'reps', e.target.value)}
              placeholder="10"
              className="bg-gray-800 text-white rounded-lg px-2 py-2 text-sm text-center outline-none"
            />
            <button
              onClick={() => removeSet(i)}
              className="text-gray-600 hover:text-red-400 text-sm transition-colors"
            >
              ✕
            </button>
          </div>
        ))}

        <button
          onClick={addSet}
          className="w-full border border-dashed border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 rounded-lg py-2 text-sm transition-colors"
        >
          + セットを追加
        </button>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg py-2 text-sm transition-colors"
        >
          {saving ? '保存中...' : '保存する'}
        </button>
      </div>
    </div>
  )
}
