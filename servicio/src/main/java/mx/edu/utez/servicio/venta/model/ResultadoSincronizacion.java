package mx.edu.utez.servicio.venta.model;

/**
 * Resultado de cada venta enviada en una sincronizacion.
 * REGISTRADA: se guardo. DUPLICADA: ya existia (reenvio), no se repite.
 * CONFLICTO: se guardo pero vendio mas de lo disponible. ERROR: no se guardo; el cliente debe revisarla.
 */
public record ResultadoSincronizacion(String idOperacion, String estado, Long ventaId, String folio, String mensaje) {

    public static final String REGISTRADA = "REGISTRADA";
    public static final String DUPLICADA = "DUPLICADA";
    public static final String CONFLICTO = "CONFLICTO";
    public static final String ERROR = "ERROR";
}
