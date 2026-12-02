package mx.edu.utez.servicio.liquidacion.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.venta.model.DetalleVenta;

// Relaciona cada linea de venta con la liquidacion que la pago.
// El UNIQUE sobre detalle_venta_id impide liquidar la misma linea dos veces.
@Entity
@Table(name = "detalles_liquidacion")
@Getter
@Setter
@NoArgsConstructor
public class DetalleLiquidacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "liquidacion_id", nullable = false)
    private Liquidacion liquidacion;

    @OneToOne(optional = false)
    @JoinColumn(name = "detalle_venta_id", nullable = false, unique = true)
    private DetalleVenta detalleVenta;
}
