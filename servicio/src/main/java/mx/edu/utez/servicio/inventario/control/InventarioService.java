package mx.edu.utez.servicio.inventario.control;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.inventario.model.MovimientoInventario;
import mx.edu.utez.servicio.inventario.model.MovimientoInventarioDto;
import mx.edu.utez.servicio.inventario.model.MovimientoInventarioRepository;
import mx.edu.utez.servicio.inventario.model.TipoMovimientoInventario;
import mx.edu.utez.servicio.producto.model.Producto;
import mx.edu.utez.servicio.producto.model.ProductoRepository;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;

@Service
public class InventarioService {

    private final MovimientoInventarioRepository movimientoRepository;
    private final ProductoRepository productoRepository;
    private final UsuarioActual usuarioActual;
    private final AuditoriaService auditoriaService;

    public InventarioService(MovimientoInventarioRepository movimientoRepository,
                             ProductoRepository productoRepository, UsuarioActual usuarioActual,
                             AuditoriaService auditoriaService) {
        this.movimientoRepository = movimientoRepository;
        this.productoRepository = productoRepository;
        this.usuarioActual = usuarioActual;
        this.auditoriaService = auditoriaService;
    }

    // Ultimos 200 movimientos de todos los productos
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findRecientes() {
        return new ResponseEntity<>(new Message(movimientoRepository.findTop200ByOrderByFechaDescIdDesc(), "Movimientos recientes", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Kardex: historial completo de un producto
    @Transactional(readOnly = true)
    public ResponseEntity<Object> findByProducto(Long productoId) {
        if (!productoRepository.existsById(productoId)) {
            return new ResponseEntity<>(new Message("El producto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(movimientoRepository.findByProductoIdOrderByFechaDescIdDesc(productoId), "Movimientos del producto", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findStockBajo() {
        return new ResponseEntity<>(new Message(productoRepository.findStockBajo(), "Productos con stock bajo", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Registra una entrada, salida o ajuste manual y actualiza el stock en la misma transaccion
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> registrar(MovimientoInventarioDto dto) {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return new ResponseEntity<>(new Message("Usuario no valido o inactivo", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
        }
        TipoMovimientoInventario tipo = dto.getTipo();
        if (tipo == TipoMovimientoInventario.VENTA || tipo == TipoMovimientoInventario.CANCELACION_VENTA) {
            return new ResponseEntity<>(new Message("Ese tipo de movimiento solo lo genera el sistema", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Optional<Producto> optional = productoRepository.findById(dto.getProductoId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El producto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Producto producto = optional.get();
        if (!producto.isEstado()) {
            return new ResponseEntity<>(new Message("El producto esta inactivo", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        String motivo = (dto.getMotivo() == null || dto.getMotivo().isBlank()) ? null : dto.getMotivo().trim();
        int cantidad = dto.getCantidad();
        int variacion;

        switch (tipo) {
            case ENTRADA -> {
                if (cantidad <= 0) {
                    return new ResponseEntity<>(new Message("La cantidad de entrada debe ser mayor a 0", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
                variacion = cantidad;
            }
            case SALIDA -> {
                if (cantidad <= 0) {
                    return new ResponseEntity<>(new Message("La cantidad de salida debe ser mayor a 0", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
                if (motivo == null) {
                    return new ResponseEntity<>(new Message("La salida requiere un motivo", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
                if (cantidad > producto.getStock()) {
                    return new ResponseEntity<>(new Message("La salida supera el stock disponible (" + producto.getStock() + ")", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
                variacion = -cantidad;
            }
            default -> { // AJUSTE: la cantidad es el stock fisico contado
                if (motivo == null) {
                    return new ResponseEntity<>(new Message("El ajuste requiere un motivo", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
                variacion = cantidad - producto.getStock();
                if (variacion == 0) {
                    return new ResponseEntity<>(new Message("El stock contado es igual al actual, no hay nada que ajustar", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
                }
            }
        }

        MovimientoInventario movimiento = aplicarMovimiento(producto, tipo, variacion, motivo, null, null, usuario.get());
        auditoriaService.registrar(usuario.get(), "INVENTARIO_" + tipo, "Producto", producto.getId(), "Variacion " + variacion + ", stock resultante " + producto.getStock());
        return new ResponseEntity<>(new Message(movimiento, "Movimiento registrado", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    /**
     * Actualiza el stock del producto y deja el registro en la bitacora.
     * Lo reutilizaran ventas y cancelaciones. No valida stock suficiente: eso le toca a quien llama.
     * Debe ejecutarse dentro de una transaccion.
     */
    public MovimientoInventario aplicarMovimiento(Producto producto, TipoMovimientoInventario tipo, int variacion,
                                                  String motivo, String referenciaTipo, Long referenciaId, Usuario usuario) {
        producto.setStock(producto.getStock() + variacion);
        productoRepository.saveAndFlush(producto);

        MovimientoInventario movimiento = new MovimientoInventario();
        movimiento.setProducto(producto);
        movimiento.setTipo(tipo);
        movimiento.setCantidad(variacion);
        movimiento.setStockResultante(producto.getStock());
        movimiento.setMotivo(motivo);
        movimiento.setReferenciaTipo(referenciaTipo);
        movimiento.setReferenciaId(referenciaId);
        movimiento.setUsuario(usuario);
        return movimientoRepository.saveAndFlush(movimiento);
    }
}
