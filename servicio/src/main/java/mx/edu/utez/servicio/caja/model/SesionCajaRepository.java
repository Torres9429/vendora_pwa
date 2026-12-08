package mx.edu.utez.servicio.caja.model;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SesionCajaRepository extends JpaRepository<SesionCaja, Long> {
    Optional<SesionCaja> findByUsuarioIdAndEstado(Long usuarioId, EstadoSesionCaja estado);
    boolean existsByTerminalIgnoreCaseAndEstado(String terminal, EstadoSesionCaja estado);
    List<SesionCaja> findAllByOrderByFechaAperturaDesc();
    List<SesionCaja> findByEstadoOrderByFechaAperturaDesc(EstadoSesionCaja estado);
    List<SesionCaja> findByUsuarioIdOrderByFechaAperturaDesc(Long usuarioId);

    long countByEstado(EstadoSesionCaja estado);
}
