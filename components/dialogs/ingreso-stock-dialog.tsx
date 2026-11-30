"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PackagePlus, Truck, Building2, DollarSign, Loader2, Sparkles, Plus, Check } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/services"
import { currency, type Producto, type Usuario, type Sucursal, type EstadoPagoEntrega } from "@/types"
import { API_URL } from "@/services/api.config"

export interface IngresoStockDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  producto: Producto | null
  productos?: Producto[]
  sucursales: Sucursal[]
  providers: Usuario[]
  currentUser?: Usuario | null
  defaultSucursalId?: string
  initialModo?: "proveedor" | "manual"
  onSuccess?: () => void
}

export function IngresoStockDialog({
  open,
  onOpenChange,
  producto,
  productos,
  sucursales,
  providers,
  currentUser,
  defaultSucursalId,
  initialModo = "proveedor",
  onSuccess,
}: IngresoStockDialogProps) {
  const isSuperAdmin = currentUser?.rol === "superadmin"

  const [modo, setModo] = useState<"proveedor" | "manual">(initialModo)
  const [modoAjuste, setModoAjuste] = useState<"sumar" | "fijar">("sumar")
  const [activeProduct, setActiveProduct] = useState<Producto | null>(producto)
  const [sucursalId, setSucursalId] = useState<string>("")
  const [proveedorId, setProveedorId] = useState<string>("")
  const [cantidad, setCantidad] = useState<string>("")
  const [precioCosto, setPrecioCosto] = useState<string>("")
  const [estadoPago, setEstadoPago] = useState<EstadoPagoEntrega>("pendiente_pago")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  useEffect(() => {
    if (open) {
      setModo(initialModo || "proveedor")
      setModoAjuste("sumar")
      const prod = producto || (productos && productos.length > 0 ? productos[0] : null)
      setActiveProduct(prod)

      if (prod) {
        const initialSucursalId =
          prod.sucursalId ||
          (defaultSucursalId && defaultSucursalId !== "todas" ? defaultSucursalId : "") ||
          currentUser?.sucursalId ||
          (sucursales.length > 0 ? sucursales[0].id : "")

        setSucursalId(initialSucursalId)
        setProveedorId(providers.length > 0 ? providers[0].id : "")
        setCantidad("")
        setPrecioCosto(
          prod.precioCosto !== undefined && prod.precioCosto !== null
            ? String(prod.precioCosto)
            : ""
        )
        setEstadoPago("pendiente_pago")
      }
    }
  }, [open, producto, productos, defaultSucursalId, currentUser, sucursales, providers, initialModo])

  const handleProductChange = (prodId: string) => {
    const found = productos?.find((p) => p.id === prodId)
    if (found) {
      setActiveProduct(found)
      if (found.sucursalId) {
        setSucursalId(found.sucursalId)
      }
      setPrecioCosto(
        found.precioCosto !== undefined && found.precioCosto !== null
          ? String(found.precioCosto)
          : ""
      )
    }
  }

  if (!activeProduct) return null

  const parsedCantidad = parseInt(cantidad, 10) || 0
  const parsedCosto = parseFloat(precioCosto) || 0
  const totalCosto = parsedCantidad * parsedCosto

  const stockActual = activeProduct.cantidad ?? 0
  const nuevoStockCalculado =
    modoAjuste === "sumar"
      ? stockActual + parsedCantidad
      : parsedCantidad

  const handleSubmitProveedor = async () => {
    if (!sucursalId) {
      toast.error("Debes seleccionar una sucursal de destino")
      return
    }
    if (!proveedorId) {
      toast.error("Debes seleccionar el proveedor que entrega la mercancía")
      return
    }
    if (parsedCantidad <= 0) {
      toast.error("Ingresa una cantidad válida mayor a 0")
      return
    }

    setIsSubmitting(true)
    try {
      await api.entregas.ingresoRapido({
        proveedorId,
        sucursalId,
        productoId: activeProduct.id,
        cantidad: parsedCantidad,
        precioCosto: parsedCosto > 0 ? parsedCosto : undefined,
        estadoPago,
      })

      toast.success(
        `Se ingresaron ${parsedCantidad} unidades de "${activeProduct.nombre}" al stock y se registró la entrega correctamente.`
      )
      if (onSuccess) onSuccess()
      onOpenChange(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al ingresar stock"
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitManual = async () => {
    if (!sucursalId) {
      toast.error("Debes seleccionar una sucursal de destino")
      return
    }
    if (modoAjuste === "sumar" && parsedCantidad <= 0) {
      toast.error("Ingresa una cantidad a agregar mayor a 0")
      return
    }
    if (modoAjuste === "fijar" && parsedCantidad < 0) {
      toast.error("Ingresa una cantidad válida mayor o igual a 0")
      return
    }

    setIsSubmitting(true)
    try {
      const newCantidad = Math.max(0, nuevoStockCalculado)
      const updateData: Partial<Producto> = {
        cantidad: newCantidad,
        disponible: newCantidad > 0 ? true : (activeProduct.disponible ?? true),
      }

      if (parsedCosto > 0) {
        updateData.precioCosto = parsedCosto
      }

      await api.productos.update(activeProduct.id, updateData)

      toast.success(
        modoAjuste === "sumar"
          ? `Se sumaron ${parsedCantidad} unidades a "${activeProduct.nombre}" manualmente. Nuevo stock: ${newCantidad}`
          : `Stock de "${activeProduct.nombre}" actualizado a ${newCantidad} unidades.`
      )
      if (onSuccess) onSuccess()
      onOpenChange(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al actualizar el stock"
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const sucursalNombre =
    sucursales.find((s) => s.id === sucursalId)?.nombre ||
    activeProduct.sucursalNombre ||
    "Sucursal asignada"

  const defaultImg =
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop"
  const imgUrl =
    activeProduct.imagen && activeProduct.imagen.trim() !== "" && activeProduct.imagen !== "null"
      ? activeProduct.imagen.startsWith("data:")
        ? activeProduct.imagen
        : API_URL.replace("/api", "") + activeProduct.imagen
      : defaultImg

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-full ${modo === "proveedor" ? "bg-emerald-500/10 text-emerald-600" : "bg-primary/10 text-primary"}`}>
              {modo === "proveedor" ? <Truck className="size-5" /> : <PackagePlus className="size-5" />}
            </div>
            <div>
              <DialogTitle>
                {modo === "proveedor" ? "Ingreso por Proveedor" : "Agregar Stock Manualmente"}
              </DialogTitle>
              <DialogDescription>
                {modo === "proveedor"
                  ? "Registra la entrega del proveedor y suma el stock a la sucursal."
                  : "Añade stock directamente a tu inventario sin generar entrega ni cuentas por pagar."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Selector de Modo */}
        <div className="grid grid-cols-2 p-1 bg-muted/80 rounded-lg gap-1 border">
          <button
            type="button"
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-all ${
              modo === "proveedor"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setModo("proveedor")}
          >
            <Truck className="size-3.5" />
            Por Proveedor
          </button>
          <button
            type="button"
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-all ${
              modo === "manual"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setModo("manual")}
          >
            <Plus className="size-3.5" />
            Agregar Manualmente
          </button>
        </div>

        {/* Selector de producto si hay múltiples disponibles */}
        {productos && productos.length > 1 && (
          <Field className="mb-1">
            <FieldLabel className="text-xs font-semibold">Producto</FieldLabel>
            <Select
              value={activeProduct.id}
              onValueChange={(val) => val && handleProductChange(val)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar producto..." />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                {productos.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nombre} {p.sucursalNombre ? `(${p.sucursalNombre})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {/* Resumen del producto seleccionado */}
        <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/40">
          <img
            src={imgUrl}
            alt={activeProduct.nombre}
            className="size-14 rounded-md object-cover border"
          />
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm truncate">{activeProduct.nombre}</h4>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              <span>Stock actual: <strong className="text-foreground">{activeProduct.contable === false ? "∞" : stockActual}</strong></span>
              <span>•</span>
              <span>Costo actual: <strong className="text-foreground">{currency(activeProduct.precioCosto || 0)}</strong></span>
            </div>
            <div className="text-[11px] text-muted-foreground truncate mt-0.5">
              📍 {sucursalNombre}
            </div>
          </div>
        </div>

        <FieldGroup className="gap-3 py-1">
          {/* Sucursal de destino */}
          <Field>
            <FieldLabel className="flex items-center gap-1.5 text-xs font-semibold">
              <Building2 className="size-3.5" />
              Sucursal de Destino
            </FieldLabel>
            {isSuperAdmin ? (
              <Select value={sucursalId} onValueChange={(val) => val && setSucursalId(val)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccione sucursal..." />
                </SelectTrigger>
                <SelectContent>
                  {sucursales.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nombre} ({s.codigo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="text-sm p-2 rounded-md bg-muted border">
                {currentUser?.sucursalNombre || sucursalNombre}
              </div>
            )}
          </Field>

          {/* VISTA SEGÚN MODO */}
          {modo === "proveedor" ? (
            <>
              {/* Proveedor que entrega */}
              <Field>
                <FieldLabel className="flex items-center gap-1.5 text-xs font-semibold">
                  <Truck className="size-3.5" />
                  Proveedor
                </FieldLabel>
                <Select value={proveedorId} onValueChange={(val) => val && setProveedorId(val)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar proveedor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((prov) => (
                      <SelectItem key={prov.id} value={prov.id}>
                        {prov.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {/* Cantidad y Costo */}
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel className="text-xs font-semibold">Cantidad a Ingresar</FieldLabel>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Ej. 10"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    autoFocus
                  />
                </Field>

                <Field>
                  <FieldLabel className="flex items-center gap-1 text-xs font-semibold">
                    <DollarSign className="size-3.5" />
                    Costo Unitario
                  </FieldLabel>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={precioCosto}
                    onChange={(e) => setPrecioCosto(e.target.value)}
                  />
                </Field>
              </div>

              {/* Estado de pago */}
              <Field>
                <FieldLabel className="text-xs font-semibold">Estado de Pago de la Entrega</FieldLabel>
                <Select
                  value={estadoPago}
                  onValueChange={(val) => val && setEstadoPago(val as EstadoPagoEntrega)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendiente_pago">
                      Pendiente de Pago (Cuentas por Pagar)
                    </SelectItem>
                    <SelectItem value="pagado">
                      Pagado al Contado
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              {/* Total calculado */}
              {parsedCantidad > 0 && parsedCosto > 0 && (
                <div className="flex items-center justify-between p-2.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <span className="text-muted-foreground font-medium">Total de la Entrega:</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-bold text-sm">{currency(totalCosto)}</span>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Modo de ajuste manual */}
              <div className="flex flex-col gap-1.5">
                <FieldLabel className="text-xs font-semibold">Tipo de Ajuste</FieldLabel>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={modoAjuste === "sumar" ? "default" : "outline"}
                    className="h-8 text-xs font-medium"
                    onClick={() => setModoAjuste("sumar")}
                  >
                    + Sumar al stock
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={modoAjuste === "fijar" ? "default" : "outline"}
                    className="h-8 text-xs font-medium"
                    onClick={() => setModoAjuste("fijar")}
                  >
                    Fijar stock exacto
                  </Button>
                </div>
              </div>

              {/* Cantidad y Costo */}
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel className="text-xs font-semibold">
                    {modoAjuste === "sumar" ? "Cantidad a Agregar" : "Nuevo Stock"}
                  </FieldLabel>
                  <Input
                    type="number"
                    min={modoAjuste === "sumar" ? "1" : "0"}
                    placeholder={modoAjuste === "sumar" ? "Ej. 5" : String(stockActual)}
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    autoFocus
                  />
                </Field>

                <Field>
                  <FieldLabel className="flex items-center gap-1 text-xs font-semibold">
                    <DollarSign className="size-3.5" />
                    Costo (opcional)
                  </FieldLabel>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder={activeProduct.precioCosto ? String(activeProduct.precioCosto) : "0.00"}
                    value={precioCosto}
                    onChange={(e) => setPrecioCosto(e.target.value)}
                  />
                </Field>
              </div>

              {/* Previsualización del stock */}
              <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/60 border text-xs">
                <div className="flex flex-col">
                  <span className="text-muted-foreground text-[11px]">Stock actual</span>
                  <span className="font-semibold text-foreground text-sm">{stockActual}</span>
                </div>
                <div className="text-muted-foreground font-bold">➔</div>
                <div className="flex flex-col items-end">
                  <span className="text-muted-foreground text-[11px]">Nuevo stock resultante</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {parsedCantidad !== 0 || cantidad !== "" ? nuevoStockCalculado : stockActual}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded-md bg-primary/5 border border-primary/15 text-[11px] text-muted-foreground">
                <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
                <span>
                  Este ajuste se aplicará directamente sobre el inventario del producto. No genera cuentas por pagar ni órdenes de entrega con proveedores.
                </span>
              </div>
            </>
          )}
        </FieldGroup>

        <DialogFooter className="gap-2 sm:gap-0 mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>

          {modo === "proveedor" ? (
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleSubmitProveedor}
              disabled={isSubmitting || parsedCantidad <= 0 || !proveedorId || !sucursalId}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                "Ingresar al Stock"
              )}
            </Button>
          ) : (
            <Button
              type="button"
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={handleSubmitManual}
              disabled={
                isSubmitting ||
                (modoAjuste === "sumar" ? parsedCantidad <= 0 : (parsedCantidad < 0 || cantidad === "")) ||
                !sucursalId
              }
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Actualizando...
                </>
              ) : (
                modoAjuste === "sumar" ? "Sumar al Stock" : "Actualizar Stock"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
