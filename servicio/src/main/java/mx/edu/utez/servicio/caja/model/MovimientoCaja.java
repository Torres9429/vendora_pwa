package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.usuario.model.Usuario;
import org.hibernate.annotations.CreationTimestamp;

// Entradas o retiros de efectivo dentro de una sesion de caja (no son ventas)
@Entity
@Table(name = "movimientos_caja")
@Getter
@Setter
@NoArgsConstructor
public class MovimientoCaja {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // La sesion ya viene en el resumen de caja; aqui no se repite
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "sesion_caja_id", nullable = false)
    private SesionCaja sesionCaja;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", columnDefinition = "VARCHAR(10)", nullable = false)
    private TipoMovimientoCaja tipo;

    @Column(name = "monto", precision = 12, scale = 2, nullable = false)
    private BigDecimal monto;

    @Column(name = "motivo", columnDefinition = "VARCHAR(255)", nullable = false)
    private String motivo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    private Usuario usuario;

    @CreationTimestamp
    @Column(name = "fecha", updatable = false)
    private LocalDateTime fecha;
}
