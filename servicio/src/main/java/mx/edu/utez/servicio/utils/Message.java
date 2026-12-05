package mx.edu.utez.servicio.utils;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Formato comun de respuesta de la API: { text, type, result }
@Getter
@Setter
@NoArgsConstructor
public class Message {
    private String text;
    private TypesResponse type;
    private Object result;

    public Message(String text, TypesResponse type) {
        this.text = text;
        this.type = type;
    }

    public Message(Object result, String text, TypesResponse type) {
        this.result = result;
        this.text = text;
        this.type = type;
    }
}
