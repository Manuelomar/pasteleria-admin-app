"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { Search, Plus, Trash2, Minus, Printer, Save, Eraser, X, Building2, Store, Bike } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import Swal from "sweetalert2"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Field, FieldLabel } from "@/components/ui/field"
import { TipoBadge } from "@/components/badges"
import {
  currency,
  type Tipo,
  type Producto,
  type Cliente,
  type VentaItem,
  type MetodoPago,
  type EstadoPago,
  type Usuario,
  type Sucursal,
} from "@/types"
import { api } from "@/services"
import { AppPagination } from "@/components/ui/app-pagination"
import { Loader } from "@/components/ui/loader"
import { LoadingOverlay } from "@/components/ui/loading-overlay"
import { API_URL } from "@/services/api.config"
import { cn } from "@/lib/utils"

export function VentasModule() {
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null)
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [selectedSucursal, setSelectedSucursal] = useState<string>("")

  const [search, setSearch] = useState("")
  const [tipo, setTipo] = useState<"productos" | Tipo>("productos")
  const [items, setItems] = useState<VentaItem[]>([])
  const [clienteId, setClienteId] = useState<string>("general")
  const [descuento, setDescuento] = useState("0")
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState("0")
  const [aplicarItbis, setAplicarItbis] = useState(false)
  const [canalVenta, setCanalVenta] = useState<"local" | "uberEats" | "pedidosYa">("local")
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("efectivo")
  const [estadoPago, setEstadoPago] = useState<EstadoPago>("pagado")
  const [montoPagado, setMontoPagado] = useState("")
  const [efectivoRecibido, setEfectivoRecibido] = useState("")
  const [uberEatsTotal, setUberEatsTotal] = useState("")
  const [ecfMode, setEcfMode] = useState<"none" | "32" | "31">("none")
  const [buyerTaxId, setBuyerTaxId] = useState("")
  const [buyerName, setBuyerName] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [lastVentaId, setLastVentaId] = useState<string | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const [isLoadingData, setIsLoadingData] = useState(true)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)
  const [fetchedProductos, setFetchedProductos] = useState<Producto[]>([])
  const [fetchedClientes, setFetchedClientes] = useState<Cliente[]>([])

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const loadClientes = () => {
    api.clientes.getAll().then(setFetchedClientes).catch(console.error)
  }

  useEffect(() => {
    api.auth.getMe().then((user) => {
      setCurrentUser(user)
      if (user.rol === "superadmin") {
        api.sucursales.getAll().then((list) => {
          setSucursales(list)
          const defaultSuc = list.find((s) => s.codigo === "AR")?.id || list[0]?.id || ""
          setSelectedSucursal(defaultSuc)
        }).catch(console.error)
      } else {
        setSelectedSucursal(user.sucursalId || "")
      }
    }).catch(console.error)
  }, [])

  const loadProductos = useCallback(() => {
    setIsLoadingData(true)
    const targetSuc = selectedSucursal || undefined
    api.productos.getPaged(currentPage, pageSize, search, tipo, "disponible", "internos", targetSuc)
      .then((res) => {
        setFetchedProductos(res.data)
        setTotalItems(res.total)
        setTotalPages(res.totalPages)
      })
      .catch((err: unknown) => {
        console.error(err)
        toast.error("Error cargando productos")
      })
      .finally(() => setIsLoadingData(false))
  }, [currentPage, pageSize, search, tipo, selectedSucursal])

  useEffect(() => {
    loadClientes()
  }, [])

  useEffect(() => {
    if (clienteId === "general") {
      return
    }
    const found = fetchedClientes.find((c) => c.id === clienteId)
    if (found) {
      setBuyerTaxId(found.taxId ?? "")
      setBuyerName(found.businessName || found.nombre || "")
    }
  }, [clienteId, fetchedClientes])

  useEffect(() => {
    loadProductos()
  }, [loadProductos])

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bizcochao_current_sale")
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.items) setItems(parsed.items)
        if (parsed.clienteId) setClienteId(parsed.clienteId)
        if (parsed.descuento) setDescuento(parsed.descuento)
        if (parsed.descuentoPorcentaje) setDescuentoPorcentaje(parsed.descuentoPorcentaje)
        if (parsed.aplicarItbis !== undefined) setAplicarItbis(parsed.aplicarItbis)
        if (parsed.canalVenta) {
          setCanalVenta(parsed.canalVenta)
          if (parsed.canalVenta !== "local") {
            setEstadoPago("pagado")
          }
        } else if (parsed.metodoPago === "uberEats" || parsed.metodoPago === "pedidosYa") {
          setCanalVenta(parsed.metodoPago)
          setEstadoPago("pagado")
        } else {
          setCanalVenta("local")
        }
        if (parsed.metodoPago) setMetodoPago(parsed.metodoPago)
        if (parsed.estadoPago) setEstadoPago(parsed.estadoPago)
        if (parsed.montoPagado) setMontoPagado(parsed.montoPagado)
        if (parsed.efectivoRecibido) setEfectivoRecibido(parsed.efectivoRecibido)
      }
    } catch (e) {
      console.error("Error loading cart state", e)
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (!isLoaded) return;
    try {
      const stateToSave = {
        items,
        clienteId,
        descuento,
        descuentoPorcentaje,
        aplicarItbis,
        canalVenta,
        metodoPago,
        estadoPago,
        montoPagado,
        efectivoRecibido
      }
      localStorage.setItem("bizcochao_current_sale", JSON.stringify(stateToSave))
    } catch (e) {
      console.error("Error saving cart state", e)
    }
  }, [
    items, clienteId, descuento, descuentoPorcentaje, 
    aplicarItbis, canalVenta, metodoPago, estadoPago, montoPagado, 
    efectivoRecibido, isLoaded
  ])

  const handleSearchChange = (val: string) => {
    setSearch(val)
    setCurrentPage(1)
  }

  const handleTipoChange = (val: "productos" | Tipo) => {
    setTipo(val)
    setCurrentPage(1)
  }

  const filtered = fetchedProductos

  const handleAddStockPrompt = async (prod: Producto) => {
    const ask = await Swal.fire({
      title: 'Stock agotado',
      text: `El producto "${prod.nombre}" no tiene suficiente stock. ¿Deseas añadir más stock ahora?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, añadir stock',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#e11d48'
    });

    if (ask.isConfirmed) {
      const { value: amount } = await Swal.fire({
        title: `Añadir stock`,
        text: `Producto: ${prod.nombre}`,
        input: 'number',
        inputLabel: 'Cantidad a ingresar:',
        inputPlaceholder: 'Ej. 10',
        showCancelButton: true,
        confirmButtonText: 'Añadir',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#e11d48',
        inputValidator: (value) => {
          if (!value || parseInt(value) <= 0) {
            return 'Ingresa una cantidad válida mayor a 0'
          }
          return null;
        }
      });

      if (amount) {
        const added = parseInt(amount);
        const newCantidad = (prod.cantidad ?? 0) + added;
        const newDisponible = newCantidad > 0 ? true : prod.disponible;
        try {
          setIsLoadingData(true);
          await api.productos.update(prod.id, { cantidad: newCantidad, disponible: newDisponible });
          toast.success(`Stock de ${prod.nombre} actualizado a ${newCantidad}`);
          
          setFetchedProductos(prev => prev.map(p => p.id === prod.id ? { ...p, cantidad: newCantidad, disponible: newDisponible } : p));
          loadProductos();
          return true; // Success
        } catch (err) {
          toast.error("Error al actualizar el stock");
        } finally {
          setIsLoadingData(false);
        }
      }
    }
    return false;
  }

  const addItem = async (id: string) => {
    const prod = fetchedProductos.find((p) => p.id === id)
    if (!prod) return
    
    // Check stock safely before using setItems
    const existing = items.find((i) => i.productoId === id)
    const currentQty = existing ? existing.cantidad : 0
    
    if (prod.contable !== false && currentQty + 1 > (prod.cantidad || 0)) {
      if ((prod.cantidad || 0) === 0 || currentQty === (prod.cantidad || 0)) {
         const added = await handleAddStockPrompt(prod);
         if (added) {
             setItems((prevItems) => {
                const ex = prevItems.find((i) => i.productoId === id)
                if (ex) {
                  return prevItems.map((i) =>
                    i.productoId === id ? { ...i, cantidad: i.cantidad + 1 } : i,
                  )
                }
                return [
                  ...prevItems,
                  { productoId: id, nombre: prod.nombre, precio: prod.precio, precioUber: prod.precioUber, precioPedidosYa: prod.precioPedidosYa, cantidad: 1 },
                ]
             })
         }
      } else {
         toast.error(`Solo hay ${prod.cantidad || 0} unidad(es) disponible(s) de ${prod.nombre}`)
      }
      return
    }

    setItems((prev) => {
      if (existing) {
        return prev.map((i) =>
          i.productoId === id ? { ...i, cantidad: i.cantidad + 1 } : i,
        )
      }
      return [
        ...prev,
        { productoId: id, nombre: prod.nombre, precio: prod.precio, precioUber: prod.precioUber, precioPedidosYa: prod.precioPedidosYa, cantidad: 1 },
      ]
    })
  }

  const updateQty = async (id: string, delta: number) => {
    const prod = fetchedProductos.find((p) => p.id === id)
    if (!prod) return

    const existing = items.find((i) => i.productoId === id)
    if (!existing) return

    const newQty = existing.cantidad + delta
    if (prod.contable !== false && delta > 0 && newQty > (prod.cantidad || 0)) {
      if (existing.cantidad === (prod.cantidad || 0)) {
        const added = await handleAddStockPrompt(prod);
        if (added) {
           setItems((prevItems) => {
             return prevItems
                .map((i) =>
                  i.productoId === id ? { ...i, cantidad: Math.max(0, newQty) } : i,
                )
                .filter((i) => i.cantidad > 0)
           })
        }
      } else {
        toast.error(`Solo hay ${prod.cantidad || 0} unidad(es) disponible(s) de ${prod.nombre}`)
      }
      return
    }

    setItems((prev) => {
      return prev
        .map((i) =>
          i.productoId === id ? { ...i, cantidad: Math.max(0, newQty) } : i,
        )
        .filter((i) => i.cantidad > 0)
    })
  }

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.productoId !== id))
  }

  const subtotal = useMemo(
    () => items.reduce((s, i) => {
      let p = Number(i.precio);
      if (canalVenta === "uberEats") {
        p = Number(i.precioUber) || p;
      } else if (canalVenta === "pedidosYa") {
        p = Number(i.precioPedidosYa) || Number(i.precioUber) || p;
      }
      return s + p * i.cantidad;
    }, 0),
    [items, canalVenta],
  )
  const isLocalSale = canalVenta === "local"
  const isEcfSelected = isLocalSale && (ecfMode === "31" || ecfMode === "32")
  const effectiveAplicarItbis = isEcfSelected || aplicarItbis
  const descMonto = Number(descuento) || 0
  const descPorcentaje = Number(descuentoPorcentaje) || 0
  const descPorcentajeMonto = (subtotal * descPorcentaje) / 100
  const descTotal = descMonto + descPorcentajeMonto
  const imp = effectiveAplicarItbis ? (subtotal - descTotal) * 0.18 : 0
  const baseTotal = Math.max(0, subtotal - descTotal + imp)
  
  let total = baseTotal;
  let comisionPlataforma = 0;
  let impuestosPlataforma = 0;
  
  if (canalVenta === "uberEats") {
    comisionPlataforma = baseTotal * 0.3304; // 28% comisión + 18% ITBIS = 33.04%
    total = baseTotal - comisionPlataforma;
  } else if (canalVenta === "pedidosYa") {
    comisionPlataforma = baseTotal * 0.26; // cobran 26%
    impuestosPlataforma = baseTotal * 0.0072; // impuestos 0.72%
    total = baseTotal - comisionPlataforma - impuestosPlataforma;
  }

  const pagado = (canalVenta !== "local" || estadoPago === "pagado") ? total : Number(montoPagado) || 0
  const balance = Math.max(0, total - pagado)
  const devuelta = canalVenta === "local" && metodoPago === "efectivo" && estadoPago === "pagado" && Number(efectivoRecibido) > total 
    ? Number(efectivoRecibido) - total 
    : 0

  const esCredito = clienteId !== "general"

  const limpiar = () => {
    setItems([])
    setDescuento("0")
    setDescuentoPorcentaje("0")
    setAplicarItbis(false)
    setMontoPagado("")
    setEfectivoRecibido("")
    setCanalVenta("local")
    setMetodoPago("efectivo")
    setEstadoPago("pagado")
    setClienteId("general")
    setEcfMode("none")
    setBuyerTaxId("")
    setBuyerName("")
    setMobileCartOpen(false)
  }

  const imprimirFactura = async (id: string) => {
    const iframeId = "print-invoice-iframe"
    let existingIframe = document.getElementById(iframeId) as HTMLIFrameElement
    if (existingIframe) {
      existingIframe.remove()
    }

    const iframe = document.createElement("iframe")
    iframe.id = iframeId
    iframe.style.position = "absolute"
    iframe.style.width = "0px"
    iframe.style.height = "0px"
    iframe.style.border = "none"
    
    document.body.appendChild(iframe)

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/ventas/${id}/print`);
      const html = await res.text();
      
      iframe.onload = () => {
        if (iframe.contentWindow) {
          const originalTitle = document.title;
          const timestamp = new Date().getTime();
          document.title = `Factura_${id}_${timestamp}`;
          iframe.contentWindow.print();
          document.title = originalTitle;
        }
      };
      
      iframe.srcdoc = html;
    } catch (error) {
      console.error("Error al imprimir la factura", error);
    }
  }

  const guardar = async () => {
    if (items.length === 0) {
      toast.error("Agrega al menos un producto a la venta")
      return
    }
    if (canalVenta === "local" && estadoPago !== "pagado" && !esCredito) {
      toast.error("Las ventas a crédito requieren un cliente registrado")
      return
    }

    const requiresBuyerTaxId =
      isEcfSelected && (ecfMode === "31" || (ecfMode === "32" && total >= 250_000))
    const cleanBuyerDigits = buyerTaxId.replace(/\D/g, "")
    if (requiresBuyerTaxId && cleanBuyerDigits.length !== 9 && cleanBuyerDigits.length !== 11) {
      toast.error(
        ecfMode === "31"
          ? "El e-CF Crédito Fiscal (E31) requiere RNC (9 dígitos) o Cédula (11 dígitos) del comprador."
          : "Facturas E32 de RD$ 250,000+ requieren RNC o Cédula del comprador.",
      )
      return
    }
    if (requiresBuyerTaxId && !buyerName.trim()) {
      toast.error("Indica el nombre o razón social del comprador para este comprobante fiscal.")
      return
    }

    const confirmacion = await Swal.fire({
      title: "¿Está seguro?",
      text: "¿Desea procesar el pago de esta venta?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, procesar",
      cancelButtonText: "No, cancelar",
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
    })

    if (!confirmacion.isConfirmed) {
      return
    }
    
    setIsLoading(true)
    try {
      const payloadItems = items.map(i => {
        let finalPrecio = Number(i.precio);
        if (canalVenta === "uberEats") {
          finalPrecio = Number(i.precioUber) || finalPrecio;
        } else if (canalVenta === "pedidosYa") {
          finalPrecio = Number(i.precioPedidosYa) || Number(i.precioUber) || finalPrecio;
        }
        return { ...i, precio: finalPrecio };
      })
      
      const finalSubtotal = subtotal
      const finalImp = isEcfSelected ? imp : (canalVenta === "uberEats" ? 0 : imp)
      const finalDescuento = canalVenta === "uberEats" ? Math.max(0, subtotal - total) : descTotal
      const finalEstadoPago = canalVenta === "local" ? estadoPago : "pagado"
      const finalPagado = finalEstadoPago === "pagado" ? total : (Number(montoPagado) || 0)
      const finalBalance = Math.max(0, total - finalPagado)
      const targetSucursalId = selectedSucursal || currentUser?.sucursalId || null

      const res = await api.ventas.create({
        clienteId: esCredito ? clienteId : undefined,
        cajeroId: currentUser?.id || undefined,
        sucursalId: targetSucursalId,
        subtotal: finalSubtotal,
        descuento: finalDescuento,
        impuesto: finalImp,
        total,
        metodoPago: canalVenta === "local" ? metodoPago : canalVenta,
        estadoPago: finalEstadoPago,
        montoPagado: finalPagado,
        balance: finalBalance,
        items: payloadItems,
        emitElectronicInvoice: isEcfSelected,
        ecfType: isEcfSelected ? ecfMode : undefined,
        buyerTaxId: isEcfSelected && cleanBuyerDigits ? cleanBuyerDigits : undefined,
        buyerName: isEcfSelected && buyerName.trim() ? buyerName.trim() : undefined,
      })
      
      if (res && res.data && res.data.id) {
        setLastVentaId(res.data.id)
      }

      if (res?.ecfError) {
        await Swal.fire({
          title: "Venta Guardada · Error en e-CF",
          text: `La venta se registró localmente, pero no se pudo firmar el e-CF: ${res.ecfError}\n\nPuedes reintentar emitir el comprobante desde Historial.`,
          icon: "warning",
          confirmButtonColor: "#e11d48",
        })
      }

      const ecfNote = res?.data?.ecfNumber ? `\ne-NCF generado: ${res.data.ecfNumber}` : ""
      const printConfirm = await Swal.fire({
        title: "¡Venta Completada!",
        text: `${res.message || "Operación realizada correctamente"}${ecfNote}\n\n¿Desea imprimir la factura?`,
        icon: "success",
        showCancelButton: true,
        confirmButtonText: "Sí, imprimir",
        cancelButtonText: "No, continuar",
        confirmButtonColor: "#e11d48",
        cancelButtonColor: "#6b7280",
      })

      if (printConfirm.isConfirmed && res && res.data && res.data.id) {
        imprimirFactura(res.data.id)
      }

      limpiar()
      loadProductos()
    } catch (err) {
      console.error(err)
      toast.error("Error al guardar la venta")
    } finally {
      setIsLoading(false)
    }
  }

  


  const invoiceBody = (
    <div className="flex flex-col gap-4">

          <Field>
            <FieldLabel>Cliente</FieldLabel>
            <Select value={clienteId} onValueChange={(v) => v !== null && setClienteId(v)}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {clienteId === "general"
                    ? "Venta sin cliente registrado"
                    : fetchedClientes.find((c) => c.id === clienteId)?.nombre || "Seleccione un cliente"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">Venta sin cliente registrado</SelectItem>
                {fetchedClientes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Separator />

          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No hay productos agregados. Selecciona productos del catálogo.
            </p>
          ) : (
            <div className="flex flex-col gap-2 xl:max-h-[300px] xl:overflow-y-auto xl:pr-1">
              {items.map((i) => {
                const prod = fetchedProductos.find(p => p.id === i.productoId)
                let displayPrice = Number(i.precio)
                if (canalVenta === "uberEats") {
                  displayPrice = Number(i.precioUber) || displayPrice;
                } else if (canalVenta === "pedidosYa") {
                  displayPrice = Number(i.precioPedidosYa) || Number(i.precioUber) || displayPrice;
                }
                
                return (
                  <div key={i.productoId} className="flex items-center gap-2 rounded-lg border border-border p-2">
                    <div className="flex flex-1 flex-col">
                      <span className="text-sm font-medium text-foreground">{i.nombre}</span>
                      <span className="text-xs text-muted-foreground">{currency(displayPrice)} c/u</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="size-7" onClick={() => updateQty(i.productoId, -1)}>
                        <Minus className="size-3" />
                      </Button>
                      <span className="w-6 text-center text-sm font-medium">{i.cantidad}</span>
                      <Button variant="outline" size="icon" className="size-7" onClick={() => updateQty(i.productoId, 1)}>
                        <Plus className="size-3" />
                      </Button>
                    </div>
                    <span className="w-16 text-right text-sm font-semibold text-foreground">
                      {currency(displayPrice * i.cantidad)}
                    </span>
                    <Button variant="ghost" size="icon" className="size-7 text-primary" onClick={() => removeItem(i.productoId)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}

          <Separator />
          
          {/* Selector de Canal de Venta */}
          <Field>
            <FieldLabel className="text-xs font-semibold">Canal de Venta</FieldLabel>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-xs font-medium transition cursor-pointer",
                  canalVenta === "local"
                    ? "border-primary bg-primary/10 text-primary shadow-sm font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
                onClick={() => {
                  setCanalVenta("local")
                  setMetodoPago("efectivo")
                }}
              >
                <Store className="size-3.5 shrink-0" />
                Local
              </button>

              <button
                type="button"
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-xs font-medium transition cursor-pointer",
                  canalVenta === "uberEats"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-sm font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
                onClick={() => {
                  setCanalVenta("uberEats")
                  setMetodoPago("uberEats")
                  setEstadoPago("pagado")
                  setEcfMode("none")
                  setAplicarItbis(false)
                  setBuyerTaxId("")
                  setBuyerName("")
                }}
              >
                <Bike className="size-3.5 shrink-0" />
                UberEats
              </button>

              <button
                type="button"
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-xs font-medium transition cursor-pointer",
                  canalVenta === "pedidosYa"
                    ? "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400 shadow-sm font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
                onClick={() => {
                  setCanalVenta("pedidosYa")
                  setMetodoPago("pedidosYa")
                  setEstadoPago("pagado")
                  setEcfMode("none")
                  setAplicarItbis(false)
                  setBuyerTaxId("")
                  setBuyerName("")
                }}
              >
                <Bike className="size-3.5 shrink-0" />
                Pedidos Ya
              </button>
            </div>
          </Field>

          {canalVenta === "local" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field>
                <FieldLabel>Método de pago</FieldLabel>
                <Select value={metodoPago} onValueChange={(v) => v !== null && setMetodoPago(v as MetodoPago)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Estado de pago</FieldLabel>
                <Select value={estadoPago} onValueChange={(v) => v !== null && setEstadoPago(v as EstadoPago)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pagado">Pagado</SelectItem>
                    <SelectItem value="pendiente">Pendiente</SelectItem>
                    <SelectItem value="parcial">Parcial</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          ) : (
            <Field>
              <FieldLabel>Pago por Plataforma</FieldLabel>
              <div className="flex items-center h-10 px-3 rounded-md bg-muted/60 border text-xs font-medium text-foreground">
                {canalVenta === "uberEats" ? "Cobro vía UberEats" : "Cobro vía PedidosYa"}
              </div>
            </Field>
          )}

          <Separator />

          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{currency(subtotal)}</span>
            </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Descuento ($)</span>
                <Input
                  type="number"
                  value={descuento}
                  onChange={(e) => setDescuento(e.target.value)}
                  className="h-8 w-24 text-right"
                  min="0"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Descuento (%)</span>
                <Input
                  type="number"
                  value={descuentoPorcentaje}
                  onChange={(e) => setDescuentoPorcentaje(e.target.value)}
                  className="h-8 w-24 text-right"
                  min="0"
                  max="100"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-muted-foreground">Aplicar ITBIS (18%)</span>
                  {isEcfSelected ? (
                    <span className="text-[11px] text-primary">
                      Obligatorio para {ecfMode === "31" ? "E31" : "E32"}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{currency(imp)}</span>
                  <Switch
                    checked={effectiveAplicarItbis}
                    disabled={isEcfSelected}
                    onCheckedChange={(checked) => {
                      if (!isEcfSelected) {
                        setAplicarItbis(checked)
                      }
                    }}
                  />
                </div>
              </div>

              {isLocalSale ? (
                <div className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/30 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Comprobante Fiscal (e-CF)
                    </span>
                  </div>
                  <Select
                    value={ecfMode}
                    onValueChange={(val) => {
                      const nextMode: "none" | "32" | "31" =
                        val === "31" || val === "32" ? val : "none"
                      setEcfMode(nextMode)
                      setAplicarItbis(nextMode !== "none")
                    }}
                  >
                    <SelectTrigger className="w-full bg-background">
                      <SelectValue placeholder="Sin comprobante">
                        {ecfMode === "none"
                          ? "Sin comprobante (Interna)"
                          : ecfMode === "32"
                            ? "E32 - Consumo Electrónica"
                            : "E31 - Crédito Fiscal Electrónica"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin comprobante (Interna)</SelectItem>
                      <SelectItem value="32">E32 - Consumo Electrónica</SelectItem>
                      <SelectItem value="31">E31 - Crédito Fiscal Electrónica</SelectItem>
                    </SelectContent>
                  </Select>

                  {ecfMode === "31" || (ecfMode === "32" && total >= 250_000) ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <Input
                        placeholder="RNC o Cédula comprador"
                        value={buyerTaxId}
                        onChange={(e) => setBuyerTaxId(e.target.value)}
                        className="bg-background"
                      />
                      <Input
                        placeholder="Nombre / Razón social"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        className="bg-background"
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {canalVenta !== "local" ? (
                <>
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="font-heading text-base font-semibold">Subtotal Bruto</span>
                    <span className="font-heading text-lg font-semibold">{currency(baseTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 mt-2">
                    <span>Comisión Plataforma ({canalVenta === "uberEats" ? "33.04%" : "26%"})</span>
                    <span>-{currency(comisionPlataforma)}</span>
                  </div>
                  {canalVenta === "pedidosYa" && (
                    <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 mt-1">
                      <span>Impuestos Plataforma (0.72%)</span>
                      <span>-{currency(impuestosPlataforma)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-border pt-2 mt-2">
                    <span className="font-heading text-base font-semibold">Total Final (Net Payout)</span>
                    <span className="font-heading text-lg font-semibold text-primary">{currency(total)}</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between border-t border-border pt-2 mt-2">
                  <span className="font-heading text-base font-semibold">Total</span>
                  <span className="font-heading text-lg font-semibold text-primary">{currency(total)}</span>
                </div>
              )}
            </div>

          {canalVenta === "local" && estadoPago === "pagado" && metodoPago === "efectivo" ? (
            <div className="flex flex-col gap-3">
              <Field>
                <FieldLabel>Efectivo recibido (Calcula devuelta)</FieldLabel>
                <Input
                  type="number"
                  value={efectivoRecibido}
                  onChange={(e) => setEfectivoRecibido(e.target.value)}
                  placeholder="0.00"
                />
              </Field>
              {Number(efectivoRecibido) > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400">
                  <span className="font-semibold uppercase tracking-wider text-xs">Devuelta</span>
                  <span className="font-bold text-xl">{currency(devuelta)}</span>
                </div>
              )}
            </div>
          ) : null}

          {canalVenta === "local" && estadoPago !== "pagado" ? (
            <>
              <Field>
                <FieldLabel>Monto pagado</FieldLabel>
                <Input
                  type="number"
                  value={montoPagado}
                  onChange={(e) => setMontoPagado(e.target.value)}
                  placeholder="0.00"
                />
              </Field>
              <div className="flex items-center justify-between rounded-lg bg-secondary p-3 text-sm">
                <span className="text-muted-foreground">Balance pendiente</span>
                <span className="font-semibold text-primary">{currency(balance)}</span>
              </div>
              {!esCredito ? (
                <p className="text-xs text-primary">
                  Selecciona un cliente registrado para ventas a crédito.
                </p>
              ) : null}
            </>
          ) : null}
    </div>
  )

  const invoiceActions = (
    <div className="flex flex-col gap-2">
      <Button onClick={guardar} disabled={isLoading || items.length === 0}>
        <Save data-icon="inline-start" />
        {isLoading ? "Procesando..." : "Procesar Pago"}
      </Button>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Button
          variant="outline"
          onClick={() => {
            if (lastVentaId) {
              imprimirFactura(lastVentaId)
            } else {
              toast.error("No hay ninguna venta reciente para imprimir")
            }
          }}
        >
          <Printer data-icon="inline-start" />
          Imprimir
        </Button>
        <Button variant="outline" onClick={limpiar}>
          <Eraser data-icon="inline-start" />
          Limpiar
        </Button>
      </div>
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr] relative min-h-[400px]">
      <LoadingOverlay active={isLoadingData} />
      {/* Columna izquierda: productos */}
      <div className="flex flex-col gap-4 pb-24 xl:pb-0">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {currentUser?.rol === "superadmin" && sucursales.length > 0 && (
            <div className="w-full sm:w-56 shrink-0">
              <Select 
                value={selectedSucursal} 
                onValueChange={(val) => { 
                  setSelectedSucursal(val || ""); 
                  setCurrentPage(1); 
                }}
              >
                <SelectTrigger className="w-full">
                  <Building2 className="size-4 text-muted-foreground mr-1.5 shrink-0" />
                  <SelectValue placeholder="Sucursal de Caja">
                    {sucursales.find((s) => s.id === selectedSucursal)?.nombre || "Sucursal"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sucursales.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nombre} ({s.codigo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {currentUser && currentUser.rol !== "superadmin" && (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card/60 text-xs font-medium text-muted-foreground shrink-0">
              <Building2 className="size-3.5 text-primary" />
              <span>{currentUser.sucursalNombre || "Sucursal Local"}</span>
            </div>
          )}

          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          {search && (
            <Button
              variant="secondary"
              onClick={() => handleSearchChange("")}
            >
              Limpiar
            </Button>
          )}
        </div>
        <ToggleGroup
          value={[tipo]}
          onValueChange={(v) => v.length > 0 && handleTipoChange(v[0] as typeof tipo)}
          variant="outline"
        >
          <ToggleGroupItem value="productos">Todos</ToggleGroupItem>
          <ToggleGroupItem value="dulce">Dulce</ToggleGroupItem>
          <ToggleGroupItem value="salado">Salado</ToggleGroupItem>
          <ToggleGroupItem value="bebida">Bebida</ToggleGroupItem>
        </ToggleGroup>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((p) => (
            <button
              key={p.id}
              onClick={() => addItem(p.id)}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition hover:border-primary hover:shadow-sm"
            >
              <div className="aspect-square w-full overflow-hidden bg-muted">
                <img
                  src={(p.imagen && p.imagen.trim() !== '' && p.imagen !== 'null' && p.imagen !== 'undefined') ? (p.imagen.startsWith('data:') ? p.imagen : API_URL.replace('/api', '') + p.imagen) : ["https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1557925923-cd4648e211a0?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400&h=300&fit=crop"][p.id.charCodeAt(0) % 4]}
                  alt={p.nombre}
                  onError={(e) => {
                    e.currentTarget.src = ["https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1557925923-cd4648e211a0?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400&h=300&fit=crop","https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400&h=300&fit=crop"][p.id.charCodeAt(0) % 4];
                  }}
                  className="size-full object-cover transition group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col gap-1 p-2.5">
                <span className="line-clamp-1 text-sm font-medium text-foreground">{p.nombre}</span>
                <span className="text-[10px] text-muted-foreground">Stock: {p.contable === false ? '∞' : (p.cantidad ?? 0)}</span>
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <span className="text-sm font-semibold text-primary">
                    {currency(
                      canalVenta === "uberEats"
                        ? (Number(p.precioUber) || Number(p.precio))
                        : canalVenta === "pedidosYa"
                        ? (Number(p.precioPedidosYa) || Number(p.precioUber) || Number(p.precio))
                        : Number(p.precio)
                    )}
                  </span>
                  <Plus className="size-4 text-muted-foreground group-hover:text-primary" />
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Paginación */}
        <AppPagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setCurrentPage(1)
          }}
          pageSizeOptions={[20, 40, 60, 100]}
          itemName="productos"
        />
      </div>

      {/* Columna derecha: factura */}
      <Card className="hidden xl:flex xl:self-start xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] pb-0">
        <CardHeader className="shrink-0 border-b">
          <CardTitle>Factura actual</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {invoiceBody}
        </CardContent>
        <div className="shrink-0 border-t bg-card px-(--card-spacing) py-3">
          {invoiceActions}
        </div>
      </Card>
      <div className="fixed bottom-4 left-4 right-4 z-40 xl:hidden">
        <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
          
            <SheetTrigger className="w-full h-14 rounded-full shadow-2xl flex items-center justify-between px-6 bg-primary text-primary-foreground hover:bg-primary/90">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center bg-white/20 rounded-full h-8 w-8 font-bold">
                  {items.length}
                </div>
                <span className="font-semibold text-base">Ver Factura</span>
              </div>
              <span className="text-lg font-bold">{currency(total)}</span>
            </SheetTrigger>
            <SheetContent side="bottom" showCloseButton={false} className="!h-[90dvh] !max-h-[90dvh] rounded-t-2xl flex flex-col p-0 overflow-hidden">
              <SheetHeader className="p-4 border-b shrink-0 bg-background z-10 flex flex-row items-center justify-between">
                <SheetTitle className="m-0 text-left">Factura actual</SheetTitle>
                <Button variant="ghost" size="icon" onClick={() => setMobileCartOpen(false)} className="-mr-2 mt-0">
                  <X className="size-5" />
                </Button>
              </SheetHeader>
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4" style={{ WebkitOverflowScrolling: 'touch' }}>
                {invoiceBody}
              </div>
              <div className="shrink-0 border-t bg-background p-4">
                {invoiceActions}
              </div>
            </SheetContent>
        </Sheet>
      </div>
    </div>
  )
}



