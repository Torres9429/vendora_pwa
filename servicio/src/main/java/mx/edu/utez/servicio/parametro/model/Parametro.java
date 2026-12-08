package mx.edu.utez.servicio.parametro.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Parametros generales configurables por el SUPER_ADMIN (nombre de la tienda, datos del ticket, etc.)
@Entity
@Table(name = "parametros")
@Getter
@Setter
@NoArgsConstructor
public class Parametro {
    @Id
    @Column(name = "clave", columnDefinition = "VARCHAR(60)")
    private String clave;

    @Column(name = "valor", columnDefinition = "VARCHAR(255)", nullable = false)
    private String valor;

    @Column(name = "descripcion", columnDefinition = "VARCHAR(255)")
    private String descripcion;
}
