package mx.edu.utez.servicio.caja.control;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.caja.model.EstadoSesionCaja;
import mx.edu.utez.servicio.caja.model.MovimientoCaja;
import mx.edu.utez.servicio.caja.model.MovimientoCajaDto;
import mx.edu.utez.servicio.caja.model.MovimientoCajaRepository;
import mx.edu.utez.servicio.caja.model.ResumenCaja;
import mx.edu.utez.servicio.caja.model.SesionCaja;
import mx.edu.utez.servicio.caja.model.SesionCajaDto;
import mx.edu.utez.servicio.caja.model.SesionCajaRepository;
import mx.edu.utez.servicio.caja.model.TipoMovimientoCaja;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;
import mx.edu.utez.servicio.venta.model.EstadoVenta;
import mx.edu.utez.servicio.venta.model.MetodoPago;
import mx.edu.utez.servicio.venta.model.VentaRepository;

@Service
public class CajaService {

    private final SesionCajaRepository sesionRepository;
    private final MovimientoCajaRepository movimientoRepository;
    private final VentaRepository ventaRepository;
    private final UsuarioActual usuarioActual;
    private final AuditoriaService auditoriaService;

    public CajaService(SesionCajaRepository sesionRepository, MovimientoCajaRepository movimientoRepository,
                       VentaRepository ventaRepository, UsuarioActual usuarioActual,
                       AuditoriaService auditoriaService) {
        this.sesionRepository = sesionRepository;
        this.movimientoRepository = movimientoRepository;
        this.ventaRepository = ventaRepository;
        this.usuarioActual = usuarioActual;
        this.auditoriaService = auditoriaService;
    }

