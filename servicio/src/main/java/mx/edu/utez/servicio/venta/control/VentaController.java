package mx.edu.utez.servicio.venta.control;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.venta.model.ConflictoStockDto;
import mx.edu.utez.servicio.venta.model.VentaDto;

@RestController
@RequestMapping("/ventas")
public class VentaController {

    private final VentaService ventaService;

    public VentaController(VentaService ventaService) {
        this.ventaService = ventaService;
    }

    // ?inicio=2026-12-01&fin=2026-12-31 (opcionales)
    @GetMapping("/all")
    public ResponseEntity<Object> findAll(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return ventaService.findAll(inicio, fin);
    }

    @GetMapping("/mis-ventas")
    public ResponseEntity<Object> findMisVentas() {
        return ventaService.findMisVentas();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return ventaService.findById(id);
    }

    @GetMapping("/sesion/{sesionId}")
    public ResponseEntity<Object> findBySesion(@PathVariable Long sesionId) {
        return ventaService.findBySesion(sesionId);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(VentaDto.Register.class) @RequestBody VentaDto dto) {
        return ventaService.save(dto);
    }

    // Lote de ventas registradas sin conexion; cada una se valida por separado
    @PostMapping("/sincronizar")
    public ResponseEntity<Object> sincronizar(@RequestBody List<VentaDto> ventas) {
        return ventaService.sincronizar(ventas);
    }

    @PutMapping("/cancelar")
    public ResponseEntity<Object> cancelar(@Validated(VentaDto.Cancel.class) @RequestBody VentaDto dto) {
        return ventaService.cancelar(dto);
    }

    @GetMapping("/conflictos")
    public ResponseEntity<Object> findConflictos() {
        return ventaService.findConflictos();
    }

    @PutMapping("/conflictos/resolver")
    public ResponseEntity<Object> resolverConflicto(@Validated(ConflictoStockDto.Resolve.class) @RequestBody ConflictoStockDto dto) {
        return ventaService.resolverConflicto(dto);
    }
}
