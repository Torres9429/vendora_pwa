package mx.edu.utez.servicio.utils;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// Convierte los errores comunes en respuestas Message, sin exponer detalles internos
@RestControllerAdvice
public class ValidationExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ValidationExceptionHandler.class);

    // Errores de @Valid / @Validated en los DTOs: devuelve { campo: mensaje }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Message> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errores = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errores.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        return new ResponseEntity<>(
                new Message(errores, "Revisa los datos enviados", TypesResponse.WARNING),
                HttpStatus.BAD_REQUEST);
    }

    // JSON mal formado o tipos incorrectos (ej. texto en un campo numerico)
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Message> handleNotReadable(HttpMessageNotReadableException ex) {
        return new ResponseEntity<>(
                new Message("El cuerpo de la peticion no tiene un formato valido", TypesResponse.ERROR),
                HttpStatus.BAD_REQUEST);
    }

    // Parametro de ruta o query con tipo incorrecto (ej. /ventas/abc o una fecha mal escrita)
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Message> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return new ResponseEntity<>(
                new Message("El valor de '" + ex.getName() + "' no es valido", TypesResponse.ERROR),
                HttpStatus.BAD_REQUEST);
    }

    // Falta un parametro obligatorio en la URL
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Message> handleMissingParam(MissingServletRequestParameterException ex) {
        return new ResponseEntity<>(
                new Message("Falta el parametro " + ex.getParameterName(), TypesResponse.ERROR),
                HttpStatus.BAD_REQUEST);
    }

    // Dos operaciones modificaron el mismo registro a la vez (ej. stock de un producto, @Version)
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ResponseEntity<Message> handleOptimisticLock(ObjectOptimisticLockingFailureException ex) {
        return new ResponseEntity<>(
                new Message("El registro fue modificado por otra operacion, intenta de nuevo", TypesResponse.WARNING),
                HttpStatus.CONFLICT);
    }

    // Violaciones de UNIQUE / FK que no se validaron antes en el service
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Message> handleIntegrity(DataIntegrityViolationException ex) {
        log.warn("Violacion de integridad: {}", ex.getMostSpecificCause().getMessage());
        return new ResponseEntity<>(
                new Message("La operacion entra en conflicto con datos existentes", TypesResponse.ERROR),
                HttpStatus.CONFLICT);
    }
}
