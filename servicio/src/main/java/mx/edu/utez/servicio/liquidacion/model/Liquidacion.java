package mx.edu.utez.servicio.liquidacion.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.marca.model.Marca;
import mx.edu.utez.servicio.usuario.model.Usuario;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

// Pago a una marca por las ventas de un periodo
@Entity
@Table(name = "liquidaciones")
@Getter
@Setter
@NoArgsConstructor
public class Liquidacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "marca_id", nullable = false)
    private Marca marca;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    // Total vendido de la marca en el periodo
    @Column(name = "monto_bruto", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoBruto;

    @Column(name = "monto_comision", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoComision;

    // Lo que se paga a la marca
    @Column(name = "monto_neto", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoNeto;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", columnDefinition = "VARCHAR(10)", nullable = false)
    private EstadoLiquidacion estado = EstadoLiquidacion.PENDIENTE;

    @Column(name = "fecha_pago")
    private LocalDateTime fechaPago;

    @Column(name = "referencia_pago", columnDefinition = "VARCHAR(100)")
    private String referenciaPago;

    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "creado_por_id", nullable = false)
    private Usuario creadoPor;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    // Siempre se devuelven con la venta/liquidacion; SUBSELECT los carga en una segunda consulta (sin joins multiples)
    @OneToMany(mappedBy = "liquidacion", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    private List<DetalleLiquidacion> detalles = new ArrayList<>();

    public void agregarDetalle(DetalleLiquidacion detalle) {
        detalle.setLiquidacion(this);
        this.detalles.add(detalle);
    }
}
