package mx.edu.utez.servicio.marca.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

// Marca / proveedor cuyos productos se venden en la tienda
@Entity
@Table(name = "marcas")
@Getter
@Setter
@NoArgsConstructor
public class Marca {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre", columnDefinition = "VARCHAR(100)", nullable = false, unique = true)
    private String nombre;

    @Column(name = "descripcion", columnDefinition = "VARCHAR(255)")
    private String descripcion;

    @Column(name = "contacto", columnDefinition = "VARCHAR(100)")
    private String contacto;

    @Column(name = "correo", columnDefinition = "VARCHAR(120)")
    private String correo;

    @Column(name = "telefono", columnDefinition = "VARCHAR(20)")
    private String telefono;

    // Porcentaje de comision que cobra la tienda (0 - 100). Solo aplica a ventas futuras.
    @Column(name = "porcentaje_comision", precision = 5, scale = 2, nullable = false)
    private BigDecimal porcentajeComision;

    @Column(name = "estado", nullable = false)
    private boolean estado = true;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    @UpdateTimestamp
    @Column(name = "ultima_actualizacion")
    private LocalDateTime ultimaActualizacion;
}
