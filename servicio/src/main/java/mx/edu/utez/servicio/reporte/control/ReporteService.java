package mx.edu.utez.servicio.reporte.control;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.caja.model.EstadoSesionCaja;
import mx.edu.utez.servicio.caja.model.SesionCajaRepository;
import mx.edu.utez.servicio.liquidacion.model.DetalleLiquidacionRepository;
import mx.edu.utez.servicio.liquidacion.model.EstadoLiquidacion;
import mx.edu.utez.servicio.liquidacion.model.LiquidacionRepository;
import mx.edu.utez.servicio.producto.model.ProductoRepository;
import mx.edu.utez.servicio.reporte.model.ComisionMarca;
import mx.edu.utez.servicio.reporte.model.Dashboard;
import mx.edu.utez.servicio.reporte.model.ResumenMarca;
import mx.edu.utez.servicio.reporte.model.VentaDia;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.venta.model.ConflictoStockRepository;
import mx.edu.utez.servicio.venta.model.DetalleVentaRepository;
import mx.edu.utez.servicio.venta.model.EstadoConflicto;
import mx.edu.utez.servicio.venta.model.EstadoVenta;
import mx.edu.utez.servicio.venta.model.Venta;
import mx.edu.utez.servicio.venta.model.VentaRepository;

// Todos los reportes consideran solo ventas COMPLETADAS. Sin fechas: del dia 1 del mes a hoy.
@Service
public class ReporteService {

    private final VentaRepository ventaRepository;
    private final DetalleVentaRepository detalleVentaRepository;
    private final DetalleLiquidacionRepository detalleLiquidacionRepository;
    private final LiquidacionRepository liquidacionRepository;
    private final ProductoRepository productoRepository;
    private final SesionCajaRepository sesionRepository;
    private final ConflictoStockRepository conflictoRepository;

