package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MovimientoCajaRepository extends JpaRepository<MovimientoCaja, Long> {
    List<MovimientoCaja> findBySesionCajaIdOrderByFechaAscIdAsc(Long sesionCajaId);

    // Suma de ingresos o egresos de una sesion
    @Query("SELECT COALESCE(SUM(m.monto), 0) FROM MovimientoCaja m WHERE m.sesionCaja.id = :sesionId AND m.tipo = :tipo")
    BigDecimal sumarPorTipo(@Param("sesionId") Long sesionId, @Param("tipo") TipoMovimientoCaja tipo);
}
