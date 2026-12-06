package mx.edu.utez.servicio.venta.control;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.caja.model.EstadoSesionCaja;
import mx.edu.utez.servicio.caja.model.SesionCaja;
import mx.edu.utez.servicio.caja.model.SesionCajaRepository;
import mx.edu.utez.servicio.inventario.control.InventarioService;
import mx.edu.utez.servicio.inventario.model.TipoMovimientoInventario;
import mx.edu.utez.servicio.liquidacion.model.DetalleLiquidacionRepository;
import mx.edu.utez.servicio.producto.model.Producto;
import mx.edu.utez.servicio.producto.model.ProductoRepository;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;
import mx.edu.utez.servicio.venta.model.ConflictoStock;
import mx.edu.utez.servicio.venta.model.ConflictoStockDto;
import mx.edu.utez.servicio.venta.model.ConflictoStockRepository;
import mx.edu.utez.servicio.venta.model.DetalleVenta;
import mx.edu.utez.servicio.venta.model.DetalleVentaDto;
import mx.edu.utez.servicio.venta.model.EstadoConflicto;
import mx.edu.utez.servicio.venta.model.EstadoVenta;
import mx.edu.utez.servicio.venta.model.MetodoPago;
import mx.edu.utez.servicio.venta.model.OrigenVenta;
import mx.edu.utez.servicio.venta.model.ResultadoSincronizacion;
import mx.edu.utez.servicio.venta.model.Venta;
import mx.edu.utez.servicio.venta.model.VentaDto;
import mx.edu.utez.servicio.venta.model.VentaRepository;

@Service
public class VentaService {

    private static final Logger log = LoggerFactory.getLogger(VentaService.class);
    private static final BigDecimal CIEN = new BigDecimal("100");

    private final VentaRepository ventaRepository;
    private final ProductoRepository productoRepository;
    private final SesionCajaRepository sesionRepository;
    private final ConflictoStockRepository conflictoRepository;
    private final DetalleLiquidacionRepository detalleLiquidacionRepository;
    private final InventarioService inventarioService;
    private final AuditoriaService auditoriaService;
    private final UsuarioActual usuarioActual;
    private final Validator validator;
    private final TransactionTemplate transactionTemplate;

