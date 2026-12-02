package mx.edu.utez.servicio.marca.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MarcaRepository extends JpaRepository<Marca, Long> {
    List<Marca> findByEstado(boolean estado);
    boolean existsByNombreIgnoreCase(String nombre);
}
