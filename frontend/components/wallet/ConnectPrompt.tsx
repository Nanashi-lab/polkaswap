'use client'

import { useAppKit } from '@reown/appkit/react'
import { Wallet } from 'lucide-react'

interface ConnectPromptProps {
  message?: string
  className?: string
}

export default function ConnectPrompt({
  message = 'Connect your wallet to continue',
  className = '',
}: ConnectPromptProps) {
  const { open } = useAppKit()

  return (
    <div
      className={`flex flex-col items-center justify-center gap-6 rounded-3xl border border-white/[0.06] bg-white/[0.02] px-8 py-12 backdrop-blur-sm ${className}`}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04]">
        <Wallet className="h-8 w-8 text-white/40" />
      </div>

      <p className="text-center text-lg text-white/60">{message}</p>

      <button
        onClick={() => open()}
        className="rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 px-8 py-3 font-semibold text-white transition-all hover:from-pink-600 hover:to-purple-700 hover:shadow-lg hover:shadow-pink-500/20"
      >
        Connect Wallet
      </button>
    </div>
  )
}
