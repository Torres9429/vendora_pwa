package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Ingreso o retiro de efectivo en la sesion abierta del cajero (ej. cambio extra, pago a proveedor)
@Getter
@Setter
@NoArgsConstructor
public class MovimientoCajaDto {
    @NotNull(groups = {Register.class}, message = "El tipo de movimiento es obligatorio")
    private TipoMovimientoCaja tipo;

    @NotNull(groups = {Register.class}, message = "El monto es obligatorio")
    @DecimalMin(groups = {Register.class}, value = "0.01", message = "El monto debe ser mayor a 0")
    @Digits(groups = {Register.class}, integer = 10, fraction = 2, message = "El monto admite maximo 2 decimales")
    private BigDecimal monto;

    @NotBlank(groups = {Register.class}, message = "El motivo es obligatorio")
    @Size(groups = {Register.class}, max = 255, message = "El motivo no puede superar 255 caracteres")
    private String motivo;

    // Interfaces de validacion
    public interface Register {}
}
