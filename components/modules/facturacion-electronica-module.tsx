"use client"

import { useCallback, useEffect, useState } from "react"
import {
  FileCheck2,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  Download,
  FileCode,
  Webhook,
  Send,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Copy,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import Swal from "sweetalert2"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AppPagination } from "@/components/ui/app-pagination"
import { api } from "@/services"
import {
  currency,
  type ElectronicInvoiceCompanyInfo,
  type ElectronicInvoiceConfigStatus,
  type ElectronicInvoiceRecord,
  type ElectronicInvoiceSequence,
  type ElectronicInvoiceStatus,
  type ElectronicInvoiceWebhookConfig,
  type ElectronicInvoiceWebhookLog,
  type HistratosRemoteDocument,
  type Usuario,
} from "@/types"

type ActiveTab = "invoices" | "sequences" | "documents" | "webhooks"

const ECF_TYPE_LABELS: Record<string, string> = {
  "31": "E31 Crédito Fiscal",
  "32": "E32 Consumo",
  "33": "E33 Nota de Débito",
  "34": "E34 Nota de Crédito",
}

function getStatusBadgeProps(status: ElectronicInvoiceStatus | string): {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline"
} {
  switch (status) {
    case "ACCEPTED":
      return { label: "Aprobado DGII", variant: "default" }
    case "CONDITIONAL_ACCEPTED":
      return { label: "Aprobado Cond.", variant: "secondary" }
    case "REJECTED":
      return { label: "Rechazado DGII", variant: "destructive" }
    case "FAILED":
    case "ERROR":
    case "SIGN_FAILED":
      return { label: status === "SIGN_FAILED" ? "Error Firma" : status, variant: "destructive" }
    case "PENDING":
      return { label: "Pendiente DGII", variant: "secondary" }
    default:
      return { label: status || "Reservado", variant: "outline" }
  }
}

