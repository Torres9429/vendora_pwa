package mx.edu.utez.servicio.liquidacion.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LiquidacionRepository extends JpaRepository<Liquidacion, Long> {
    List<Liquidacion> findByMarcaIdOrderByFechaCreacionDesc(Long marcaId);
    List<Liquidacion> findByEstado(EstadoLiquidacion estado);
}
