import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function currency(n: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0)
  return `RD$ ${formatted}`
}

export function formatDate(dateInput: string | Date) {
  if (!dateInput) return "N/A"
  const d = new Date(dateInput)
  const day = d.getDate().toString().padStart(2, '0')
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

export function formatDateTime(dateInput: string | Date) {
  if (!dateInput) return "N/A"
  const d = new Date(dateInput)
  const day = d.getDate().toString().padStart(2, '0')
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  const hours = d.getHours().toString().padStart(2, '0')
  const minutes = d.getMinutes().toString().padStart(2, '0')
  return `${day}/${month}/${year} ${hours}:${minutes}`
}

export function getProductoImageUrl(imagen?: string | null): string {
  if (!imagen || imagen.trim() === '' || imagen === 'null' || imagen === 'undefined') {
    return '/placeholder.svg'
  }
  if (
    imagen.startsWith('http://') ||
    imagen.startsWith('https://') ||
    imagen.startsWith('data:') ||
    imagen.startsWith('blob:')
  ) {
    return imagen
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'
  const baseUrl = apiUrl.replace(/\/api\/?$/, '')
  return `${baseUrl}${imagen.startsWith('/') ? '' : '/'}${imagen}`
}

