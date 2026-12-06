package mx.edu.utez.servicio.liquidacion.control;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.liquidacion.model.DetalleLiquidacion;
import mx.edu.utez.servicio.liquidacion.model.EstadoLiquidacion;
import mx.edu.utez.servicio.liquidacion.model.Liquidacion;
import mx.edu.utez.servicio.liquidacion.model.LiquidacionDto;
import mx.edu.utez.servicio.liquidacion.model.LiquidacionRepository;
import mx.edu.utez.servicio.marca.model.Marca;
import mx.edu.utez.servicio.marca.model.MarcaRepository;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;
import mx.edu.utez.servicio.venta.model.DetalleVenta;
import mx.edu.utez.servicio.venta.model.DetalleVentaRepository;

/**
 * Liquidacion: pago a una marca de lo que le corresponde por sus ventas.
 * Una linea de venta solo puede estar en una liquidacion (UNIQUE en detalles_liquidacion).
 * Al cancelar una liquidacion pendiente sus lineas se liberan y pueden liquidarse de nuevo.
 */
@Service
public class LiquidacionService {

    private final LiquidacionRepository liquidacionRepository;
    private final DetalleVentaRepository detalleVentaRepository;
    private final MarcaRepository marcaRepository;
    private final AuditoriaService auditoriaService;
    private final UsuarioActual usuarioActual;

    public LiquidacionService(LiquidacionRepository liquidacionRepository, DetalleVentaRepository detalleVentaRepository,
                              MarcaRepository marcaRepository, AuditoriaService auditoriaService, UsuarioActual usuarioActual) {
        this.liquidacionRepository = liquidacionRepository;
        this.detalleVentaRepository = detalleVentaRepository;
        this.marcaRepository = marcaRepository;
        this.auditoriaService = auditoriaService;
        this.usuarioActual = usuarioActual;
    }

