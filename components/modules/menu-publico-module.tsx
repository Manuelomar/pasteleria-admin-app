"use client"

import { useState, useEffect } from "react"
import { Search, Cake, Package, ShoppingCart, MapPin } from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { Card, CardContent } from "@/components/ui/card"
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
import { TipoBadge } from "@/components/badges"
import { currency, type Producto, type Tipo } from "@/types"
import { api } from "@/services"
import type { SucursalPublica } from "@/services/sucursales.service"
import { AppPagination } from "@/components/ui/app-pagination"
import { Loader } from "@/components/ui/loader"
import { API_URL } from "@/services/api.config"

export function MenuPublicoModule() {
  const [search, setSearch] = useState("")
  const [tipo, setTipo] = useState<"productos" | Tipo>("productos")
  const [disp, setDisp] = useState<"disponible" | "todos" | "no-disponible">("disponible")
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [fetchedProductos, setFetchedProductos] = useState<Producto[]>([])
  const [isNavigating, setIsNavigating] = useState(false)
  const [sucursales, setSucursales] = useState<SucursalPublica[]>([])
  const [sucursalId, setSucursalId] = useState<string>("")
  const [loadingSucursales, setLoadingSucursales] = useState(true)
  const router = useRouter()

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Cargar sucursales públicas al inicio y seleccionar Alma Rosa por defecto
  useEffect(() => {
    let isMounted = true
    api.sucursales
      .getPublic()
      .then((list) => {
        if (!isMounted) return
        const sorted = [...list].sort((a, b) => {
          const aIsAlma = a.codigo?.toUpperCase() === "AR" || a.nombre.toLowerCase().includes("alma rosa")
          const bIsAlma = b.codigo?.toUpperCase() === "AR" || b.nombre.toLowerCase().includes("alma rosa")
          if (aIsAlma && !bIsAlma) return -1
          if (!aIsAlma && bIsAlma) return 1
          return a.nombre.localeCompare(b.nombre)
        })
        setSucursales(sorted)
        if (sorted.length > 0) {
          setSucursalId(sorted[0].id)
        }
      })
      .catch((err) => {
        console.error("Error cargando sucursales:", err)
      })
      .finally(() => {
        if (isMounted) setLoadingSucursales(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const loadProductos = () => {
    if (loadingSucursales) return
    setIsLoadingData(true)
    Promise.all([
      api.productos.getPublicPaged(
        currentPage,
        pageSize,
        search,
        tipo,
        disp,
        sucursalId || undefined
      ),
      new Promise((resolve) => setTimeout(resolve, 400))
    ])
      .then(([res]) => {
        setFetchedProductos(res.data)
        setTotalItems(res.total)
        setTotalPages(res.totalPages)
      })
      .catch((err) => {
        console.error(err)
        toast.error("Error cargando el menú")
      })
      .finally(() => setIsLoadingData(false))
  }

  useEffect(() => {
    loadProductos()
  }, [currentPage, search, tipo, disp, sucursalId, loadingSucursales])

  const handleSearchChange = (val: string) => {
    setSearch(val)
    setCurrentPage(1)
  }

  const handleTipoChange = (val: "productos" | Tipo) => {
    setTipo(val)
    setCurrentPage(1)
  }

  const handleDispChange = (val: "disponible" | "todos" | "no-disponible") => {
    setDisp(val)
    setCurrentPage(1)
  }

  const handleNavigate = (path: string) => {
    setIsNavigating(true)
    router.push(path)
  }

  return (
    <>
      {isNavigating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
          <Loader />
        </div>
      )}
      <div className="flex min-h-screen flex-col bg-background">
      {/* Header Público */}
      <header className="sticky top-0 z-10 border-b bg-background/95 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <a href="/menu" className="transition-opacity hover:opacity-80">
              <h1 className="font-heading text-3xl font-bold text-primary">Bizcochao</h1>
            </a>
            <p className="text-sm text-muted-foreground">Catálogo de Productos</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={() => handleNavigate('/personaliza-combo')}
              className="gap-2 text-primary border-primary/20 hover:bg-primary/5"
            >
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Personaliza tu Combo</span>
            </Button>
            <Button 
              variant="outline" 
              onClick={() => handleNavigate('/ordenes')}
              className="gap-2 text-primary border-primary/20 hover:bg-primary/5"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Órdenes</span>
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => handleNavigate('/personaliza-bizcocho')}
              className="gap-2 text-primary border-primary/20 hover:bg-primary/5"
            >
              <Cake className="h-4 w-4" />
              <span className="hidden sm:inline">Personaliza tu Bizcocho</span>
            </Button>
            
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 lg:px-16">
        <div className="mx-auto max-w-6xl space-y-6">
          
          {/* Barra de Filtros */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Filtro por Sucursal */}
              {sucursales.length > 0 && (
                <div className="w-full sm:w-[240px] shrink-0">
                  <Select
                    value={sucursalId}
                    onValueChange={(val) => {
                      if (val) {
                        setSucursalId(val)
                        setCurrentPage(1)
                      }
                    }}
                  >
                    <SelectTrigger className="w-full bg-background shadow-sm flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4 text-primary shrink-0" />
                      <SelectValue placeholder="Sucursal" />
                    </SelectTrigger>
                    <SelectContent>
                      {sucursales.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.nombre} {s.codigo ? `(${s.codigo})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Filtro Disponibilidad */}
              <div className="w-full sm:w-[170px] shrink-0">
                <Select
                  value={disp}
                  onValueChange={(val) => val && handleDispChange(val as typeof disp)}
                >
                  <SelectTrigger className="w-full bg-background shadow-sm">
                    <SelectValue placeholder="Disponibilidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="disponible">Disponibles</SelectItem>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="no-disponible">Agotados</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Buscador */}
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar producto..."
                  className="w-full bg-background pl-9 shadow-sm"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>

              {/* Categorías en pantallas grandes */}
              <div className="hidden lg:block shrink-0">
                <ToggleGroup value={[tipo]} onValueChange={(val) => {
                  if (val && val.length > 0) handleTipoChange(val[0] as "productos" | Tipo)
                }} className="justify-start bg-background p-1 rounded-md shadow-sm border border-input">
                  <ToggleGroupItem value="productos" aria-label="Todos">Todos</ToggleGroupItem>
                  <ToggleGroupItem value="dulce" aria-label="Dulces">Dulces</ToggleGroupItem>
                  <ToggleGroupItem value="salado" aria-label="Salados">Salados</ToggleGroupItem>
                  <ToggleGroupItem value="bebida" aria-label="Bebidas">Bebidas</ToggleGroupItem>
                  <ToggleGroupItem value="combo" aria-label="Combos">Combos</ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>

            {/* Categorías en pantallas móviles */}
            <div className="lg:hidden flex overflow-x-auto pb-1">
              <ToggleGroup value={[tipo]} onValueChange={(val) => {
                if (val && val.length > 0) handleTipoChange(val[0] as "productos" | Tipo)
              }} className="justify-start bg-background p-1 rounded-md shadow-sm border border-input">
                <ToggleGroupItem value="productos" aria-label="Todos">Todos</ToggleGroupItem>
                <ToggleGroupItem value="dulce" aria-label="Dulces">Dulces</ToggleGroupItem>
                <ToggleGroupItem value="salado" aria-label="Salados">Salados</ToggleGroupItem>
                <ToggleGroupItem value="bebida" aria-label="Bebidas">Bebidas</ToggleGroupItem>
                <ToggleGroupItem value="combo" aria-label="Combos">Combos</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>

          {/* Grid de Productos */}
          {isLoadingData ? (
            <div className="flex h-64 items-center justify-center">
              <Loader />
            </div>
          ) : fetchedProductos.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-muted-foreground">
              <p>No se encontraron productos.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {fetchedProductos.map((p) => {
                const stockAgotado = !p.disponible;

                return (
                  <Card key={p.id} className="flex flex-col overflow-hidden transition-all hover:shadow-md border-border/50 h-full">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted shrink-0">
                      <img
                        src={(p.imagen && p.imagen.trim() !== '' && p.imagen !== 'null' && p.imagen !== 'undefined') ? (p.imagen.startsWith('data:') ? p.imagen : API_URL.replace('/api', '') + p.imagen) : "/placeholder.svg"}
                        alt={p.nombre}
                        className={`absolute inset-0 size-full object-cover transition-transform duration-300 hover:scale-105 ${stockAgotado ? 'opacity-60 grayscale' : ''}`}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder.svg";
                        }}
                      />
                      <div className="absolute right-2 top-2 flex flex-col gap-1 z-10">
                        <TipoBadge tipo={p.tipo} />
                      </div>
                      {stockAgotado && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40">
                          <span className="rounded-md bg-destructive px-3 py-1 text-sm font-bold text-white shadow-sm">AGOTADO</span>
                        </div>
                      )}
                    </div>
                    <CardContent className="flex flex-grow flex-col p-4 bg-card text-card-foreground">
                      <h3 className="font-medium leading-tight line-clamp-2 min-h-[2.5rem]">{p.nombre}</h3>
                      <div className="mt-auto pt-3 flex items-end justify-between">
                        <div className="flex flex-col">
                          <span className="font-heading text-lg font-bold text-primary">
                            {currency(p.precio)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="mt-8 border-t pt-6 border-border/40">
              <AppPagination 
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size)
                  setCurrentPage(1)
                }}
                itemName="productos"
              />
            </div>
          )}
        </div>
      </main>
    </div>
    </>
  )
}
