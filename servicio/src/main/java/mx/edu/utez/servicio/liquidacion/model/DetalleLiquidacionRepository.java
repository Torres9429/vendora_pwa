package mx.edu.utez.servicio.liquidacion.model;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DetalleLiquidacionRepository extends JpaRepository<DetalleLiquidacion, Long> {
    boolean existsByDetalleVentaId(Long detalleVentaId);
}
