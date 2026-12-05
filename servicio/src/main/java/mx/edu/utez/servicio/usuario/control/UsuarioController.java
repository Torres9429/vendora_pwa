package mx.edu.utez.servicio.usuario.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.usuario.model.UsuarioDto;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return usuarioService.findAll();
    }

    @GetMapping("/all/enable")
    public ResponseEntity<Object> findAllEnable() {
        return usuarioService.findAllByEstado(true);
    }

    @GetMapping("/all/disable")
    public ResponseEntity<Object> findAllDisable() {
        return usuarioService.findAllByEstado(false);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return usuarioService.findById(id);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(UsuarioDto.Register.class) @RequestBody UsuarioDto dto) {
        return usuarioService.save(dto);
    }

    @PutMapping("/update")
    public ResponseEntity<Object> update(@Validated(UsuarioDto.Modify.class) @RequestBody UsuarioDto dto) {
        return usuarioService.update(dto);
    }

    @PutMapping("/status")
    public ResponseEntity<Object> changeStatus(@Validated(UsuarioDto.ChangeStatus.class) @RequestBody UsuarioDto dto) {
        return usuarioService.changeStatus(dto);
    }
}
