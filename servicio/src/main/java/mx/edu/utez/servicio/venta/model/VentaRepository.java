package mx.edu.utez.servicio.venta.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import mx.edu.utez.servicio.reporte.model.TotalesVenta;

public interface VentaRepository extends JpaRepository<Venta, Long> {
    Optional<Venta> findByIdOperacion(String idOperacion);
    List<Venta> findByUsuarioIdOrderByFechaCreacionDesc(Long usuarioId);
    List<Venta> findBySesionCajaIdOrderByFechaCreacionDesc(Long sesionCajaId);

    List<Venta> findTop200ByOrderByFechaCreacionDesc();
    List<Venta> findByFechaCreacionBetweenOrderByFechaCreacionDesc(LocalDateTime inicio, LocalDateTime fin);

    // Total cobrado en una sesion de caja por metodo de pago (solo ventas completadas)
    @Query("SELECT COALESCE(SUM(v.total), 0) FROM Venta v WHERE v.sesionCaja.id = :sesionId "
            + "AND v.metodoPago = :metodo AND v.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA")
    BigDecimal sumarPorMetodoPago(@Param("sesionId") Long sesionId, @Param("metodo") MetodoPago metodo);

    long countBySesionCajaIdAndEstado(Long sesionCajaId, EstadoVenta estado);

    // Ventas completadas en un periodo: cantidad, total y comision
    @Query("SELECT new mx.edu.utez.servicio.reporte.model.TotalesVenta(COUNT(v), SUM(v.total), SUM(v.comisionTotal)) FROM Venta v "
            + "WHERE v.estado = mx.edu.utez.servicio.venta.model.EstadoVenta.COMPLETADA AND v.fechaCreacion >= :desde AND v.fechaCreacion < :hasta")
    TotalesVenta totales(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

    List<Venta> findByEstadoAndFechaCreacionGreaterThanEqualAndFechaCreacionLessThan(EstadoVenta estado, LocalDateTime desde, LocalDateTime hasta);
}
