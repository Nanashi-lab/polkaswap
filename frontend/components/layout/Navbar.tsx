"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  PieChart,
  MessageSquare,
  Droplets,
  LogOut,
  Copy,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppKit, useAppKitAccount } from "@reown/appkit/react";
import { useDisconnect } from "wagmi";

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

const NAV_ITEMS = [
  { label: "Swap", href: "/", icon: ArrowLeftRight },
  { label: "Portfolio", href: "/portfolio", icon: PieChart },
  { label: "AI", href: "/ai", icon: MessageSquare },
  { label: "Liquidity", href: "/liquidity", icon: Droplets },
] as const;

export default function Navbar() {
  const pathname = usePathname();
  const { open } = useAppKit();
  const { address, isConnected } = useAppKitAccount();
  const { disconnect } = useDisconnect();
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setShowMenu(false);
    menuBtnRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!showMenu) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
      }
    }
    document.addEventListener("keydown", handleKey);
    // Focus first menu item on open
    requestAnimationFrame(() => {
      const first = menuRef.current?.querySelector<HTMLElement>("button");
      first?.focus();
    });
    return () => document.removeEventListener("keydown", handleKey);
  }, [showMenu, closeMenu]);

  function handleMenuKeyDown(e: React.KeyboardEvent) {
    if (!menuRef.current) return;
    const items = menuRef.current.querySelectorAll<HTMLElement>("button");
    const idx = Array.from(items).indexOf(e.target as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    }
  }

  function handleCopy() {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#06060b]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-3" aria-label="PolkSwap home">
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-purple-600">
            <ArrowLeftRight className="size-4 text-white" aria-hidden="true" />
          </div>
          <span className="font-display text-xl font-bold text-white">
            Polk<span className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">Swap</span>
          </span>
        </Link>

        {/* Navigation tabs */}
        <div className="flex items-center gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-1.5">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={label}
                href={href}
                className={cn(
                  "relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "bg-white/[0.08] text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-300"
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
                {isActive && (
                  <span className="absolute -bottom-1.5 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 shadow-[0_0_8px_rgba(230,0,122,0.5)]" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Wallet button */}
        {isConnected && address ? (
          <div className="relative">
            <button
              ref={menuBtnRef}
              onClick={() => setShowMenu(!showMenu)}
              aria-expanded={showMenu}
              aria-haspopup="true"
              className="flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-500/[0.1]"
            >
              <div className="size-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" />
              <span className="font-mono tabular-nums text-sm">{shortenAddress(address)}</span>
            </button>

            {/* Dropdown menu */}
            {showMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={closeMenu} />
                <div
                  ref={menuRef}
                  role="menu"
                  onKeyDown={handleMenuKeyDown}
                  className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-white/[0.08] bg-[#0d0d14] p-2 shadow-2xl"
                >
                  <div className="mb-2 border-b border-white/[0.06] px-3 py-2">
                    <p className="text-xs text-gray-500">Connected</p>
                    <p className="font-mono text-sm tabular-nums text-gray-300">
                      {shortenAddress(address)}
                    </p>
                  </div>
                  <button
                    role="menuitem"
                    onClick={handleCopy}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-400 transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
                  >
                    {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
                    {copied ? "Copied!" : "Copy address"}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { disconnect(); closeMenu(); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-400 transition-colors duration-150 hover:bg-red-500/[0.08]"
                  >
                    <LogOut className="size-4" />
                    Disconnect
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            onClick={() => open()}
            className="group relative rounded-xl bg-gradient-to-r from-pink-500/20 to-purple-500/20 p-[1px] transition-colors duration-150 hover:from-pink-500/40 hover:to-purple-500/40"
          >
            <div className="rounded-[11px] bg-[#0d0d14] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 group-hover:bg-[#111118]">
              Connect Wallet
            </div>
          </button>
        )}
      </div>
    </nav>
  );
}
