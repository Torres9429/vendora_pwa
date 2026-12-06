package mx.edu.utez.servicio.reporte.control;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Parametros opcionales ?inicio=2026-12-01&fin=2026-12-31
@RestController
@RequestMapping("/reportes")
public class ReporteController {

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Object> dashboard() {
        return reporteService.dashboard();
    }

    @GetMapping("/ventas-por-marca")
    public ResponseEntity<Object> ventasPorMarca(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return reporteService.ventasPorMarca(inicio, fin);
    }

    @GetMapping("/ventas-por-dia")
    public ResponseEntity<Object> ventasPorDia(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return reporteService.ventasPorDia(inicio, fin);
    }

    @GetMapping("/productos-mas-vendidos")
    public ResponseEntity<Object> productosMasVendidos(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin,
                                                       @RequestParam(defaultValue = "10") int limite) {
        return reporteService.productosMasVendidos(inicio, fin, limite);
    }

    @GetMapping("/comisiones")
    public ResponseEntity<Object> comisiones(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return reporteService.comisiones(inicio, fin);
    }
}
