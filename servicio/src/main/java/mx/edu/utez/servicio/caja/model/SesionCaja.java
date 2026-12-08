package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.usuario.model.Usuario;

// Turno de caja de un cajero. La caja es de la tienda, no de una marca.
@Entity
@Table(name = "sesiones_caja")
@Getter
@Setter
@NoArgsConstructor
public class SesionCaja {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Solo se expone el nombre del cajero
    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    private Usuario usuario;

    // Identificador de la terminal fisica (ej. CAJA-1)
    @Column(name = "terminal", columnDefinition = "VARCHAR(30)", nullable = false)
    private String terminal;

    @Column(name = "fecha_apertura", nullable = false)
    private LocalDateTime fechaApertura;

    @Column(name = "monto_inicial", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoInicial;

    @Column(name = "fecha_cierre")
    private LocalDateTime fechaCierre;

    // Calculado al cerrar: monto inicial + ventas en efectivo + ingresos - egresos
    @Column(name = "monto_esperado", precision = 12, scale = 2)
    private BigDecimal montoEsperado;

    @Column(name = "monto_contado", precision = 12, scale = 2)
    private BigDecimal montoContado;

    @Column(name = "diferencia", precision = 12, scale = 2)
    private BigDecimal diferencia;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", columnDefinition = "VARCHAR(10)", nullable = false)
    private EstadoSesionCaja estado = EstadoSesionCaja.ABIERTA;

    @Column(name = "observaciones", columnDefinition = "VARCHAR(255)")
    private String observaciones;
}
