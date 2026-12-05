package mx.edu.utez.servicio.usuario.control;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.rol.model.Rol;
import mx.edu.utez.servicio.rol.model.RolRepository;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.usuario.model.UsuarioDto;
import mx.edu.utez.servicio.usuario.model.UsuarioRepository;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, RolRepository rolRepository,
                          PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(usuarioRepository.findAllByOrderByNombre(), "Listado de usuarios", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAllByEstado(boolean estado) {
        return new ResponseEntity<>(new Message(usuarioRepository.findByEstadoOrderByNombre(estado), "Listado de usuarios", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Usuario> optional = usuarioRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El usuario no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(optional.get(), "Usuario encontrado", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(UsuarioDto dto) {
        String correo = dto.getCorreo().trim().toLowerCase();
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            return new ResponseEntity<>(new Message("Ya existe un usuario con ese correo", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Optional<Rol> rol = rolRepository.findById(dto.getRolId());
        if (rol.isEmpty()) {
            return new ResponseEntity<>(new Message("El rol no existe", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Usuario usuario = new Usuario();
        usuario.setNombre(dto.getNombre().trim());
        usuario.setApellidos(dto.getApellidos().trim());
        usuario.setCorreo(correo);
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        usuario.setRol(rol.get());
        usuario = usuarioRepository.saveAndFlush(usuario);
        return new ResponseEntity<>(new Message(usuario, "Usuario registrado", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> update(UsuarioDto dto) {
        Optional<Usuario> optional = usuarioRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El usuario no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        String correo = dto.getCorreo().trim().toLowerCase();
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, dto.getId())) {
            return new ResponseEntity<>(new Message("Ya existe un usuario con ese correo", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Optional<Rol> rol = rolRepository.findById(dto.getRolId());
        if (rol.isEmpty()) {
            return new ResponseEntity<>(new Message("El rol no existe", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Usuario usuario = optional.get();
        usuario.setNombre(dto.getNombre().trim());
        usuario.setApellidos(dto.getApellidos().trim());
        usuario.setCorreo(correo);
        usuario.setRol(rol.get());
        // Solo se cambia la contrasena si se envio una nueva
        if (dto.getContrasena() != null && !dto.getContrasena().isBlank()) {
            usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        }
        usuario = usuarioRepository.saveAndFlush(usuario);
        return new ResponseEntity<>(new Message(usuario, "Usuario actualizado", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Borrado logico: un usuario inactivo no podra iniciar sesion
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> changeStatus(UsuarioDto dto) {
        Optional<Usuario> optional = usuarioRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El usuario no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Usuario usuario = optional.get();
        usuario.setEstado(!usuario.isEstado());
        usuario = usuarioRepository.saveAndFlush(usuario);
        String texto = usuario.isEstado() ? "Usuario activado" : "Usuario desactivado";
        return new ResponseEntity<>(new Message(usuario, texto, TypesResponse.SUCCESS), HttpStatus.OK);
    }
}
