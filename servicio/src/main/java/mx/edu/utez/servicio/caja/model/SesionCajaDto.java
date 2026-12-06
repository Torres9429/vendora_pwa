package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SesionCajaDto {
    // Identificador de la terminal fisica (ej. CAJA-1)
    @NotBlank(groups = {Abrir.class}, message = "La terminal es obligatoria")
    @Pattern(groups = {Abrir.class}, regexp = "^[A-Za-z0-9-]{1,30}$", message = "La terminal solo admite letras, numeros y guiones (max 30)")
    private String terminal;

    @NotNull(groups = {Abrir.class}, message = "El monto inicial es obligatorio")
    @DecimalMin(groups = {Abrir.class}, value = "0.00", message = "El monto inicial no puede ser negativo")
    @Digits(groups = {Abrir.class}, integer = 10, fraction = 2, message = "El monto inicial admite maximo 2 decimales")
    private BigDecimal montoInicial;

    // Efectivo contado fisicamente al cerrar
    @NotNull(groups = {Cerrar.class}, message = "El monto contado es obligatorio")
    @DecimalMin(groups = {Cerrar.class}, value = "0.00", message = "El monto contado no puede ser negativo")
    @Digits(groups = {Cerrar.class}, integer = 10, fraction = 2, message = "El monto contado admite maximo 2 decimales")
    private BigDecimal montoContado;

    @Size(groups = {Cerrar.class}, max = 255, message = "Las observaciones no pueden superar 255 caracteres")
    private String observaciones;

    // Interfaces de validacion
    public interface Abrir {}
    public interface Cerrar {}
}
