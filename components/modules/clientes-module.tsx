"use client"

import { useState, useEffect, useMemo } from "react"
import { Search, Plus, MoreHorizontal, History, Pencil, Wallet, UserX } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ActivoBadge } from "@/components/badges"
import { ClienteDialog } from "@/components/dialogs/cliente-dialog"
import { currency, type Cliente } from "@/types"
import { api } from "@/services"
import { Loader } from "@/components/ui/loader"
import { LoadingOverlay } from "@/components/ui/loading-overlay"
import { AppPagination } from "@/components/ui/app-pagination"
import { useDebounce } from "@/hooks/use-debounce"

export function ClientesModule() {
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Cliente | null>(null)
  const [items, setItems] = useState<Cliente[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)

  const fetchClientes = (page: number, size: number, query: string) => {
    setIsLoading(true)
    api.clientes.getPaged(page, size, query)
      .then((data) => {
        setItems(data.data)
        setTotalPages(data.totalPages)
        setTotalItems(data.total)
      })
      .catch((err) => {
        console.error("Error fetching clientes", err)
        toast.error("Error de conexión al cargar clientes")
      })
      .finally(() => setIsLoading(false))
  }

  const debouncedFetch = useDebounce(
    (page: number, size: number, query: string) => fetchClientes(page, size, query),
    300
  )

  useEffect(() => {
    debouncedFetch(currentPage, pageSize, search)
    return () => debouncedFetch.cancel()
  }, [currentPage, pageSize, search, debouncedFetch])

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1)
  }, [search])

  return (
    <div className="flex flex-col gap-5 relative min-h-[400px]">
      <LoadingOverlay active={isLoading} />
      <p className="text-sm text-muted-foreground">
        Administra la información de tus clientes y sus balances pendientes.
      </p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, teléfono o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setDialogOpen(true)
          }}
        >
          <Plus data-icon="inline-start" />
          Nuevo cliente
        </Button>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead className="hidden lg:table-cell">RNC / Cédula</TableHead>
                <TableHead className="hidden sm:table-cell">Teléfono</TableHead>
                <TableHead className="hidden md:table-cell">Correo</TableHead>
                <TableHead className="hidden md:table-cell">Dirección</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="hidden lg:table-cell">Última compra</TableHead>
                <TableHead className="hidden sm:table-cell">Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium text-foreground">
                    <div className="flex flex-col">
                      <span>{c.nombre}</span>
                      {c.businessName ? (
                        <span className="text-xs text-muted-foreground">{c.businessName}</span>
                      ) : null}
                      {c.taxId ? (
                        <span className="text-xs text-muted-foreground lg:hidden">
                          {c.taxIdType || "RNC"}: {c.taxId}
                        </span>
                      ) : null}
                      <span className="text-xs text-muted-foreground sm:hidden">{c.telefono}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">
                    {c.taxId ? `${c.taxIdType || "RNC"}: ${c.taxId}` : "-"}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden sm:table-cell">{c.telefono}</TableCell>
                  <TableCell className="text-muted-foreground hidden md:table-cell">{c.correo}</TableCell>
                  <TableCell className="max-w-[180px] truncate text-muted-foreground hidden md:table-cell">
                    {c.direccion}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    <span className={c.balance > 0 ? "text-primary" : "text-foreground"}>
                      {currency(c.balance)}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">{c.ultimaCompra}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <ActivoBadge activo={c.activo} />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Acciones</span>
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => toast.info(`Historial de ${c.nombre}`)}>
                            <History className="size-4" />
                            Ver historial
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditing(c)
                              setDialogOpen(true)
                            }}
                          >
                            <Pencil className="size-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast.info(`Estado de cuenta de ${c.nombre}`)}>
                            <Wallet className="size-4" />
                            Estado de cuenta
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast.warning(`${c.nombre} desactivado`)}>
                            <UserX className="size-4" />
                            Desactivar
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No se encontraron clientes.
        </div>
      ) : null}

      {totalPages > 1 && (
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
          itemName="clientes"
        />
      )}

      <ClienteDialog open={dialogOpen} onOpenChange={setDialogOpen} cliente={editing} onSaved={() => fetchClientes(currentPage, pageSize, search)} />
    </div>
  )
}
