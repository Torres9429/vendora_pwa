package mx.edu.utez.servicio.venta.model;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.marca.model.Marca;
import mx.edu.utez.servicio.producto.model.Producto;

// Linea de venta. Precio, marca y comision se guardan como fotografia historica:
// si despues cambian en el producto o la marca, esta venta no se modifica.
@Entity
@Table(name = "detalles_venta", indexes = {
        @Index(name = "idx_det_venta_marca", columnList = "marca_id")
})
@Getter
@Setter
@NoArgsConstructor
public class DetalleVenta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "venta_id", nullable = false)
    private Venta venta;

    @JsonIgnoreProperties({"descripcion", "precio", "stock", "stockMinimo", "imagenUrl", "estado", "marca", "categoria", "version", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    // Marca del producto al momento de la venta
    @JsonIgnoreProperties({"descripcion", "contacto", "correo", "telefono", "porcentajeComision", "estado", "fechaCreacion", "ultimaActualizacion"})
    @ManyToOne(optional = false)
    @JoinColumn(name = "marca_id", nullable = false)
    private Marca marca;

    @Column(name = "nombre_producto", columnDefinition = "VARCHAR(150)", nullable = false)
    private String nombreProducto;

    @Column(name = "cantidad", nullable = false)
    private int cantidad;

    @Column(name = "precio_unitario", precision = 12, scale = 2, nullable = false)
    private BigDecimal precioUnitario;

    // precioUnitario * cantidad
    @Column(name = "importe", precision = 12, scale = 2, nullable = false)
    private BigDecimal importe;

    @Column(name = "porcentaje_comision", precision = 5, scale = 2, nullable = false)
    private BigDecimal porcentajeComision;

    // Lo que corresponde a la tienda
    @Column(name = "monto_comision", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoComision;

    // Lo que corresponde a la marca (importe - montoComision)
    @Column(name = "monto_marca", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoMarca;
}
