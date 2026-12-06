package mx.edu.utez.servicio.parametro.model;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ParametroRepository extends JpaRepository<Parametro, String> {
    List<Parametro> findAllByOrderByClave();
}
