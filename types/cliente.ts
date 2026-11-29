export interface Cliente {
  id: string
  nombre: string
  telefono: string
  correo: string
  direccion: string
  taxId?: string | null
  taxIdType?: "RNC" | "CEDULA" | "PASAPORTE" | null
  businessName?: string | null
  balance: number
  ultimaCompra: string
  activo: boolean
  nota?: string
  totalComprado: number
  totalPagado: number
  ultimoPago: string
}
