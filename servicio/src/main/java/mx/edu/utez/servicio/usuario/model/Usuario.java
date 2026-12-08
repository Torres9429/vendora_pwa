package mx.edu.utez.servicio.usuario.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.rol.model.Rol;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre", columnDefinition = "VARCHAR(100)", nullable = false)
    private String nombre;

    @Column(name = "apellidos", columnDefinition = "VARCHAR(100)", nullable = false)
    private String apellidos;

    // Se usa para iniciar sesion
    @Column(name = "correo", columnDefinition = "VARCHAR(120)", nullable = false, unique = true)
    private String correo;

    // Hash BCrypt (se aplica en la fase de seguridad)
    @JsonIgnore
    @Column(name = "contrasena", columnDefinition = "VARCHAR(255)", nullable = false)
    private String contrasena;

    @Column(name = "estado", nullable = false)
    private boolean estado = true;

    // Un usuario tiene un solo rol
    @ManyToOne(optional = false)
    @JoinColumn(name = "rol_id", nullable = false)
    private Rol rol;

    @Column(name = "ultimo_acceso")
    private LocalDateTime ultimoAcceso;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    @UpdateTimestamp
    @Column(name = "ultima_actualizacion")
    private LocalDateTime ultimaActualizacion;
}
