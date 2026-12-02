package mx.edu.utez.servicio.caja.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MovimientoCajaRepository extends JpaRepository<MovimientoCaja, Long> {
    List<MovimientoCaja> findBySesionCajaId(Long sesionCajaId);
}
