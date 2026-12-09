package mx.edu.utez.servicio.producto.model;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// El stock NO se captura aqui: inicia en 0 y solo cambia con movimientos de inventario o ventas.
@Getter
@Setter
@NoArgsConstructor
public class ProductoDto {
    @NotNull(groups = {Modify.class, ChangeStatus.class}, message = "Es necesario el id")
    private Long id;

    @NotBlank(groups = {Register.class, Modify.class}, message = "El SKU es obligatorio")
    @Pattern(groups = {Register.class, Modify.class}, regexp = "^[A-Za-z0-9-]{2,50}$", message = "El SKU solo admite letras, numeros y guiones (2 a 50)")
    private String sku;

    @Pattern(groups = {Register.class, Modify.class}, regexp = "^$|^[0-9]{6,50}$", message = "El codigo de barras solo admite numeros (6 a 50)")
    private String codigoBarras;

    @NotBlank(groups = {Register.class, Modify.class}, message = "El nombre es obligatorio")
    @Size(groups = {Register.class, Modify.class}, min = 2, max = 150, message = "El nombre debe tener entre 2 y 150 caracteres")
    private String nombre;

    @Size(groups = {Register.class, Modify.class}, max = 255, message = "La descripcion no puede superar 255 caracteres")
    private String descripcion;

    @NotNull(groups = {Register.class, Modify.class}, message = "El precio es obligatorio")
    @DecimalMin(groups = {Register.class, Modify.class}, value = "0.01", message = "El precio debe ser mayor a 0")
    @Digits(groups = {Register.class, Modify.class}, integer = 10, fraction = 2, message = "El precio admite maximo 2 decimales")
    private BigDecimal precio;

    @NotNull(groups = {Register.class, Modify.class}, message = "El stock minimo es obligatorio")
    @Min(groups = {Register.class, Modify.class}, value = 0, message = "El stock minimo no puede ser negativo")
    private Integer stockMinimo;

    @Size(groups = {Register.class, Modify.class}, max = 255, message = "La URL de imagen no puede superar 255 caracteres")
    private String imagenUrl;

    @NotNull(groups = {Register.class, Modify.class}, message = "La marca es obligatoria")
    private Long marcaId;

    @NotNull(groups = {Register.class, Modify.class}, message = "La categoria es obligatoria")
    private Long categoriaId;

    // Interfaces de validacion
    public interface Register {}
    public interface Modify {}
    public interface ChangeStatus {}
}
