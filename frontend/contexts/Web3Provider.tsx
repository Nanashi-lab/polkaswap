'use client'

import { wagmiAdapter, projectId, polkadotHubTestnet } from '@/config/wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createAppKit } from '@reown/appkit/react'
import React, { type ReactNode } from 'react'
import { cookieToInitialState, WagmiProvider, type Config } from 'wagmi'

const queryClient = new QueryClient()

createAppKit({
  adapters: [wagmiAdapter],
  projectId,
  networks: [polkadotHubTestnet],
  defaultNetwork: polkadotHubTestnet,
  metadata: {
    name: 'PolkSwap AI',
    description: 'AI-powered token swap DEX on Polkadot Hub',
    url: 'https://polkswap.ai',
    icons: [],
  },
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#E6007A',
  },
})

export default function Web3Provider({
  children,
  cookies,
}: {
  children: ReactNode
  cookies: string | null
}) {
  const initialState = cookieToInitialState(
    wagmiAdapter.wagmiConfig as Config,
    cookies
  )

  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}
