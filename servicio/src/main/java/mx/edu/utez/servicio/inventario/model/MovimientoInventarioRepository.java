package mx.edu.utez.servicio.inventario.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MovimientoInventarioRepository extends JpaRepository<MovimientoInventario, Long> {
    List<MovimientoInventario> findByProductoIdOrderByFechaDescIdDesc(Long productoId);
    List<MovimientoInventario> findTop200ByOrderByFechaDescIdDesc();
}
