package mx.edu.utez.servicio.security;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.security.dto.LoginDto;
import mx.edu.utez.servicio.usuario.model.UsuarioDto;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<Object> login(@Validated @RequestBody LoginDto dto) {
        return authService.login(dto);
    }

    @GetMapping("/perfil")
    public ResponseEntity<Object> perfil() {
        return authService.perfil();
    }

    @GetMapping("/estado")
    public ResponseEntity<Object> estado() {
        return authService.estado();
    }

    @PostMapping("/registro-inicial")
    public ResponseEntity<Object> registroInicial(@Validated(UsuarioDto.RegistroInicial.class) @RequestBody UsuarioDto dto) {
        return authService.registroInicial(dto);
    }
}
