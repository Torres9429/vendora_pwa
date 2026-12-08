package mx.edu.utez.servicio.rol.model;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PermisoRepository extends JpaRepository<Permiso, Long> {
    Optional<Permiso> findByClave(String clave);
}
