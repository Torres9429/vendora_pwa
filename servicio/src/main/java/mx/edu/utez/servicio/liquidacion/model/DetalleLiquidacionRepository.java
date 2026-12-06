package mx.edu.utez.servicio.liquidacion.model;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import mx.edu.utez.servicio.reporte.model.ResumenMarca;

public interface DetalleLiquidacionRepository extends JpaRepository<DetalleLiquidacion, Long> {
    boolean existsByDetalleVentaId(Long detalleVentaId);

    // La venta tiene alguna linea incluida en una liquidacion
    boolean existsByDetalleVentaVentaId(Long ventaId);

    // Lo ya pagado a cada marca por ventas del periodo
    @Query("SELECT new mx.edu.utez.servicio.reporte.model.ResumenMarca(d.marca.id, d.marca.nombre, COUNT(d), SUM(d.cantidad), "
            + "SUM(d.importe), SUM(d.montoComision), SUM(d.montoMarca)) FROM DetalleLiquidacion dl JOIN dl.detalleVenta d "
            + "WHERE dl.liquidacion.estado = mx.edu.utez.servicio.liquidacion.model.EstadoLiquidacion.PAGADA "
            + "AND d.venta.fechaCreacion >= :desde AND d.venta.fechaCreacion < :hasta "
            + "GROUP BY d.marca.id, d.marca.nombre")
    List<ResumenMarca> resumenPagadoPorMarca(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);
}
