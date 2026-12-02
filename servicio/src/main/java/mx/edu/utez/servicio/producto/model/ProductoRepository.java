package mx.edu.utez.servicio.producto.model;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoRepository extends JpaRepository<Producto, Long> {
    List<Producto> findByEstado(boolean estado);
    List<Producto> findByMarcaId(Long marcaId);
    Optional<Producto> findBySku(String sku);
    Optional<Producto> findByCodigoBarras(String codigoBarras);
    boolean existsBySku(String sku);
}