    // ---------- Consultas ----------

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(sesionRepository.findAllByOrderByFechaAperturaDesc(), "Listado de sesiones de caja", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAbiertas() {
        return new ResponseEntity<>(new Message(sesionRepository.findByEstadoOrderByFechaAperturaDesc(EstadoSesionCaja.ABIERTA), "Sesiones de caja abiertas", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findMisSesiones() {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        return new ResponseEntity<>(new Message(sesionRepository.findByUsuarioIdOrderByFechaAperturaDesc(usuario.get().getId()), "Mis sesiones de caja", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Corte de cualquier sesion (abierta o cerrada)
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findResumen(Long sesionId) {
        Optional<SesionCaja> sesion = sesionRepository.findById(sesionId);
        if (sesion.isEmpty()) {
            return new ResponseEntity<>(new Message("La sesion de caja no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(calcularResumen(sesion.get()), "Resumen de la sesion de caja", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Sesion abierta del usuario que opera, con su resumen
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findActual() {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<SesionCaja> sesion = sesionRepository.findByUsuarioIdAndEstado(usuario.get().getId(), EstadoSesionCaja.ABIERTA);
        if (sesion.isEmpty()) {
            return new ResponseEntity<>(new Message("No tienes una caja abierta", TypesResponse.WARNING), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(calcularResumen(sesion.get()), "Caja abierta", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Operaciones ----------

    // Un usuario solo puede tener una caja abierta, y una terminal solo puede estar abierta una vez
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> abrir(SesionCajaDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        if (sesionRepository.findByUsuarioIdAndEstado(usuario.get().getId(), EstadoSesionCaja.ABIERTA).isPresent()) {
            return new ResponseEntity<>(new Message("Ya tienes una caja abierta; cierrala antes de abrir otra", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        String terminal = dto.getTerminal().trim().toUpperCase();
        if (sesionRepository.existsByTerminalIgnoreCaseAndEstado(terminal, EstadoSesionCaja.ABIERTA)) {
            return new ResponseEntity<>(new Message("La terminal " + terminal + " ya tiene una caja abierta", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        SesionCaja sesion = new SesionCaja();
        sesion.setUsuario(usuario.get());
        sesion.setTerminal(terminal);
        sesion.setMontoInicial(dto.getMontoInicial());
        sesion.setFechaApertura(LocalDateTime.now());
        sesion.setEstado(EstadoSesionCaja.ABIERTA);
        sesion = sesionRepository.saveAndFlush(sesion);
        auditoriaService.registrar(usuario.get(), "CAJA_ABRIR", "SesionCaja", sesion.getId(), "Terminal " + terminal + ", monto inicial " + sesion.getMontoInicial());
        return new ResponseEntity<>(new Message(sesion, "Caja abierta", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    // Ingreso o retiro de efectivo en la caja abierta del usuario
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> registrarMovimiento(MovimientoCajaDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<SesionCaja> optional = sesionRepository.findByUsuarioIdAndEstado(usuario.get().getId(), EstadoSesionCaja.ABIERTA);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("No tienes una caja abierta", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        SesionCaja sesion = optional.get();
        // No se puede retirar mas efectivo del que deberia haber en el cajon
        if (dto.getTipo() == TipoMovimientoCaja.EGRESO) {
            BigDecimal disponible = calcularResumen(sesion).efectivoEsperado();
            if (dto.getMonto().compareTo(disponible) > 0) {
                return new ResponseEntity<>(new Message("El retiro supera el efectivo disponible en caja (" + disponible + ")", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
            }
        }
        MovimientoCaja movimiento = new MovimientoCaja();
        movimiento.setSesionCaja(sesion);
        movimiento.setTipo(dto.getTipo());
        movimiento.setMonto(dto.getMonto());
        movimiento.setMotivo(dto.getMotivo().trim());
        movimiento.setUsuario(usuario.get());
        movimiento = movimientoRepository.saveAndFlush(movimiento);
        return new ResponseEntity<>(new Message(movimiento, "Movimiento de caja registrado", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    // Arqueo: compara el efectivo esperado con el contado y cierra la sesion
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> cerrar(SesionCajaDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return usuarioNoValido();
        }
        Optional<SesionCaja> optional = sesionRepository.findByUsuarioIdAndEstado(usuario.get().getId(), EstadoSesionCaja.ABIERTA);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("No tienes una caja abierta", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        SesionCaja sesion = optional.get();
        BigDecimal esperado = calcularResumen(sesion).efectivoEsperado();
        sesion.setMontoEsperado(esperado);
        sesion.setMontoContado(dto.getMontoContado());
        sesion.setDiferencia(dto.getMontoContado().subtract(esperado));
        sesion.setObservaciones((dto.getObservaciones() == null || dto.getObservaciones().isBlank()) ? null : dto.getObservaciones().trim());
        sesion.setFechaCierre(LocalDateTime.now());
        sesion.setEstado(EstadoSesionCaja.CERRADA);
        sesion = sesionRepository.saveAndFlush(sesion);
        auditoriaService.registrar(usuario.get(), "CAJA_CERRAR", "SesionCaja", sesion.getId(), "Esperado " + esperado + ", contado " + sesion.getMontoContado() + ", diferencia " + sesion.getDiferencia());
        return new ResponseEntity<>(new Message(calcularResumen(sesion), textoCierre(sesion.getDiferencia()), TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Apoyo ----------

    private ResumenCaja calcularResumen(SesionCaja sesion) {
        Long id = sesion.getId();
        BigDecimal efectivo = ventaRepository.sumarPorMetodoPago(id, MetodoPago.EFECTIVO);
        BigDecimal tarjeta = ventaRepository.sumarPorMetodoPago(id, MetodoPago.TARJETA);
        BigDecimal transferencia = ventaRepository.sumarPorMetodoPago(id, MetodoPago.TRANSFERENCIA);
        BigDecimal ingresos = movimientoRepository.sumarPorTipo(id, TipoMovimientoCaja.INGRESO);
        BigDecimal egresos = movimientoRepository.sumarPorTipo(id, TipoMovimientoCaja.EGRESO);
        BigDecimal esperado = sesion.getMontoInicial().add(efectivo).add(ingresos).subtract(egresos);
        return new ResumenCaja(
                sesion,
                movimientoRepository.findBySesionCajaIdOrderByFechaAscIdAsc(id),
                ventaRepository.countBySesionCajaIdAndEstado(id, EstadoVenta.COMPLETADA),
                efectivo, tarjeta, transferencia, ingresos, egresos, esperado);
    }

    private String textoCierre(BigDecimal diferencia) {
        int signo = diferencia.signum();
        if (signo == 0) {
            return "Caja cerrada sin diferencias";
        }
        return signo > 0 ? "Caja cerrada con sobrante de " + diferencia : "Caja cerrada con faltante de " + diferencia.abs();
    }

    private ResponseEntity<Object> usuarioNoValido() {
        return new ResponseEntity<>(new Message("Usuario no valido o inactivo", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
    }
}
