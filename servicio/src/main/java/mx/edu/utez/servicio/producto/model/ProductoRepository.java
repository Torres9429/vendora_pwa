package mx.edu.utez.servicio.producto.model;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoRepository extends JpaRepository<Producto, Long> {
    List<Producto> findAllByOrderByNombre();
    List<Producto> findByEstadoOrderByNombre(boolean estado);
    List<Producto> findByMarcaIdOrderByNombre(Long marcaId);
    Optional<Producto> findBySku(String sku);
    Optional<Producto> findByCodigoBarras(String codigoBarras);
    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);
    boolean existsByCodigoBarras(String codigoBarras);
    boolean existsByCodigoBarrasAndIdNot(String codigoBarras, Long id);
}
