package mx.edu.utez.servicio.liquidacion.model;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class LiquidacionDto {
    @NotNull(groups = {Pay.class, Cancel.class}, message = "Es necesario el id")
    private Long id;

    @NotNull(groups = {Register.class}, message = "La marca es obligatoria")
    private Long marcaId;

    // Periodo de ventas a liquidar (ambas fechas incluidas)
    @NotNull(groups = {Register.class}, message = "La fecha de inicio es obligatoria")
    private LocalDate fechaInicio;

    @NotNull(groups = {Register.class}, message = "La fecha de fin es obligatoria")
    private LocalDate fechaFin;

    // Folio de transferencia, numero de recibo, etc.
    @NotBlank(groups = {Pay.class}, message = "La referencia de pago es obligatoria")
    @Size(groups = {Pay.class}, max = 100, message = "La referencia no puede superar 100 caracteres")
    private String referenciaPago;

    // Interfaces de validacion
    public interface Register {}
    public interface Pay {}
    public interface Cancel {}
}