function formatDateTimeDO(dateStr?: string | null): string {
  if (!dateStr) return "-"
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return String(dateStr)
  return date
    .toLocaleString("es-DO", {
      timeZone: "America/Santo_Domingo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(",", "")
}

export function FacturacionElectronicaModule() {
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null)
  const [tab, setTab] = useState<ActiveTab>("invoices")

  const [config, setConfig] = useState<ElectronicInvoiceConfigStatus | null>(null)
  const [company, setCompany] = useState<ElectronicInvoiceCompanyInfo | null>(null)
  const [sequences, setSequences] = useState<ElectronicInvoiceSequence[]>([])
  const [invoices, setInvoices] = useState<ElectronicInvoiceRecord[]>([])
  const [remoteDocs, setRemoteDocs] = useState<HistratosRemoteDocument[]>([])
  const [webhooks, setWebhooks] = useState<ElectronicInvoiceWebhookConfig[]>([])
  const [webhookLogs, setWebhookLogs] = useState<ElectronicInvoiceWebhookLog[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [isGeneratingKey, setIsGeneratingKey] = useState(false)
  const [syncingId, setSyncingId] = useState<string | null>(null)

  const [generatedApiKey, setGeneratedApiKey] = useState<string | null>(null)
  const [apiKeyDialogOpen, setApiKeyDialogOpen] = useState(false)

  // Filters
  const [invSearch, setInvSearch] = useState("")
  const [invType, setInvType] = useState("all")
  const [invStatus, setInvStatus] = useState("all")
  const [invPage, setInvPage] = useState(1)
  const [invTotal, setInvTotal] = useState(0)
  const [invTotalPages, setInvTotalPages] = useState(1)

  const [docFuente, setDocFuente] = useState<"" | "E" | "R">("R")
  const [docEcfSearch, setDocEcfSearch] = useState("")

  // Webhook form
  const [whEventType, setWhEventType] = useState<1 | 2>(2)
  const [whUrl, setWhUrl] = useState("")
  const [whAuthHeader, setWhAuthHeader] = useState("X-Api-Key")
  const [whSecret, setWhSecret] = useState("")
  const [whActive, setWhActive] = useState(true)
  const [whIncludePdf, setWhIncludePdf] = useState(false)
  const [isSavingWh, setIsSavingWh] = useState(false)
  const [isTestingWh, setIsTestingWh] = useState(false)

  // Credit Note Modal
  const [creditModalInvoice, setCreditModalInvoice] = useState<ElectronicInvoiceRecord | null>(null)
  const [cnReasonId, setCnReasonId] = useState<1 | 2 | 3 | 4>(1)
  const [cnReasonDesc, setCnReasonDesc] = useState("ANULA COMPROBANTE")
  const [cnCustomAmount, setCnCustomAmount] = useState("")
  const [isIssuingCn, setIsIssuingCn] = useState(false)

  const isAdmin = currentUser?.rol === "superadmin" || currentUser?.rol === "admin"

  const loadConfigAndInvoices = useCallback(async () => {
    setIsLoading(true)
    try {
      const [userRes, configRes, invRes] = await Promise.all([
        api.auth.getMe().catch(() => null),
        api.electronicInvoicing.getConfig(),
        api.electronicInvoicing.listInvoices({
          page: invPage,
          limit: 15,
          ecfType: invType,
          status: invStatus,
          search: invSearch,
        }),
      ])
      if (userRes) setCurrentUser(userRes)
      setConfig(configRes)
      setInvoices(invRes.data)
      setInvTotal(invRes.total)
      setInvTotalPages(invRes.totalPages || 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error cargando facturación electrónica")
    } finally {
      setIsLoading(false)
    }
  }, [invPage, invType, invStatus, invSearch])

  useEffect(() => {
    loadConfigAndInvoices()
  }, [loadConfigAndInvoices])

  const loadTabRemoteData = useCallback(
    async (targetTab: ActiveTab) => {
      if (!config?.enabled) return
      try {
        if (targetTab === "sequences") {
          const [comp, seqs] = await Promise.all([
            api.electronicInvoicing.getCompany().catch(() => null),
            api.electronicInvoicing.getSequences(1, 50),
          ])
          if (comp) setCompany(comp)
          setSequences(seqs)
        } else if (targetTab === "documents") {
          const docs = await api.electronicInvoicing.getRemoteDocuments({
            pageIndex: 1,
            pageSize: 30,
            tipoDeFuente: docFuente,
            ecf: docEcfSearch || undefined,
          })
          setRemoteDocs(docs.data ?? [])
        } else if (targetTab === "webhooks" && isAdmin) {
          const [whs, logs] = await Promise.all([
            api.electronicInvoicing.getRemoteWebhooks().catch(() => []),
            api.electronicInvoicing.getWebhookLogs(50).catch(() => []),
          ])
          setWebhooks(whs)
          setWebhookLogs(logs)
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Error consultando Histratos")
      }
    },
    [config?.enabled, docFuente, docEcfSearch, isAdmin],
  )

  useEffect(() => {
    if (tab !== "invoices") {
      loadTabRemoteData(tab)
    }
  }, [tab, loadTabRemoteData])

  const handleTestConnection = async () => {
    setIsTestingConnection(true)
    try {
      const res = await api.electronicInvoicing.testConnection()
      const compNames = res.companies.map((c) => `${c.razonSocial} (ID: ${c.id})`).join(", ")
      toast.success(`Conexión exitosa (${res.environment.toUpperCase()}). Empresas: ${compNames || "N/A"}`)
      await loadConfigAndInvoices()
      const comp = await api.electronicInvoicing.getCompany().catch(() => null)
      if (comp) setCompany(comp)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error de conexión con Histratos")
    } finally {
      setIsTestingConnection(false)
    }
  }

  const handleGenerateApiKey = async () => {
    const confirm = await Swal.fire({
      title: "¿Generar nueva API Key?",
      text: "La API Key anterior dejará de funcionar de inmediato y solo se mostrará una vez.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, generar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
    })
    if (!confirm.isConfirmed) return

    setIsGeneratingKey(true)
    try {
      const res = await api.electronicInvoicing.generateApiKey()
      setGeneratedApiKey(res.apiKey)
      setApiKeyDialogOpen(true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo generar la API Key")
    } finally {
      setIsGeneratingKey(false)
    }
  }

  const handleSyncInvoice = async (inv: ElectronicInvoiceRecord) => {
    setSyncingId(inv.id)
    try {
      const updated = await api.electronicInvoicing.syncInvoiceStatus(inv.id)
      toast.success(`${updated.ecfNumber}: ${updated.dgiiStatusName || updated.status}`)
      await loadConfigAndInvoices()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error sincronizando estado DGII")
    } finally {
      setSyncingId(null)
    }
  }

  const handleConfigureWebhook = async () => {
    if (!whUrl.trim()) {
      toast.error("Indica la URL pública de recepción del webhook")
      return
    }
    setIsSavingWh(true)
    try {
      await api.electronicInvoicing.configureWebhook({
        eventType: whEventType,
        url: whUrl.trim(),
        authHeaderName: whAuthHeader.trim() || "X-Api-Key",
        authSecret: whSecret.trim() || undefined,
        active: whActive,
        includePdf: whIncludePdf,
      })
      toast.success("Webhook configurado en Histratos")
      await loadTabRemoteData("webhooks")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error configurando webhook")
    } finally {
      setIsSavingWh(false)
    }
  }

  const handleTestWebhook = async () => {
    if (!whUrl.trim()) {
      toast.error("Indica la URL de prueba")
      return
    }
    setIsTestingWh(true)
    try {
      const res = await api.electronicInvoicing.testWebhook({
        eventType: whEventType,
        url: whUrl.trim(),
        authHeaderName: whAuthHeader.trim() || "X-Api-Key",
        authSecret: whSecret.trim() || undefined,
      })
      if (res.success) {
        toast.success(`Prueba exitosa (HTTP ${res.responseStatusCode ?? 200})`)
      } else {
        toast.error(`Falló prueba (${res.responseStatusCode ?? "-"}): ${res.errorMessage || "Sin respuesta"}`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error probando webhook")
    } finally {
      setIsTestingWh(false)
    }
  }

  const handleIssueCreditNote = async () => {
    if (!creditModalInvoice?.saleId) {
      toast.error("Esta factura no está vinculada a una venta local.")
      return
    }
    if (!cnReasonDesc.trim()) {
      toast.error("Describe la razón de modificación.")
      return
    }
    setIsIssuingCn(true)
    try {
      const parsedAmount = cnCustomAmount.trim() ? Number(cnCustomAmount) : undefined
      const created = await api.electronicInvoicing.issueCreditNote(creditModalInvoice.saleId, {
        modificationReasonId: cnReasonId,
        modificationReasonDesc: cnReasonDesc.trim(),
        customAmount: parsedAmount && parsedAmount > 0 ? parsedAmount : undefined,
      })
      toast.success(`Nota de Crédito emitida: ${created.ecfNumber}`)
      setCreditModalInvoice(null)
      setCnCustomAmount("")
      await loadConfigAndInvoices()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error emitiendo Nota de Crédito")
    } finally {
      setIsIssuingCn(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Banner de estado Histratos */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileCheck2 className="size-5 text-primary" />
              Facturación Electrónica DGII (Histratos FE)
            </CardTitle>
            <CardDescription>
              Ambiente{" "}
              <Badge variant={config?.environment === "prod" ? "default" : "secondary"}>
                {config?.environment === "prod" ? "Producción" : "Desarrollo"}
              </Badge>{" "}
              · {config?.baseUrlHost || "dev-fe.histratos.net"} · RNC Emisor: {config?.rnc || "-"} · Empresa ID:{" "}
              {config?.empresaId ?? "Pendiente"}
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAdmin ? (
              <>
                <Button variant="outline" size="sm" onClick={handleTestConnection} disabled={isTestingConnection}>
                  <RefreshCw className={`size-4 mr-1.5 ${isTestingConnection ? "animate-spin" : ""}`} />
                  {isTestingConnection ? "Probando..." : "Probar Conexión"}
                </Button>
                <Button variant="outline" size="sm" onClick={handleGenerateApiKey} disabled={isGeneratingKey}>
                  <KeyRound className="size-4 mr-1.5" />
                  {isGeneratingKey ? "Generando..." : "Generar API Key"}
                </Button>
              </>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border p-3 text-sm">
              <div className="text-muted-foreground text-xs">Integración</div>
              <div className="font-semibold mt-1 flex items-center gap-1.5">
                {config?.enabled ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-500" /> Habilitada
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-destructive" /> Deshabilitada
                  </>
                )}
              </div>
            </div>
            <div className="rounded-lg border p-3 text-sm">
              <div className="text-muted-foreground text-xs">Credenciales JWT</div>
              <div className="font-semibold mt-1 flex items-center gap-1.5">
                {config?.hasUsername && config?.hasPassword ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-500" /> Configuradas
                  </>
                ) : (
                  <>
                    <AlertTriangle className="size-4 text-amber-500" /> Incompletas
                  </>
                )}
              </div>
            </div>
            <div className="rounded-lg border p-3 text-sm">
              <div className="text-muted-foreground text-xs">X-Api-Key Firma</div>
              <div className="font-semibold mt-1 flex items-center gap-1.5">
                {config?.hasApiKey ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-500" /> Cargada (.env)
                  </>
                ) : (
                  <>
                    <AlertTriangle className="size-4 text-amber-500" /> Pendiente
                  </>
                )}
              </div>
            </div>
            <div className="rounded-lg border p-3 text-sm">
              <div className="text-muted-foreground text-xs">Certificado Digital</div>
              <div className="font-semibold mt-1 flex items-center gap-1.5">
                {company?.certificado?.tienePrivateKey ? (
                  <>
                    <ShieldCheck className="size-4 text-emerald-500" /> Vence{" "}
                    {formatDateTimeDO(company.certificado.fechaExpira).split(" ")[0]}
                  </>
                ) : (
                  <>
                    <Clock className="size-4 text-muted-foreground" /> Probar / Ver Secuencias
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button variant={tab === "invoices" ? "default" : "outline"} size="sm" onClick={() => setTab("invoices")}>
          <FileText className="size-4 mr-1.5" />
          Comprobantes Emitidos
        </Button>
        <Button variant={tab === "sequences" ? "default" : "outline"} size="sm" onClick={() => setTab("sequences")}>
          <ShieldCheck className="size-4 mr-1.5" />
          Secuencias y Certificado
        </Button>
        <Button variant={tab === "documents" ? "default" : "outline"} size="sm" onClick={() => setTab("documents")}>
          <Search className="size-4 mr-1.5" />
          Documentos Histratos
        </Button>
        {isAdmin ? (
          <Button variant={tab === "webhooks" ? "default" : "outline"} size="sm" onClick={() => setTab("webhooks")}>
            <Webhook className="size-4 mr-1.5" />
            Webhooks DGII
          </Button>
        ) : null}
      </div>

      {/* TAB 1: Comprobantes Locales */}
      {tab === "invoices" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full sm:max-w-2xl">
              <Input
                placeholder="Buscar e-NCF, RNC o cliente..."
                value={invSearch}
                onChange={(e) => {
                  setInvSearch(e.target.value)
                  setInvPage(1)
                }}
              />
              <Select
                value={invType}
                onValueChange={(v) => {
                  setInvType(v || "all")
                  setInvPage(1)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tipo e-CF">
                    {invType === "all" ? "Todos los tipos" : ECF_TYPE_LABELS[invType] || invType}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="31">E31 Crédito Fiscal</SelectItem>
                  <SelectItem value="32">E32 Consumo</SelectItem>
                  <SelectItem value="34">E34 Nota de Crédito</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={invStatus}
                onValueChange={(v) => {
                  setInvStatus(v || "all")
                  setInvPage(1)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Estado DGII">
                    {invStatus === "all" ? "Todos los estados" : getStatusBadgeProps(invStatus).label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="PENDING">Pendiente DGII</SelectItem>
                  <SelectItem value="ACCEPTED">Aprobado DGII</SelectItem>
                  <SelectItem value="CONDITIONAL_ACCEPTED">Aprobado Condicional</SelectItem>
                  <SelectItem value="REJECTED">Rechazado DGII</SelectItem>
                  <SelectItem value="SIGN_FAILED">Error de Firma</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={loadConfigAndInvoices} disabled={isLoading}>
              <RefreshCw className={`size-4 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
              Actualizar
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>e-NCF</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Comprador</TableHead>
                    <TableHead className="text-right">ITBIS</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Cód. Seg.</TableHead>
                    <TableHead>Estado DGII</TableHead>
                    <TableHead>Fecha Firma</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length > 0 ? (
                    invoices.map((inv) => {
                      const badge = getStatusBadgeProps(inv.status)
                      const isApprovedCreditEligible =
                        (inv.ecfType === "31" || inv.ecfType === "32") &&
                        (inv.status === "ACCEPTED" || inv.status === "CONDITIONAL_ACCEPTED") &&
                        Boolean(inv.saleId)
                      return (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono font-medium">
                            <div>{inv.ecfNumber}</div>
                            {inv.modifiedEcfNumber ? (
                              <div className="text-[11px] text-muted-foreground">
                                Modifica: {inv.modifiedEcfNumber}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell>{ECF_TYPE_LABELS[inv.ecfType] || `E${inv.ecfType}`}</TableCell>
                          <TableCell>
                            <div className="max-w-[180px] truncate">{inv.buyerName || "CONSUMIDOR FINAL"}</div>
                            {inv.buyerTaxId ? (
                              <div className="text-xs text-muted-foreground">{inv.buyerTaxId}</div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right">{currency(inv.taxAmount)}</TableCell>
                          <TableCell className="text-right font-semibold">{currency(inv.totalAmount)}</TableCell>
                          <TableCell className="font-mono text-xs">{inv.securityCode || "-"}</TableCell>
                          <TableCell>
                            <Badge variant={badge.variant}>{inv.dgiiStatusName || badge.label}</Badge>
                            {inv.statusMessage ? (
                              <div className="text-[11px] text-muted-foreground max-w-[200px] truncate" title={inv.statusMessage}>
                                {inv.statusMessage}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {formatDateTimeDO(inv.signedAt || inv.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                title="Consultar estado en DGII"
                                disabled={syncingId === inv.id}
                                onClick={() => handleSyncInvoice(inv)}
                              >
                                <RefreshCw className={`size-3.5 ${syncingId === inv.id ? "animate-spin" : ""}`} />
                              </Button>
                              {inv.securityCode ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    title="Descargar PDF Histratos (80mm)"
                                    onClick={() =>
                                      api.electronicInvoicing
                                        .downloadInvoicePdf(inv.id, inv.ecfNumber, 1)
                                        .catch((err: unknown) =>
                                          toast.error(err instanceof Error ? err.message : "Error descargando PDF"),
                                        )
                                    }
                                  >
                                    <Download className="size-3.5" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    title="Descargar XML firmado"
                                    onClick={() =>
                                      api.electronicInvoicing
                                        .downloadInvoiceFile(inv.id, inv.ecfNumber, "xml1")
                                        .catch((err: unknown) =>
                                          toast.error(err instanceof Error ? err.message : "Error descargando XML"),
                                        )
                                    }
                                  >
                                    <FileCode className="size-3.5" />
                                  </Button>
                                </>
                              ) : null}
                              {isApprovedCreditEligible ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setCreditModalInvoice(inv)
                                    setCnReasonId(1)
                                    setCnReasonDesc("ANULA COMPROBANTE")
                                  }}
                                >
                                  Nota Crédito
                                </Button>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                        {isLoading ? "Cargando comprobantes..." : "Aún no hay comprobantes electrónicos emitidos."}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {invTotal > 0 ? (
              <div className="mt-4">
                <AppPagination
                  currentPage={invPage}
                  pageSize={15}
                  totalItems={invTotal}
                  totalPages={invTotalPages}
                  onPageChange={setInvPage}
                  onPageSizeChange={() => {}}
                  itemName="comprobantes"
                />
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 2: Secuencias y Empresa */}
      {tab === "sequences" ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Secuencias Autorizadas DGII ({company?.razonSocial || config?.rnc})</CardTitle>
              <CardDescription>
                {company?.certificado
                  ? `Certificado: ${company.certificado.tienePrivateKey ? "Con llave privada" : "Sin llave"} · Expira: ${formatDateTimeDO(company.certificado.fechaExpira)}`
                  : "Consulta en vivo de rangos activos desde Histratos."}
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={() => loadTabRemoteData("sequences")}>
              <RefreshCw className="size-4 mr-1.5" />
              Refrescar
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID Tipo</TableHead>
                  <TableHead>Código e-CF</TableHead>
                  <TableHead>Inicio</TableHead>
                  <TableHead>Actual</TableHead>
                  <TableHead>Fin</TableHead>
                  <TableHead>Disponibles</TableHead>
                  <TableHead>Vencimiento</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sequences.length > 0 ? (
                  sequences.map((seq) => {
                    const remaining = Math.max(0, Number(seq.finSecuencia) - Number(seq.secuenciaActual) + 1)
                    return (
                      <TableRow key={seq.id}>
                        <TableCell>{seq.idTipoEcf}</TableCell>
                        <TableCell className="font-semibold">
                          {ECF_TYPE_LABELS[seq.codigoTipoEcf] || seq.codigoTipoEcf}
                        </TableCell>
                        <TableCell>{seq.inicioSecuencia}</TableCell>
                        <TableCell className="font-mono">{seq.secuenciaActual}</TableCell>
                        <TableCell>{seq.finSecuencia}</TableCell>
                        <TableCell className="font-bold">{remaining}</TableCell>
                        <TableCell>{seq.fechaExpiracion ? formatDateTimeDO(seq.fechaExpiracion).split(" ")[0] : "N/A"}</TableCell>
                        <TableCell>
                          <Badge variant={seq.bloqueado || remaining <= 0 ? "destructive" : "default"}>
                            {seq.bloqueado ? "Bloqueada" : remaining <= 0 ? "Agotada" : "Activa"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      No hay secuencias cargadas o falta configurar credenciales en el servidor.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 3: Documentos Remotos en Histratos */}
      {tab === "documents" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Select
                value={docFuente || "ALL"}
                onValueChange={(v) => setDocFuente(v === "E" || v === "R" ? v : "")}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Fuente">
                    {docFuente === "R" ? "Recibidos de terceros" : docFuente === "E" ? "Emitidos" : "Todos"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="R">Recibidos de terceros</SelectItem>
                  <SelectItem value="E">Emitidos por empresa</SelectItem>
                  <SelectItem value="ALL">Todos</SelectItem>
                </SelectContent>
              </Select>
              <Input
                className="w-56"
                placeholder="Filtrar por e-NCF..."
                value={docEcfSearch}
                onChange={(e) => setDocEcfSearch(e.target.value)}
              />
            </div>
            <Button size="sm" variant="outline" onClick={() => loadTabRemoteData("documents")}>
              <Search className="size-4 mr-1.5" />
              Consultar Histratos
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID Doc</TableHead>
                  <TableHead>e-NCF</TableHead>
                  <TableHead>RNC Emisor</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {remoteDocs.length > 0 ? (
                  remoteDocs.map((doc) => (
                    <TableRow key={doc.idDocumento}>
                      <TableCell className="font-mono text-xs">{doc.idDocumento}</TableCell>
                      <TableCell className="font-mono font-medium">{doc.ecf}</TableCell>
                      <TableCell>{doc.rncEmisor || "-"}</TableCell>
                      <TableCell className="max-w-[180px] truncate">{doc.nombreComprador || doc.rncComprador || "-"}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {doc.montoTotal !== undefined ? currency(Number(doc.montoTotal)) : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{doc.statusName || "-"}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">{formatDateTimeDO(doc.fechaEmision || doc.fechaFirma)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      Sin resultados en Histratos para el filtro seleccionado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 4: Webhooks y Logs */}
      {tab === "webhooks" && isAdmin ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Configurar Webhook por RNC ({config?.rnc})</CardTitle>
              <CardDescription>
                Endpoint receptor de este backend: <code className="text-xs">/api/electronic-invoicing/webhook/histratos</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Field>
                <FieldLabel>Tipo de Evento</FieldLabel>
                <Select
                  value={String(whEventType)}
                  onValueChange={(v) => setWhEventType(v === "1" ? 1 : 2)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Evento">
                      {whEventType === 1 ? "1 - DocumentoRecibido" : "2 - EstatusDgii (Emisión)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2 - EstatusDgii (Estado DGII emitidos)</SelectItem>
                    <SelectItem value="1">1 - DocumentoRecibido (Terceros)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>URL Absoluta del Webhook</FieldLabel>
                <Input
                  placeholder="https://tu-backend.../api/electronic-invoicing/webhook/histratos"
                  value={whUrl}
                  onChange={(e) => setWhUrl(e.target.value)}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>Header de Autenticación</FieldLabel>
                  <Input value={whAuthHeader} onChange={(e) => setWhAuthHeader(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel>Secreto (opcional al actualizar)</FieldLabel>
                  <Input
                    type="password"
                    placeholder="Mismo valor que HISTRATOS_WEBHOOK_SECRETS"
                    value={whSecret}
                    onChange={(e) => setWhSecret(e.target.value)}
                  />
                </Field>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm">Suscripción Activa</span>
                <Switch checked={whActive} onCheckedChange={setWhActive} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Incluir PDF en DocumentoRecibido</span>
                <Switch checked={whIncludePdf} onCheckedChange={setWhIncludePdf} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={handleConfigureWebhook} disabled={isSavingWh}>
                  {isSavingWh ? "Guardando..." : "Guardar en Histratos"}
                </Button>
                <Button variant="outline" onClick={handleTestWebhook} disabled={isTestingWh}>
                  <Send className="size-4 mr-1.5" />
                  {isTestingWh ? "Probando..." : "Probar Webhook"}
                </Button>
              </div>

              {webhooks.length > 0 ? (
                <div className="mt-4 border-t pt-3 space-y-2">
                  <div className="text-xs font-semibold uppercase text-muted-foreground">Configuración Actual en Histratos</div>
                  {webhooks.map((w, idx) => (
                    <div key={w.id ?? idx} className="rounded border p-2 text-xs flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          {w.tipoEvento === 1 ? "DocumentoRecibido (1)" : "EstatusDgii (2)"}
                        </span>
                        <Badge variant={w.activo ? "default" : "outline"}>{w.activo ? "Activo" : "Pausado"}</Badge>
                      </div>
                      <div className="text-muted-foreground break-all">{w.url}</div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Logs de Webhooks Recibidos</CardTitle>
                <CardDescription>Registro idempotente local</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => loadTabRemoteData("webhooks")}>
                <RefreshCw className="size-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-y-auto space-y-2">
                {webhookLogs.length > 0 ? (
                  webhookLogs.map((log) => (
                    <div key={log.id} className="rounded-lg border p-2.5 text-xs flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold">{log.dedupKey}</span>
                        <Badge variant={log.processed ? "default" : "destructive"}>
                          {log.processed ? "Procesado" : "Error"}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground flex flex-wrap gap-3">
                        <span>Evento: {log.eventType}</span>
                        {log.ecfNumber ? <span>e-NCF: {log.ecfNumber}</span> : null}
                        {log.status ? <span>Estado: {log.status}</span> : null}
                        <span>{formatDateTimeDO(log.createdAt)}</span>
                      </div>
                      {log.processingError ? (
                        <div className="text-destructive">{log.processingError}</div>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="text-center text-sm text-muted-foreground py-8">
                    No se han recibido webhooks todavía.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Modal API Key */}
      <Dialog open={apiKeyDialogOpen} onOpenChange={setApiKeyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva API Key Generada</DialogTitle>
            <DialogDescription>
              Copia esta clave ahora y guárdala en <code className="text-xs">HISTRATOS_API_KEY</code> en tu servidor. Por seguridad no volverá a mostrarse.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-md border bg-muted p-3">
            <code className="flex-1 text-xs break-all font-mono">{generatedApiKey}</code>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (generatedApiKey) {
                  navigator.clipboard.writeText(generatedApiKey)
                  toast.success("API Key copiada al portapapeles")
                }
              }}
            >
              <Copy className="size-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setApiKeyDialogOpen(false)}>Entendido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Nota de Crédito E34 */}
      <Dialog open={Boolean(creditModalInvoice)} onOpenChange={(o) => !o && setCreditModalInvoice(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Emitir Nota de Crédito Electrónica (E34)</DialogTitle>
            <DialogDescription>
              Afecta al comprobante {creditModalInvoice?.ecfNumber} ({currency(creditModalInvoice?.totalAmount ?? 0)}).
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
                placeholder={String(creditModalInvoice?.totalAmount ?? "")}
                value={cnCustomAmount}
                onChange={(e) => setCnCustomAmount(e.target.value)}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreditModalInvoice(null)}>
              Cancelar
            </Button>
            <Button onClick={handleIssueCreditNote} disabled={isIssuingCn}>
              {isIssuingCn ? "Emitiendo E34..." : "Emitir Nota de Crédito"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
