package mx.edu.utez.servicio.marca.model;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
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
public class MarcaDto {
    @NotNull(groups = {Modify.class, ChangeStatus.class}, message = "Es necesario el id")
    private Long id;

    @NotBlank(groups = {Register.class, Modify.class}, message = "El nombre es obligatorio")
    @Size(groups = {Register.class, Modify.class}, min = 2, max = 100, message = "El nombre debe tener entre 2 y 100 caracteres")
    private String nombre;

    @Size(groups = {Register.class, Modify.class}, max = 255, message = "La descripcion no puede superar 255 caracteres")
    private String descripcion;

    @Size(groups = {Register.class, Modify.class}, max = 100, message = "El contacto no puede superar 100 caracteres")
    private String contacto;

    @Email(groups = {Register.class, Modify.class}, message = "El correo no es valido")
    @Size(groups = {Register.class, Modify.class}, max = 120, message = "El correo no puede superar 120 caracteres")
    private String correo;

    @Pattern(groups = {Register.class, Modify.class}, regexp = "^$|^[0-9+\\- ]{7,20}$", message = "El telefono solo puede contener numeros, espacios, + y -")
    private String telefono;

    @NotNull(groups = {Register.class, Modify.class}, message = "El porcentaje de comision es obligatorio")
    @DecimalMin(groups = {Register.class, Modify.class}, value = "0.00", message = "La comision no puede ser negativa")
    @DecimalMax(groups = {Register.class, Modify.class}, value = "100.00", message = "La comision no puede ser mayor a 100")
    @Digits(groups = {Register.class, Modify.class}, integer = 3, fraction = 2, message = "La comision admite maximo 2 decimales")
    private BigDecimal porcentajeComision;

    // Interfaces de validacion
    public interface Register {}
    public interface Modify {}
    public interface ChangeStatus {}
}
