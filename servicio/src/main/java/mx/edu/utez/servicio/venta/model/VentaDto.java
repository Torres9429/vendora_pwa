package mx.edu.utez.servicio.venta.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class VentaDto {
    @NotNull(groups = {Cancel.class}, message = "El id es obligatorio")
    private Long id;

    // UUID que genera el cliente; si llega dos veces, la venta no se duplica
    @NotBlank(groups = {Register.class}, message = "El id de operacion es obligatorio")
    @Pattern(groups = {Register.class}, regexp = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$", message = "El id de operacion debe ser un UUID")
    private String idOperacion;

    @NotNull(groups = {Register.class}, message = "El metodo de pago es obligatorio")
    private MetodoPago metodoPago;

    // Obligatorio solo en efectivo (se valida en el service)
    @DecimalMin(groups = {Register.class}, value = "0.00", message = "El monto recibido no puede ser negativo")
    @Digits(groups = {Register.class}, integer = 10, fraction = 2, message = "El monto recibido admite maximo 2 decimales")
    private BigDecimal montoRecibido;

    // Momento real de la venta en el dispositivo (ventas sin conexion)
    private LocalDateTime fechaCliente;

    // Sesion de caja donde se cobro la venta sin conexion
    private Long sesionCajaId;

    @NotEmpty(groups = {Register.class}, message = "La venta debe tener al menos un producto")
    @Size(groups = {Register.class}, max = 100, message = "La venta admite maximo 100 lineas")
    @Valid
    private List<DetalleVentaDto> detalles = new ArrayList<>();

    @NotBlank(groups = {Cancel.class}, message = "El motivo de cancelacion es obligatorio")
    @Size(groups = {Cancel.class}, max = 255, message = "El motivo no puede superar 255 caracteres")
    private String motivoCancelacion;

    // Interfaces de validacion
    public interface Register {}
    public interface Cancel {}
}
