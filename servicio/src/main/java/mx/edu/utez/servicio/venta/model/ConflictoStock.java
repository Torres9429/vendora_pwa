package mx.edu.utez.servicio.venta.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.producto.model.Producto;
import mx.edu.utez.servicio.usuario.model.Usuario;
import org.hibernate.annotations.CreationTimestamp;

// Se registra cuando una venta sincronizada desde offline vendio mas unidades de las disponibles.
// La venta se conserva y un administrador resuelve el conflicto.
@Entity
@Table(name = "conflictos_stock")
@Getter
@Setter
@NoArgsConstructor
public class ConflictoStock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnoreProperties({"producto", "marca"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "detalle_venta_id", nullable = false)
    private DetalleVenta detalleVenta;

    @JsonIgnoreProperties({"descripcion", "precio", "stockMinimo", "imagenUrl", "estado", "marca", "categoria", "version", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @Column(name = "cantidad_solicitada", nullable = false)
    private int cantidadSolicitada;

    @Column(name = "stock_disponible", nullable = false)
    private int stockDisponible;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", columnDefinition = "VARCHAR(10)", nullable = false)
    private EstadoConflicto estado = EstadoConflicto.PENDIENTE;

    @Column(name = "nota_resolucion", columnDefinition = "VARCHAR(255)")
    private String notaResolucion;

    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne
    @JoinColumn(name = "resuelto_por_id")
    private Usuario resueltoPor;

    @Column(name = "fecha_resolucion")
    private LocalDateTime fechaResolucion;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;
}
