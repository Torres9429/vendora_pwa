package mx.edu.utez.servicio.liquidacion.model;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LiquidacionRepository extends JpaRepository<Liquidacion, Long> {
    List<Liquidacion> findAllByOrderByFechaCreacionDesc();

    List<Liquidacion> findByMarcaIdOrderByFechaCreacionDesc(Long marcaId);

    List<Liquidacion> findByEstado(EstadoLiquidacion estado);

    long countByEstado(EstadoLiquidacion estado);

    @Query("SELECT COALESCE(SUM(l.montoNeto), 0) FROM Liquidacion l WHERE l.estado = :estado")
    BigDecimal sumarNetoPorEstado(@Param("estado") EstadoLiquidacion estado);
}
