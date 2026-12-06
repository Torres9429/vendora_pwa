package mx.edu.utez.servicio.security.dto;

import java.util.List;

// Respuesta del login y del perfil. token y expiraEn solo vienen en el login
public record SesionUsuario(String token, String tipo, Long expiraEn, Long id, String nombre, String apellidos,
                            String correo, String rol, List<String> permisos) {
}
