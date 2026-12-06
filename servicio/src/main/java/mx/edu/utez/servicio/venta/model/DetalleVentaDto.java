package mx.edu.utez.servicio.venta.model;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Linea que envia el cliente. Marca y comision NO se reciben: las toma el servidor.
@Getter
@Setter
@NoArgsConstructor
public class DetalleVentaDto {
    @NotNull(groups = {VentaDto.Register.class}, message = "El producto es obligatorio")
    private Long productoId;

    @NotNull(groups = {VentaDto.Register.class}, message = "La cantidad es obligatoria")
    @Min(groups = {VentaDto.Register.class}, value = 1, message = "La cantidad debe ser al menos 1")
    @Max(groups = {VentaDto.Register.class}, value = 9999, message = "La cantidad no puede superar 9999")
    private Integer cantidad;

    // Solo se respeta en ventas sin conexion (el precio que realmente se cobro);
    // en linea siempre se usa el precio actual del producto
    @DecimalMin(groups = {VentaDto.Register.class}, value = "0.01", message = "El precio debe ser mayor a 0")
    @Digits(groups = {VentaDto.Register.class}, integer = 10, fraction = 2, message = "El precio admite maximo 2 decimales")
    private BigDecimal precioUnitario;
}