    // ---------- Consultas ----------

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(liquidacionRepository.findAllByOrderByFechaCreacionDesc(), "Listado de liquidaciones", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Liquidacion> optional = liquidacionRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La liquidacion no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(optional.get(), "Liquidacion encontrada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findByMarca(Long marcaId) {
        if (!marcaRepository.existsById(marcaId)) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(liquidacionRepository.findByMarcaIdOrderByFechaCreacionDesc(marcaId), "Liquidaciones de la marca", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Cuanto se le debe a cada marca (lineas vendidas que no estan en ninguna liquidacion)
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findPendientes() {
        return new ResponseEntity<>(new Message(detalleVentaRepository.resumenPendientePorMarca(), "Pendiente de liquidar por marca", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Vista previa: lineas que entrarian en la liquidacion de una marca y periodo
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findPendientesMarca(Long marcaId, LocalDate inicio, LocalDate fin) {
        if (!marcaRepository.existsById(marcaId)) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        LocalDate desde = inicio != null ? inicio : LocalDate.of(2000, 1, 1);
        LocalDate hasta = fin != null ? fin : LocalDate.now();
        if (hasta.isBefore(desde)) {
            return new ResponseEntity<>(new Message("La fecha final no puede ser anterior a la inicial", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        List<DetalleVenta> lineas = detalleVentaRepository.findPendientesDeLiquidar(marcaId, desde.atStartOfDay(), hasta.plusDays(1).atStartOfDay());
        return new ResponseEntity<>(new Message(lineas, "Lineas pendientes de liquidar", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Operaciones ----------

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(LiquidacionDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Marca> marca = marcaRepository.findById(dto.getMarcaId());
        if (marca.isEmpty()) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        if (dto.getFechaFin().isBefore(dto.getFechaInicio())) {
            return new ResponseEntity<>(new Message("La fecha final no puede ser anterior a la inicial", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        if (dto.getFechaFin().isAfter(LocalDate.now())) {
            return new ResponseEntity<>(new Message("No se pueden liquidar fechas futuras", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        List<DetalleVenta> lineas = detalleVentaRepository.findPendientesDeLiquidar(marca.get().getId(),
                dto.getFechaInicio().atStartOfDay(), dto.getFechaFin().plusDays(1).atStartOfDay());
        if (lineas.isEmpty()) {
            return new ResponseEntity<>(new Message("La marca no tiene ventas pendientes de liquidar en ese periodo", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Liquidacion liquidacion = new Liquidacion();
        BigDecimal bruto = BigDecimal.ZERO;
        BigDecimal comision = BigDecimal.ZERO;
        BigDecimal neto = BigDecimal.ZERO;
        for (DetalleVenta linea : lineas) {
            DetalleLiquidacion detalle = new DetalleLiquidacion();
            detalle.setDetalleVenta(linea);
            liquidacion.agregarDetalle(detalle);
            bruto = bruto.add(linea.getImporte());
            comision = comision.add(linea.getMontoComision());
            neto = neto.add(linea.getMontoMarca());
        }
        liquidacion.setMarca(marca.get());
        liquidacion.setFechaInicio(dto.getFechaInicio());
        liquidacion.setFechaFin(dto.getFechaFin());
        liquidacion.setMontoBruto(bruto);
        liquidacion.setMontoComision(comision);
        liquidacion.setMontoNeto(neto);
        liquidacion.setEstado(EstadoLiquidacion.PENDIENTE);
        liquidacion.setCreadoPor(usuario.get());
        liquidacion = liquidacionRepository.saveAndFlush(liquidacion);
        auditoriaService.registrar(usuario.get(), "LIQUIDACION_CREAR", "Liquidacion", liquidacion.getId(),
                marca.get().getNombre() + " " + dto.getFechaInicio() + " a " + dto.getFechaFin() + ", neto " + neto);
        return new ResponseEntity<>(new Message(liquidacion, "Liquidacion generada con " + lineas.size() + " linea(s)", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> pagar(LiquidacionDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Liquidacion> optional = liquidacionRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La liquidacion no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Liquidacion liquidacion = optional.get();
        if (liquidacion.getEstado() != EstadoLiquidacion.PENDIENTE) {
            return new ResponseEntity<>(new Message("Solo se puede pagar una liquidacion pendiente", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        liquidacion.setEstado(EstadoLiquidacion.PAGADA);
        liquidacion.setFechaPago(LocalDateTime.now());
        liquidacion.setReferenciaPago(dto.getReferenciaPago().trim());
        liquidacion = liquidacionRepository.saveAndFlush(liquidacion);
        auditoriaService.registrar(usuario.get(), "LIQUIDACION_PAGAR", "Liquidacion", liquidacion.getId(),
                "Referencia " + liquidacion.getReferenciaPago() + ", neto " + liquidacion.getMontoNeto());
        return new ResponseEntity<>(new Message(liquidacion, "Liquidacion marcada como pagada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Solo pendientes. Se conservan los montos como historial y se liberan las lineas
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> cancelar(LiquidacionDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<Liquidacion> optional = liquidacionRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La liquidacion no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Liquidacion liquidacion = optional.get();
        if (liquidacion.getEstado() != EstadoLiquidacion.PENDIENTE) {
            return new ResponseEntity<>(new Message("Solo se puede cancelar una liquidacion pendiente", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        liquidacion.getDetalles().clear();
        liquidacion.setEstado(EstadoLiquidacion.CANCELADA);
        liquidacion = liquidacionRepository.saveAndFlush(liquidacion);
        auditoriaService.registrar(usuario.get(), "LIQUIDACION_CANCELAR", "Liquidacion", liquidacion.getId(), "Neto " + liquidacion.getMontoNeto());
        return new ResponseEntity<>(new Message(liquidacion, "Liquidacion cancelada; sus ventas vuelven a estar pendientes", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    private ResponseEntity<Object> usuarioNoValido() {
        return new ResponseEntity<>(new Message("Usuario no valido o inactivo", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
    }
}
