package mx.edu.utez.servicio.venta.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.caja.model.SesionCaja;
import mx.edu.utez.servicio.usuario.model.Usuario;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

// Venta de la caja centralizada. Puede incluir productos de varias marcas.
@Entity
@Table(name = "ventas", indexes = {
        @Index(name = "idx_ventas_fecha", columnList = "fecha_creacion")
})
@Getter
@Setter
@NoArgsConstructor
public class Venta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // UUID generado por el cliente: garantiza idempotencia al sincronizar ventas offline
    @Column(name = "id_operacion", columnDefinition = "CHAR(36)", nullable = false, unique = true)
    private String idOperacion;

    @Column(name = "folio", columnDefinition = "VARCHAR(30)", nullable = false, unique = true)
    private String folio;

    @JsonIgnoreProperties({"usuario", "fechaApertura", "montoInicial", "fechaCierre", "montoEsperado", "montoContado", "diferencia", "observaciones", "estado"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "sesion_caja_id", nullable = false)
    private SesionCaja sesionCaja;

    @JsonIgnoreProperties({"rol", "estado", "ultimoAcceso", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(name = "total", precision = 12, scale = 2, nullable = false)
    private BigDecimal total;

    // Suma de comisiones de la tienda en todos los detalles
    @Column(name = "comision_total", precision = 12, scale = 2, nullable = false)
    private BigDecimal comisionTotal;

    @Enumerated(EnumType.STRING)
    @Column(name = "metodo_pago", columnDefinition = "VARCHAR(15)", nullable = false)
    private MetodoPago metodoPago;

    @Column(name = "monto_recibido", precision = 12, scale = 2)
    private BigDecimal montoRecibido;

    @Column(name = "cambio", precision = 12, scale = 2)
    private BigDecimal cambio;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", columnDefinition = "VARCHAR(12)", nullable = false)
    private EstadoVenta estado = EstadoVenta.COMPLETADA;

    @Enumerated(EnumType.STRING)
    @Column(name = "origen", columnDefinition = "VARCHAR(15)", nullable = false)
    private OrigenVenta origen = OrigenVenta.EN_LINEA;

    // Momento real de la venta en el dispositivo (relevante en ventas offline)
    @Column(name = "fecha_cliente")
    private LocalDateTime fechaCliente;

    @Column(name = "fecha_sincronizacion")
    private LocalDateTime fechaSincronizacion;

    // Solo cuando la venta se cancela (la cancelacion devuelve el stock)
    @Column(name = "motivo_cancelacion", columnDefinition = "VARCHAR(255)")
    private String motivoCancelacion;

    @Column(name = "fecha_cancelacion")
    private LocalDateTime fechaCancelacion;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    // Siempre se devuelven con la venta/liquidacion; SUBSELECT los carga en una segunda consulta (sin joins multiples)
    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    private List<DetalleVenta> detalles = new ArrayList<>();

    public void agregarDetalle(DetalleVenta detalle) {
        detalle.setVenta(this);
        this.detalles.add(detalle);
    }
}
