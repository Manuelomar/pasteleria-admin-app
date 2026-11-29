"use client"

import { DashboardModule } from "@/components/modules/dashboard-module"
import { CatalogoModule } from "@/components/modules/catalogo-module"
import { ClientesModule } from "@/components/modules/clientes-module"
import { VentasModule } from "@/components/modules/ventas-module"
import { CuentasCobrarModule } from "@/components/modules/cuentas-cobrar-module"
import { EstadoCuentaModule } from "@/components/modules/estado-cuenta-module"
import { UsuariosModule } from "@/components/modules/usuarios-module"
import { EntregasModule } from "@/components/modules/entregas-module"
import { ReportesModule } from "@/components/modules/reportes-module"
import { FacturacionElectronicaModule } from "@/components/modules/facturacion-electronica-module"
import { InventarioModule } from "@/components/modules/inventario-module"
import { HistorialModule } from "@/components/modules/historial-module"
import { SolicitudesBizcochoModule } from "@/components/modules/solicitudes-bizcocho-module"
import { SolicitudesComboModule } from "@/components/modules/solicitudes-combo-module"
import { SolicitudesOrdenModule } from "@/components/modules/solicitudes-orden-module"
import { SucursalesModule } from "@/components/modules/sucursales-module"
import { PedidosYaModule } from "@/components/modules/pedidosya-module"
import { useParams } from "next/navigation"

export default function Page() {
  const params = useParams()
  const currentModule = params.modulo?.[0] || "dashboard"

  return (
    <>
      {currentModule === "dashboard" && <DashboardModule />}
      {currentModule === "clientes" && <ClientesModule />}
      {currentModule === "catalogo" && <CatalogoModule subModule={params.modulo?.[1]} />}
      {currentModule === "ventas" && <VentasModule />}
      {currentModule === "cuentas-cobrar" && <CuentasCobrarModule />}
      {currentModule === "estado-cuenta" && <EstadoCuentaModule />}
      {currentModule === "pedidosya" && <PedidosYaModule />}
      {currentModule === "usuarios" && <UsuariosModule />}
      {currentModule === "entregas" && <EntregasModule />}
      {currentModule === "inventario" && <InventarioModule />}
      {currentModule === "historial" && <HistorialModule />}
      {currentModule === "reportes" && <ReportesModule />}
      {currentModule === "facturacion-electronica" && <FacturacionElectronicaModule />}
      {currentModule === "solicitudes-bizcocho" && <SolicitudesBizcochoModule />}
      {currentModule === "solicitudes-combo" && <SolicitudesComboModule />}
      {currentModule === "solicitudes-orden" && <SolicitudesOrdenModule />}
      {currentModule === "sucursales" && <SucursalesModule />}
    </>
  )
}
