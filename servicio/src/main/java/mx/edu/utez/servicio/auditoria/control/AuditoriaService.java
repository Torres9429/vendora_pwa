package mx.edu.utez.servicio.auditoria.control;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;
import mx.edu.utez.servicio.auditoria.model.Auditoria;
import mx.edu.utez.servicio.auditoria.model.AuditoriaRepository;
import mx.edu.utez.servicio.usuario.model.Usuario;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;

@Service
public class AuditoriaService {

    private final AuditoriaRepository auditoriaRepository;

    public AuditoriaService(AuditoriaRepository auditoriaRepository) {
        this.auditoriaRepository = auditoriaRepository;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findRecientes() {
        return new ResponseEntity<>(new Message(auditoriaRepository.findTop200ByOrderByFechaDesc(), "Registros de auditoria recientes", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    /**
     * Deja constancia de una accion. Se llama dentro de la transaccion de la operacion,
     * asi el registro solo queda si la operacion se confirma.
     */
    public void registrar(Usuario usuario, String accion, String entidad, Long entidadId, String detalle) {
        Auditoria auditoria = new Auditoria();
        auditoria.setUsuario(usuario);
        auditoria.setAccion(accion);
        auditoria.setEntidad(entidad);
        auditoria.setEntidadId(entidadId);
        auditoria.setDetalle(detalle);
        auditoria.setIp(ipActual());
        auditoriaRepository.save(auditoria);
    }

    private String ipActual() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes atributos) {
            HttpServletRequest request = atributos.getRequest();
            // Detras de Nginx la IP real llega en X-Forwarded-For
            String reenviada = request.getHeader("X-Forwarded-For");
            String ip = (reenviada != null && !reenviada.isBlank()) ? reenviada.split(",")[0].trim() : request.getRemoteAddr();
            return ip.length() > 45 ? ip.substring(0, 45) : ip;
        }
        return null;
    }
}
