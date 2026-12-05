package mx.edu.utez.servicio.caja.model;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SesionCajaRepository extends JpaRepository<SesionCaja, Long> {
    Optional<SesionCaja> findByUsuarioIdAndEstado(Long usuarioId, EstadoSesionCaja estado);
    List<SesionCaja> findByEstado(EstadoSesionCaja estado);
}
