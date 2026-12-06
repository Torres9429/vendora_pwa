package mx.edu.utez.servicio.security;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.rol.model.Permiso;
import mx.edu.utez.servicio.rol.model.Rol;
import mx.edu.utez.servicio.rol.model.RolRepository;
import mx.edu.utez.servicio.security.dto.LoginDto;
import mx.edu.utez.servicio.security.dto.SesionUsuario;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.usuario.model.UsuarioDto;
import mx.edu.utez.servicio.usuario.model.UsuarioRepository;
import mx.edu.utez.servicio.utils.DataInitializer;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuditoriaService auditoriaService;
    private final UsuarioActual usuarioActual;

    public AuthService(UsuarioRepository usuarioRepository, RolRepository rolRepository, PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil, AuditoriaService auditoriaService, UsuarioActual usuarioActual) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.auditoriaService = auditoriaService;
        this.usuarioActual = usuarioActual;
    }

    // Mismo mensaje si el correo no existe o la contrasena no coincide (no revela que correos existen)
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> login(LoginDto dto) {
        String correo = dto.getCorreo().trim().toLowerCase();
        Optional<Usuario> optional = usuarioRepository.findByCorreo(correo);
        if (optional.isEmpty() || !passwordEncoder.matches(dto.getContrasena(), optional.get().getContrasena())) {
            auditoriaService.registrar(optional.orElse(null), "LOGIN_FALLIDO", "Usuario", optional.map(Usuario::getId).orElse(null), correo);
            return new ResponseEntity<>(new Message("Correo o contrasena incorrectos", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
        }
        Usuario usuario = optional.get();
        if (!usuario.isEstado()) {
            return new ResponseEntity<>(new Message("Tu usuario esta desactivado, contacta al administrador", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
        }
        usuario.setUltimoAcceso(LocalDateTime.now());
        usuarioRepository.save(usuario);
        auditoriaService.registrar(usuario, "LOGIN", "Usuario", usuario.getId(), null);
        String token = jwtUtil.generarToken(usuario.getCorreo(), usuario.getId(), usuario.getRol().getNombre());
        return new ResponseEntity<>(new Message(sesion(usuario, token), "Bienvenido, " + usuario.getNombre(), TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Datos del usuario del token (para recargar la app sin volver a iniciar sesion)
    @Transactional(readOnly = true)
    public ResponseEntity<Object> perfil() {
        Optional<Usuario> usuario = usuarioActual.obtener();
        if (usuario.isEmpty()) {
            return new ResponseEntity<>(new Message("Usuario no valido o inactivo", TypesResponse.ERROR), HttpStatus.UNAUTHORIZED);
        }
        return new ResponseEntity<>(new Message(sesion(usuario.get(), null), "Perfil del usuario", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Le dice al front si debe mostrar la pantalla de registro inicial
    @Transactional(readOnly = true)
    public ResponseEntity<Object> estado() {
        boolean pendiente = usuarioRepository.count() == 0;
        return new ResponseEntity<>(new Message(Map.of("registroInicialPendiente", pendiente), "Estado del sistema", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    /**
     * Crea el primer usuario (SUPER_ADMIN) solo cuando la tabla de usuarios esta vacia.
     * Asi no hay credenciales precargadas ni en el codigo ni en variables de entorno.
     */
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> registroInicial(UsuarioDto dto) {
        if (usuarioRepository.count() > 0) {
            return new ResponseEntity<>(new Message("El registro inicial ya se realizo", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Optional<Rol> rol = rolRepository.findByNombre(DataInitializer.SUPER_ADMIN);
        if (rol.isEmpty()) {
            return new ResponseEntity<>(new Message("Los roles aun no se han cargado, intenta de nuevo", TypesResponse.ERROR), HttpStatus.INTERNAL_SERVER_ERROR);
        }
        Usuario usuario = new Usuario();
        usuario.setNombre(dto.getNombre().trim());
        usuario.setApellidos(dto.getApellidos().trim());
        usuario.setCorreo(dto.getCorreo().trim().toLowerCase());
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        usuario.setRol(rol.get());
        usuario = usuarioRepository.saveAndFlush(usuario);
        auditoriaService.registrar(usuario, "REGISTRO_INICIAL", "Usuario", usuario.getId(), usuario.getCorreo());
        return new ResponseEntity<>(new Message(usuario, "Super administrador registrado, ya puedes iniciar sesion", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    private SesionUsuario sesion(Usuario usuario, String token) {
        List<String> permisos = usuario.getRol().getPermisos().stream().map(Permiso::getClave).sorted().toList();
        return new SesionUsuario(token, token == null ? null : "Bearer", token == null ? null : jwtUtil.getExpiracion(),
                usuario.getId(), usuario.getNombre(), usuario.getApellidos(), usuario.getCorreo(),
                usuario.getRol().getNombre(), permisos);
    }
}
