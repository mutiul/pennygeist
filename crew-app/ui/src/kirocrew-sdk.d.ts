declare module '@kirocrew/app-sdk' {
  export interface ChatLaunchOptions {
    agent?: string
    message?: string
    slotKey?: string
    autoSend?: boolean
  }
  export function useChatLauncher(): { openChat: (opts?: ChatLaunchOptions) => void }
}

declare module '@kirocrew/app-sdk/ui' {
  import type { ButtonHTMLAttributes, ComponentType, ReactNode } from 'react'

  export const Btn: ComponentType<
    ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean; primary?: boolean }
  >
  export const Badge: ComponentType<{ children?: ReactNode; variant?: string; className?: string }>
  export const Card: ComponentType<{ children?: ReactNode; className?: string }>
  export const CardTitle: ComponentType<{ children?: ReactNode; className?: string }>
  export const PageHeader: ComponentType<{ title: string; subtitle?: string; actions?: ReactNode }>
  export const StatCard: ComponentType<{ label: string; value: string | number; accent?: boolean; sub?: string }>
  export const MarkdownRenderer: ComponentType<{ content: string }>
  export const ErrorNotice: ComponentType<{
    message?: string | null
    title?: string
    onDismiss?: () => void
  }>
}
