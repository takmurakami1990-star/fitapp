'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AuthForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setMessage(error.message)
      } else if (data.user) {
        await supabase.from('profiles').insert({ id: data.user.id, username })
        setMessage('登録完了！ログインしてください。')
        setIsSignUp(false)
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage('メールアドレスまたはパスワードが違います')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-white text-center mb-2">FitApp</h1>
        <p className="text-gray-400 text-center text-sm mb-8">筋トレ・食事を記録しよう</p>

        <form onSubmit={handleAuth} className="bg-gray-900 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-semibold text-lg">
            {isSignUp ? '新規登録' : 'ログイン'}
          </h2>

          {isSignUp && (
            <div>
              <label className="text-gray-400 text-sm block mb-1">ユーザー名</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
                className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="例: taro_fit"
              />
            </div>
          )}

          <div>
            <label className="text-gray-400 text-sm block mb-1">メールアドレス</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="example@email.com"
            />
          </div>

          <div>
            <label className="text-gray-400 text-sm block mb-1">パスワード</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="6文字以上"
            />
          </div>

          {message && (
            <p className="text-sm text-yellow-400">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg py-2 text-sm transition-colors"
          >
            {loading ? '処理中...' : isSignUp ? '登録する' : 'ログイン'}
          </button>

          <button
            type="button"
            onClick={() => { setIsSignUp(!isSignUp); setMessage('') }}
            className="w-full text-gray-400 text-sm hover:text-gray-200 transition-colors"
          >
            {isSignUp ? 'すでにアカウントがある方はこちら' : 'アカウントを作成する'}
          </button>
        </form>
      </div>
    </div>
  )
}
