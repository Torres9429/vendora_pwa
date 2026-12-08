package mx.edu.utez.servicio.inventario.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.inventario.model.MovimientoInventarioDto;

@RestController
@RequestMapping("/inventario")
public class InventarioController {

    private final InventarioService inventarioService;

    public InventarioController(InventarioService inventarioService) {
        this.inventarioService = inventarioService;
    }

    @GetMapping("/movimientos")
    public ResponseEntity<Object> findRecientes() {
        return inventarioService.findRecientes();
    }

    @GetMapping("/movimientos/producto/{productoId}")
    public ResponseEntity<Object> findByProducto(@PathVariable Long productoId) {
        return inventarioService.findByProducto(productoId);
    }

    @GetMapping("/stock-bajo")
    public ResponseEntity<Object> findStockBajo() {
        return inventarioService.findStockBajo();
    }

    @PostMapping("/movimiento")
    public ResponseEntity<Object> registrar(@Validated(MovimientoInventarioDto.Register.class) @RequestBody MovimientoInventarioDto dto) {
        return inventarioService.registrar(dto);
    }
}