    public VentaService(VentaRepository ventaRepository, ProductoRepository productoRepository,
                        SesionCajaRepository sesionRepository, ConflictoStockRepository conflictoRepository,
                        DetalleLiquidacionRepository detalleLiquidacionRepository, InventarioService inventarioService,
                        AuditoriaService auditoriaService, UsuarioActual usuarioActual, Validator validator,
                        PlatformTransactionManager transactionManager) {
        this.ventaRepository = ventaRepository;
        this.productoRepository = productoRepository;
        this.sesionRepository = sesionRepository;
        this.conflictoRepository = conflictoRepository;
        this.detalleLiquidacionRepository = detalleLiquidacionRepository;
        this.inventarioService = inventarioService;
        this.auditoriaService = auditoriaService;
        this.usuarioActual = usuarioActual;
        this.validator = validator;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    // ---------- Consultas ----------

    // Sin fechas: ultimas 200. Con fechas: rango completo (fin incluido)
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll(LocalDate inicio, LocalDate fin) {
        List<Venta> ventas;
        if (inicio == null && fin == null) {
            ventas = ventaRepository.findTop200ByOrderByFechaCreacionDesc();
        } else {
            LocalDate desde = inicio != null ? inicio : fin;
            LocalDate hasta = fin != null ? fin : inicio;
            if (hasta.isBefore(desde)) {
                return new ResponseEntity<>(new Message("La fecha final no puede ser anterior a la inicial", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
            }
            ventas = ventaRepository.findByFechaCreacionBetweenOrderByFechaCreacionDesc(desde.atStartOfDay(), hasta.plusDays(1).atStartOfDay().minusNanos(1));
        }
        return new ResponseEntity<>(new Message(ventas, "Listado de ventas", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findMisVentas() {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        return new ResponseEntity<>(new Message(ventaRepository.findByUsuarioIdOrderByFechaCreacionDesc(usuario.get().getId()), "Mis ventas", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Ticket / detalle. Un cajero solo puede ver sus propias ventas
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Venta> optional = ventaRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La venta no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Venta venta = optional.get();
        if (!usuarioActual.tienePermiso("VENTAS_VER_TODAS") && !venta.getUsuario().getId().equals(usuario.get().getId())) {
            return new ResponseEntity<>(new Message("No puedes consultar ventas de otro usuario", TypesResponse.ERROR), HttpStatus.FORBIDDEN);
        }
        return new ResponseEntity<>(new Message(venta, "Venta encontrada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findBySesion(Long sesionId) {
        if (!sesionRepository.existsById(sesionId)) {
            return new ResponseEntity<>(new Message("La sesion de caja no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(ventaRepository.findBySesionCajaIdOrderByFechaCreacionDesc(sesionId), "Ventas de la sesion", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findConflictos() {
        return new ResponseEntity<>(new Message(conflictoRepository.findByEstadoOrderByFechaCreacionDesc(EstadoConflicto.PENDIENTE), "Conflictos de stock pendientes", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Venta en linea ----------

    /**
     * Venta desde el POS con conexion. Exige caja abierta y stock suficiente.
     * Si el idOperacion ya existe devuelve la venta original (el cliente reintento).
     */
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(VentaDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Venta> existente = ventaRepository.findByIdOperacion(dto.getIdOperacion().toLowerCase());
        if (existente.isPresent()) {
            return new ResponseEntity<>(new Message(existente.get(), "La venta ya estaba registrada", TypesResponse.SUCCESS), HttpStatus.OK);
        }
        Optional<SesionCaja> sesion = sesionRepository.findByUsuarioIdAndEstado(usuario.get().getId(), EstadoSesionCaja.ABIERTA);
        if (sesion.isEmpty()) {
            return new ResponseEntity<>(new Message("Abre tu caja antes de vender", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        try {
            Registro registro = registrar(dto, usuario.get(), sesion.get(), false);
            return new ResponseEntity<>(new Message(registro.venta(), "Venta registrada con folio " + registro.venta().getFolio(), TypesResponse.SUCCESS), HttpStatus.CREATED);
        } catch (VentaException e) {
            // Las validaciones ocurren antes de escribir, no queda nada a medias
            return new ResponseEntity<>(new Message(e.getMessage(), TypesResponse.WARNING), e.status);
        }
    }

    // ---------- Sincronizacion offline ----------

    /**
     * Recibe las ventas que el POS guardo sin conexion. Cada venta se procesa en su propia
     * transaccion: si una falla, las demas se conservan. Reenviar el mismo lote no duplica nada.
     * Si una venta vendio mas de lo disponible, se acepta (ya se cobro) y se registra un conflicto.
     */
    public ResponseEntity<Object> sincronizar(List<VentaDto> ventas) {
        Optional<Usuario> optional = usuarioActual.obtener();
        if (optional.isEmpty()) {
            return usuarioNoValido();
        }
        if (ventas == null || ventas.isEmpty()) {
            return new ResponseEntity<>(new Message("No se enviaron ventas", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        if (ventas.size() > 200) {
            return new ResponseEntity<>(new Message("Envia maximo 200 ventas por sincronizacion", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Usuario usuario = optional.get();
        List<ResultadoSincronizacion> resultados = new ArrayList<>();
        for (VentaDto dto : ventas) {
            resultados.add(sincronizarUna(dto, usuario));
        }
        long errores = resultados.stream().filter(r -> r.estado().equals(ResultadoSincronizacion.ERROR)).count();
        String texto = errores == 0 ? "Sincronizacion completada" : "Sincronizacion con " + errores + " venta(s) rechazada(s)";
        return new ResponseEntity<>(new Message(resultados, texto, errores == 0 ? TypesResponse.SUCCESS : TypesResponse.WARNING), HttpStatus.OK);
    }

    private ResultadoSincronizacion sincronizarUna(VentaDto dto, Usuario usuario) {
        String idOperacion = dto == null ? null : dto.getIdOperacion();
        if (dto == null) {
            return new ResultadoSincronizacion(null, ResultadoSincronizacion.ERROR, null, null, "Venta vacia");
        }
        Set<ConstraintViolation<VentaDto>> violaciones = validator.validate(dto, VentaDto.Register.class);
        if (!violaciones.isEmpty()) {
            return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.ERROR, null, null, violaciones.iterator().next().getMessage());
        }
        try {
            return transactionTemplate.execute(status -> {
                Optional<Venta> existente = ventaRepository.findByIdOperacion(dto.getIdOperacion().toLowerCase());
                if (existente.isPresent()) {
                    return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.DUPLICADA, existente.get().getId(), existente.get().getFolio(), "Ya estaba registrada");
                }
                SesionCaja sesion = sesionParaSincronizar(dto, usuario);
                Registro registro = registrar(dto, usuario, sesion, true);
                Venta venta = registro.venta();
                if (registro.conflictos() > 0) {
                    return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.CONFLICTO, venta.getId(), venta.getFolio(), "Registrada; " + registro.conflictos() + " producto(s) sin stock suficiente quedaron en revision");
                }
                return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.REGISTRADA, venta.getId(), venta.getFolio(), "Registrada");
            });
        } catch (VentaException e) {
            return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.ERROR, null, null, e.getMessage());
        } catch (Exception e) {
            log.warn("Error al sincronizar la venta {}: {}", idOperacion, e.getMessage());
            return new ResultadoSincronizacion(idOperacion, ResultadoSincronizacion.ERROR, null, null, "No se pudo registrar, intenta de nuevo");
        }
    }

    // La sesion indicada por el cliente (donde se cobro) si es del usuario; si no, su caja abierta
    private SesionCaja sesionParaSincronizar(VentaDto dto, Usuario usuario) {
        if (dto.getSesionCajaId() != null) {
            Optional<SesionCaja> indicada = sesionRepository.findById(dto.getSesionCajaId());
            if (indicada.isPresent() && indicada.get().getUsuario().getId().equals(usuario.getId())) {
                return indicada.get();
            }
        }
        return sesionRepository.findByUsuarioIdAndEstado(usuario.getId(), EstadoSesionCaja.ABIERTA)
                .orElseThrow(() -> new VentaException(HttpStatus.BAD_REQUEST, "No hay una sesion de caja a la cual asociar la venta"));
    }

    // ---------- Cancelacion ----------

    // Devuelve el stock y excluye la venta del corte y de las comisiones
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> cancelar(VentaDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Venta> optional = ventaRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La venta no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Venta venta = optional.get();
        if (venta.getEstado() == EstadoVenta.CANCELADA) {
            return new ResponseEntity<>(new Message("La venta ya esta cancelada", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        if (detalleLiquidacionRepository.existsByDetalleVentaVentaId(venta.getId())) {
            return new ResponseEntity<>(new Message("La venta ya forma parte de una liquidacion; cancela primero la liquidacion", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        for (DetalleVenta detalle : venta.getDetalles()) {
            inventarioService.aplicarMovimiento(detalle.getProducto(), TipoMovimientoInventario.CANCELACION_VENTA, detalle.getCantidad(),
                    "Cancelacion de la venta " + venta.getFolio(), "VENTA", venta.getId(), usuario.get());
        }
        // Los conflictos de una venta cancelada ya no requieren atencion
        for (ConflictoStock conflicto : conflictoRepository.findByDetalleVentaVentaIdAndEstado(venta.getId(), EstadoConflicto.PENDIENTE)) {
            conflicto.setEstado(EstadoConflicto.RESUELTO);
            conflicto.setNotaResolucion("Venta cancelada");
            conflicto.setResueltoPor(usuario.get());
            conflicto.setFechaResolucion(LocalDateTime.now());
            conflictoRepository.save(conflicto);
        }
        venta.setEstado(EstadoVenta.CANCELADA);
        venta.setMotivoCancelacion(dto.getMotivoCancelacion().trim());
        venta.setFechaCancelacion(LocalDateTime.now());
        venta = ventaRepository.saveAndFlush(venta);
        auditoriaService.registrar(usuario.get(), "VENTA_CANCELAR", "Venta", venta.getId(), "Folio " + venta.getFolio() + ": " + venta.getMotivoCancelacion());
        return new ResponseEntity<>(new Message(venta, "Venta cancelada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Conflictos ----------

    // El ajuste de stock se hace aparte (inventario); aqui solo se documenta la resolucion
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> resolverConflicto(ConflictoStockDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<ConflictoStock> optional = conflictoRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El conflicto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        ConflictoStock conflicto = optional.get();
        if (conflicto.getEstado() == EstadoConflicto.RESUELTO) {
            return new ResponseEntity<>(new Message("El conflicto ya fue resuelto", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        conflicto.setEstado(EstadoConflicto.RESUELTO);
        conflicto.setNotaResolucion(dto.getNotaResolucion().trim());
        conflicto.setResueltoPor(usuario.get());
        conflicto.setFechaResolucion(LocalDateTime.now());
        conflicto = conflictoRepository.saveAndFlush(conflicto);
        auditoriaService.registrar(usuario.get(), "CONFLICTO_RESOLVER", "ConflictoStock", conflicto.getId(), conflicto.getNotaResolucion());
        return new ResponseEntity<>(new Message(conflicto, "Conflicto resuelto", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Registro comun ----------

    private record Linea(Producto producto, int cantidad, BigDecimal precio) {}

    private record Registro(Venta venta, int conflictos) {}

    /**
     * Valida todo primero y solo despues escribe: venta, detalles con la fotografia de
     * marca/precio/comision, movimientos de inventario y, si aplica, conflictos de stock.
     */
    private Registro registrar(VentaDto dto, Usuario usuario, SesionCaja sesion, boolean sinConexion) {
        // 1. Agrupa lineas repetidas del mismo producto
        Map<Long, Integer> cantidades = new LinkedHashMap<>();
        Map<Long, BigDecimal> preciosCliente = new LinkedHashMap<>();
        for (DetalleVentaDto linea : dto.getDetalles()) {
            cantidades.merge(linea.getProductoId(), linea.getCantidad(), Integer::sum);
            if (linea.getPrecioUnitario() != null) {
                preciosCliente.putIfAbsent(linea.getProductoId(), linea.getPrecioUnitario());
            }
        }

        // 2. Valida productos y stock
        List<Linea> lineas = new ArrayList<>();
        for (Map.Entry<Long, Integer> entrada : cantidades.entrySet()) {
            Producto producto = productoRepository.findById(entrada.getKey())
                    .orElseThrow(() -> new VentaException(HttpStatus.NOT_FOUND, "El producto " + entrada.getKey() + " no existe"));
            int cantidad = entrada.getValue();
            if (!sinConexion) {
                if (!producto.isEstado()) {
                    throw new VentaException(HttpStatus.BAD_REQUEST, "El producto " + producto.getNombre() + " esta inactivo");
                }
                if (cantidad > producto.getStock()) {
                    throw new VentaException(HttpStatus.CONFLICT, "Stock insuficiente para " + producto.getNombre() + " (disponible " + producto.getStock() + ")");
                }
            }
            BigDecimal precio = (sinConexion && preciosCliente.containsKey(producto.getId())) ? preciosCliente.get(producto.getId()) : producto.getPrecio();
            lineas.add(new Linea(producto, cantidad, precio));
        }

        // 3. Arma la venta con la comision de cada marca
        Venta venta = new Venta();
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal comisionTotal = BigDecimal.ZERO;
        for (Linea linea : lineas) {
            BigDecimal porcentaje = linea.producto().getMarca().getPorcentajeComision();
            BigDecimal importe = linea.precio().multiply(BigDecimal.valueOf(linea.cantidad())).setScale(2, RoundingMode.HALF_UP);
            BigDecimal comision = importe.multiply(porcentaje).divide(CIEN, 2, RoundingMode.HALF_UP);

            DetalleVenta detalle = new DetalleVenta();
            detalle.setProducto(linea.producto());
            detalle.setMarca(linea.producto().getMarca());
            detalle.setNombreProducto(linea.producto().getNombre());
            detalle.setCantidad(linea.cantidad());
            detalle.setPrecioUnitario(linea.precio());
            detalle.setImporte(importe);
            detalle.setPorcentajeComision(porcentaje);
            detalle.setMontoComision(comision);
            detalle.setMontoMarca(importe.subtract(comision));
            venta.agregarDetalle(detalle);

            total = total.add(importe);
            comisionTotal = comisionTotal.add(comision);
        }

        // 4. Pago
        if (dto.getMetodoPago() == MetodoPago.EFECTIVO) {
            if (dto.getMontoRecibido() == null) {
                throw new VentaException(HttpStatus.BAD_REQUEST, "Indica el monto recibido en efectivo");
            }
            if (dto.getMontoRecibido().compareTo(total) < 0) {
                throw new VentaException(HttpStatus.BAD_REQUEST, "El monto recibido (" + dto.getMontoRecibido() + ") es menor al total (" + total + ")");
            }
            venta.setMontoRecibido(dto.getMontoRecibido());
            venta.setCambio(dto.getMontoRecibido().subtract(total));
        } else {
            venta.setMontoRecibido(total);
            venta.setCambio(BigDecimal.ZERO);
        }

        // 5. Guarda. El folio definitivo depende del id
        String idOperacion = dto.getIdOperacion().toLowerCase();
        venta.setIdOperacion(idOperacion);
        venta.setFolio("TMP-" + idOperacion.substring(0, 26));
        venta.setSesionCaja(sesion);
        venta.setUsuario(usuario);
        venta.setTotal(total);
        venta.setComisionTotal(comisionTotal);
        venta.setMetodoPago(dto.getMetodoPago());
        venta.setEstado(EstadoVenta.COMPLETADA);
        venta.setOrigen(sinConexion ? OrigenVenta.SIN_CONEXION : OrigenVenta.EN_LINEA);
        venta.setFechaCliente(dto.getFechaCliente() != null ? dto.getFechaCliente() : LocalDateTime.now());
        if (sinConexion) {
            venta.setFechaSincronizacion(LocalDateTime.now());
        }
        venta = ventaRepository.saveAndFlush(venta);
        venta.setFolio(String.format("V%08d", venta.getId()));
        venta = ventaRepository.saveAndFlush(venta);

        // 6. Descuenta inventario y registra conflictos (solo pueden ocurrir sin conexion)
        int conflictos = 0;
        for (DetalleVenta detalle : venta.getDetalles()) {
            Producto producto = detalle.getProducto();
            int disponible = producto.getStock();
            inventarioService.aplicarMovimiento(producto, TipoMovimientoInventario.VENTA, -detalle.getCantidad(),
                    "Venta " + venta.getFolio(), "VENTA", venta.getId(), usuario);
            if (detalle.getCantidad() > disponible) {
                ConflictoStock conflicto = new ConflictoStock();
                conflicto.setDetalleVenta(detalle);
                conflicto.setProducto(producto);
                conflicto.setCantidadSolicitada(detalle.getCantidad());
                conflicto.setStockDisponible(disponible);
                conflictoRepository.save(conflicto);
                conflictos++;
            }
        }
        return new Registro(venta, conflictos);
    }

    private ResponseEntity<Object> usuarioNoValido() {
        return new ResponseEntity<>(new Message("Usuario no valido o inactivo", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
    }

    // Regla de negocio que impide registrar la venta
    private static final class VentaException extends RuntimeException {
        private final HttpStatus status;

        private VentaException(HttpStatus status, String mensaje) {
            super(mensaje);
            this.status = status;
        }
    }
}
