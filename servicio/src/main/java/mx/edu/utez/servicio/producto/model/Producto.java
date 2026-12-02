package mx.edu.utez.servicio.producto.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mx.edu.utez.servicio.categoria.model.Categoria;
import mx.edu.utez.servicio.marca.model.Marca;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

// Cada producto pertenece a una marca. El stock solo cambia mediante movimientos de inventario.
@Entity
@Table(name = "productos")
@Getter
@Setter
@NoArgsConstructor
public class Producto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sku", columnDefinition = "VARCHAR(50)", nullable = false, unique = true)
    private String sku;

    @Column(name = "codigo_barras", columnDefinition = "VARCHAR(50)", unique = true)
    private String codigoBarras;

    @Column(name = "nombre", columnDefinition = "VARCHAR(150)", nullable = false)
    private String nombre;

    @Column(name = "descripcion", columnDefinition = "VARCHAR(255)")
    private String descripcion;

    @Column(name = "precio", precision = 12, scale = 2, nullable = false)
    private BigDecimal precio;

    @Column(name = "stock", nullable = false)
    private int stock = 0;

    @Column(name = "stock_minimo", nullable = false)
    private int stockMinimo = 0;

    @Column(name = "imagen_url", columnDefinition = "VARCHAR(255)")
    private String imagenUrl;

    @Column(name = "estado", nullable = false)
    private boolean estado = true;

    @ManyToOne(optional = false)
    @JoinColumn(name = "marca_id", nullable = false)
    private Marca marca;

    @ManyToOne(optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    // Bloqueo optimista: evita que dos ventas simultaneas pisen el stock
    @Version
    @Column(name = "version")
    private Long version;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false)
    private LocalDateTime fechaCreacion;

    @UpdateTimestamp
    @Column(name = "ultima_actualizacion")
    private LocalDateTime ultimaActualizacion;
}
