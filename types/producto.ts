export type Tipo = "dulce" | "salado" | "bebida" | "material" | "combo"
export type Disponibilidad = "disponible" | "no-disponible"

export interface Producto {
  id: string
  nombre: string
  categoria: string
  tipo: Tipo
  precio: number
  disponible: boolean
  imagen: string
  descripcion: string
  vendidos: number
  cantidad?: number
  contable?: boolean
  proveedorId?: string
  precioCosto?: number
  precioUber?: number
  precioPedidosYa?: number
  historialCostos?: number[]
  sucursalId?: string | null
  sucursalNombre?: string | null
}

export const tipoLabel: Record<Tipo, string> = {
  dulce: "Dulce",
  salado: "Salado",
  bebida: "Bebida",
  material: "Material",
  combo: "Combo",
}
