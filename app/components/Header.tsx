'use client';
import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';

type NavItem = { label: string; href: string };
type NavGroup = { group: string; icon: React.ReactNode; items: NavItem[] };
type NavEntry = NavGroup | NavItem;

function isGroup(e: NavEntry): e is NavGroup {
  return 'group' in e;
}

const nav: NavEntry[] = [
  {
    group: 'Financeiro',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    items: [
      { label: 'Lançamentos',    href: '/' },
      { label: 'Caixa',          href: '/caixa' },
      { label: 'Fluxo de Caixa', href: '/fluxo-caixa' },
      { label: 'Plano de Contas',href: '/plano-contas' },
      { label: 'Centro de Custo',href: '/centro-custo' },
      { label: 'Importar Planilha', href: '/importar' },
    ],
  },
  { label: 'Usuários', href: '/usuarios' },
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  function isOpen(group: string) {
    return collapsed[group] !== true;
  }

  return (
    <aside className="w-56 shrink-0 min-h-screen bg-[#00193c] text-white flex flex-col">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-[#001530] flex flex-col items-center gap-2">
        <Image
          src="/logo.png"
          alt="Zanella Inc"
          width={72}
          height={72}
          className="rounded-xl object-contain"
          priority
        />
        <div className="text-center">
          <h1 className="text-sm font-bold tracking-wide leading-tight">Zanella Inc</h1>
          <p className="text-white text-xs mt-0.5">Sistema ERP</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {nav.map(entry => {
          if (isGroup(entry)) {
            const open = isOpen(entry.group);
            const groupActive = entry.items.some(i => i.href === pathname);
            return (
              <div key={entry.group}>
                {/* Group header */}
                <button
                  onClick={() => setCollapsed(c => ({ ...c, [entry.group]: !open }))}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                    groupActive && !open
                      ? 'text-white bg-[#001a3e]'
                      : 'text-white hover:text-[#ff820d] hover:bg-[#ff820d]/20'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {entry.icon}
                    <span>{entry.group}</span>
                  </div>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Group items */}
                {open && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-[#001a3e] flex flex-col gap-0.5">
                    {entry.items.map(item => (
                      <button
                        key={item.href}
                        onClick={() => router.push(item.href)}
                        className={`w-full text-left px-3 py-2 text-sm rounded-lg transition ${
                          pathname === item.href
                            ? 'bg-[#ff820d] text-white font-semibold'
                            : 'text-white hover:bg-[#ff820d]/20 hover:text-[#ff820d]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          // Standalone item
          return (
            <button
              key={entry.href}
              onClick={() => router.push(entry.href)}
              className={`w-full text-left px-3 py-2 text-sm font-medium rounded-lg transition flex items-center gap-2 ${
                pathname === entry.href
                  ? 'bg-[#ff820d] text-white font-semibold'
                  : 'text-white hover:bg-[#ff820d]/20 hover:text-[#ff820d]'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {entry.label}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-2 py-4 border-t border-[#001530]">
        <button
          onClick={handleLogout}
          className="w-full text-left text-sm text-white hover:text-[#ff820d] hover:bg-[#ff820d]/20 px-3 py-2 rounded-lg transition flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sair
        </button>
      </div>
    </aside>
  );
}
