package mx.edu.utez.servicio.inventario.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.producto.model.Producto;
import mx.edu.utez.servicio.usuario.model.Usuario;
import org.hibernate.annotations.CreationTimestamp;

// Bitacora de inventario: solo se insertan registros, nunca se editan ni eliminan.
@Entity
@Table(name = "movimientos_inventario", indexes = {
        @Index(name = "idx_mov_inv_producto_fecha", columnList = "producto_id, fecha")
})
@Getter
@Setter
@NoArgsConstructor
public class MovimientoInventario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", columnDefinition = "VARCHAR(20)", nullable = false)
    private TipoMovimientoInventario tipo;

    // Positiva para entradas, negativa para salidas
    @Column(name = "cantidad", nullable = false)
    private int cantidad;

    @Column(name = "stock_resultante", nullable = false)
    private int stockResultante;

    @Column(name = "motivo", columnDefinition = "VARCHAR(255)")
    private String motivo;

    // Referencia al origen del movimiento (ej. VENTA + id de la venta)
    @Column(name = "referencia_tipo", columnDefinition = "VARCHAR(30)")
    private String referenciaTipo;

    @Column(name = "referencia_id")
    private Long referenciaId;

    // Solo se expone el nombre de quien registro el movimiento
    @ManyToOne
    @JoinColumn(name = "usuario_id")
    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    private Usuario usuario;

    @CreationTimestamp
    @Column(name = "fecha", updatable = false)
    private LocalDateTime fecha;
}
