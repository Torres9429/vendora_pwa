package mx.edu.utez.servicio.venta.model;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface VentaRepository extends JpaRepository<Venta, Long> {
    Optional<Venta> findByIdOperacion(String idOperacion);
    List<Venta> findByUsuarioIdOrderByFechaCreacionDesc(Long usuarioId);
    List<Venta> findBySesionCajaId(Long sesionCajaId);
    List<Venta> findByFechaCreacionBetweenOrderByFechaCreacionDesc(LocalDateTime inicio, LocalDateTime fin);
}
