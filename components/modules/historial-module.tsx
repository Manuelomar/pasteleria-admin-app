"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Search,
  History,
  CalendarIcon,
  TrendingUp,
  Package,
  ShoppingCart,
  ChevronDown,
  X,
  Building2,
  FileCheck2,
  RefreshCw,
  Download,
  Printer,
  MoreHorizontal,
  FileMinus2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { API_URL } from "@/services/api.config"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LoadingOverlay } from "@/components/ui/loading-overlay"
import { AppPagination } from "@/components/ui/app-pagination"
import { currency, type Producto, type Usuario, type Sucursal } from "@/types"
import { api } from "@/services"

type Vista = "producto" | "venta"

const METODO_LABEL: Record<string, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  uberEats: "UberEats",
  pedidosYa: "Pedidos Ya",
}

const ESTADO_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pagado:    { label: "Pagado",    variant: "default"     },
  parcial:   { label: "Parcial",   variant: "secondary"   },
  pendiente: { label: "Pendiente", variant: "destructive" },
}

interface HistorialVentaRow {
  id: string
  fecha: string
  factura: string
  clienteNombre: string
  totalItems: number
  subtotal: number
  descuento: number
  impuesto: number
  total: number
  metodoPago: string
  estadoPago: string
  montoPagado: number
  balance: number
  isElectronicInvoice?: boolean
  ecfType?: string | null
  ecfNumber?: string | null
  ecfStatus?: string | null
  ecfStatusName?: string | null
  ecfStatusMessage?: string | null
  ecfSecurityCode?: string | null
  buyerTaxId?: string | null
  buyerName?: string | null
}

function getEcfBadge(status?: string | null, statusName?: string | null): {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline"
} {
  if (status === "ACCEPTED") return { label: statusName || "Aprobado", variant: "default" }
  if (status === "CONDITIONAL_ACCEPTED") return { label: statusName || "Aprobado Cond.", variant: "secondary" }
  if (status === "REJECTED" || status === "FAILED" || status === "ERROR" || status === "SIGN_FAILED") {
    return { label: statusName || status, variant: "destructive" }
  }
  if (status === "PENDING") return { label: statusName || "Pendiente DGII", variant: "secondary" }
  return { label: statusName || status || "Reservado", variant: "outline" }
}

