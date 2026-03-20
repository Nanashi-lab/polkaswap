'use client'

import { useNetworkGuard } from '@/hooks/useNetworkGuard'

export default function NetworkBanner() {
  const { isWrongNetwork, switchToPolkadotHub, isSwitching } = useNetworkGuard()

  if (!isWrongNetwork) return null

  return (
    <div className="relative z-50 border-b border-amber-500/20 bg-amber-500/10 px-4 py-3">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
        <p className="text-sm text-amber-200">
          You are connected to the wrong network. Please switch to Polkadot Hub Testnet.
        </p>
        <button
          onClick={switchToPolkadotHub}
          disabled={isSwitching}
          className="shrink-0 rounded-lg bg-amber-500/20 px-4 py-1.5 text-sm font-medium text-amber-100 transition-colors hover:bg-amber-500/30 disabled:opacity-50"
        >
          {isSwitching ? 'Switching...' : 'Switch Network'}
        </button>
      </div>
    </div>
  )
}
