package mx.edu.utez.servicio.rol.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Permiso puntual del sistema (ej. VENTA_CREAR, MARCA_GESTIONAR). Se asignan a roles.
@Entity
@Table(name = "permisos")
@Getter
@Setter
@NoArgsConstructor
public class Permiso {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "clave", columnDefinition = "VARCHAR(60)", nullable = false, unique = true)
    private String clave;

    @Column(name = "descripcion", columnDefinition = "VARCHAR(255)")
    private String descripcion;

    public Permiso(String clave, String descripcion) {
        this.clave = clave;
        this.descripcion = descripcion;
    }
}
