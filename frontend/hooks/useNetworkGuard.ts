import { useAccount, useChainId, useSwitchChain } from 'wagmi'

const POLKADOT_HUB_TESTNET_CHAIN_ID = 420420417

export function useNetworkGuard() {
  const { isConnected } = useAccount()
  const chainId = useChainId()
  const { switchChain, isPending } = useSwitchChain()

  const isWrongNetwork = isConnected && chainId !== POLKADOT_HUB_TESTNET_CHAIN_ID

  const switchToPolkadotHub = () => {
    switchChain({ chainId: POLKADOT_HUB_TESTNET_CHAIN_ID })
  }

  return { isWrongNetwork, switchToPolkadotHub, isSwitching: isPending }
}
