package mx.edu.utez.servicio.categoria.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {
    List<Categoria> findByEstado(boolean estado);
    boolean existsByNombreIgnoreCase(String nombre);
}
