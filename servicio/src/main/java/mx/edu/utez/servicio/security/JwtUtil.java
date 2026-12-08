package mx.edu.utez.servicio.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

// Genera y valida los tokens. El subject es el correo del usuario.
@Component
public class JwtUtil {

    private final SecretKey llave;
    private final long expiracion;

    public JwtUtil(@Value("${jwt.secret}") String secreto, @Value("${jwt.expiracion}") long expiracion) {
        byte[] bytes = secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("DC_JWT_SECRET debe tener al menos 32 caracteres");
        }
        this.llave = Keys.hmacShaKeyFor(bytes);
        this.expiracion = expiracion;
    }

    public String generarToken(String correo, Long usuarioId, String rol) {
        Date ahora = new Date();
        return Jwts.builder()
                .subject(correo)
                .claim("uid", usuarioId)
                .claim("rol", rol)
                .issuedAt(ahora)
                .expiration(new Date(ahora.getTime() + expiracion))
                .signWith(llave)
                .compact();
    }

    // Devuelve el correo si el token es valido y no ha expirado; null en cualquier otro caso
    public String validarYObtenerCorreo(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(llave).build().parseSignedClaims(token).getPayload();
            return claims.getSubject();
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }

    public long getExpiracion() {
        return expiracion;
    }
}
