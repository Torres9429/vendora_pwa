package mx.edu.utez.servicio.venta.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DetalleVentaRepository extends JpaRepository<DetalleVenta, Long> {
    List<DetalleVenta> findByMarcaId(Long marcaId);
}
