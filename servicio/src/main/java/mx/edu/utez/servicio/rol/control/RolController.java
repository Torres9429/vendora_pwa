package mx.edu.utez.servicio.rol.control;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Los roles se crean en DataInitializer; aqui solo se consultan (para el formulario de usuarios)
@RestController
@RequestMapping("/roles")
public class RolController {

    private final RolService rolService;

    public RolController(RolService rolService) {
        this.rolService = rolService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return rolService.findAll();
    }
}