function formatFecha(fecha: string | Date) {
  return new Date(fecha).toLocaleString("es-DO", {
    timeZone: "America/Santo_Domingo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).replace(",", "")
}

export function HistorialModule() {
  const [desde, setDesde] = useState<string>("")
  const [hasta, setHasta] = useState<string>("")
  const [productosIds, setProductosIds] = useState<string[]>([])
  const [searchProducto, setSearchProducto] = useState("")
  const [isProductoDropdownOpen, setIsProductoDropdownOpen] = useState(false)
  const [estadoPago, setEstadoPago] = useState<string>("pagadas")
  const [ventaSearch, setVentaSearch] = useState<string>("")
  const [vista, setVista] = useState<Vista>("producto")

  const [currentUser, setCurrentUser] = useState<Usuario | null>(null)
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [selectedSucursal, setSelectedSucursal] = useState<string>("todas")

  const [productos, setProductos] = useState<Producto[]>([])
  const [historial, setHistorial] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingFiltro, setIsLoadingFiltro] = useState(false)
  
  const [totalCantidad, setTotalCantidad] = useState(0)
  const [totalGenerado, setTotalGenerado] = useState(0)
  const [totalGanancia, setTotalGanancia] = useState(0)

  // Paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Acciones e-CF
  const [emitTargetVenta, setEmitTargetVenta] = useState<HistorialVentaRow | null>(null)
  const [emitEcfType, setEmitEcfType] = useState<"32" | "31">("32")
  const [emitBuyerTaxId, setEmitBuyerTaxId] = useState("")
  const [emitBuyerName, setEmitBuyerName] = useState("")
  const [isEmittingEcf, setIsEmittingEcf] = useState(false)

  const [creditTargetVenta, setCreditTargetVenta] = useState<HistorialVentaRow | null>(null)
  const [cnReasonId, setCnReasonId] = useState<1 | 2 | 3 | 4>(1)
  const [cnReasonDesc, setCnReasonDesc] = useState("ANULA COMPROBANTE")
  const [cnCustomAmount, setCnCustomAmount] = useState("")
  const [isIssuingCn, setIsIssuingCn] = useState(false)
  const [syncingVentaId, setSyncingVentaId] = useState<string | null>(null)

  useEffect(() => {
    api.auth.getMe().then((user) => {
      setCurrentUser(user)
      if (user.rol === "superadmin") {
        api.sucursales.getAll().then(setSucursales).catch(console.error)
      } else {
        setSelectedSucursal(user.sucursalId || "todas")
      }
    }).catch(console.error)

    api.productos.getAll()
      .then(res => setProductos(res.filter((p: any) => p.tipo !== 'material')))
      .catch((err) => console.error("Error al cargar productos", err))
  }, [])

  const getUniqueProducts = () => {
    const unique: Producto[] = [];
    const seen = new Set<string>();
    for (const p of productos) {
      const name = p.nombre.toLowerCase().trim();
      if (!seen.has(name)) {
        seen.add(name);
        unique.push(p);
      }
    }
    return unique;
  }

  const toggleProductName = (
    productName: string, 
    selectedIds: string[], 
    setSelectedIds: (ids: string[]) => void
  ) => {
    const normalizedName = productName.toLowerCase().trim();
    const matchingIds = productos
      .filter(p => p.nombre.toLowerCase().trim() === normalizedName)
      .map(p => p.id);
    
    const isSelected = matchingIds.every(id => selectedIds.includes(id)) && matchingIds.length > 0;
    
    if (isSelected) {
      setSelectedIds(selectedIds.filter(id => !matchingIds.includes(id)));
    } else {
      const newIds = new Set(selectedIds);
      matchingIds.forEach(id => newIds.add(id));
      setSelectedIds(Array.from(newIds));
    }
  }

  const loadHistorial = (
    desdeVal?: string,
    hastaVal?: string,
    prodId?: string,
    page: number = 1,
    estadoPagoVal: string = "pagadas",
    newPageSize?: number,
    ventaSearchVal?: string,
    vistaVal?: Vista,
    sucursalVal?: string,
  ) => {
    setIsLoadingFiltro(true)
    const ps = newPageSize ?? pageSize
    const vs = vistaVal ?? vista
    const activeSucursal = sucursalVal ?? selectedSucursal
    const sucursalToQuery = currentUser?.rol === "superadmin"
      ? (activeSucursal === "todas" ? undefined : activeSucursal)
      : (currentUser?.sucursalId || undefined)

    if (vs === "venta") {
      api.ventas.getHistorialVentas(desdeVal, hastaVal, estadoPagoVal, ventaSearchVal ?? ventaSearch, page, ps, sucursalToQuery)
        .then((res: any) => {
          setHistorial(res.data)
          setTotalItems(res.total)
          setTotalPages(res.totalPages)
          setCurrentPage(res.page)
          setTotalCantidad(0)
          setTotalGenerado(res.overallTotal || 0)
          setTotalGanancia(0)
        })
        .catch((err) => {
          console.error("Error al cargar el historial de ventas", err)
          toast.error("Hubo un error cargando el historial de ventas")
        })
        .finally(() => {
          setIsLoading(false)
          setIsLoadingFiltro(false)
        })
    } else {
      api.ventas.getHistorialProductos(desdeVal, hastaVal, prodId, page, ps, estadoPagoVal, ventaSearchVal ?? ventaSearch, sucursalToQuery)
        .then((res: any) => {
          setHistorial(res.data)
          setTotalItems(res.total)
          setTotalPages(res.totalPages)
          setCurrentPage(res.page)
          setTotalCantidad(res.overallCantidad)
          setTotalGenerado(res.overallTotal)
          setTotalGanancia(res.overallGanancia || 0)
        })
        .catch((err) => {
          console.error("Error al cargar el historial", err)
          toast.error("Hubo un error cargando el historial de productos")
        })
        .finally(() => {
          setIsLoading(false)
          setIsLoadingFiltro(false)
        })
    }
  }

  // Carga inicial
  useEffect(() => {
    loadHistorial(desde, hasta, "all", 1, estadoPago)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFiltrar = () => {
    setCurrentPage(1)
    const prodIdParam = productosIds.length > 0 ? productosIds.join(",") : "all"
    loadHistorial(desde, hasta, prodIdParam, 1, estadoPago, undefined, ventaSearch)
  }

  const handleLimpiar = () => {
    setDesde("")
    setHasta("")
    setProductosIds([])
    setEstadoPago("pagadas")
    setVentaSearch("")
    if (currentUser?.rol === "superadmin") {
      setSelectedSucursal("todas")
    }
    setCurrentPage(1)
    loadHistorial("", "", "all", 1, "pagadas", undefined, "", undefined, currentUser?.rol === "superadmin" ? "todas" : undefined)
  }

  const handleVistaChange = (v: Vista) => {
    setVista(v)
    setCurrentPage(1)
    setHistorial([])
    const prodIdParam = productosIds.length > 0 ? productosIds.join(",") : "all"
    loadHistorial(desde, hasta, prodIdParam, 1, estadoPago, undefined, ventaSearch, v)
  }

  // Load when page changes
  useEffect(() => {
    if (!isLoading) {
      const prodIdParam = productosIds.length > 0 ? productosIds.join(",") : "all"
      loadHistorial(desde, hasta, prodIdParam, currentPage, estadoPago, undefined, ventaSearch)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage])

  useEffect(() => {
    if (!isLoading) {
      const prodIdParam = productosIds.length > 0 ? productosIds.join(",") : "all"
      loadHistorial(desde, hasta, prodIdParam, 1, estadoPago, undefined, ventaSearch, vista, selectedSucursal)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSucursal])

  return (
    <div className="flex flex-col gap-5 relative min-h-[400px]">
      <LoadingOverlay active={isLoading} />
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <p className="text-sm text-muted-foreground">
          Consulta el historial de ventas por producto o por venta, filtrando por rango de fechas, producto específico, número de factura o cliente.
        </p>
        {currentUser && currentUser.rol !== "superadmin" && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card/60 text-xs font-medium text-muted-foreground shrink-0">
            <Building2 className="size-3.5 text-primary" />
            <span>Sucursal: <strong className="text-foreground">{currentUser.sucursalNombre || "Sucursal Local"}</strong></span>
          </div>
        )}
      </div>

      <Card className="border-border bg-card/50 shadow-sm overflow-visible">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-1.5 flex-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Desde
              </label>
              <Input
                type="date"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-1.5 flex-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Hasta
              </label>
              <Input
                type="date"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Filtro por producto — solo visible en modo producto */}
            {vista === "producto" && (
              <div className="flex flex-col gap-1.5 flex-[1.5]">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Producto
                </label>
                <div className="relative">
                  <div 
                    className="flex w-full items-center justify-between rounded-md border border-input bg-transparent px-3 h-10 text-sm shadow-sm cursor-pointer hover:bg-accent/50"
                    onClick={() => setIsProductoDropdownOpen(!isProductoDropdownOpen)}
                  >
                    <span className="truncate">
                      {productosIds.length === 0 
                        ? "Todos los productos" 
                        : `${Array.from(new Set(productosIds.map(id => productos.find(p => p.id === id)?.nombre).filter(Boolean))).length} producto(s) seleccionado(s)`}
                    </span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </div>

                  {isProductoDropdownOpen && (
                    <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-md p-1">
                      <div className="p-1 pb-2 border-b">
                        <Input
                          placeholder="Buscar producto..."
                          value={searchProducto}
                          onChange={(e) => setSearchProducto(e.target.value)}
                          className="h-8"
                          autoFocus
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto p-1">
                        <div 
                          className="flex items-center space-x-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground"
                          onClick={() => {
                            setProductosIds([]);
                            setIsProductoDropdownOpen(false);
                          }}
                        >
                          Todos los productos (Limpiar)
                        </div>
                        {getUniqueProducts()
                          .filter(p => p.nombre.toLowerCase().includes(searchProducto.toLowerCase()))
                          .map(p => {
                            const matchingIds = productos
                              .filter(prod => prod.nombre.toLowerCase().trim() === p.nombre.toLowerCase().trim())
                              .map(prod => prod.id);
                            const isSelected = matchingIds.every(id => productosIds.includes(id)) && matchingIds.length > 0;
                            
                            return (
                              <div 
                                key={p.nombre} 
                                className="flex items-center space-x-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground"
                                onClick={() => toggleProductName(p.nombre, productosIds, setProductosIds)}
                              >
                                <Checkbox 
                                  checked={isSelected} 
                                  onCheckedChange={() => {}} 
                                  className="pointer-events-none"
                                />
                                <span>{p.nombre}</span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
                
                {productosIds.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {Array.from(new Set(productosIds.map(id => productos.find(p => p.id === id)?.nombre).filter(Boolean))).map(nombre => (
                        <Badge key={nombre} variant="secondary" className="flex items-center gap-1.5 py-0.5 px-2 text-xs">
                          {nombre}
                          <button 
                            onClick={() => toggleProductName(nombre as string, productosIds, setProductosIds)}
                            className="ml-1 rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Búsqueda por factura / cliente — siempre visible */}
            <div className="flex flex-col gap-1.5 flex-[1.5]">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Venta / Cliente
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Nº factura o cliente..."
                  value={ventaSearch}
                  onChange={(e) => setVentaSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleFiltrar() }}
                  className="pl-9 w-full"
                />
              </div>
            </div>

            {currentUser?.rol === "superadmin" && (
              <div className="flex flex-col gap-1.5 flex-1 min-w-[160px]">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Sucursal
                </label>
                <Select value={selectedSucursal} onValueChange={(val) => setSelectedSucursal(val || "todas")}>
                  <SelectTrigger className="w-full">
                    <Building2 className="size-4 text-muted-foreground mr-1.5 shrink-0" />
                    <SelectValue placeholder="Todas">
                      {selectedSucursal === "todas"
                        ? "Todas las sucursales"
                        : sucursales.find((s) => s.id === selectedSucursal)?.nombre || "Sucursal"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas las sucursales</SelectItem>
                    {sucursales.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nombre} ({s.codigo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex flex-col gap-1.5 flex-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Estado Pago
              </label>
              <Select value={estadoPago} onValueChange={(val) => setEstadoPago(val || "pagadas")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pagadas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  <SelectItem value="pagadas">Pagadas</SelectItem>
                  <SelectItem value="pendientes">Pendientes de Pago</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-2 sm:mt-0">
              <Button onClick={handleLimpiar} variant="outline" className="w-full sm:w-auto">
                Limpiar
              </Button>
              <Button onClick={handleFiltrar} className="w-full sm:w-auto" disabled={isLoadingFiltro}>
                {isLoadingFiltro ? "Cargando..." : "Filtrar"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Toggle de vista */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Vista:</span>
        <Button
          variant={vista === "producto" ? "default" : "outline"}
          size="sm"
          onClick={() => handleVistaChange("producto")}
          className="gap-1.5"
        >
          <Package className="size-4" />
          Por Producto
        </Button>
        <Button
          variant={vista === "venta" ? "default" : "outline"}
          size="sm"
          onClick={() => handleVistaChange("venta")}
          className="gap-1.5"
        >
          <ShoppingCart className="size-4" />
          Por Venta
        </Button>
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vista === "producto" && (
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-sm">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <History className="size-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Productos Vendidos</span>
                <span className="font-heading text-2xl font-bold text-primary">{totalCantidad}</span>
              </div>
            </CardContent>
          </Card>
        )}
        {vista === "venta" && (
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-sm">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShoppingCart className="size-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ventas Encontradas</span>
                <span className="font-heading text-2xl font-bold text-primary">{totalItems}</span>
              </div>
            </CardContent>
          </Card>
        )}
        <Card className="border-border bg-card/50 shadow-sm">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Search className="size-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ingresos</span>
              <span className="font-heading text-2xl font-bold text-foreground">{currency(totalGenerado)}</span>
            </div>
          </CardContent>
        </Card>
        {vista === "producto" && (
          <Card className="border-border bg-card/50 shadow-sm">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="size-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ganancia</span>
                <span className="font-heading text-2xl font-bold text-foreground">{currency(totalGanancia)}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="overflow-hidden p-0 relative min-h-[300px]">
        <LoadingOverlay active={isLoadingFiltro && !isLoading} />
        <div className="overflow-x-auto w-full">

          {/* TABLA: Por Producto */}
          {vista === "producto" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="hidden md:table-cell">Factura</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-center">Cantidad</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Precio</TableHead>
                  <TableHead className="text-right">Precio de venta</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historial.length > 0 ? (
                  historial.map((item, index) => (
                    <TableRow key={item.id || index}>
                      <TableCell className="whitespace-nowrap">{item.fecha ? formatFecha(item.fecha) : "-"}</TableCell>
                      <TableCell className="hidden md:table-cell font-medium">{item.factura}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{item.clienteNombre}</TableCell>
                      <TableCell className="font-semibold text-primary">{item.producto}</TableCell>
                      <TableCell className="text-center font-bold">{item.cantidad}</TableCell>
                      <TableCell className="text-right hidden md:table-cell">{currency(item.precio)}</TableCell>
                      <TableCell className="text-right font-bold">{currency(item.total)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      No se encontraron registros de ventas con los filtros seleccionados.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          {/* TABLA: Por Venta */}
          {vista === "venta" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Factura</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-center hidden sm:table-cell">Productos</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Subtotal</TableHead>
                  <TableHead className="text-right hidden lg:table-cell">ITBIS</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="hidden md:table-cell">Método</TableHead>
                  <TableHead>e-CF / DGII</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historial.length > 0 ? (
                  (historial as HistorialVentaRow[]).map((v, index) => {
                    const estadoInfo = ESTADO_BADGE[v.estadoPago] ?? { label: v.estadoPago, variant: "outline" as const }
                    const ecfBadge = v.ecfNumber ? getEcfBadge(v.ecfStatus, v.ecfStatusName) : null
                    const isPlatformSale =
                      v.metodoPago === "uberEats" || v.metodoPago === "pedidosYa"
                    const canEmitEcf =
                      !isPlatformSale &&
                      (!v.ecfNumber ||
                        v.ecfStatus === "SIGN_FAILED" ||
                        v.ecfStatus === "REJECTED" ||
                        v.ecfStatus === "FAILED")
                    const canIssueCreditNote =
                      Boolean(v.ecfNumber) &&
                      v.ecfType !== "34" &&
                      (v.ecfStatus === "ACCEPTED" || v.ecfStatus === "CONDITIONAL_ACCEPTED")

                    return (
                      <TableRow key={v.id || index}>
                        <TableCell className="whitespace-nowrap">{v.fecha ? formatFecha(v.fecha) : "-"}</TableCell>
                        <TableCell className="font-medium">{v.factura}</TableCell>
                        <TableCell className="max-w-[160px] truncate">
                          {v.clienteNombre || (v.metodoPago === 'pedidosYa' ? 'Pedidos Ya' : v.metodoPago === 'uberEats' ? 'Uber Eats' : "Cliente General")}
                        </TableCell>
                        <TableCell className="text-center hidden sm:table-cell">
                          <span className="inline-flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold px-2 py-0.5">
                            {v.totalItems}
                          </span>
                        </TableCell>
                        <TableCell className="text-right hidden md:table-cell">{currency(v.subtotal)}</TableCell>
                        <TableCell className="text-right hidden lg:table-cell">{currency(v.impuesto)}</TableCell>
                        <TableCell className="text-right font-bold">{currency(v.total)}</TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{METODO_LABEL[v.metodoPago] ?? v.metodoPago}</TableCell>
                        <TableCell>
                          {v.ecfNumber && ecfBadge ? (
                            <div className="flex flex-col gap-0.5">
                              <span className="font-mono text-xs font-medium">{v.ecfNumber}</span>
                              <Badge variant={ecfBadge.variant} className="w-fit text-[10px] px-1.5 py-0">
                                {ecfBadge.label}
                              </Badge>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Interna</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={estadoInfo.variant}>{estadoInfo.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button variant="ghost" size="icon">
                                  {syncingVentaId === v.id ? (
                                    <RefreshCw className="size-4 animate-spin" />
                                  ) : (
                                    <MoreHorizontal className="size-4" />
                                  )}
                                  <span className="sr-only">Acciones</span>
                                </Button>
                              }
                            />
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => window.open(`${API_URL}/ventas/${v.id}/print`, "_blank")}
                              >
                                <Printer className="size-4" />
                                Imprimir ticket
                              </DropdownMenuItem>
                              {canEmitEcf ? (
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEmitTargetVenta(v)
                                    setEmitEcfType((v.ecfType === "31" ? "31" : "32"))
                                    setEmitBuyerTaxId(v.buyerTaxId || "")
                                    setEmitBuyerName(v.buyerName || v.clienteNombre || "")
                                  }}
                                >
                                  <FileCheck2 className="size-4" />
                                  {v.ecfNumber ? "Reintentar e-CF" : "Emitir e-CF"}
                                </DropdownMenuItem>
                              ) : null}
                              {v.ecfNumber ? (
                                <DropdownMenuItem
                                  onClick={async () => {
                                    setSyncingVentaId(v.id)
                                    try {
                                      const res = await api.electronicInvoicing.syncSaleStatus(v.id)
                                      toast.success(`${res.ecfNumber}: ${res.dgiiStatusName || res.status}`)
                                      loadHistorial(
                                        desde,
                                        hasta,
                                        productosIds.length > 0 ? productosIds.join(",") : "all",
                                        currentPage,
                                        estadoPago,
                                        pageSize,
                                        ventaSearch,
                                      )
                                    } catch (err) {
                                      toast.error(err instanceof Error ? err.message : "Error sincronizando DGII")
                                    } finally {
                                      setSyncingVentaId(null)
                                    }
                                  }}
                                >
                                  <RefreshCw className="size-4" />
                                  Actualizar estado DGII
                                </DropdownMenuItem>
                              ) : null}
                              {v.ecfNumber && v.ecfSecurityCode ? (
                                <DropdownMenuItem
                                  onClick={() =>
                                    api.electronicInvoicing
                                      .downloadSalePdf(v.id, v.ecfNumber || v.factura, 1)
                                      .catch((err: unknown) =>
                                        toast.error(err instanceof Error ? err.message : "Error descargando PDF"),
                                      )
                                  }
                                >
                                  <Download className="size-4" />
                                  Descargar PDF Histratos
                                </DropdownMenuItem>
                              ) : null}
                              {canIssueCreditNote ? (
                                <DropdownMenuItem
                                  onClick={() => {
                                    setCreditTargetVenta(v)
                                    setCnReasonId(1)
                                    setCnReasonDesc("ANULA COMPROBANTE")
                                    setCnCustomAmount("")
                                  }}
                                >
                                  <FileMinus2 className="size-4" />
                                  Emitir Nota de Crédito (E34)
                                </DropdownMenuItem>
                              ) : null}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                      No se encontraron ventas con los filtros seleccionados.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

        </div>
        
        {/* Paginación */}
        {totalItems > 0 && (
          <div className="p-4 border-t border-border bg-card/50">
            <AppPagination
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                const prodIdParam = productosIds.length > 0 ? productosIds.join(",") : "all"
                loadHistorial(desde, hasta, prodIdParam, 1, estadoPago, size, ventaSearch)
              }}
              itemName="registros"
            />
          </div>
        )}
      </Card>

      {/* Modal Emitir e-CF */}
      <Dialog open={Boolean(emitTargetVenta)} onOpenChange={(o) => !o && setEmitTargetVenta(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Emitir Comprobante Fiscal Electrónico</DialogTitle>
            <DialogDescription>
              Venta {emitTargetVenta?.factura} · Total {currency(emitTargetVenta?.total ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Field>
              <FieldLabel>Tipo de Comprobante</FieldLabel>
              <Select
                value={emitEcfType}
                onValueChange={(val) => setEmitEcfType(val === "31" ? "31" : "32")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tipo">
                    {emitEcfType === "31" ? "E31 - Crédito Fiscal Electrónica" : "E32 - Consumo Electrónica"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="32">E32 - Consumo Electrónica</SelectItem>
                  <SelectItem value="31">E31 - Crédito Fiscal Electrónica</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>RNC o Cédula Comprador {emitEcfType === "31" ? "(Obligatorio)" : "(Opcional)"}</FieldLabel>
              <Input
                placeholder="Ej: 130000000"
                value={emitBuyerTaxId}
                onChange={(e) => setEmitBuyerTaxId(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel>Nombre o Razón Social</FieldLabel>
              <Input
                placeholder="CONSUMIDOR FINAL"
                value={emitBuyerName}
                onChange={(e) => setEmitBuyerName(e.target.value)}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmitTargetVenta(null)}>
              Cancelar
            </Button>
            <Button
              disabled={isEmittingEcf}
              onClick={async () => {
                if (!emitTargetVenta) return
                setIsEmittingEcf(true)
                try {
                  const res = await api.electronicInvoicing.emitForSale(emitTargetVenta.id, {
                    ecfType: emitEcfType,
                    buyerTaxId: emitBuyerTaxId.replace(/\D/g, "") || undefined,
                    buyerName: emitBuyerName.trim() || undefined,
                  })
                  toast.success(`e-CF emitido: ${res.ecfNumber}`)
                  setEmitTargetVenta(null)
                  loadHistorial(
                    desde,
                    hasta,
                    productosIds.length > 0 ? productosIds.join(",") : "all",
                    currentPage,
                    estadoPago,
                    pageSize,
                    ventaSearch,
                  )
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Error emitiendo e-CF")
                } finally {
                  setIsEmittingEcf(false)
                }
              }}
            >
              {isEmittingEcf ? "Firmando..." : "Firmar y Emitir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Nota de Crédito E34 */}
      <Dialog open={Boolean(creditTargetVenta)} onOpenChange={(o) => !o && setCreditTargetVenta(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Emitir Nota de Crédito Electrónica (E34)</DialogTitle>
            <DialogDescription>
              Afecta al comprobante {creditTargetVenta?.ecfNumber} ({currency(creditTargetVenta?.total ?? 0)})
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Field>
              <FieldLabel>Razón de Modificación DGII</FieldLabel>
              <Select
                value={String(cnReasonId)}
                onValueChange={(v) => setCnReasonId((Number(v) as 1 | 2 | 3 | 4) || 1)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Razón">
                    {cnReasonId === 1
                      ? "1 - Anula el NCF modificado"
                      : cnReasonId === 2
                        ? "2 - Corrige texto del comprobante"
                        : cnReasonId === 3
                          ? "3 - Corrige montos del NCF modificado"
                          : "4 - Reemplazo NCF emitido en contingencia"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Anula el NCF modificado</SelectItem>
                  <SelectItem value="2">2 - Corrige texto del comprobante</SelectItem>
                  <SelectItem value="3">3 - Corrige montos del NCF modificado</SelectItem>
                  <SelectItem value="4">4 - Reemplazo NCF emitido en contingencia</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Descripción de la razón</FieldLabel>
              <Input value={cnReasonDesc} onChange={(e) => setCnReasonDesc(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel>Monto personalizado (opcional, vacío = anula total)</FieldLabel>
              <Input
                type="number"
                step="0.01"
                placeholder={String(creditTargetVenta?.total ?? "")}
                value={cnCustomAmount}
                onChange={(e) => setCnCustomAmount(e.target.value)}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreditTargetVenta(null)}>
              Cancelar
            </Button>
            <Button
              disabled={isIssuingCn}
              onClick={async () => {
                if (!creditTargetVenta) return
                setIsIssuingCn(true)
                try {
                  const parsedAmount = cnCustomAmount.trim() ? Number(cnCustomAmount) : undefined
                  const res = await api.electronicInvoicing.issueCreditNote(creditTargetVenta.id, {
                    modificationReasonId: cnReasonId,
                    modificationReasonDesc: cnReasonDesc.trim() || "ANULA COMPROBANTE",
                    customAmount: parsedAmount && parsedAmount > 0 ? parsedAmount : undefined,
                  })
                  toast.success(`Nota de Crédito emitida: ${res.ecfNumber}`)
                  setCreditTargetVenta(null)
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Error emitiendo Nota de Crédito")
                } finally {
                  setIsIssuingCn(false)
                }
              }}
            >
              {isIssuingCn ? "Emitiendo E34..." : "Emitir Nota de Crédito"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
