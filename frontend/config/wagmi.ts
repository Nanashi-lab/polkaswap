import { cookieStorage, createStorage } from '@wagmi/core'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { defineChain } from '@reown/appkit/networks'

// Polkadot Hub Testnet -- custom chain not in default lists
export const polkadotHubTestnet = defineChain({
  id: 420420417,
  caipNetworkId: 'eip155:420420417',
  chainNamespace: 'eip155',
  name: 'Polkadot Hub Testnet',
  nativeCurrency: {
    name: 'PAS',
    symbol: 'PAS',
    decimals: 18,
  },
  rpcUrls: {
    default: { http: ['https://eth-rpc-testnet.polkadot.io/'] },
  },
  blockExplorers: {
    default: { name: 'Blockscout', url: 'https://blockscout-testnet.polkadot.io/' },
  },
})

export const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID!

export const wagmiAdapter = new WagmiAdapter({
  storage: createStorage({ storage: cookieStorage }),
  ssr: true,
  projectId,
  networks: [polkadotHubTestnet],
})

export const config = wagmiAdapter.wagmiConfig
