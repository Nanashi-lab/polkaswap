import { useAccount, useBalance, useReadContract } from 'wagmi'
import { erc20Abi, formatUnits, type Address } from 'viem'
import { CONTRACTS } from '@/lib/contracts'

const USDT_ADDRESS = CONTRACTS.precompiles.USDT
const USDC_ADDRESS = CONTRACTS.precompiles.USDC

export interface TokenBalance {
  raw: bigint | undefined
  formatted: string
  isLoading: boolean
}

export type TokenBalances = Record<string, TokenBalance>

export function useTokenBalances() {
  const { address, isConnected } = useAccount()

  // Native DOT/PAS balance
  const dot = useBalance({
    address,
    query: { enabled: isConnected },
  })

  // USDT via ERC-20 balanceOf on precompile
  const usdt = useReadContract({
    address: USDT_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address },
  })

  // USDC via ERC-20 balanceOf on precompile
  const usdc = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address },
  })

  const balances: TokenBalances = {
    dot: {
      raw: dot.data?.value,
      formatted: dot.data ? formatUnits(dot.data.value, dot.data.decimals) : '0',
      isLoading: dot.isLoading,
    },
    usdt: {
      raw: usdt.data as bigint | undefined,
      formatted: usdt.data !== undefined ? formatUnits(usdt.data as bigint, 6) : '0',
      isLoading: usdt.isLoading,
    },
    usdc: {
      raw: usdc.data as bigint | undefined,
      formatted: usdc.data !== undefined ? formatUnits(usdc.data as bigint, 6) : '0',
      isLoading: usdc.isLoading,
    },
  }

  return {
    balances,
    isConnected,
    address,
  }
}

/** Map a token symbol to the corresponding balance entry */
export function getBalance(balances: TokenBalances, symbol: string): TokenBalance {
  const key = symbol.toLowerCase()
  return balances[key] ?? { raw: undefined, formatted: '0', isLoading: false }
}
