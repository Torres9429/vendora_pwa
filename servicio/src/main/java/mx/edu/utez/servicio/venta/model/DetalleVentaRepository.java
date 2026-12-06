package mx.edu.utez.servicio.venta.model;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import mx.edu.utez.servicio.reporte.model.ProductoVendido;
import mx.edu.utez.servicio.reporte.model.ResumenMarca;

public interface DetalleVentaRepository extends JpaRepository<DetalleVenta, Long> {
    List<DetalleVenta> findByMarcaId(Long marcaId);

    // Lineas de ventas completadas de una marca que aun no estan en ninguna liquidacion
    @Query("SELECT d FROM DetalleVenta d WHERE d.marca.id = :marcaId "
            + "AND d.venta.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA "
            + "AND d.venta.fechaCreacion >= :desde AND d.venta.fechaCreacion < :hasta "
            + "AND NOT EXISTS (SELECT dl.id FROM DetalleLiquidacion dl WHERE dl.detalleVenta = d) "
            + "ORDER BY d.venta.fechaCreacion, d.id")
    List<DetalleVenta> findPendientesDeLiquidar(@Param("marcaId") Long marcaId, @Param("desde") LocalDateTime desde,
                                                @Param("hasta") LocalDateTime hasta);

    // Resumen por marca de todo lo pendiente de liquidar
    @Query("SELECT new mx.edu.utez.servicio.reporte.model.ResumenMarca(d.marca.id, d.marca.nombre, COUNT(d), SUM(d.cantidad), "
            + "SUM(d.importe), SUM(d.montoComision), SUM(d.montoMarca)) FROM DetalleVenta d "
            + "WHERE d.venta.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA "
            + "AND NOT EXISTS (SELECT dl.id FROM DetalleLiquidacion dl WHERE dl.detalleVenta = d) "
            + "GROUP BY d.marca.id, d.marca.nombre ORDER BY d.marca.nombre")
    List<ResumenMarca> resumenPendientePorMarca();

    // Ventas completadas por marca en un periodo
    @Query("SELECT new mx.edu.utez.servicio.reporte.model.ResumenMarca(d.marca.id, d.marca.nombre, COUNT(d), SUM(d.cantidad), "
            + "SUM(d.importe), SUM(d.montoComision), SUM(d.montoMarca)) FROM DetalleVenta d "
            + "WHERE d.venta.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA "
            + "AND d.venta.fechaCreacion >= :desde AND d.venta.fechaCreacion < :hasta "
            + "GROUP BY d.marca.id, d.marca.nombre ORDER BY SUM(d.importe) DESC")
    List<ResumenMarca> resumenPorMarca(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

    @Query("SELECT new mx.edu.utez.servicio.reporte.model.ProductoVendido(d.producto.id, d.producto.nombre, d.marca.nombre, "
            + "SUM(d.cantidad), SUM(d.importe)) FROM DetalleVenta d "
            + "WHERE d.venta.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA "
            + "AND d.venta.fechaCreacion >= :desde AND d.venta.fechaCreacion < :hasta "
            + "GROUP BY d.producto.id, d.producto.nombre, d.marca.nombre ORDER BY SUM(d.cantidad) DESC")
    List<ProductoVendido> masVendidos(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta, Pageable pageable);
}
