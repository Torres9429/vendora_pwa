package mx.edu.utez.servicio.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import jakarta.servlet.http.HttpServletResponse;

/**
 * Login con correo y contrasena -> token JWT (Authorization: Bearer ...).
 * Cada ruta exige el permiso del rol; el orden importa: la primera regla que coincide gana.
 */
@Configuration
public class SecurityConfig {

    private final JwtRequestFilter jwtRequestFilter;

    public SecurityConfig(JwtRequestFilter jwtRequestFilter) {
        this.jwtRequestFilter = jwtRequestFilter;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, e) -> escribir(res, HttpServletResponse.SC_UNAUTHORIZED, "Inicia sesion para continuar"))
                        .accessDeniedHandler((req, res, e) -> escribir(res, HttpServletResponse.SC_FORBIDDEN, "No tienes permiso para realizar esta accion")))
                .authorizeHttpRequests(auth -> auth
                        // Publicas
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/auth/login", "/auth/estado", "/auth/registro-inicial", "/error").permitAll()

                        // Administracion global
                        .requestMatchers("/usuarios/**", "/roles/**").hasAuthority("USUARIOS_GESTIONAR")
                        .requestMatchers("/auditoria/**").hasAuthority("AUDITORIA_VER")
                        .requestMatchers(HttpMethod.GET, "/parametros/**").authenticated()
                        .requestMatchers("/parametros/**").hasAuthority("PARAMETROS_GESTIONAR")

                        // Catalogos: cualquiera con sesion consulta, solo quien tiene el permiso modifica
                        .requestMatchers(HttpMethod.GET, "/marcas/**", "/categorias/**").authenticated()
                        .requestMatchers("/marcas/**").hasAuthority("MARCAS_GESTIONAR")
                        .requestMatchers("/categorias/**").hasAuthority("CATEGORIAS_GESTIONAR")
                        .requestMatchers(HttpMethod.GET, "/productos/**").hasAnyAuthority("PRODUCTOS_VER", "PRODUCTOS_GESTIONAR")
                        .requestMatchers("/productos/**").hasAuthority("PRODUCTOS_GESTIONAR")

                        // Inventario
                        .requestMatchers(HttpMethod.POST, "/inventario/**").hasAuthority("INVENTARIO_GESTIONAR")
                        .requestMatchers("/inventario/**").hasAnyAuthority("INVENTARIO_VER", "INVENTARIO_GESTIONAR")

                        // Caja
                        .requestMatchers("/caja/sesiones/**").hasAuthority("CAJA_VER_TODAS")
                        .requestMatchers("/caja/**").hasAuthority("CAJA_OPERAR")

                        // Ventas
                        .requestMatchers("/ventas/save", "/ventas/sincronizar").hasAuthority("VENTAS_CREAR")
                        .requestMatchers("/ventas/mis-ventas").hasAuthority("VENTAS_VER_PROPIAS")
                        .requestMatchers("/ventas/cancelar").hasAuthority("VENTAS_CANCELAR")
                        .requestMatchers("/ventas/conflictos/**").hasAuthority("CONFLICTOS_RESOLVER")
                        .requestMatchers("/ventas/all", "/ventas/sesion/**").hasAuthority("VENTAS_VER_TODAS")
                        // Detalle/ticket: el service valida que un cajero solo vea las suyas
                        .requestMatchers(HttpMethod.GET, "/ventas/*").hasAnyAuthority("VENTAS_VER_TODAS", "VENTAS_VER_PROPIAS")

                        // Liquidaciones y reportes
                        .requestMatchers(HttpMethod.GET, "/liquidaciones/**").hasAnyAuthority("LIQUIDACIONES_VER", "LIQUIDACIONES_GESTIONAR")
                        .requestMatchers("/liquidaciones/**").hasAuthority("LIQUIDACIONES_GESTIONAR")
                        .requestMatchers("/reportes/comisiones").hasAuthority("COMISIONES_VER")
                        .requestMatchers("/reportes/**").hasAuthority("REPORTES_VER")

                        // /auth/perfil y cualquier ruta nueva: al menos con sesion
                        .anyRequest().authenticated())
                .addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    // El filtro solo debe correr dentro de la cadena de seguridad, no como filtro suelto del servidor
    @Bean
    FilterRegistrationBean<JwtRequestFilter> jwtRequestFilterRegistro(JwtRequestFilter filtro) {
        FilterRegistrationBean<JwtRequestFilter> registro = new FilterRegistrationBean<>(filtro);
        registro.setEnabled(false);
        return registro;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Mismo formato Message que el resto de la API
    private static void escribir(HttpServletResponse response, int status, String texto) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"result\":null,\"text\":\"" + texto + "\",\"type\":\"ERROR\"}");
    }
}
