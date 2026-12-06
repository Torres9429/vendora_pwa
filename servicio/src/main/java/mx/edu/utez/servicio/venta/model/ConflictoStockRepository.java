package mx.edu.utez.servicio.venta.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ConflictoStockRepository extends JpaRepository<ConflictoStock, Long> {
    List<ConflictoStock> findByEstadoOrderByFechaCreacionDesc(EstadoConflicto estado);

    List<ConflictoStock> findByDetalleVentaVentaIdAndEstado(Long ventaId, EstadoConflicto estado);

    long countByEstado(EstadoConflicto estado);
}
