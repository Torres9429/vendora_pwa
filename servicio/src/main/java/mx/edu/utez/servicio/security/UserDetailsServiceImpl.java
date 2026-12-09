package mx.edu.utez.servicio.security;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.rol.model.Permiso;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.usuario.model.UsuarioRepository;

/**
 * Carga al usuario en cada peticion: si lo desactivan o le cambian el rol,
 * el cambio aplica de inmediato aunque su token siga vigente.
 * Authorities: ROLE_<rol> + cada clave de permiso del rol.
 */
@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    public UserDetailsServiceImpl(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String correo) throws UsernameNotFoundException {
        Usuario usuario = usuarioRepository.findByCorreo(correo)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + usuario.getRol().getNombre()));
        for (Permiso permiso : usuario.getRol().getPermisos()) {
            authorities.add(new SimpleGrantedAuthority(permiso.getClave()));
        }
        return User.withUsername(usuario.getCorreo())
                .password(usuario.getContrasena())
                .authorities(authorities)
                .disabled(!usuario.isEstado())
                .build();
    }
}