    public ReporteService(VentaRepository ventaRepository, DetalleVentaRepository detalleVentaRepository,
                          DetalleLiquidacionRepository detalleLiquidacionRepository, LiquidacionRepository liquidacionRepository,
                          ProductoRepository productoRepository, SesionCajaRepository sesionRepository,
                          ConflictoStockRepository conflictoRepository) {
        this.ventaRepository = ventaRepository;
        this.detalleVentaRepository = detalleVentaRepository;
        this.detalleLiquidacionRepository = detalleLiquidacionRepository;
        this.liquidacionRepository = liquidacionRepository;
        this.productoRepository = productoRepository;
        this.sesionRepository = sesionRepository;
        this.conflictoRepository = conflictoRepository;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> dashboard() {
        LocalDate hoy = LocalDate.now();
        LocalDateTime manana = hoy.plusDays(1).atStartOfDay();
        BigDecimal porLiquidar = detalleVentaRepository.resumenPendientePorMarca().stream()
                .map(ResumenMarca::montoMarca).reduce(BigDecimal.ZERO, BigDecimal::add);
        Dashboard dashboard = new Dashboard(
                ventaRepository.totales(hoy.atStartOfDay(), manana),
                ventaRepository.totales(hoy.withDayOfMonth(1).atStartOfDay(), manana),
                productoRepository.findStockBajo().size(),
                sesionRepository.countByEstado(EstadoSesionCaja.ABIERTA),
                conflictoRepository.countByEstado(EstadoConflicto.PENDIENTE),
                liquidacionRepository.countByEstado(EstadoLiquidacion.PENDIENTE),
                porLiquidar);
        return new ResponseEntity<>(new Message(dashboard, "Resumen general", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> ventasPorMarca(LocalDate inicio, LocalDate fin) {
        LocalDate[] rango = rango(inicio, fin);
        if (rango == null) {
            return rangoInvalido();
        }
        return new ResponseEntity<>(new Message(detalleVentaRepository.resumenPorMarca(desde(rango), hasta(rango)), "Ventas por marca", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> ventasPorDia(LocalDate inicio, LocalDate fin) {
        LocalDate[] rango = rango(inicio, fin);
        if (rango == null) {
            return rangoInvalido();
        }
        List<Venta> ventas = ventaRepository.findByEstadoAndFechaCreacionGreaterThanEqualAndFechaCreacionLessThan(EstadoVenta.COMPLETADA, desde(rango), hasta(rango));
        Map<LocalDate, List<Venta>> porDia = ventas.stream()
                .collect(Collectors.groupingBy(v -> v.getFechaCreacion().toLocalDate(), TreeMap::new, Collectors.toList()));
        List<VentaDia> resultado = new ArrayList<>();
        // Incluye los dias sin ventas para que la grafica no tenga huecos
        for (LocalDate dia = rango[0]; !dia.isAfter(rango[1]); dia = dia.plusDays(1)) {
            List<Venta> delDia = porDia.getOrDefault(dia, List.of());
            resultado.add(new VentaDia(dia, delDia.size(),
                    delDia.stream().map(Venta::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add),
                    delDia.stream().map(Venta::getComisionTotal).reduce(BigDecimal.ZERO, BigDecimal::add)));
        }
        return new ResponseEntity<>(new Message(resultado, "Ventas por dia", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> productosMasVendidos(LocalDate inicio, LocalDate fin, int limite) {
        LocalDate[] rango = rango(inicio, fin);
        if (rango == null) {
            return rangoInvalido();
        }
        int tamano = Math.max(1, Math.min(limite, 50));
        return new ResponseEntity<>(new Message(detalleVentaRepository.masVendidos(desde(rango), hasta(rango), PageRequest.of(0, tamano)), "Productos mas vendidos", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Comision generada por marca y cuanto ya se le pago (liquidaciones PAGADAS)
    @Transactional(readOnly = true)
    public ResponseEntity<Object> comisiones(LocalDate inicio, LocalDate fin) {
        LocalDate[] rango = rango(inicio, fin);
        if (rango == null) {
            return rangoInvalido();
        }
        Map<Long, ResumenMarca> pagado = detalleLiquidacionRepository.resumenPagadoPorMarca(desde(rango), hasta(rango)).stream()
                .collect(Collectors.toMap(ResumenMarca::marcaId, Function.identity()));
        List<ComisionMarca> resultado = detalleVentaRepository.resumenPorMarca(desde(rango), hasta(rango)).stream()
                .map(r -> {
                    BigDecimal pagadoMarca = pagado.containsKey(r.marcaId()) ? pagado.get(r.marcaId()).montoMarca() : BigDecimal.ZERO;
                    return new ComisionMarca(r.marcaId(), r.marca(), r.importe(), r.comision(), r.montoMarca(),
                            pagadoMarca, r.montoMarca().subtract(pagadoMarca));
                })
                .toList();
        return new ResponseEntity<>(new Message(resultado, "Comisiones por marca", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // ---------- Apoyo ----------

    private LocalDate[] rango(LocalDate inicio, LocalDate fin) {
        LocalDate hasta = fin != null ? fin : LocalDate.now();
        LocalDate desde = inicio != null ? inicio : hasta.withDayOfMonth(1);
        if (hasta.isBefore(desde) || desde.plusYears(1).isBefore(hasta)) {
            return null;
        }
        return new LocalDate[]{desde, hasta};
    }

    private LocalDateTime desde(LocalDate[] rango) {
        return rango[0].atStartOfDay();
    }

    // Fin exclusivo: el dia siguiente a las 00:00
    private LocalDateTime hasta(LocalDate[] rango) {
        return rango[1].plusDays(1).atStartOfDay();
    }

    private ResponseEntity<Object> rangoInvalido() {
        return new ResponseEntity<>(new Message("Rango de fechas invalido (la fecha final debe ser posterior y el periodo maximo es de un ano)", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
    }
}
