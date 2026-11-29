import { authService } from "./auth.service";
import { productosService } from "./productos.service";
import { clientesService } from "./clientes.service";
import { ventasService } from "./ventas.service";
import { movimientosService } from "./movimientos.service";
import { usuariosService } from "./usuarios.service";
import { entregasService } from "./entregas.service";
import { reportesService } from "./reportes.service";
import { categoriasService } from "./categorias.service";
import { solicitudesService } from "./solicitudes.service";
import { sucursalesService } from "./sucursales.service";
import { electronicInvoicingService } from "./electronic-invoicing.service";

export const api = {
  auth: authService,
  productos: productosService,
  clientes: clientesService,
  ventas: ventasService,
  movimientos: movimientosService,
  usuarios: usuariosService,
  entregas: entregasService,
  reportes: reportesService,
  categorias: categoriasService,
  solicitudes: solicitudesService,
  sucursales: sucursalesService,
  electronicInvoicing: electronicInvoicingService,
};

export {
  authService,
  productosService,
  clientesService,
  ventasService,
  movimientosService,
  usuariosService,
  entregasService,
  reportesService,
  categoriasService,
  solicitudesService,
  sucursalesService,
  electronicInvoicingService,
};
