package mx.edu.utez.servicio.utils;

import java.util.Optional;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.usuario.model.UsuarioRepository;

/**
 * Obtiene al usuario autenticado a partir del token JWT (el filtro deja el correo como nombre).
 */
@Component
public class UsuarioActual {

    private final UsuarioRepository usuarioRepository;

    public UsuarioActual(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    // Devuelve el usuario solo si hay sesion y esta activo
    public Optional<Usuario> obtener() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        return usuarioRepository.findByCorreo(auth.getName()).filter(Usuario::isEstado);
    }

    // Revisa si el usuario autenticado tiene un permiso (authority)
    public boolean tienePermiso(String permiso) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals(permiso));
    }
}
